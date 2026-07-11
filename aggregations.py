"""
aggregations.py — All KPI and chart data computations.
Port of the original TypeScript aggregations.ts logic.
"""

from datetime import datetime


AGENCY_COLORS = [
    "#10b981", "#34d399", "#6ee7b7", "#059669", "#047857",
    "#0d9488", "#14b8a6", "#2dd4bf", "#f59e0b", "#ef4444",
    "#8b5cf6", "#ec4899", "#3b82f6", "#f97316",
]


def format_display_date(iso):
    if not iso:
        return ""
    try:
        d = datetime.strptime(iso, "%Y-%m-%d")
        return d.strftime("%d %b")
    except Exception:
        return iso


# ─── Filter helpers ────────────────────────────────────────────────────────────

def filter_shift_rows(rows, filters):
    result = []
    date_from = filters.get("dateFrom", "")
    date_to = filters.get("dateTo", "")
    agencies = filters.get("agencies", [])
    shifts = filters.get("shifts", [])

    for r in rows:
        if date_from and r["date"] < date_from:
            continue
        if date_to and r["date"] > date_to:
            continue
        if agencies and r["agency"] not in agencies:
            continue
        if shifts and not any(s in r["shift"] for s in shifts):
            continue
        result.append(r)
    return result


def filter_loss_events(events, filters):
    result = []
    date_from = filters.get("dateFrom", "")
    date_to = filters.get("dateTo", "")
    agencies = filters.get("agencies", [])

    for e in events:
        if date_from and e["date"] < date_from:
            continue
        if date_to and e["date"] > date_to:
            continue
        if agencies and e["agency"] not in agencies:
            continue
        result.append(e)
    return result


# ─── KPI aggregations ──────────────────────────────────────────────────────────

def compute_kpis(shift_rows, loss_events, agency_pivot):
    total_plan = sum(r["plan"] for r in shift_rows)
    total_actual = sum(r["actual"] for r in shift_rows)
    achievement_pct = round((total_actual / total_plan) * 100) if total_plan > 0 else 0
    total_loss_minutes = sum(e["timeMinutes"] for e in loss_events)
    total_loss_events = len(loss_events)

    sorted_agencies = sorted(agency_pivot, key=lambda a: -a["minutes"])
    top_agency = sorted_agencies[0]["label"] if sorted_agencies else "N/A"
    total_agency_mins = sum(a["minutes"] for a in sorted_agencies)
    top_agency_share = (
        round((sorted_agencies[0]["minutes"] / total_agency_mins) * 100)
        if total_agency_mins > 0 and sorted_agencies else 0
    )

    # Per-date sparklines
    by_date = {}
    for r in shift_rows:
        d = r["date"]
        if d not in by_date:
            by_date[d] = {"plan": 0, "actual": 0, "loss": 0}
        by_date[d]["plan"] += r["plan"]
        by_date[d]["actual"] += r["actual"]
        by_date[d]["loss"] += r["lossMinutes"]

    for e in loss_events:
        d = e["date"]
        if d not in by_date:
            by_date[d] = {"plan": 0, "actual": 0, "loss": 0}
        by_date[d]["loss"] = max(by_date[d]["loss"], e["timeMinutes"])

    sorted_dates = sorted(by_date.keys())
    plan_sparkline = [{"date": d, "value": by_date[d]["plan"]} for d in sorted_dates]
    actual_sparkline = [{"date": d, "value": by_date[d]["actual"]} for d in sorted_dates]
    loss_sparkline = [{"date": d, "value": by_date[d]["loss"]} for d in sorted_dates]

    return {
        "totalPlan": int(total_plan),
        "totalActual": int(total_actual),
        "achievementPct": achievement_pct,
        "totalLossMinutes": int(total_loss_minutes),
        "totalLossEvents": total_loss_events,
        "topAgency": top_agency,
        "topAgencyShare": top_agency_share,
        "planSparkline": plan_sparkline,
        "actualSparkline": actual_sparkline,
        "lossSparkline": loss_sparkline,
    }


# ─── Loss by date chart ────────────────────────────────────────────────────────

def compute_date_chart(shift_rows, loss_events):
    by_date = {}
    for r in shift_rows:
        d = r["date"]
        if d not in by_date:
            by_date[d] = {"plan": 0, "actual": 0, "loss": 0}
        by_date[d]["plan"] += r["plan"]
        by_date[d]["actual"] += r["actual"]

    for e in loss_events:
        d = e["date"]
        if d not in by_date:
            by_date[d] = {"plan": 0, "actual": 0, "loss": 0}
        by_date[d]["loss"] += e["timeMinutes"]

    return [
        {
            "date": d,
            "displayDate": format_display_date(d),
            "lossMinutes": v["loss"],
            "plan": v["plan"],
            "actual": v["actual"],
        }
        for d, v in sorted(by_date.items())
    ]


# ─── Agency donut data ─────────────────────────────────────────────────────────

def compute_agency_donut(agency_pivot):
    total = sum(a["minutes"] for a in agency_pivot)
    return [
        {
            "name": a["label"],
            "value": a["minutes"],
            "percentage": round((a["minutes"] / total) * 100) if total > 0 else 0,
            "color": AGENCY_COLORS[i % len(AGENCY_COLORS)],
        }
        for i, a in enumerate(agency_pivot)
    ]


# ─── Shift efficiency gauge ────────────────────────────────────────────────────

