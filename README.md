# Personal Health Monitor — AI-Powered, Local & Private

Turn years of scanned paper health reports into a searchable, trend-aware personal health database — **entirely on your own machine, with no data ever leaving it.**

```
Scanned PDF / image
        ↓
  PDF → Image          (per-page JPEG/PNG)
        ↓
Qwen2.5-VL (Ollama)   (local vision LLM — no internet required)
        ↓
Structured JSON        (every test: name · value · unit · range · status)
        ↓
  outputs/<year>/results.json   ←  your private database
        ↓
  Flask dashboard       (trends, search, status badges across all years)
        ↓
  LLM health analysis   (anomaly detection + year-over-year trend interpretation)
```

---

## Why this exists

Lab reports are printed on paper, scanned to PDF, or handed over as images. Over a lifetime that becomes dozens of files, hundreds of individual test results, and zero way to answer "has my haemoglobin been trending down for three years?"

This tool solves that. It is **local-first by design**:

- The vision model runs through [Ollama](https://ollama.com) on your own hardware — no API keys, no cloud, no cost per page.
- Your reports and extracted data never leave your machine.
- The full source is open so you can audit every byte.

---

## Requirements

| Requirement | Notes |
|---|---|
| Python 3.11+ | |
| [Ollama](https://ollama.com) | Running on `http://localhost:11434` |
| `qwen2.5vl:7b` model | `ollama pull qwen2.5vl:7b` |
| ~6 GB RAM / VRAM | For the 7B vision model |

> **Tip — better hardware, better results.** On a Mac with Apple Silicon the model runs on the Neural Engine and is fast. On CPU-only machines it is slower but still works.

---

## Quick start

```bash
# 1. Clone
git clone https://github.com/<you>/health-monitor.git
cd health-monitor

# 2. Pull the vision model (one-time, ~4 GB)
ollama pull qwen2.5vl:7b

# 3. Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. (Optional) override defaults
cp .env.example .env
```

---

## Preparing your reports

The pipeline accepts **images** (`.png`, `.jpg`, `.jpeg`).  
If you have PDFs, convert them first — one image per page works best.

Place images in `reports/<year>/`:

```
reports/
├── 2022/
│   ├── page_01.jpeg
│   └── page_02.jpeg
└── 2024/
    └── full_report.jpeg
```

> **PDF → images on macOS:**  
> `sips -s format jpeg input.pdf --out reports/2024/`  
> or use [ImageMagick](https://imagemagick.org): `magick convert -density 200 report.pdf reports/2024/page_%02d.jpeg`

---

## Running the extraction pipeline

```bash
python3 main.py
```

The pipeline will:

1. **Discover** all `reports/<year>/` folders.
2. For each image — **encode** it, **send** it to Qwen2.5-VL via Ollama, and **parse** the JSON response.
3. **Write** `outputs/<year>/results.json` with every extracted test.

Example output:

```
2026-03-07 10:12:01  INFO      Starting health report pipeline
2026-03-07 10:12:01  INFO      Found 3 year(s): 2022, 2023, 2024
2026-03-07 10:12:01  INFO      Found 7 image(s) in reports/2024
2026-03-07 10:12:09  INFO      Extracted 42 test(s) from page_01.jpeg
...
2026-03-07 10:14:33  INFO      Pipeline complete — 3 year(s), 21 page(s), 310 test(s) extracted
```

---

## Output format

Each `outputs/<year>/results.json` looks like this:

```json
{
  "year": "2024",
  "total_pages": 7,
  "total_tests": 50,
  "pages": [
    {
      "source_file": "page_01.jpeg",
      "report_date": "15-Apr-2024",
      "lab_name": "City Diagnostics",
      "patient_name": "Jane Smith",
      "specimen_type": "Blood",
      "tests": [
        {
          "section": "Complete Blood Count",
          "subsection": "Red Cell Indices",
          "name": "Haemoglobin",
          "value": "13.2",
          "unit": "g/dL",
          "reference_range": "12.0 – 16.0",
          "status": ""
        }
      ]
    }
  ]
}
```

---

## Dashboard

The dashboard is a **React + Vite** frontend that talks to a **Flask** API backend.

### 1. Start the Flask API (port 5050)

Make sure the virtual environment is active before running — Flask is installed inside it, not system-wide.

```bash
# Activate the venv (if not already active)
source .venv/bin/activate       # Windows: .venv\Scripts\activate

# Verify you're using the venv Python (should show .venv/bin/python3)
which python3

python3 dashboard/app.py
```

> **Tip:** if you see `ModuleNotFoundError: No module named 'flask'`, your venv is not active. Run `source .venv/bin/activate` first.

### 2. Start the React dev server (port 3000)

```bash
cd dashboard/frontend
npm install          # first time only
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> The Vite dev server automatically proxies all `/api/*` requests to Flask on port 5050 — no CORS configuration needed.

### Production build and deployment

**Build the React app:**

```bash
cd dashboard/frontend
npm run build
```

This creates `dashboard/frontend/dist/`. To run the full app in production:

**Option A — Server (no Docker):** Set `FLASK_ENV=production`, then run with Gunicorn from the project root:

```bash
pip install gunicorn
export FLASK_ENV=production
gunicorn -w 4 -b 0.0.0.0:5050 --timeout 120 dashboard.app:app
```

Flask will serve the built React app from `dist/` and the `/api` routes. Use a reverse proxy (nginx, Caddy) and process manager (systemd) for a real server.

**Option B — Docker:**

```bash
docker compose up -d --build
```

Open http://localhost:5050. Data lives in `./outputs` and `./reports`. For AI analysis, set `OLLAMA_BASE_URL` in `.env` (e.g. `http://host.docker.internal:11434` if Ollama runs on the host, or `http://ollama:11434` if you run `docker compose --profile ollama up`).

| Tab | What you see |
|---|---|
| **Overview** | Total tests, section breakdown, status distribution (Normal / High / Low) — click a stat card to jump to filtered tests |
| **Trends** | Priority panels for key health groups (Blood, Lipids, Liver, Kidney, Thyroid, Diabetes, Vitamins). Search bar + group filter for everything else. Click any metric for a full trend chart with reference bands. |
| **All Tests** | Year tabs, status pills, section pills, sortable table with colour-coded status badges |
| **AI Analysis** | LLM-generated interpretation of your results — flagged values and multi-year trends, cached locally |

---

## AI Analysis

Two modes, both running entirely through Ollama on your machine:

### Anomaly & flagged values
Sends all extracted results across all years to the text LLM and asks it to:
- Explain every value marked High / Low in plain language
- Highlight borderline results worth watching
- Give an overall health impression
- Suggest follow-ups to discuss with your doctor

### Year-over-year trends
Builds a compact timeline of every numeric test that appears in 2+ years, then asks the LLM to:
- Describe the direction for each test (improving / degrading / stable / fluctuating)
- Identify correlated markers (e.g. both lipid values rising together)
- Flag what to monitor going forward

**From the dashboard:** open the **AI Analysis** tab and click "Run Analysis".  
**From the terminal:**

```bash
python3 analyse.py              # both modes
python3 analyse.py --anomaly    # flagged values only
python3 analyse.py --trends     # trends only
```

Results are saved to `outputs/analysis/anomaly_analysis.md` and `outputs/analysis/trend_analysis.md` (git-ignored). The dashboard caches and reuses them — click ↺ Re-run to force a fresh response.

> The analysis model defaults to `llama3.2`. Set `ANALYSIS_MODEL` in `.env` to use any other Ollama text model (`mistral`, `gemma3`, `qwen2.5`, etc.). A larger model gives richer explanations.

---

## Configuration

All settings are in `.env` (copy from `.env.example`):

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_MODEL` | `qwen2.5vl:7b` | Vision model for extraction |
| `REQUEST_TIMEOUT` | `120` | Seconds before an extraction request times out |
| `ANALYSIS_MODEL` | `llama3.2` | Text model for health analysis |
| `ANALYSIS_TIMEOUT` | `180` | Seconds before an analysis request times out |
| `PORT` | `5050` | Port for the dashboard (when run directly or in Docker) |
| `FLASK_ENV` | — | Set to `production` so Flask serves the built React app from `frontend/dist` |

Any Ollama-compatible vision model works for extraction. `llava:13b` or `qwen2.5vl:32b` will give better accuracy at the cost of speed and RAM.  
Any Ollama text model works for analysis. `mistral`, `gemma3`, `qwen2.5`, or `llama3.3:70b` will give richer, more nuanced explanations.

---

## Debugging

If the model returns something that cannot be parsed as JSON, the raw text is saved to `outputs/<year>/debug/<filename>_raw.txt`. Check there first.

---

## Project structure

```
health-monitor/
├── config.py               # Central config — paths, model, timeouts
├── extractor/
│   ├── ollama_client.py    # Ollama HTTP client, retry logic, JSON parsing
│   ├── image_processor.py  # Image loading, resize, base64 encoding
│   └── prompt.py           # Extraction prompt sent to the vision model
├── pipeline/
│   └── scan_folder.py      # Year discovery, orchestration, result saving
├── analysis/
│   ├── ollama_analyst.py   # Text LLM client for health analysis
│   ├── report_builder.py   # Builds LLM context from results JSON
│   └── prompt.py           # Analysis prompt templates
├── dashboard/
│   ├── app.py              # Flask API (data + analysis endpoints) — port 5050
│   ├── templates/
│   │   └── index.html      # Legacy single-page dashboard (kept as reference)
│   └── frontend/           # React + Vite + TypeScript dashboard — port 3000
│       ├── package.json
│       ├── vite.config.ts  # proxies /api/* → Flask:5050
│       └── src/
│           ├── App.tsx
│           ├── types.ts
│           ├── globals.css
│           ├── hooks/useHealthData.ts
│           ├── utils/{classify,metricGroups}.ts
│           ├── components/{Sidebar,YearTabs,StatusBadge}.tsx
│           └── views/{Overview,AllTests,AIAnalysis,Trends/}.tsx
├── reports/                # ← drop your images here (git-ignored)
├── outputs/                # ← extracted JSON and analysis results land here (git-ignored)
├── main.py                 # Extraction pipeline entry point
├── analyse.py              # Standalone analysis entry point
├── requirements.txt
├── .env.example            # Config template
└── .gitignore
```

---

## Privacy

- `reports/` and `outputs/` are in `.gitignore` — they are **never committed**.
- The vision model runs 100% locally via Ollama. No report image or extracted data is sent to any external server.
- You own your data entirely.

---

## Contributing

Pull requests are welcome. Some ideas for future work:

- [x] LLM-powered analysis / anomaly detection (local, via Ollama)
- [ ] PDF → image conversion built in (via `pymupdf` or `pdf2image`)
- [ ] SQLite storage layer for richer querying
- [ ] Multi-patient support
- [ ] Export to CSV / spreadsheet

---

## License

MIT
