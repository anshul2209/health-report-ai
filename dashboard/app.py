import json
import logging
import os
import re
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from typing import Optional

from flask import Flask, jsonify, render_template, request, send_from_directory

# Allow imports from project root
sys.path.insert(0, str(Path(__file__).parent.parent))

import config
from extractor.ollama_client import OllamaClient
from pipeline.scan_folder import run_pipeline
from analysis import (
    OllamaAnalyst,
    load_all_results,
    build_anomaly_json,
    build_trend_json,
    build_patient_context,
    SYSTEM_PROMPT,
    ANOMALY_PROMPT_TEMPLATE,
    TREND_PROMPT_TEMPLATE,
    REPORT_PROMPT_TEMPLATE,
    CHAT_CONTEXT_INSTRUCTION,
)

BASE_DIR = Path(__file__).parent.parent
DASHBOARD_DIR = Path(__file__).parent
REACT_DIST = DASHBOARD_DIR / "frontend" / "dist"
USE_REACT_APP = os.getenv("FLASK_ENV") == "production" and REACT_DIST.exists()

app = Flask(
    __name__,
    static_folder=str(REACT_DIST) if USE_REACT_APP else None,
    static_url_path="",
)
logger = logging.getLogger(__name__)


def _get_profile() -> str:
    """Read profile from query param, JSON body, or form. Valid name or default. New names are allowed (dirs created on first use)."""
    profile = (
        request.args.get("profile")
        or (request.get_json(silent=True) or {}).get("profile")
        or (request.form.get("profile") if request.form else None)
        or config.DEFAULT_PROFILE
    )
    if not profile or not config._PROFILE_NAME_RE.match(profile):
        return config.DEFAULT_PROFILE
    return profile


def _outputs_dir(profile: str):
    return config.get_outputs_dir(profile)


def load_all_years(profile: str) -> dict:
    """Load all year results.json files for the given profile."""
    data = {}
    out = _outputs_dir(profile)
    if not out.exists():
        return data
    for year_dir in sorted(out.iterdir()):
        results_file = year_dir / "results.json"
        if year_dir.is_dir() and year_dir.name.isdigit() and results_file.exists():
            data[year_dir.name] = json.loads(results_file.read_text(encoding="utf-8"))
    return data


def _cached_analysis(profile: str, filename: str) -> Optional[str]:
    cache_file = _outputs_dir(profile) / "analysis" / filename
    if cache_file.exists():
        return cache_file.read_text(encoding="utf-8")
    return None


def _cached_analysis_mtime(profile: str, filename: str) -> Optional[float]:
    cache_file = _outputs_dir(profile) / "analysis" / filename
    if cache_file.exists():
        return cache_file.stat().st_mtime
    return None


def _save_analysis(profile: str, text: str, filename: str) -> None:
    out_dir = _outputs_dir(profile) / "analysis"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / filename).write_text(text, encoding="utf-8")


@app.route("/")
def index():
    if USE_REACT_APP:
        return send_from_directory(REACT_DIST, "index.html")
    return render_template("index.html")


@app.route("/api/profiles")
def api_profiles():
    """List available profile names (discovered from reports/ and outputs/ subdirs)."""
    return jsonify(config.list_profiles())


@app.route("/api/profiles", methods=["POST"])
def api_profiles_create():
    """Create a new profile (reports/<name>/ and outputs/<name>/). Body: { \"name\": \"profile_name\" }."""
    try:
        body = request.get_json(silent=True) or {}
        name = (body.get("name") or "").strip()
        if not name or not config._PROFILE_NAME_RE.match(name):
            return jsonify({"error": "Invalid profile name; use letters, numbers, underscore, hyphen"}), 400
        reports_dir = config.get_reports_dir(name)
        outputs_dir = config.get_outputs_dir(name)
        reports_dir.mkdir(parents=True, exist_ok=True)
        outputs_dir.mkdir(parents=True, exist_ok=True)
        return jsonify({"ok": True, "profile": name})
    except Exception as exc:
        logger.exception("Create profile failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/data")
def api_data():
    profile = _get_profile()
    resp = jsonify(load_all_years(profile))
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return resp


def _safe_report_filename(name: str) -> str:
    """Return a safe filename for report images (alphanumeric, dash, underscore, dot)."""
    base = re.sub(r"[^\w\-.]", "_", name)
    return base if base.strip() else "image"


