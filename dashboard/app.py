import json
import logging
import os
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional

from flask import Flask, jsonify, render_template, request, send_from_directory

# Allow imports from project root
sys.path.insert(0, str(Path(__file__).parent.parent))

import config
from analysis import (
    OllamaAnalyst,
    load_all_results,
    build_anomaly_json,
    build_trend_json,
    SYSTEM_PROMPT,
    ANOMALY_PROMPT_TEMPLATE,
    TREND_PROMPT_TEMPLATE,
    REPORT_PROMPT_TEMPLATE,
    CHAT_CONTEXT_INSTRUCTION,
)

BASE_DIR = Path(__file__).parent.parent
OUTPUTS_DIR = BASE_DIR / "outputs"
DASHBOARD_DIR = Path(__file__).parent
REACT_DIST = DASHBOARD_DIR / "frontend" / "dist"
USE_REACT_APP = os.getenv("FLASK_ENV") == "production" and REACT_DIST.exists()

app = Flask(
    __name__,
    static_folder=str(REACT_DIST) if USE_REACT_APP else None,
    static_url_path="",
)
logger = logging.getLogger(__name__)


def load_all_years() -> dict:
    """Load all year results.json files from outputs/<year>/results.json."""
    data = {}
    if not OUTPUTS_DIR.exists():
        return data
    for year_dir in sorted(OUTPUTS_DIR.iterdir()):
        results_file = year_dir / "results.json"
        if year_dir.is_dir() and year_dir.name.isdigit() and results_file.exists():
            data[year_dir.name] = json.loads(results_file.read_text(encoding="utf-8"))
    return data


def _cached_analysis(filename: str) -> Optional[str]:
    """Return cached analysis text if it exists, else None."""
    cache_file = OUTPUTS_DIR / "analysis" / filename
    if cache_file.exists():
        return cache_file.read_text(encoding="utf-8")
    return None


def _cached_analysis_mtime(filename: str) -> Optional[float]:
    """Return mtime of cached analysis file if it exists, else None."""
    cache_file = OUTPUTS_DIR / "analysis" / filename
    if cache_file.exists():
        return cache_file.stat().st_mtime
    return None


def _save_analysis(text: str, filename: str) -> None:
    out_dir = OUTPUTS_DIR / "analysis"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / filename).write_text(text, encoding="utf-8")


@app.route("/")
def index():
    if USE_REACT_APP:
        return send_from_directory(REACT_DIST, "index.html")
    return render_template("index.html")


@app.route("/api/data")
def api_data():
    resp = jsonify(load_all_years())
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return resp


def _safe_report_filename(name: str) -> str:
    """Return a safe filename for report images (alphanumeric, dash, underscore, dot)."""
    base = re.sub(r"[^\w\-.]", "_", name)
    return base if base.strip() else "image"


@app.route("/api/ingest", methods=["POST"])
def api_ingest():
    """
    Ingest report images: multipart form with 'files' (or 'files[]') and optional 'year'.
    Saves to reports/<year>/ with safe filenames. Year defaults to current year.
    """
    try:
        year = (request.form.get("year") or "").strip()
        if not year:
            year = str(datetime.now().year)
        if not (len(year) == 4 and year.isdigit()):
            return jsonify({"error": "year must be a 4-digit year"}), 400

        files = request.files.getlist("files") or request.files.getlist("files[]")
        if not files or not any(f and f.filename for f in files):
            return jsonify({"error": "No files provided"}), 400

        year_dir = config.REPORTS_DIR / year
        year_dir.mkdir(parents=True, exist_ok=True)

        saved = []
        errors = []
        ext_set = set(config.SUPPORTED_EXTENSIONS)

        for f in files:
            if not f or not f.filename:
                continue
            base = Path(f.filename).name
            ext = Path(base).suffix.lower()
            if ext not in ext_set:
                errors.append({"file": base, "error": f"Unsupported extension. Use {', '.join(ext_set)}"})
                continue
            safe_base = _safe_report_filename(Path(base).stem) + ext
            dest = year_dir / safe_base
            counter = 0
            while dest.exists():
                counter += 1
                dest = year_dir / f"{_safe_report_filename(Path(base).stem)}_{counter}{ext}"
            try:
                f.save(str(dest))
                saved.append({"year": year, "path": str(dest.relative_to(config.REPORTS_DIR)), "filename": dest.name})
            except Exception as e:
                errors.append({"file": base, "error": str(e)})

        return jsonify({"saved": saved, "errors": errors})
    except Exception as exc:
        logger.exception("Ingest failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/anomaly")
def api_analysis_anomaly():
    cached = _cached_analysis("anomaly_analysis.md")
    if cached:
        mtime = _cached_analysis_mtime("anomaly_analysis.md")
        return jsonify({"result": cached, "cached": True, "generated_at": mtime})
    try:
        all_results = load_all_results()
        if not all_results:
            return jsonify({"error": "No results found. Run main.py first."}), 404
        anomaly_json, years = build_anomaly_json(all_results)
        user_message = ANOMALY_PROMPT_TEMPLATE.format(
            years=", ".join(years),
            anomaly_json=anomaly_json,
        )
        analyst = OllamaAnalyst()
        result = analyst.analyse(SYSTEM_PROMPT, user_message)
        _save_analysis(result, "anomaly_analysis.md")
        mtime = _cached_analysis_mtime("anomaly_analysis.md")
        return jsonify({"result": result, "cached": False, "generated_at": mtime})
    except Exception as exc:
        logger.exception("Anomaly analysis failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/trends")
