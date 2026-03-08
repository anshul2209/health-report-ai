import argparse
import logging
import os
import sys

from pipeline.scan_folder import run_pipeline
import config


def configure_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s  %(levelname)-8s  %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[logging.StreamHandler(sys.stdout)],
    )


def main() -> None:
    configure_logging()
    logger = logging.getLogger(__name__)

    profile = os.getenv("PROFILE", config.DEFAULT_PROFILE)
    reports_dir = config.get_reports_dir(profile)
    outputs_dir = config.get_outputs_dir(profile)
    reports_dir.mkdir(parents=True, exist_ok=True)
    outputs_dir.mkdir(parents=True, exist_ok=True)

    logger.info("Starting health report digitisation pipeline (profile: %s)", profile)
    all_results = run_pipeline(reports_dir=reports_dir, outputs_dir=outputs_dir)
    total_pages = sum(r["total_pages"] for r in all_results.values())
    total_tests = sum(r["total_tests"] for r in all_results.values())
    logger.info(
        "Pipeline complete — %d year(s), %d page(s), %d test(s) extracted",
        len(all_results),
        total_pages,
        total_tests,
    )


if __name__ == "__main__":
    main()
