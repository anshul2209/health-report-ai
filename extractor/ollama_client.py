import json
import logging
import re
import time
from pathlib import Path
from typing import Optional

import requests

import config
from extractor.image_processor import load_image_as_base64
from extractor.prompt import EXTRACTION_PROMPT, DATE_ONLY_PROMPT

logger = logging.getLogger(__name__)

_RETRY_ATTEMPTS = 3
_RETRY_BACKOFF = [5, 15, 30]  # seconds to wait before each retry


class OllamaClient:
    """Thin wrapper around the Ollama /api/chat HTTP endpoint."""

    def __init__(
        self,
        base_url: str = config.OLLAMA_BASE_URL,
        model: str = config.OLLAMA_MODEL,
        timeout: int = config.REQUEST_TIMEOUT,
    ) -> None:
        self.base_url = base_url
        self.chat_url = f"{base_url}/api/chat"
        self.model = model
        self.timeout = timeout

    def _unload_model(self) -> None:
        """Ask Ollama to evict the model from memory, flushing its KV-cache."""
        try:
            requests.post(
                f"{self.base_url}/api/generate",
                json={"model": self.model, "keep_alive": 0},
                timeout=10,
            )
            logger.debug("Model context flushed")
        except Exception:
            pass  # best-effort; don't block on failure

    def extract_tests_from_image(self, image_path: Path, year: str) -> dict:
        """Send an image to the vision model and return the parsed JSON response."""
        b64_image = load_image_as_base64(image_path)

        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "user",
                    "content": EXTRACTION_PROMPT,
                    "images": [b64_image],
                }
            ],
            "stream": False,
        }

        last_exc: Exception = RuntimeError("No attempts made")
        for attempt in range(_RETRY_ATTEMPTS):
            if attempt > 0:
                wait = _RETRY_BACKOFF[attempt - 1]
                logger.warning(
                    "Retrying %s (attempt %d/%d) after %ds — flushing model context …",
                    image_path.name, attempt + 1, _RETRY_ATTEMPTS, wait,
                )
                self._unload_model()
                time.sleep(wait)

            try:
                logger.debug("Sending request to Ollama for %s", image_path.name)
                response = requests.post(self.chat_url, json=payload, timeout=self.timeout)
                response.raise_for_status()
                raw_content: str = response.json()["message"]["content"].strip()
                raw_content = self._strip_markdown_fences(raw_content)
                return self._parse_response(raw_content, image_path, year)
            except requests.exceptions.HTTPError as exc:
                if exc.response is not None and exc.response.status_code == 500:
                    logger.warning("Ollama 500 on %s: %s", image_path.name, exc)
                    last_exc = exc
                    continue
                raise
            except requests.exceptions.RequestException as exc:
                last_exc = exc
                continue

        logger.error(
            "All %d attempts failed for %s — skipping", _RETRY_ATTEMPTS, image_path.name
        )
        self._save_debug_output(
            f"FAILED after {_RETRY_ATTEMPTS} attempts: {last_exc}", image_path, year
        )
        return {"tests": [], "error": str(last_exc)}

    def get_report_year_from_image(self, image_path: Path) -> Optional[str]:
        """Send image with date-only prompt; return 4-digit year string or None on failure."""
        b64_image = load_image_as_base64(image_path)
        payload = {
            "model": self.model,
            "messages": [
                {"role": "user", "content": DATE_ONLY_PROMPT, "images": [b64_image]},
            ],
            "stream": False,
        }
        try:
            response = requests.post(self.chat_url, json=payload, timeout=self.timeout)
            response.raise_for_status()
            raw = response.json()["message"]["content"].strip()
            # Extract first 4-digit year (19xx or 20xx)
            match = re.search(r"\b(19|20)\d{2}\b", raw)
            if match:
                return match.group(0)
            return None
        except Exception as exc:
            logger.warning("Date extraction failed for %s: %s", image_path.name, exc)
            return None

    @staticmethod
    def _strip_markdown_fences(text: str) -> str:
        """Remove markdown code fences the model may wrap its JSON in."""
        if text.startswith("```"):
            text = text.split("\n", 1)[-1]
        if text.endswith("```"):
            text = text.rsplit("```", 1)[0]
        return text.strip()

    def _parse_response(self, raw: str, image_path: Path, year: str) -> dict:
        """Parse the model response, saving raw output on failure."""
        try:
            return json.loads(raw)
        except json.JSONDecodeError as exc:
            logger.warning(
                "JSON parsing failed for %s: %s — saving raw response", image_path.name, exc
            )
            self._save_debug_output(raw, image_path, year)
            return {"tests": [], "parse_error": str(exc), "raw_response": raw}

    @staticmethod
    def _save_debug_output(raw: str, image_path: Path, year: str) -> None:
        """Persist raw model output to the debug directory for inspection."""
        debug_dir = config.debug_dir(year)
        debug_dir.mkdir(parents=True, exist_ok=True)
        debug_file = debug_dir / f"{image_path.stem}_raw.txt"
        debug_file.write_text(raw, encoding="utf-8")
        logger.info("Raw response saved to %s", debug_file)
