"""
parser.py — Excel workbook parser using openpyxl.
Port of the original TypeScript excelParser.ts logic.
"""

import re
from datetime import datetime, date
from openpyxl import load_workbook
from openpyxl.utils.datetime import from_excel


# ─── Types (plain dicts) ───────────────────────────────────────────────────────

def make_shift_row(date_iso, shift, sl_no, time_slot, plan, actual, loss_minutes, reason, agency):
    return {
        "date": date_iso,
        "shift": shift,
        "slNo": sl_no,
        "timeSlot": time_slot,
        "plan": plan,
        "actual": actual,
        "lossMinutes": loss_minutes,
        "reason": reason,
        "agency": agency,
    }


def make_loss_event(sl_no, date_iso, time_minutes, reason, agency):
    return {
        "slNo": sl_no,
        "date": date_iso,
        "timeMinutes": time_minutes,
        "reason": reason,
        "agency": agency,
    }


def make_pivot_row(label, minutes):
    return {"label": label, "minutes": minutes}


# ─── Helpers ───────────────────────────────────────────────────────────────────

def normalize_str(val):
    if val is None:
        return "Unclassified"
    s = str(val).strip()
    s = re.sub(r'\s+', ' ', s)
    return s if s else "Unclassified"


def to_num(val):
    if val is None:
        return 0
    if isinstance(val, (int, float)):
        return 0 if (val != val) else float(val)  # NaN check
    try:
        return float(str(val).strip())
    except (ValueError, TypeError):
        return 0


def excel_serial_to_iso(val):
    """Convert openpyxl Excel date serial or date/datetime to ISO string."""
    if isinstance(val, (datetime, date)):
        if isinstance(val, datetime):
            return val.strftime("%Y-%m-%d")
        return val.strftime("%Y-%m-%d")
    if isinstance(val, (int, float)) and val > 40000:
        try:
            dt = from_excel(val)
            return dt.strftime("%Y-%m-%d")
        except Exception:
            pass
    return ""


