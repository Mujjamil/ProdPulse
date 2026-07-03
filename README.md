<div align="center">

# 📊 ProdPulse — Shift Loss Analytics Dashboard

**Upload any hourly production monitoring Excel workbook and instantly get a full executive analytics dashboard. No backend, no data leaves your browser.**

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4?style=flat-square&logo=tailwindcss)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

</div>

---

## ✨ Features

### 📁 Smart Excel Parsing
- **Drag-and-drop** or click-to-browse file upload — no server required
- Auto-detects **4 sheet types** by header signature, not hardcoded sheet names:
  - **Daily shift sheets** (date-named like `02.06.2026`) — two column variants (8-col A&B shift, 9-col B-shift with merged time cells)
  - **Cumm Losses** — master loss event log
  - **Reason pivot** (Sheet14-style) — pre-aggregated reason totals
  - **Agency pivot** (Summery-style) — pre-aggregated agency totals
- Handles **mixed time formats** in the same column: Excel time serials (`0.677`), strings like `" 3:15:00 PM"`, and range strings like `"06:45AM-07:45AM"`
- Graceful **fallbacks**: if Cumm Losses is missing, synthesises events from daily sheets; if pivot sheets are miss`ing, computes aggregates live
- Friendly **warnings** shown for unrecognised sheets — never blocks the dashboard

### 📊 Dashboard — 4 Rows of Analytics

**Row 1 — KPI Cards**
| Card | Shows |
|------|-------|
| Total Planned Units | With % achievement and per-day sparkline |
| Actual Output | With plan achievement % and sparkline |
| Total Loss Minutes | Count of events, loss trend sparkline |
| Top Loss Agency | Name + share % of total downtime |

**Row 2 — Main Charts**
- **Loss Minutes by Date** — bar + area combo chart; toggle to Plan vs Actual comparison mode
- **Shift Efficiency Gauge** — radial gauge with `actual/plan` %, colour-coded Excellent / Good / Needs Attention; On-Target vs Loss legend chips
- **Top Loss Reasons** — scrollable ranked list with animated horizontal mini-bars

**Row 3 — Detail**
- **Loss Event Log** — searchable, multi-column sortable, paginated table; coloured agency pills; severity-coloured loss minutes
- **Loss by Agency** — donut/pie chart with percentage legend and mini-bar per slice

**Row 4 — Deep Cuts** *(shown when data supports it)*
- **Shift Performance Comparison** — grouped bar chart comparing plan vs actual per shift type
- **Hourly Loss Heatmap** — loss intensity grid (hour-of-day × date) with emerald intensity scale

### 🔍 Filters & Interactivity
- **Date range** picker (from / to) — affects all charts and KPIs
- **Agency multi-select** toggle pills
- **Shift filter** (A Shift / B Shift / A & B)
- **Reset filters** button
- **Export filtered data as CSV** with one click (shows live event count)
- **Dark / Light mode** toggle

### 🎨 Design
- Emerald/teal accent colour system (`#10b981`)
- White rounded cards (`rounded-2xl`) with soft shadows — reference-accurate
- Smooth micro-animations: slide-up cards, animated mini-bars, shimmer skeleton loaders
- Custom emerald scrollbar, glassmorphic top bar with backdrop blur
- **Fully responsive** — 4-column grid on desktop, single column on mobile; table becomes horizontally scrollable

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite 6 |
| Language | TypeScript 5.7 |
| Styling | TailwindCSS 3 + custom design tokens |
| Charts | Recharts 2 (bar, area, line, radial, pie) |
| Excel parsing | SheetJS (`xlsx`) — fully client-side |
| State | Zustand 5 |
| Icons | lucide-react |
| Font | Inter (Google Fonts) |

> **No backend required.** All Excel parsing and analytics run in the browser. Your data never leaves your machine.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18 or higher
- **npm** v9 or higher

### Install & Run

```bash
# 1. Clone or open the project directory
cd ProdPulse

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The app opens at **http://localhost:5173** automatically.

### Build for Production

```bash
npm run build
```

Output goes to `dist/`. Serve it with any static host (Netlify, Vercel, GitHub Pages, nginx, etc.).

```bash
# Preview the production build locally
npm run preview
```

---

## 📂 Project Structure

```
ProdPulse/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                          # React entry point
│   ├── App.tsx                           # Dashboard shell + layout
│   ├── index.css                         # Design system, dark mode, animations
│   ├── lib/
│   │   ├── excelParser.ts                # Sheet classifier + row parser
│   │   └── aggregations.ts              # KPI, chart data, filter, CSV export
│   ├── store/
│   │   └── dashboardStore.ts            # Zustand global store
│   └── components/
│       ├── UploadZone.tsx               # Drag-drop upload + error banner
│       ├── KpiCard.tsx                  # KPI card with sparkline
│       ├── FilterBar.tsx                # Date / agency / shift filters
│       ├── LossTable.tsx                # Paginated event log table
│       └── charts/
│           ├── LossByDateChart.tsx      # Bar+area combo chart
│           ├── ShiftGaugeChart.tsx      # Radial efficiency gauge
│           ├── TopReasonsPanel.tsx      # Ranked reasons list
│           ├── AgencyDonutChart.tsx     # Donut + legend
│           ├── ShiftCompareChart.tsx    # Shift comparison bars
│           └── HourlyHeatmap.tsx        # Hour × date heatmap
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 📋 Supported Excel Workbook Format

ProdPulse is designed for **hourly production monitoring workbooks** with this structure:

| Sheet | Detection Criteria | What it Provides |
|-------|--------------------|-----------------|
| Daily sheets (any date name) | Row 0 has "HOURLY PRODUCTION MONITORING SHEET"; headers include SL NO, TIME SLOT, PLAN, ACTUAL | Per-slot plan/actual/loss rows |
| `Cumm Losses` | Headers: Sl.No, Date, Time in Min, Reason, Agency | Master loss event log (primary source) |
| `Sheet14` | Headers: Row Labels, Sum of Time in Min | Reason-level pivot (fallback) |
| `Summery` | Headers: Agency, Cumm breakdown time in Min | Agency + Reason pivot (fallback) |

**Edge cases handled:**
- Empty / blank `Reason` or `Agency` cells → shown as `Unclassified`
- Excel time serial numbers mixed with string times in the same column
- Missing `Cumm Losses` sheet → aggregated from daily sheets automatically
- Sheets that don't match any pattern → warning shown, rest of dashboard renders normally
- Very large workbooks → parsed asynchronously with a skeleton loading state

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push and open a Pull Request

---

## 📄 License

MIT — free to use, modify, and distribute.
