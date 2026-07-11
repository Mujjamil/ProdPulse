<div align="center">

# 📊 ProdPulse — Shift Loss Analytics Dashboard

**Upload any hourly production monitoring Excel workbook and instantly get a full executive analytics dashboard — powered by a local Python server.**

![Python](https://img.shields.io/badge/Python-3.9+-3776AB?style=flat-square&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.0-000000?style=flat-square&logo=flask&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Vanilla-1572B6?style=flat-square&logo=css3&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4.4-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

</div>

---

## 🖼️ Dashboard Preview

> Upload your production Excel workbook and the full dashboard populates in seconds.

The dashboard includes KPI cards, loss trend charts, shift efficiency gauge, top reasons, agency breakdown, event log table, and an hourly heatmap — all in one view.

---

## ✨ Features

### 📁 Smart Excel Parsing
- **Drag-and-drop** or click-to-browse file upload — parsed by the Python backend
- Auto-detects **4 sheet types** by header signature (not hardcoded sheet names):
  - **Daily shift sheets** — date-named tabs like `02.06.2026`; supports 8-col and 9-col merged-time variants
  - **Cumm Losses** — master loss event log
  - **Reason pivot** — pre-aggregated reason totals
  - **Agency pivot** — pre-aggregated agency totals
- Handles **mixed time formats**: Excel time serials (`0.677`), strings like `"3:15:00 PM"`, range strings `"06:45AM-07:45AM"`
- Graceful **fallbacks**: missing sheets are synthesised automatically; unrecognised sheets show a warning without breaking the dashboard

### 📊 Dashboard — 4 Rows of Analytics

**Row 1 — KPI Cards**
| Card | Shows |
|------|-------|
| Total Planned Units | Achievement %, per-day sparkline, trend badge |
| Actual Output | Plan achievement %, sparkline |
| Total Loss Minutes | Event count, loss trend sparkline |
| Top Loss Agency | Name + % share of total downtime |

**Row 2 — Main Charts**
- **Loss Minutes by Date** — bar + area combo chart; toggle to **Plan vs Actual** mode
- **Shift Efficiency Gauge** — semi-circle gauge with `actual/plan` %, colour-coded Excellent / Good / Needs Attention
- **Top Loss Reasons** — scrollable ranked list with animated horizontal bars

**Row 3 — Detail**
- **Loss Event Log** — searchable, sortable, paginated table with coloured agency pills
- **Loss by Agency** — donut chart with percentage legend

**Row 4 — Deep Cuts**
- **Shift Performance Comparison** — grouped bar chart (Plan vs Actual per shift)
- **Hourly Loss Heatmap** — loss intensity grid (hour-of-day × date)

### 🔍 Filters & Interactivity
- **Date range** picker — affects all charts, KPIs, and the table
- **Agency multi-select** pill toggles
- **Shift filter** (A Shift / B Shift / A & B)
- **Reset filters** button
- **Export filtered data as CSV** (shows live event count)
- **Dark / Light mode** toggle (persisted across sessions)
- **Re-upload** button to swap workbook without refreshing the page

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Python 3 + Flask 3 | HTTP server, file upload handling, session management |
| **Excel parsing** | openpyxl 3 | Server-side `.xlsx` / `.xlsm` parsing |
| **Analytics** | Pure Python | KPI computation, aggregations, pivot fallbacks |
| **Frontend** | Vanilla HTML5 + CSS3 | Zero-build, no framework, no bundler |
| **Charts** | Chart.js 4 (CDN) | Bar, line, area, doughnut/donut, sparklines |
| **Heatmap** | DOM / CSS grid | Custom rendered hour × date grid |
| **Font** | Inter (Google Fonts) | Modern, clean typography |

> **No Node.js. No npm. No build step.** Just Python + a browser.

---

## 🚀 Getting Started

### Prerequisites

| | Mac | Windows |
|---|---|---|
| **Python** | 3.9 or higher | 3.9 or higher |
| **pip** | Included with Python | Included with Python |

**Check your Python version:**
```bash
python3 --version   # Mac / Linux
python --version    # Windows
```

If Python is not installed:
- **Mac**: `brew install python` or download from [python.org](https://www.python.org/downloads/)
- **Windows**: Download from [python.org](https://www.python.org/downloads/) and check **"Add Python to PATH"** during install

---

### 🍎 Mac — Setup & Run

```bash
# 1. Go into the project folder
cd /path/to/ProdPulse

# 2. Create a Python virtual environment
python3 -m venv venv

# 3. Activate the virtual environment
source venv/bin/activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Start the Flask server
python3 app.py
```

Open your browser and go to **http://127.0.0.1:5005**

**To stop the server:** press `Ctrl + C` in the terminal.

**Next time** (virtual environment already exists):
```bash
cd /path/to/ProdPulse
source venv/bin/activate
python3 app.py
```

---

### 🪟 Windows — Setup & Run

Open **Command Prompt** or **PowerShell** and run:

```cmd
:: 1. Go into the project folder
cd C:\path\to\ProdPulse

:: 2. Create a Python virtual environment
python -m venv venv

:: 3. Activate the virtual environment
venv\Scripts\activate

:: 4. Install dependencies
pip install -r requirements.txt

:: 5. Start the Flask server
python app.py
```

Open your browser and go to **http://127.0.0.1:5005**

**To stop the server:** press `Ctrl + C` in the terminal.

**Next time** (virtual environment already exists):
```cmd
cd C:\path\to\ProdPulse
venv\Scripts\activate
python app.py
```

> **PowerShell note:** If you get a "running scripts is disabled" error on `venv\Scripts\activate`, run:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```
> Then re-run the activate command.

---

## 📂 Project Structure

```
ProdPulse/
│
├── app.py                  ← Flask server — routes: GET /, POST /upload, POST /filter, POST /clear
├── parser.py               ← Excel workbook parser using openpyxl
├── aggregations.py         ← KPI + chart data computations (filters, pivots, heatmap, etc.)
├── requirements.txt        ← Python dependencies (flask, openpyxl)
│
├── venv/                   ← Python virtual environment (created by you, not committed to git)
│
├── templates/
│   └── index.html          ← Single-page dashboard HTML (Jinja2 template)
│
└── static/
    ├── css/
    │   └── style.css       ← Full vanilla CSS design system (dark mode, layout, components)
    └── js/
        ├── charts.js       ← Chart.js renderers for all 7 chart types
        └── app.js          ← App logic: upload, drag-drop, filters, table, pagination, CSV export
```

---

## 🔄 How It Works — End to End

```
┌────────────────────────────────────────────────────────────────────┐
│  User drags/drops Excel file onto the browser                      │
└────────────────────────┬───────────────────────────────────────────┘
                         │  FormData (multipart/form-data)
                         ▼
┌────────────────────────────────────────────────────────────────────┐
│  Flask — POST /upload                                              │
│   └─ parser.py: reads .xlsx with openpyxl                         │
│       ├─ classifies each sheet by header signature                 │
│       ├─ parses daily shift rows (plan, actual, loss, time slot)   │
│       ├─ parses cumulative loss events (date, minutes, reason)     │
│       ├─ parses agency + reason pivot tables                       │
│       └─ applies fallbacks if sheets are missing                   │
│   └─ aggregations.py: computes all analytics                      │
│       ├─ 4 KPI values + sparklines                                 │
│       ├─ Date chart data (loss minutes / plan vs actual)           │
│       ├─ Shift efficiency gauge                                    │
│       ├─ Agency donut slices                                       │
│       ├─ Top 15 loss reasons                                       │
│       ├─ Shift comparison (A / B shift)                            │
│       └─ Hourly heatmap cells (hour × date × loss minutes)        │
└────────────────────────┬───────────────────────────────────────────┘
                         │  JSON response
                         ▼
┌────────────────────────────────────────────────────────────────────┐
│  Browser — app.js + charts.js                                     │
│   ├─ Renders 4 KPI cards with sparklines                           │
│   ├─ Draws all Chart.js charts                                     │
│   ├─ Builds DOM heatmap grid                                       │
│   ├─ Populates loss event table (search + sort + paginate)         │
│   └─ Wires up filter bar (date, agency, shift)                    │
│                                                                    │
│  On filter change → POST /filter → re-render only changed parts   │
└────────────────────────────────────────────────────────────────────┘
```

---

## 📋 Supported Excel Workbook Format

ProdPulse is designed for **hourly production monitoring workbooks** structured as follows:

| Sheet | Auto-detected when… | What it provides |
|-------|----------------------|-----------------|
| Daily shift sheet | Row 0–3 contains `HOURLY PRODUCTION MONITORING` and `SL NO` | Per-slot plan / actual / loss rows |
| `Cumm Losses` | Headers include `Sl.No`, `Time in Min`, `Reason`, `Agency` | Master loss event log |
| Reason pivot | Headers include `Row Labels`, `Sum of Time in Min` | Pre-aggregated reason totals |
| Agency pivot | Headers include `Agency`, `Cumm breakdown time in Min` | Pre-aggregated agency & reason totals |

**Edge cases handled automatically:**
- Empty `Reason` or `Agency` cells → shown as `Unclassified`
- Mixed Excel time serials and string times in the same column
- Missing `Cumm Losses` sheet → synthesised from daily sheets
- Missing pivot sheets → computed live from loss events
- Unrecognised sheets → warning banner shown; rest of dashboard renders normally

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push and open a Pull Request

---

## 📄 License

MIT — free to use, modify, and distribute.
