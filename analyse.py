"""
analyse.py — run LLM health analysis over all extracted results.

Usage:
    python3 analyse.py              # both anomaly + trend analysis
    python3 analyse.py --anomaly    # anomaly / flagged values only
    python3 analyse.py --trends     # year-over-year trends only
"""

import argparse
import logging
import sys
from pathlib import Path

from analysis import (
    OllamaAnalyst,
    load_all_results,
    build_anomaly_json,
    build_trend_json,
    build_patient_context,
    SYSTEM_PROMPT,
    ANOMALY_PROMPT_TEMPLATE,
    TREND_PROMPT_TEMPLATE,
)
import config


def configure_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s  %(levelname)-8s  %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[logging.StreamHandler(sys.stdout)],
    )


def save_analysis(text: str, filename: str, outputs_dir: Path) -> Path:
    out_dir = outputs_dir / "analysis"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / filename
    out_file.write_text(text, encoding="utf-8")
    return out_file


def run_anomaly_analysis(analyst: OllamaAnalyst, all_results: dict, outputs_dir: Path) -> None:
    logger = logging.getLogger(__name__)
    logger.info("Building anomaly JSON …")
    anomaly_json, years = build_anomaly_json(all_results)
    years_str = ", ".join(years) if years else "unknown"
    patient_context = build_patient_context(all_results)

    user_message = ANOMALY_PROMPT_TEMPLATE.format(
        patient_context=patient_context,
        years=years_str,
        anomaly_json=anomaly_json,
    )

    logger.info("Sending anomaly analysis request to %s …", analyst.model)
    result = analyst.analyse(SYSTEM_PROMPT, user_message)

    out_file = save_analysis(result, "anomaly_analysis.md", outputs_dir)
    logger.info("Anomaly analysis saved to %s", out_file)
    print("\n" + "=" * 70)
    print("ANOMALY & FLAGGED VALUES ANALYSIS")
    print("=" * 70)
    print(result)


def run_trend_analysis(analyst: OllamaAnalyst, all_results: dict, outputs_dir: Path) -> None:
    logger = logging.getLogger(__name__)
    logger.info("Building trend JSON …")
    trend_json = build_trend_json(all_results)
    patient_context = build_patient_context(all_results)

    user_message = TREND_PROMPT_TEMPLATE.format(
        patient_context=patient_context,
        trend_json=trend_json,
    )

    logger.info("Sending trend analysis request to %s …", analyst.model)
    result = analyst.analyse(SYSTEM_PROMPT, user_message)

    out_file = save_analysis(result, "trend_analysis.md", outputs_dir)
    logger.info("Trend analysis saved to %s", out_file)
    print("\n" + "=" * 70)
    print("YEAR-OVER-YEAR TREND ANALYSIS")
    print("=" * 70)
    print(result)


def main() -> None:
    configure_logging()
    logger = logging.getLogger(__name__)

    parser = argparse.ArgumentParser(description="LLM health analysis over extracted lab results")
    parser.add_argument("--profile", default=config.DEFAULT_PROFILE, help="Profile name (default: %(default)s)")
    parser.add_argument("--anomaly", action="store_true", help="Run anomaly / flagged-values analysis only")
    parser.add_argument("--trends", action="store_true", help="Run year-over-year trend analysis only")
    args = parser.parse_args()

    profile = args.profile
    outputs_dir = config.get_outputs_dir(profile)
    run_both = not args.anomaly and not args.trends

    logger.info("Loading extracted results (profile: %s) …", profile)
    all_results = load_all_results(outputs_dir=outputs_dir)
    if not all_results:
        logger.error("No results found in %s — run main.py first.", outputs_dir)
        sys.exit(1)

    logger.info("Found results for %d year(s): %s", len(all_results), ", ".join(sorted(all_results)))
    analyst = OllamaAnalyst()
    logger.info("Using model: %s", analyst.model)

    if args.anomaly or run_both:
        run_anomaly_analysis(analyst, all_results, outputs_dir)

    if args.trends or run_both:
        run_trend_analysis(analyst, all_results, outputs_dir)

    logger.info("Analysis complete. Results saved to %s", outputs_dir / "analysis")


if __name__ == "__main__":
    main()