@app.route("/api/ingest", methods=["POST"])
def api_ingest():
    """
    Ingest report images: multipart form with 'files' (and optional 'profile').
    Saves to reports/<profile>/<year>/.
    """
    try:
        profile = _get_profile()
        reports_dir = config.get_reports_dir(profile)
        reports_dir.mkdir(parents=True, exist_ok=True)

        files = request.files.getlist("files") or request.files.getlist("files[]")
        if not files or not any(f and f.filename for f in files):
            return jsonify({"error": "No files provided"}), 400

        ext_set = set(config.SUPPORTED_EXTENSIONS)
        saved = []
        errors = []
        current_year = str(datetime.now().year)
        client = OllamaClient()

        with tempfile.TemporaryDirectory(prefix="ingest_") as tmpdir:
            tmp = Path(tmpdir)
            for f in files:
                if not f or not f.filename:
                    continue
                base = Path(f.filename).name
                ext = Path(base).suffix.lower()
                if ext not in ext_set:
                    errors.append({"file": base, "error": f"Unsupported extension. Use {', '.join(ext_set)}"})
                    continue
                safe_base = _safe_report_filename(Path(base).stem) + ext
                temp_path = tmp / safe_base
                try:
                    f.save(str(temp_path))
                except Exception as e:
                    errors.append({"file": base, "error": str(e)})
                    continue

                try:
                    year = client.get_report_year_from_image(temp_path)
                except Exception as exc:
                    logger.warning("Ollama unavailable for %s: %s — using current year", base, exc)
                    year = None
                if not year:
                    year = current_year
                    logger.info("Using current year %s for %s (date detection failed or unavailable)", year, base)

                year_dir = reports_dir / year
                year_dir.mkdir(parents=True, exist_ok=True)
                dest = year_dir / safe_base
                counter = 0
                while dest.exists():
                    counter += 1
                    dest = year_dir / f"{_safe_report_filename(Path(base).stem)}_{counter}{ext}"
                try:
                    dest.write_bytes(temp_path.read_bytes())
                    saved.append({
                        "year": year,
                        "path": str(dest.relative_to(reports_dir)),
                        "filename": dest.name,
                    })
                except Exception as e:
                    errors.append({"file": base, "error": str(e)})

        return jsonify({"saved": saved, "errors": errors})
    except Exception as exc:
        logger.exception("Ingest failed")
        return jsonify({"error": str(exc)}), 500


def _list_uploaded_reports(profile: str) -> dict:
    """Return { year: [filename, ...], ... } for the profile's reports dir."""
    out = {}
    reports_dir = config.get_reports_dir(profile)
    if not reports_dir.exists():
        return out
    ext_set = set(config.SUPPORTED_EXTENSIONS)
    for p in sorted(reports_dir.iterdir()):
        if p.is_dir() and p.name.isdigit():
            files = [
                f.name for f in sorted(p.iterdir())
                if f.is_file() and f.suffix.lower() in ext_set
            ]
            if files:
                out[p.name] = files
    return out


@app.route("/api/ingest/reports")
def api_ingest_list():
    profile = _get_profile()
    return jsonify(_list_uploaded_reports(profile))


@app.route("/api/ingest/reports/file/<year>/<path:filename>")
def api_ingest_serve_file(year: str, filename: str):
    profile = _get_profile()
    reports_dir = config.get_reports_dir(profile)
    if not (len(year) == 4 and year.isdigit()):
        return jsonify({"error": "Invalid year"}), 400
    safe_name = Path(filename).name
    if not safe_name or safe_name != filename:
        return jsonify({"error": "Invalid filename"}), 400
    year_dir = reports_dir / year
    if not year_dir.is_dir():
        return jsonify({"error": "Not found"}), 404
    file_path = year_dir / safe_name
    if not file_path.is_file() or safe_name.startswith("."):
        return jsonify({"error": "Not found"}), 404
    if file_path.suffix.lower() not in set(config.SUPPORTED_EXTENSIONS):
        return jsonify({"error": "Forbidden"}), 403
    return send_from_directory(str(year_dir), safe_name, mimetype=None)


@app.route("/api/ingest/reports/<year>/<path:filename>", methods=["DELETE"])
def api_ingest_delete_file(year: str, filename: str):
    profile = _get_profile()
    reports_dir = config.get_reports_dir(profile)
    if not (len(year) == 4 and year.isdigit()):
        return jsonify({"error": "Invalid year"}), 400
    safe_name = Path(filename).name
    if not safe_name or safe_name != filename:
        return jsonify({"error": "Invalid filename"}), 400
    year_dir = reports_dir / year
    file_path = year_dir / safe_name
    if not file_path.is_file() or safe_name.startswith("."):
        return jsonify({"error": "Not found"}), 404
    if file_path.suffix.lower() not in set(config.SUPPORTED_EXTENSIONS):
        return jsonify({"error": "Forbidden"}), 403
    try:
        file_path.unlink()
        logger.info("Deleted report image: %s/%s", year, safe_name)
        return jsonify({"ok": True, "year": year, "filename": safe_name})
    except OSError as exc:
        logger.warning("Delete failed for %s/%s: %s", year, safe_name, exc)
        return jsonify({"error": str(exc)}), 500