def excel_time_to_string(val):
    """Convert an Excel time value (fractional float or string) to display string."""
    if val is None or val == "":
        return ""
    if isinstance(val, str):
        trimmed = val.strip()
        if not trimmed:
            return ""
        if "-" in trimmed:
            return re.sub(r'\s*-\s*', ' - ', trimmed).strip()
        return re.sub(r'\s+', ' ', trimmed)
    if isinstance(val, (int, float)):
        frac = val - int(val) if val >= 1 else val
        total_minutes = round(frac * 24 * 60)
        hours = (total_minutes // 60) % 24
        mins = total_minutes % 60
        ampm = "PM" if hours >= 12 else "AM"
        h12 = hours % 12 or 12
        return f"{h12}:{str(mins).zfill(2)} {ampm}"
    return str(val).strip()


def parse_time_slot(col1, col2, two_col):
    t1 = excel_time_to_string(col1)
    if two_col:
        t2 = excel_time_to_string(col2)
        if t1 and t2:
            return f"{t1} - {t2}"
        return t1 or t2
    return t1


def parse_date_value(raw):
    """Try to parse a date from various formats into ISO string."""
    if raw is None:
        return ""
    if isinstance(raw, (datetime, date)):
        return excel_serial_to_iso(raw)
    if isinstance(raw, (int, float)) and raw > 40000:
        return excel_serial_to_iso(raw)
    if isinstance(raw, str):
        s = raw.strip()
        m = re.match(r'(\d+)[\/\-](\d+)[\/\-](\d{4})', s)
        if m:
            d, mo, y = m.group(1), m.group(2), m.group(3)
            return f"{y}-{mo.zfill(2)}-{d.zfill(2)}"
        return s
    return ""


# ─── Sheet reader ──────────────────────────────────────────────────────────────

def sheet_to_rows(ws):
    """Read worksheet into list of lists (like sheet_to_json header:1)."""
    rows = []
    for row in ws.iter_rows(values_only=True):
        # Convert all cells; keep None for empty
        rows.append(list(row))
    return rows


def strip_trailing_none(rows):
    """Remove rows that are entirely None/empty."""
    return [r for r in rows if any(c is not None and c != "" for c in r)]


# ─── Sheet classifiers ─────────────────────────────────────────────────────────

def classify_sheet(rows):
    if not rows or len(rows) < 2:
        return "unknown"

    row0_str = [str(c or "").lower().strip() for c in rows[0]]

    # cumm-losses: has sl.no / sl no + time in min + reason + agency
    if (
        any("sl.no" in c or c == "sl no" for c in row0_str) and
        any("time in min" in c for c in row0_str) and
        any(c == "reason" for c in row0_str) and
        any(c == "agency" for c in row0_str)
    ):
        return "cumm-losses"

    # reason-pivot: row labels + sum of time
    if (
        any("row labels" in c for c in row0_str) and
        any("sum of time" in c for c in row0_str)
    ):
        return "reason-pivot"

    # agency-pivot: agency + cumm breakdown
    if (
        any(c == "agency" for c in row0_str) and
        any("cumm breakdown" in c for c in row0_str)
    ):
        return "agency-pivot"

    # daily-shift: header area contains "hourly production monitoring" and "sl no"
    header_area = []
    for r in rows[:4]:
        header_area.extend([str(c or "").lower().strip() for c in r])
    if (
        any("hourly production monitoring" in c for c in header_area) and
        any(c in ("sl no", "sl.no") for c in header_area)
    ):
        return "daily-shift"

    return "unknown"


# ─── Daily shift sheet ────────────────────────────────────────────────────────

def parse_daily_date(row0, sheet_name):
    for i in range(len(row0) - 1):
        if str(row0[i] or "").strip().upper() == "DATE":
            val = row0[i + 1]
            result = parse_date_value(val)
            if result:
                return result
    # fallback from sheet name "02.06.2026"
    m = re.match(r'^(\d{2})\.(\d{2})\.(\d{4})$', sheet_name.strip())
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    return sheet_name


def parse_daily_shift(row1):
    for i in range(len(row1) - 1):
        if str(row1[i] or "").strip().upper() == "SHIFT":
            return str(row1[i + 1] or "").strip()
    return "Unknown"


def parse_daily_sheet(rows, sheet_name):
    if len(rows) < 2:
        return []

    date_iso = parse_daily_date(rows[0], sheet_name)
    shift = parse_daily_shift(rows[1]) if len(rows) > 1 else "Unknown"

    # Find header row
    header_row_idx = -1
    two_col_time = False
    for i in range(min(5, len(rows))):
        row_str = [str(c or "").strip().lower() for c in rows[i]]
        if "sl no" in row_str or "sl.no" in row_str:
            header_row_idx = i
            # Two-col time: col[2] is empty or "time slot" when col[1] == "time slot"
            if len(row_str) > 2:
                two_col_time = (row_str[2] == "" or row_str[2] == "time slot") and row_str[1] == "time slot"
            break

    if header_row_idx < 0:
        return []

    results = []
    for i in range(header_row_idx + 1, len(rows)):
        row = rows[i]
        # Pad row
        while len(row) < 8:
            row.append(None)

        first_cell = str(row[0] or "").strip().upper()
        if first_cell in ("TOTAL", "GRAND TOTAL"):
            break
        if all(c is None or c == "" for c in row):
            continue
        if not row[0] or (isinstance(row[0], str) and not row[0].strip()):
            continue

        sl_no = to_num(row[0])
        if sl_no == 0 and not isinstance(row[0], (int, float)):
            continue

        if two_col_time:
            time_slot = parse_time_slot(row[1], row[2], True)
            plan_i, actual_i, loss_i, reason_i, agency_i = 3, 4, 5, 6, 7
        else:
            time_slot = parse_time_slot(row[1], None, False)
            plan_i, actual_i, loss_i, reason_i, agency_i = 2, 3, 4, 5, 6

        def safe_get(idx):
            return row[idx] if idx < len(row) else None

        results.append(make_shift_row(
            date_iso=date_iso,
            shift=shift,
            sl_no=int(sl_no),
            time_slot=time_slot,
            plan=to_num(safe_get(plan_i)),
            actual=to_num(safe_get(actual_i)),
            loss_minutes=to_num(safe_get(loss_i)),
            reason=normalize_str(safe_get(reason_i)),
            agency=normalize_str(safe_get(agency_i)),
        ))

    return results


# ─── Cumm Losses sheet ─────────────────────────────────────────────────────────

def parse_cumm_losses(rows):
    if not rows:
        return []
    header = [str(c or "").strip().lower() for c in rows[0]]

    def find_col(pred):
        for idx, h in enumerate(header):
            if pred(h):
                return idx
        return -1

    date_idx = find_col(lambda c: c == "date")
    time_idx = find_col(lambda c: "time in min" in c)
    reason_idx = find_col(lambda c: c == "reason")
    agency_idx = find_col(lambda c: c == "agency")

    results = []
    for row in rows[1:]:
        while len(row) < 5:
            row.append(None)
        if all(c is None or c == "" for c in row):
            continue

        sl_no = to_num(row[0])
        raw_date = row[date_idx] if date_idx >= 0 else row[1]
        date_iso = parse_date_value(raw_date)
        if not date_iso:
            continue

        results.append(make_loss_event(
            sl_no=int(sl_no),
            date_iso=date_iso,
            time_minutes=to_num(row[time_idx] if time_idx >= 0 else row[2]),
            reason=normalize_str(row[reason_idx] if reason_idx >= 0 else (row[3] if len(row) > 3 else None)),
            agency=normalize_str(row[agency_idx] if agency_idx >= 0 else (row[4] if len(row) > 4 else None)),
        ))

    return results


# ─── Pivot sheets ──────────────────────────────────────────────────────────────

def parse_reason_pivot(rows):
    results = []
    for row in rows[1:]:
        if not row or not row[0]:
            continue
        label = normalize_str(row[0])
        minutes = to_num(row[1] if len(row) > 1 else None)
        if label != "Unclassified" and minutes > 0:
            results.append(make_pivot_row(label, minutes))
    return results


def parse_agency_pivot(rows):
    agencies = []
    reasons = []
    section = "none"

    for row in rows:
        cell0 = str(row[0] or "").strip()
        cell1 = str(row[1] or "").strip() if len(row) > 1 else ""

        if cell0.lower() == "agency":
            section = "agency"
            continue
        if cell0.lower() == "reason":
            section = "reason"
            continue
        if not cell0 and not cell1:
            continue

        minutes = to_num(row[1] if len(row) > 1 else None)
        if not cell0 or minutes == 0:
            continue

        item = make_pivot_row(normalize_str(row[0]), minutes)
        if section == "agency":
            agencies.append(item)
        elif section == "reason":
            reasons.append(item)

    return agencies, reasons


# ─── Main parse function ───────────────────────────────────────────────────────

def parse_workbook(file_path_or_bytes, filename="workbook.xlsx"):
    """
    Parse an Excel workbook and return a dict with:
      fileName, shiftRows, lossEvents, agencyPivot, reasonPivot, warnings
    """
    warnings = []
    shift_rows = []
    loss_events = []
    agency_pivot = []
    reason_pivot = []

    import io
    if isinstance(file_path_or_bytes, (bytes, bytearray)):
        wb = load_workbook(io.BytesIO(file_path_or_bytes), data_only=True)
    else:
        wb = load_workbook(file_path_or_bytes, data_only=True)

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        rows = strip_trailing_none(sheet_to_rows(ws))

        sheet_type = classify_sheet(rows)

        if sheet_type == "daily-shift":
            parsed = parse_daily_sheet(rows, sheet_name)
            shift_rows.extend(parsed)
        elif sheet_type == "cumm-losses":
            loss_events = parse_cumm_losses(rows)
        elif sheet_type == "reason-pivot":
            reason_pivot = parse_reason_pivot(rows)
        elif sheet_type == "agency-pivot":
            ag, re_ = parse_agency_pivot(rows)
            agency_pivot = ag
            if not reason_pivot:
                reason_pivot = re_
        else:
            warnings.append(f'Sheet "{sheet_name}" did not match any known format — skipped.')

    # Fallback: synthesize loss events from shift rows
    if not loss_events and shift_rows:
        warnings.append('No "Cumm Losses" sheet found — aggregating loss events from daily shift sheets.')
        sl_no = 1
        for row in shift_rows:
            if row["lossMinutes"] > 0 or (row["reason"] and row["reason"] != "Unclassified"):
                loss_events.append(make_loss_event(sl_no, row["date"], row["lossMinutes"], row["reason"], row["agency"]))
                sl_no += 1

    # Fallback: compute agency pivot from loss events
    if not agency_pivot and loss_events:
        agency_map = {}
        for e in loss_events:
            agency_map[e["agency"]] = agency_map.get(e["agency"], 0) + e["timeMinutes"]
        agency_pivot = sorted(
            [make_pivot_row(k, v) for k, v in agency_map.items()],
            key=lambda x: -x["minutes"]
        )

    # Fallback: compute reason pivot from loss events
    if not reason_pivot and loss_events:
        reason_map = {}
        for e in loss_events:
            reason_map[e["reason"]] = reason_map.get(e["reason"], 0) + e["timeMinutes"]
        reason_pivot = sorted(
            [make_pivot_row(k, v) for k, v in reason_map.items()],
            key=lambda x: -x["minutes"]
        )

    return {
        "fileName": filename,
        "shiftRows": shift_rows,
        "lossEvents": loss_events,
        "agencyPivot": agency_pivot,
        "reasonPivot": reason_pivot,
        "warnings": warnings,
    }
