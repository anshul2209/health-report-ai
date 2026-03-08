"""
Builds compact JSON payloads from extracted results for LLM analysis.

Two outputs:
  - anomaly_json  : only flagged/out-of-range tests, keyed by year
  - trend_json    : per-test timeline for tests that appear in 2+ years (numeric only)
"""

from __future__ import annotations

import json
import logging
from collections import defaultdict

import config

logger = logging.getLogger(__name__)


def load_all_results(outputs_dir=None):
    """Load every <outputs_dir>/<year>/results.json that exists. If outputs_dir is None, use config.OUTPUTS_DIR."""
    import config as cfg
    base = outputs_dir if outputs_dir is not None else cfg.OUTPUTS_DIR
    data: dict[str, dict] = {}
    if not base.exists():
        return data
    for year_dir in sorted(base.iterdir()):
        results_file = year_dir / "results.json"
        if year_dir.is_dir() and year_dir.name.isdigit() and results_file.exists():
            try:
                data[year_dir.name] = json.loads(results_file.read_text(encoding="utf-8"))
            except json.JSONDecodeError as exc:
                logger.warning("Could not parse %s: %s", results_file, exc)
    return data


def _is_out_of_range(test: dict) -> bool:
    """Return True if a test is explicitly flagged or numerically outside its reference range."""
    status = (test.get("status") or "").strip().lower()
    if status and status not in ("", "normal", "n"):
        return True
    value_str = (test.get("value") or "").strip()
    ref = (test.get("reference_range") or "").strip()
    if not value_str or not ref:
        return False
    try:
        value = float(value_str)
    except ValueError:
        return False
    import re
    m = re.search(r"([\d.]+)\s*[-–]\s*([\d.]+)", ref)
    if m:
        return value < float(m.group(1)) or value > float(m.group(2))
    lt = re.match(r"^[<≤]\s*([\d.]+)", ref)
    if lt:
        return value > float(lt.group(1))
    gt = re.match(r"^[>≥]\s*([\d.]+)", ref)
    if gt:
        return value < float(gt.group(1))
    return False


def build_anomaly_json(all_results: dict[str, dict]) -> tuple[str, list[str]]:
    """
    Return a compact JSON string containing only flagged / out-of-range tests,
    plus the sorted list of years present.
    """
    years = sorted(all_results.keys())
    payload: dict[str, list[dict]] = {}

    for year in years:
        flagged: list[dict] = []
        for page in all_results[year].get("pages", []):
            meta = {
                "report_date": page.get("report_date", ""),
                "lab_name": page.get("lab_name", ""),
                "specimen_type": page.get("specimen_type", ""),
            }
            for test in page.get("tests", []):
                if _is_out_of_range(test):
                    flagged.append({
                        **meta,
                        "section": test.get("section", ""),
                        "name": test.get("name", ""),
                        "value": test.get("value", ""),
                        "unit": test.get("unit", ""),
                        "reference_range": test.get("reference_range", ""),
                        "status": test.get("status", ""),
                    })
        if flagged:
            payload[year] = flagged

    return json.dumps(payload, ensure_ascii=False), years


def build_trend_json(all_results: dict[str, dict]) -> str:
    """
    Return a compact JSON string: per-test timeline for numeric tests
    that appear in 2+ years.
    """
    timeline: dict[str, dict[str, dict]] = defaultdict(dict)

    for year, result in sorted(all_results.items()):
        for page in result.get("pages", []):
            for test in page.get("tests", []):
                name = (test.get("name") or "").strip()
                value_str = (test.get("value") or "").strip()
                if not name or not value_str:
                    continue
                try:
                    float(value_str)
                except ValueError:
                    continue
                timeline[name][year] = {
                    "value": value_str,
                    "unit": test.get("unit", ""),
                    "reference_range": test.get("reference_range", ""),
                    "status": test.get("status", ""),
                }

    multi_year = {k: v for k, v in timeline.items() if len(v) >= 2}

    if not multi_year:
        return json.dumps({})

    return json.dumps(multi_year, ensure_ascii=False)


def build_patient_context(all_results: dict[str, dict]) -> str:
    """
    Build a short summary of patient age and gender by year from report pages.
    Used to give the analysis LLM context for age- and gender-specific interpretation.
    """
    lines: list[str] = []
    for year in sorted(all_results.keys()):
        for page in all_results[year].get("pages", []):
            age = (page.get("patient_age") or "").strip()
            gender = (page.get("patient_gender") or "").strip()
            if age or gender:
                parts = [f"{year}:"]
                if age:
                    parts.append(f"Age {age}")
                if gender:
                    parts.append(f"Gender {gender}")
                lines.append(" ".join(parts))
                break  # one entry per year from first page with data
    if not lines:
        return "No age or gender information was extracted from the reports."
    return "Patient context (from reports): " + "; ".join(lines) + ". Use age and gender where relevant (e.g. reference ranges, risk factors, lifestyle advice)."