def api_analysis_trends():
    cached = _cached_analysis("trend_analysis.md")
    if cached:
        mtime = _cached_analysis_mtime("trend_analysis.md")
        return jsonify({"result": cached, "cached": True, "generated_at": mtime})
    try:
        all_results = load_all_results()
        if not all_results:
            return jsonify({"error": "No results found. Run main.py first."}), 404
        trend_json = build_trend_json(all_results)
        user_message = TREND_PROMPT_TEMPLATE.format(trend_json=trend_json)
        analyst = OllamaAnalyst()
        result = analyst.analyse(SYSTEM_PROMPT, user_message)
        _save_analysis(result, "trend_analysis.md")
        mtime = _cached_analysis_mtime("trend_analysis.md")
        return jsonify({"result": result, "cached": False, "generated_at": mtime})
    except Exception as exc:
        logger.exception("Trend analysis failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/report")
def api_analysis_report():
    """Generate a single report with: Yearly health summary, Improvements, Potential concerns, Suggested lifestyle focus."""
    cached = _cached_analysis("report_analysis.md")
    if cached:
        mtime = _cached_analysis_mtime("report_analysis.md")
        return jsonify({"result": cached, "cached": True, "generated_at": mtime})
    try:
        all_results = load_all_results()
        if not all_results:
            return jsonify({"error": "No results found. Run main.py first."}), 404
        anomaly_json, years = build_anomaly_json(all_results)
        trend_json = build_trend_json(all_results)
        user_message = REPORT_PROMPT_TEMPLATE.format(
            anomaly_json=anomaly_json,
            trend_json=trend_json,
        )
        analyst = OllamaAnalyst()
        result = analyst.analyse(SYSTEM_PROMPT, user_message)
        _save_analysis(result, "report_analysis.md")
        mtime = _cached_analysis_mtime("report_analysis.md")
        return jsonify({"result": result, "cached": False, "generated_at": mtime})
    except Exception as exc:
        logger.exception("Report analysis failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/refresh/<analysis_type>", methods=["POST"])
def api_analysis_refresh(analysis_type: str):
    """Delete cache and re-run a specific analysis."""
    if analysis_type not in ("anomaly", "trends", "report"):
        return jsonify({"error": "Unknown analysis type"}), 400
    filename = {"anomaly": "anomaly_analysis.md", "trends": "trend_analysis.md", "report": "report_analysis.md"}[analysis_type]
    cache_file = OUTPUTS_DIR / "analysis" / filename
    if cache_file.exists():
        cache_file.unlink()
    if analysis_type == "anomaly":
        return api_analysis_anomaly()
    if analysis_type == "trends":
        return api_analysis_trends()
    return api_analysis_report()


def _build_chat_system_prompt() -> str:
    """Build system prompt for chat: base prompt + cached analysis context."""
    report = _cached_analysis("report_analysis.md")
    anomaly = _cached_analysis("anomaly_analysis.md")
    trends = _cached_analysis("trend_analysis.md")
    if report:
        parts = [
            SYSTEM_PROMPT,
            "\n---\n## Latest health report (use this to answer follow-up questions)\n\n",
            report,
            "\n---\n",
            CHAT_CONTEXT_INSTRUCTION,
        ]
    else:
        parts = [
            SYSTEM_PROMPT,
            "\n---\n## Summary of your latest analysis (use this to answer follow-up questions)\n",
            "### Flagged & anomalous values\n",
            anomaly if anomaly else "*Not yet generated. Run the analysis above first.*\n",
            "\n### Year-over-year trends\n",
            trends if trends else "*Not yet generated.*\n",
            "\n---\n",
            CHAT_CONTEXT_INSTRUCTION,
        ]
    return "".join(parts)


@app.route("/api/analysis/chat", methods=["POST"])
def api_analysis_chat():
    """Accept conversation messages and return the model's reply (follow-up Q&A on analysis)."""
    try:
        body = request.get_json(force=False, silent=True) or {}
        messages = body.get("messages") or []
        if not isinstance(messages, list):
            return jsonify({"error": "messages must be an array"}), 400
        if not messages:
            return jsonify({"error": "At least one message is required"}), 400
        for m in messages:
            if not isinstance(m, dict) or m.get("role") not in ("user", "assistant") or "content" not in m:
                return jsonify({"error": "Each message must have role (user|assistant) and content"}), 400
        system = _build_chat_system_prompt()
        analyst = OllamaAnalyst()
        reply = analyst.chat(system, messages)
        return jsonify({"reply": reply})
    except RuntimeError as exc:
        logger.warning("Chat failed: %s", exc)
        return jsonify({"error": str(exc)}), 500
    except Exception as exc:
        logger.exception("Chat request failed")
        return jsonify({"error": str(exc)}), 500


def _serve_spa(path: str):
    """Serve React build: static file if present, else index.html for client-side routing."""
    if not USE_REACT_APP or path.startswith("api/"):
        return jsonify({"error": "Not found"}), 404
    file_path = REACT_DIST / path
    if file_path.is_file():
        return send_from_directory(REACT_DIST, path)
    return send_from_directory(REACT_DIST, "index.html")


@app.route("/<path:path>")
def serve_spa(path: str):
    return _serve_spa(path)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    debug = os.getenv("FLASK_ENV") != "production"
    port = int(os.getenv("PORT", "5050"))
    app.run(debug=debug, port=port, host="0.0.0.0")