@app.route("/api/extract", methods=["POST"])
def api_extract():
    profile = _get_profile()
    reports_dir = config.get_reports_dir(profile)
    outputs_dir = config.get_outputs_dir(profile)
    reports_dir.mkdir(parents=True, exist_ok=True)
    outputs_dir.mkdir(parents=True, exist_ok=True)
    try:
        all_results = run_pipeline(reports_dir=reports_dir, outputs_dir=outputs_dir)
        total_years = len(all_results)
        total_pages = sum(r["total_pages"] for r in all_results.values())
        total_tests = sum(r["total_tests"] for r in all_results.values())
        return jsonify({
            "ok": True,
            "years": total_years,
            "pages": total_pages,
            "tests": total_tests,
        })
    except Exception as exc:
        logger.exception("Extraction pipeline failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/anomaly")
def api_analysis_anomaly():
    profile = _get_profile()
    cached = _cached_analysis(profile, "anomaly_analysis.md")
    if cached:
        mtime = _cached_analysis_mtime(profile, "anomaly_analysis.md")
        return jsonify({"result": cached, "cached": True, "generated_at": mtime})
    try:
        all_results = load_all_results(outputs_dir=_outputs_dir(profile))
        if not all_results:
            return jsonify({"error": "No results found. Run main.py first."}), 404
        anomaly_json, years = build_anomaly_json(all_results)
        patient_context = build_patient_context(all_results)
        user_message = ANOMALY_PROMPT_TEMPLATE.format(
            patient_context=patient_context,
            years=", ".join(years),
            anomaly_json=anomaly_json,
        )
        analyst = OllamaAnalyst()
        result = analyst.analyse(SYSTEM_PROMPT, user_message)
        _save_analysis(profile, result, "anomaly_analysis.md")
        mtime = _cached_analysis_mtime(profile, "anomaly_analysis.md")
        return jsonify({"result": result, "cached": False, "generated_at": mtime})
    except Exception as exc:
        logger.exception("Anomaly analysis failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/trends")
def api_analysis_trends():
    profile = _get_profile()
    cached = _cached_analysis(profile, "trend_analysis.md")
    if cached:
        mtime = _cached_analysis_mtime(profile, "trend_analysis.md")
        return jsonify({"result": cached, "cached": True, "generated_at": mtime})
    try:
        all_results = load_all_results(outputs_dir=_outputs_dir(profile))
        if not all_results:
            return jsonify({"error": "No results found. Run main.py first."}), 404
        trend_json = build_trend_json(all_results)
        patient_context = build_patient_context(all_results)
        user_message = TREND_PROMPT_TEMPLATE.format(
            patient_context=patient_context,
            trend_json=trend_json,
        )
        analyst = OllamaAnalyst()
        result = analyst.analyse(SYSTEM_PROMPT, user_message)
        _save_analysis(profile, result, "trend_analysis.md")
        mtime = _cached_analysis_mtime(profile, "trend_analysis.md")
        return jsonify({"result": result, "cached": False, "generated_at": mtime})
    except Exception as exc:
        logger.exception("Trend analysis failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/report")
def api_analysis_report():
    profile = _get_profile()
    cached = _cached_analysis(profile, "report_analysis.md")
    if cached:
        mtime = _cached_analysis_mtime(profile, "report_analysis.md")
        return jsonify({"result": cached, "cached": True, "generated_at": mtime})
    try:
        all_results = load_all_results(outputs_dir=_outputs_dir(profile))
        if not all_results:
            return jsonify({"error": "No results found. Run main.py first."}), 404
        anomaly_json, years = build_anomaly_json(all_results)
        trend_json = build_trend_json(all_results)
        patient_context = build_patient_context(all_results)
        user_message = REPORT_PROMPT_TEMPLATE.format(
            patient_context=patient_context,
            anomaly_json=anomaly_json,
            trend_json=trend_json,
        )
        analyst = OllamaAnalyst()
        result = analyst.analyse(SYSTEM_PROMPT, user_message)
        _save_analysis(profile, result, "report_analysis.md")
        mtime = _cached_analysis_mtime(profile, "report_analysis.md")
        return jsonify({"result": result, "cached": False, "generated_at": mtime})
    except Exception as exc:
        logger.exception("Report analysis failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/analysis/refresh/<analysis_type>", methods=["POST"])
def api_analysis_refresh(analysis_type: str):
    profile = _get_profile()
    if analysis_type not in ("anomaly", "trends", "report"):
        return jsonify({"error": "Unknown analysis type"}), 400
    filename = {"anomaly": "anomaly_analysis.md", "trends": "trend_analysis.md", "report": "report_analysis.md"}[analysis_type]
    cache_file = _outputs_dir(profile) / "analysis" / filename
    if cache_file.exists():
        cache_file.unlink()
    if analysis_type == "anomaly":
        return api_analysis_anomaly()
    if analysis_type == "trends":
        return api_analysis_trends()
    return api_analysis_report()


def _build_chat_system_prompt(profile: str) -> str:
    """Build system prompt for chat: base prompt + cached analysis context for the profile."""
    report = _cached_analysis(profile, "report_analysis.md")
    anomaly = _cached_analysis(profile, "anomaly_analysis.md")
    trends = _cached_analysis(profile, "trend_analysis.md")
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
    profile = _get_profile()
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
        system = _build_chat_system_prompt(profile)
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
