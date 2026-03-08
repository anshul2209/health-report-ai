import os
import re
from pathlib import Path
from typing import Union
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).parent

OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen2.5vl:7b")

# Text model used for health analysis (anomaly detection + trend interpretation).
# Any Ollama text model works — llama3.2, mistral, gemma3, qwen2.5, etc.
ANALYSIS_MODEL: str = os.getenv("ANALYSIS_MODEL", "llama3.2")
ANALYSIS_TIMEOUT: int = int(os.getenv("ANALYSIS_TIMEOUT", "180"))

# Profile-based layout: reports/<profile>/<year>/, outputs/<profile>/<year>/results.json
REPORTS_BASE: Path = BASE_DIR / "reports"
OUTPUTS_BASE: Path = BASE_DIR / "outputs"
DEFAULT_PROFILE: str = "default"

# Reserved subdir names inside a profile's outputs/ (not profile names when listing)
_RESERVED_OUTPUT_NAMES = frozenset({"analysis", "debug"})

# Legacy single-path (points at default profile)
REPORTS_DIR: Path = REPORTS_BASE / DEFAULT_PROFILE
OUTPUTS_DIR: Path = OUTPUTS_BASE / DEFAULT_PROFILE
DEBUG_DIR: Path = OUTPUTS_DIR / "debug"

_PROFILE_NAME_RE = re.compile(r"^[a-zA-Z0-9_-]+$")


def get_reports_dir(profile: str) -> Path:
    """Reports root for a profile: reports/<profile>/."""
    return REPORTS_BASE / _safe_profile_name(profile)


def get_outputs_dir(profile: str) -> Path:
    """Outputs root for a profile: outputs/<profile>/."""
    return OUTPUTS_BASE / _safe_profile_name(profile)


def _safe_profile_name(profile: str) -> str:
    if not profile or not _PROFILE_NAME_RE.match(profile):
        return DEFAULT_PROFILE
    return profile


def get_results_file(profile: str, year: Union[str, int]) -> Path:
    return get_outputs_dir(profile) / str(year) / "results.json"


def get_debug_dir(profile: str, year: Union[str, int]) -> Path:
    return get_outputs_dir(profile) / str(year) / "debug"


def list_profiles() -> list:
    """Discover profile names from reports/ and outputs/ subdirs. Excludes year folders (4 digits) and reserved names (analysis, debug). Includes default if none exist."""
    names = set()
    for base in (REPORTS_BASE, OUTPUTS_BASE):
        if base.exists():
            for p in base.iterdir():
                if not p.is_dir():
                    continue
                # Exclude year folders (e.g. 2017, 2024) — those live inside a profile
                if len(p.name) == 4 and p.name.isdigit():
                    continue
                # Exclude reserved output subdirs that may exist at top level (legacy)
                if p.name.lower() in _RESERVED_OUTPUT_NAMES:
                    continue
                if _PROFILE_NAME_RE.match(p.name):
                    names.add(p.name)
    if not names:
        names.add(DEFAULT_PROFILE)
    return sorted(names)


def results_file(year: Union[str, int]) -> Path:
    return OUTPUTS_DIR / str(year) / "results.json"


def debug_dir(year: Union[str, int]) -> Path:
    return OUTPUTS_DIR / str(year) / "debug"

SUPPORTED_EXTENSIONS: tuple[str, ...] = (".png", ".jpg", ".jpeg")

REQUEST_TIMEOUT: int = int(os.getenv("REQUEST_TIMEOUT", "120"))
