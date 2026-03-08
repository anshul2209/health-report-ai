import json
import logging
from pathlib import Path

import config
from extractor.ollama_client import OllamaClient

logger = logging.getLogger(__name__)


def discover_years(reports_dir: Path) -> list[str]:
    """Return sorted list of year folder names found inside reports_dir."""
    years = sorted(
        p.name for p in reports_dir.iterdir() if p.is_dir() and p.name.isdigit()
    )
    logger.info("Found %d year(s): %s", len(years), ", ".join(years))
    return years


def discover_images(year_dir: Path) -> list[Path]:
    """Return all supported image files in a year directory, sorted by name."""
    images = [
        p
        for p in sorted(year_dir.iterdir())
        if p.is_file() and p.suffix.lower() in config.SUPPORTED_EXTENSIONS
    ]
    logger.info("Found %d image(s) in %s", len(images), year_dir)
    return images


def process_images(images: list[Path], year: str, client: OllamaClient) -> dict:
    """Process each image sequentially and aggregate results for a single year."""
    pages: list[dict] = []

    for image_path in images:
        logger.info("Processing %s", image_path.name)
        result = client.extract_tests_from_image(image_path, year)

        tests = result.get("tests", [])
        tests = [t for t in tests if any(t.get(f) for f in ("name", "value", "unit"))]

        page = {
            "source_file": image_path.name,
            "report_date": result.get("report_date", ""),
            "lab_name": result.get("lab_name", ""),
            "patient_name": result.get("patient_name", ""),
            "specimen_type": result.get("specimen_type", ""),
            "tests": tests,
        }
        logger.info("Extracted %d test(s) from %s", len(tests), image_path.name)
        pages.append(page)

    total_tests = sum(len(p["tests"]) for p in pages)
    return {
        "year": year,
        "total_pages": len(images),
        "total_tests": total_tests,
        "pages": pages,
    }


def save_results(results: dict, output_path: Path) -> None:
    """Write the aggregated results JSON to disk."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    logger.info("Results saved to %s", output_path)


def run_pipeline() -> dict:
    """Orchestrate the full scan → extract → save pipeline across all years."""
    client = OllamaClient()

    years = discover_years(config.REPORTS_DIR)
    if not years:
        logger.warning("No year folders found in %s — nothing to process.", config.REPORTS_DIR)
        return {}

    all_results: dict[str, dict] = {}
    for year in years:
        year_dir = config.REPORTS_DIR / year
        images = discover_images(year_dir)
        if not images:
            logger.warning("No images found in %s — skipping.", year_dir)
            continue

        logger.info("--- Processing year %s ---", year)
        results = process_images(images, year, client)
        save_results(results, config.results_file(year))
        all_results[year] = results
        logger.info(
            "Year %s complete — %d page(s), %d test(s)",
            year, results["total_pages"], results["total_tests"],
        )

    return all_results
