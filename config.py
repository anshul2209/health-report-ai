import os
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

REPORTS_DIR: Path = BASE_DIR / "reports"
OUTPUTS_DIR: Path = BASE_DIR / "outputs"
DEBUG_DIR: Path = OUTPUTS_DIR / "debug"


def results_file(year: Union[str, int]) -> Path:
    return OUTPUTS_DIR / str(year) / "results.json"


def debug_dir(year: Union[str, int]) -> Path:
    return OUTPUTS_DIR / str(year) / "debug"

SUPPORTED_EXTENSIONS: tuple[str, ...] = (".png", ".jpg", ".jpeg")

REQUEST_TIMEOUT: int = int(os.getenv("REQUEST_TIMEOUT", "120"))
