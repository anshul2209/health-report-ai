# Health Report AI — Local, Private Lab Report Dashboard

Turn scanned paper health reports into a searchable, trend-aware personal health database — **entirely on your own machine. No data leaves your computer.**

```
Scanned PDF / image
        ↓
  PDF → Image          (per-page JPEG/PNG)
        ↓
Qwen2.5-VL (Ollama)   (local vision LLM — no internet required)
        ↓
Structured JSON        (every test: name · value · unit · range · status)
        ↓
  outputs/<profile>/<year>/results.json   ←  your private database
        ↓
  React + Flask dashboard   (trends, search, status badges, AI analysis)
        ↓
  Add Reports tab: upload images → year detected from report → process → refresh
```

---

## Why this exists

Lab reports are printed on paper, scanned to PDF, or handed over as images. Over time that becomes dozens of files and hundreds of test results, with no easy way to ask: *“Has my haemoglobin been trending down for three years?”*

This tool fixes that. It is **local-first**:

- The vision model runs through [Ollama](https://ollama.com) on your machine — no API keys, no cloud.
- Reports and extracted data stay on your machine.
- Open source so you can audit every byte.

---

## Requirements

| Requirement | Notes |
|-------------|--------|
| Python 3.11+ | |
| Node 18+ | For the dashboard frontend (React + Vite) |
| [Ollama](https://ollama.com) | Running at `http://localhost:11434` |
| `qwen2.5vl:7b` model | `ollama pull qwen2.5vl:7b` for extraction |
| ~6 GB RAM / VRAM | For the 7B vision model |

On Apple Silicon the vision model runs on the Neural Engine and is fast; on CPU-only machines it’s slower but still works.

---

## Quick start

```bash
# 1. Clone
git clone https://github.com/anshul2209/health-report-ai.git
cd health-report-ai

# 2. Pull the vision model (one-time, ~4 GB)
ollama pull qwen2.5vl:7b

# 3. Python backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # optional: override defaults

# 4. Dashboard (two terminals)
# Terminal A — Flask API (port 5050)
python3 dashboard/app.py

# Terminal B — React dev server (port 3000)
cd dashboard/frontend && npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The Vite dev server proxies `/api/*` to Flask on port 5050.

---

## Preparing your reports

The pipeline uses **images** (`.png`, `.jpg`, `.jpeg`). Convert PDFs to one image per page if needed.

**Option 1 — Drop files in the dashboard**  
Use the **Add Reports** tab: drag-and-drop or select images. The app **detects the report year from each image** (via the vision model), saves them under `reports/<profile>/<year>/`, and shows an **Uploaded reports** list where you can **preview (click to zoom)** and **delete** files. Use **Process reports & refresh dashboard** to run extraction for the current profile and refresh the dashboard.

**Option 2 — Place files manually**  
Put images in `reports/<profile>/<year>/` (e.g. `reports/default/2024/`):

```
reports/
├── default/
│   ├── 2022/
│   │   ├── page_01.jpeg
│   │   └── page_02.jpeg
│   └── 2024/
│       └── full_report.jpeg
```

**PDF → images (macOS):**  
`sips -s format jpeg input.pdf --out reports/default/2024/`  
Or [ImageMagick](https://imagemagick.org):  
`magick convert -density 200 report.pdf reports/default/2024/page_%02d.jpeg`

---

## Running the extraction pipeline

```bash
# All profiles (default: "default")
python3 main.py

# Specific profile
PROFILE=divya python3 main.py
```

The pipeline:

1. Finds all `reports/<profile>/<year>/` folders for the selected profile.
2. For each image: encodes it, sends it to Qwen2.5-VL via Ollama, parses the JSON.
3. Writes `outputs/<profile>/<year>/results.json` with every extracted test.

Example log:

```
INFO  Starting health report pipeline
INFO  Found 3 year(s): 2022, 2023, 2024
INFO  Found 7 image(s) in reports/default/2024
INFO  Extracted 42 test(s) from page_01.jpeg
...
INFO  Pipeline complete — 3 year(s), 21 page(s), 310 test(s) extracted
```

---

## Output format

Each `outputs/<profile>/<year>/results.json` looks like:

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

The dashboard is a **React + Vite** frontend and **Flask** API. The home screen uses **large tabs** (Overview, Add Reports, Trends, All Tests, **AI Analysis**). **AI Analysis** is highlighted as the featured tab. There is no left sidebar — navigation and the **Profile** dropdown live in the top header.

![Dashboard Overview](docs/screenshots/overview.png)  
*Overview tab: health area scores, priority items to discuss with your doctor, and plain-language explanations. (Screenshot shows sample data.)*

### Start (development)

1. **Flask API (port 5050)** — from project root with venv active:
   ```bash
   source .venv/bin/activate
   python3 dashboard/app.py
   ```

2. **React dev server (port 3000)**:
   ```bash
   cd dashboard/frontend
   npm install   # first time only
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). If you see `ModuleNotFoundError: No module named 'flask'`, activate the venv first.

### Profiles

Data is organised by **profile**: each profile has its own `reports/<profile>/<year>/` and `outputs/<profile>/<year>/`. Use the **Profile** dropdown in the top-right of the dashboard to switch (e.g. different people or datasets). **+ New profile…** creates one; the selected profile is stored in the browser. No PIN or login. CLI: `PROFILE=name python3 main.py` or `python3 analyse.py --profile name`.

### Tabs

| Tab | What you see |
|-----|----------------|
| **Overview** | Summary stats, section breakdown, status distribution (Normal / High / Low). Click a stat to jump to filtered tests. |
| **Add Reports** | Upload report images (drag-and-drop or pick). **Year is detected from each report**; files go to `reports/<profile>/<year>/`. **Uploaded reports** list: click an image to **zoom in a modal**, or **delete**. **Process reports & refresh dashboard** runs extraction for the current profile. |
| **Trends** | Panels for key groups (Blood, Lipids, Liver, Kidney, Thyroid, Diabetes, Vitamins). Search and filters. Click a metric for a trend chart with reference bands. |
| **All Tests** | Year tabs, status and section filters, sortable table with status badges. |
| **AI Analysis** | *(Highlighted on the home screen.)* LLM interpretation of your results (flagged values and multi-year trends), cached locally. Follow-up Q&A in chat. |

### Production build and deployment

**Build the React app:**

```bash
cd dashboard/frontend
npm run build
```

**Option A — Server (no Docker):**

```bash
pip install gunicorn
export FLASK_ENV=production
gunicorn -w 4 -b 0.0.0.0:5050 --timeout 120 dashboard.app:app
```

Flask serves the built app from `dashboard/frontend/dist/` and the API. Use a reverse proxy (nginx, Caddy) and process manager (systemd) as needed.

**Option B — Docker:**

```bash
docker compose up -d --build
```

Open http://localhost:5050. Data is in `./outputs` and `./reports` (per profile). For AI analysis, set `OLLAMA_BASE_URL` in `.env` (e.g. `http://host.docker.internal:11434` if Ollama runs on the host, or `http://ollama:11434` with `docker compose --profile ollama up`).

---

## AI Analysis

Runs entirely through Ollama on your machine.

### Anomaly & flagged values

Sends extracted results across all years to the text LLM to:

- Explain each High/Low value in plain language
- Note borderline results
- Give an overall impression and follow-up ideas

### Year-over-year trends

Builds a timeline of numeric tests that appear in 2+ years, then asks the LLM to:

- Describe direction (improving / degrading / stable / fluctuating)
- Spot correlations (e.g. lipids moving together)
- Suggest what to monitor

**From the dashboard:** open **AI Analysis** and run the analysis (and re-run when you want a refresh).  
**From the terminal:**

```bash
python3 analyse.py              # both modes
python3 analyse.py --anomaly   # flagged values only
python3 analyse.py --trends     # trends only
```

Results are saved under `outputs/<profile>/analysis/` (git-ignored). The dashboard caches and reuses them.

The analysis model defaults to `llama3.2`. Set `ANALYSIS_MODEL` in `.env` to use another Ollama text model (`mistral`, `gemma3`, `qwen2.5`, etc.).

---

## Configuration

Copy `.env.example` to `.env` and adjust as needed:

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_MODEL` | `qwen2.5vl:7b` | Vision model for extraction |
| `REQUEST_TIMEOUT` | `120` | Timeout (seconds) for extraction requests |
| `ANALYSIS_MODEL` | `llama3.2` | Text model for health analysis |
| `ANALYSIS_TIMEOUT` | `180` | Timeout (seconds) for analysis requests |
| `PORT` | `5050` | Dashboard port (direct run or Docker) |
| `FLASK_ENV` | — | Set to `production` so Flask serves the built React app from `frontend/dist` |

For extraction you can use any Ollama-compatible vision model; for analysis, any text model. Larger models give better accuracy and richer text at the cost of speed and RAM.

---

## Debugging

If the vision model returns something that can’t be parsed as JSON, the raw response is saved under `outputs/<profile>/<year>/debug/<filename>_raw.txt`.

---

## Project structure

```
health-report-ai/
├── config.py                 # Paths, models, timeouts
├── extractor/
│   ├── ollama_client.py      # Ollama HTTP client, retries, JSON parsing
│   ├── image_processor.py    # Image load, resize, base64
│   └── prompt.py             # Extraction prompt for the vision model
├── pipeline/
│   └── scan_folder.py        # Year discovery, orchestration, saving results
├── analysis/
│   ├── ollama_analyst.py     # Text LLM client for analysis
│   ├── report_builder.py     # Builds LLM context from results JSON
│   └── prompt.py             # Analysis prompt templates
├── dashboard/
│   ├── app.py                # Flask API (data, ingest, analysis) — port 5050
│   ├── templates/
│   │   └── index.html        # Fallback when React build not present
│   └── frontend/             # React + Vite + TypeScript
│       ├── package.json
│       ├── vite.config.ts    # proxies /api/* → Flask:5050
│       └── src/
│           ├── App.tsx
│           ├── main.tsx
│           ├── types.ts
│           ├── globals.css
│           ├── hooks/useHealthData.ts
│           ├── components/   # HomeTabs, Logo, YearTabs, StatusBadge, AnalysisChat
│           ├── utils/        # classify, metricGroups, dateSort, healthScore, etc.
│           └── views/        # Overview, DataIngest, Trends, AllTests, AIAnalysis
├── reports/                  # Report images per profile (git-ignored contents)
├── outputs/                  # results.json and analysis cache per profile (git-ignored contents)
├── main.py                   # Extraction pipeline entry point
├── analyse.py                # Standalone analysis entry point
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .github/workflows/ci.yml  # GitHub Actions: frontend lint/build, backend check, Docker build
├── .env.example
└── .gitignore
```

---

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on push/PR to `main`:

- **Frontend:** `npm ci`, `npm run lint`, `npm run build`
- **Backend:** `pip install -r requirements.txt`, Flask app import check
- **Docker:** build the image (no push)

---

## Privacy

- `reports/` and `outputs/` contents are git-ignored and never committed.
- The vision model runs locally via Ollama; no report or extracted data is sent elsewhere.
- You keep full control of your data.

---

## Contributing

Pull requests are welcome. Possible improvements:

- [x] LLM-powered analysis / anomaly detection (local, via Ollama)
- [x] Upload reports from the dashboard (Add Reports); year detected from report image
- [x] Browse uploaded reports: preview (zoom modal), delete
- [x] Big home tabs; AI Analysis highlighted
- [ ] PDF → image conversion in-app (e.g. pymupdf or pdf2image)
- [ ] SQLite (or similar) for richer querying
- [x] Multi-profile support
- [ ] Export to CSV / spreadsheet

---

## License

MIT