def compute_gauge(shift_rows, loss_events):
    total_plan = sum(r["plan"] for r in shift_rows)
    total_actual = sum(r["actual"] for r in shift_rows)
    efficiency = round((total_actual / total_plan) * 100) if total_plan > 0 else 0
    total_loss_minutes = sum(e["timeMinutes"] for e in loss_events)
    total_shift_minutes = len(shift_rows) * 60
    on_target_minutes = max(0, total_shift_minutes - total_loss_minutes)

    return {
        "efficiency": efficiency,
        "onTargetMinutes": int(on_target_minutes),
        "lossMinutes": int(total_loss_minutes),
        "totalPlan": int(total_plan),
        "totalActual": int(total_actual),
    }


# ─── Top reasons ───────────────────────────────────────────────────────────────

def compute_top_reasons(reason_pivot, limit=15):
    # Filter out grand total / aggregate rows
    exclude = {"grand total", "total"}
    filtered = [r for r in reason_pivot if r["label"].lower().strip() not in exclude]
    sorted_reasons = sorted(filtered, key=lambda r: -r["minutes"])[:limit]
    max_mins = sorted_reasons[0]["minutes"] if sorted_reasons else 1
    return [
        {
            "label": r["label"],
            "minutes": r["minutes"],
            "percentage": round((r["minutes"] / max_mins) * 100),
        }
        for r in sorted_reasons
    ]


# ─── Shift comparison ──────────────────────────────────────────────────────────

def compute_shift_compare(shift_rows):
    by_shift = {}
    for r in shift_rows:
        key = r["shift"].strip() or "Unknown"
        if key not in by_shift:
            by_shift[key] = {"plan": 0, "actual": 0, "loss": 0}
        by_shift[key]["plan"] += r["plan"]
        by_shift[key]["actual"] += r["actual"]
        by_shift[key]["loss"] += r["lossMinutes"]

    return [
        {
            "shift": shift,
            "plan": int(v["plan"]),
            "actual": int(v["actual"]),
            "lossMinutes": int(v["loss"]),
            "efficiency": round((v["actual"] / v["plan"]) * 100) if v["plan"] > 0 else 0,
        }
        for shift, v in by_shift.items()
    ]


# ─── Hourly heatmap ────────────────────────────────────────────────────────────

def compute_heatmap(shift_rows):
    import re as _re
    cells = []
    for r in shift_rows:
        if not r["lossMinutes"]:
            continue
        m = _re.search(r'(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?', r["timeSlot"], _re.IGNORECASE)
        if not m:
            continue
        hour = int(m.group(1))
        ampm = (m.group(3) or "").upper()
        if ampm == "PM" and hour < 12:
            hour += 12
        if ampm == "AM" and hour == 12:
            hour = 0
        cells.append({
            "hour": hour,
            "date": r["date"],
            "displayDate": format_display_date(r["date"]),
            "lossMinutes": r["lossMinutes"],
        })
    return cells


# ─── Date range ────────────────────────────────────────────────────────────────

def get_date_range(shift_rows, loss_events):
    dates = sorted(
        [r["date"] for r in shift_rows if r["date"]] +
        [e["date"] for e in loss_events if e["date"]]
    )
    if not dates:
        return {"min": "", "max": ""}
    return {"min": dates[0], "max": dates[-1]}


def get_unique_agencies(loss_events, shift_rows):
    s = set()
    for e in loss_events:
        if e["agency"] and e["agency"] != "Unclassified":
            s.add(e["agency"])
    for r in shift_rows:
        if r["agency"] and r["agency"] != "Unclassified":
            s.add(r["agency"])
    return sorted(s)


def get_unique_shifts(shift_rows):
    s = set()
    for r in shift_rows:
        if r["shift"] and r["shift"].strip():
            s.add(r["shift"].strip())
    return sorted(s)


# ─── Compute all analytics from a parsed workbook ─────────────────────────────

def compute_all(workbook, filters=None):
    if filters is None:
        filters = {"dateFrom": "", "dateTo": "", "agencies": [], "shifts": []}

    shift_rows = workbook["shiftRows"]
    loss_events = workbook["lossEvents"]
    agency_pivot = workbook["agencyPivot"]
    reason_pivot = workbook["reasonPivot"]

    filtered_shifts = filter_shift_rows(shift_rows, filters)
    filtered_losses = filter_loss_events(loss_events, filters)

    date_range = get_date_range(shift_rows, loss_events)
    unique_agencies = get_unique_agencies(loss_events, shift_rows)
    unique_shifts = get_unique_shifts(shift_rows)

    kpis = compute_kpis(filtered_shifts, filtered_losses, agency_pivot)
    date_chart = compute_date_chart(filtered_shifts, filtered_losses)
    gauge_data = compute_gauge(filtered_shifts, filtered_losses)
    agency_donut = compute_agency_donut(agency_pivot)
    top_reasons = compute_top_reasons(reason_pivot)
    shift_compare = compute_shift_compare(filtered_shifts)
    heatmap_cells = compute_heatmap(filtered_shifts)

    return {
        "meta": {
            "fileName": workbook["fileName"],
            "shiftRowCount": len(shift_rows),
            "lossEventCount": len(loss_events),
            "dateRange": date_range,
            "uniqueAgencies": unique_agencies,
            "uniqueShifts": unique_shifts,
            "warnings": workbook["warnings"],
        },
        "kpis": kpis,
        "dateChart": date_chart,
        "gaugeData": gauge_data,
        "agencyDonut": agency_donut,
        "topReasons": top_reasons,
        "shiftCompare": shift_compare,
        "heatmapCells": heatmap_cells,
        "lossEvents": filtered_losses,
    }
