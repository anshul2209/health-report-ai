import logging
import time

import requests

import config

logger = logging.getLogger(__name__)

_RETRY_ATTEMPTS = 2
_RETRY_BACKOFF = [10, 30]


class OllamaAnalyst:
    """Text LLM client for health analysis via Ollama /api/chat."""

    def __init__(
        self,
        base_url: str = config.OLLAMA_BASE_URL,
        model: str = config.ANALYSIS_MODEL,
        timeout: int = config.ANALYSIS_TIMEOUT,
    ) -> None:
        self.base_url = base_url
        self.chat_url = f"{base_url}/api/chat"
        self.model = model
        self.timeout = timeout

    def analyse(self, system_prompt: str, user_message: str) -> str:
        """Send a system + user message pair and return the model's text response."""
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            "stream": False,
        }

        last_exc: Exception = RuntimeError("No attempts made")
        for attempt in range(_RETRY_ATTEMPTS):
            if attempt > 0:
                wait = _RETRY_BACKOFF[attempt - 1]
                logger.warning(
                    "Retrying analysis (attempt %d/%d) after %ds …",
                    attempt + 1, _RETRY_ATTEMPTS, wait,
                )
                time.sleep(wait)

            try:
                response = requests.post(self.chat_url, json=payload, timeout=self.timeout)
                response.raise_for_status()
                return response.json()["message"]["content"].strip()
            except requests.exceptions.RequestException as exc:
                logger.warning("Analysis request failed: %s", exc)
                last_exc = exc

        raise RuntimeError(f"Analysis failed after {_RETRY_ATTEMPTS} attempts: {last_exc}")

    def chat(self, system_prompt: str, messages: list[dict]) -> str:
        """Send a conversation (system + history + latest user message) and return the model's reply.
        messages: list of {"role": "user"|"assistant", "content": "..."}
        """
        full_messages = [{"role": "system", "content": system_prompt}] + messages
        payload = {
            "model": self.model,
            "messages": full_messages,
            "stream": False,
        }
        try:
            response = requests.post(self.chat_url, json=payload, timeout=self.timeout)
            response.raise_for_status()
            data = response.json()
            msg = data.get("message") if isinstance(data, dict) else None
            if not msg or not isinstance(msg, dict):
                raise RuntimeError("Ollama returned unexpected response (no message)")
            content = msg.get("content")
            if content is None:
                content = ""
            return str(content).strip()
        except requests.exceptions.RequestException as exc:
            logger.warning("Chat request failed: %s", exc)
            raise RuntimeError(f"Chat failed: {exc}") from exc
