import * as XLSX from 'xlsx';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface ShiftRow {
  date: string;       // ISO "2026-06-05"
  shift: string;      // "B Shift" | "A & B Shift"
  slNo: number;
  timeSlot: string;   // normalized display string
  plan: number;
  actual: number;
  lossMinutes: number;
  reason: string;
  agency: string;
}

export interface LossEvent {
  slNo: number;
  date: string;       // ISO
  timeMinutes: number;
  reason: string;
  agency: string;
}

export interface PivotRow {
  label: string;
  minutes: number;
}

export interface ParsedWorkbook {
  fileName: string;
  shiftRows: ShiftRow[];
  lossEvents: LossEvent[];
  agencyPivot: PivotRow[];
  reasonPivot: PivotRow[];
  warnings: string[];
}

// ─── Excel date serial → ISO string ────────────────────────────────────────

export function excelSerialToISO(serial: number): string {
  // Excel's epoch is 1900-01-01, but has a leap-year bug for 1900
  const date = XLSX.SSF.parse_date_code(serial);
  if (!date) return '';
  const y = date.y;
  const m = String(date.m).padStart(2, '0');
  const d = String(date.d).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ─── Time normalization ─────────────────────────────────────────────────────

function excelTimeToString(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';

  // Already a nice string like "06:45AM-07:45AM" or "12:15PM-13:25PM"
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return '';
    // Already has time-range dash → clean up spaces around dash
    if (trimmed.includes('-')) {
      return trimmed.replace(/\s*-\s*/g, ' - ').trim();
    }
    // Single time string like "  3:15:00 PM"
    return trimmed.replace(/\s+/g, ' ').replace(/:00\s*(AM|PM)/i, ' $1');
  }

  // Numeric Excel time fraction (e.g. 0.677 = 4:15 PM)
  if (typeof val === 'number') {
    if (val >= 1) {
      // Could be a date+time serial; take fractional part
      val = val - Math.floor(val);
    }
    const totalMinutes = Math.round((val as number) * 24 * 60);
    const hours = Math.floor(totalMinutes / 60) % 24;
    const mins = totalMinutes % 60;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;
  }

  return String(val).trim();
}

function parseTimeSlot(col1: unknown, col2: unknown, isTwoColFormat: boolean): string {
  const t1 = excelTimeToString(col1);
  if (isTwoColFormat) {
    const t2 = excelTimeToString(col2);
    if (t1 && t2) return `${t1} - ${t2}`;
    if (t1) return t1;
    if (t2) return t2;
    return '';
  }
  return t1;
}

// ─── String normalization ──────────────────────────────────────────────────

function normalizeStr(val: unknown): string {
  if (val === null || val === undefined) return 'Unclassified';
  const s = String(val).trim().replace(/\s+/g, ' ');
  return s || 'Unclassified';
}

function toNum(val: unknown): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const n = parseFloat(String(val));
  return isNaN(n) ? 0 : n;
}

// ─── Sheet classifiers ─────────────────────────────────────────────────────

type SheetType = 'daily-shift' | 'cumm-losses' | 'reason-pivot' | 'agency-pivot' | 'unknown';

function classifySheet(rows: unknown[][]): SheetType {
  if (!rows || rows.length < 2) return 'unknown';

  const row0 = rows[0] as unknown[];
  const row0Str = row0.map(c => String(c ?? '').toLowerCase().trim());

  // Cumm Losses: "sl.no", "date", "time in min", "reason", "agency"
  if (
    row0Str.some(c => c.includes('sl.no') || c === 'sl no') &&
    row0Str.some(c => c.includes('time in min')) &&
    row0Str.some(c => c === 'reason') &&
    row0Str.some(c => c === 'agency')
  ) {
    return 'cumm-losses';
  }

  // Reason pivot: "row labels", "sum of time in min"
  if (
    row0Str.some(c => c.includes('row labels')) &&
    row0Str.some(c => c.includes('sum of time'))
  ) {
    return 'reason-pivot';
  }

  // Agency pivot: "agency", "cumm breakdown time in min"
  if (
    row0Str.some(c => c === 'agency') &&
    row0Str.some(c => c.includes('cumm breakdown'))
  ) {
    return 'agency-pivot';
  }

  // Daily shift: row 0 has "hourly production monitoring" and we find "sl no" in rows 0-3
  const headerArea = rows.slice(0, 4).flat().map(c => String(c ?? '').toLowerCase().trim());
  if (
    headerArea.some(c => c.includes('hourly production monitoring')) &&
    headerArea.some(c => c === 'sl no' || c === 'sl.no')
  ) {
    return 'daily-shift';
  }

  return 'unknown';
}

// ─── Parse date from row-0 of a daily sheet ────────────────────────────────

function parseDailyDate(row0: unknown[], sheetName: string): string {
  // Try to find the date value — it's usually 2 cells after "DATE" label
  for (let i = 0; i < row0.length - 1; i++) {
    if (String(row0[i] ?? '').trim().toUpperCase() === 'DATE') {
      const val = row0[i + 1];
      if (typeof val === 'number' && val > 40000) return excelSerialToISO(val);
      if (typeof val === 'string' && val.trim()) {
        // "24/6/2026" format
        const m = val.match(/(\d+)[\/\-](\d+)[\/\-](\d{4})/);
        if (m) {
          const [, d, mo, y] = m;
          return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
        }
        return val.trim();
      }
    }
  }
  // Fallback: try to parse from sheet name "02.06.2026"
  const m = sheetName.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return sheetName;
}

function parseDailyShift(row1: unknown[]): string {
  for (let i = 0; i < row1.length - 1; i++) {
    if (String(row1[i] ?? '').trim().toUpperCase() === 'SHIFT') {
      return String(row1[i + 1] ?? '').trim();
    }
  }
  return 'Unknown';
}

// ─── Parse daily shift sheet ───────────────────────────────────────────────

function parseDailySheet(rows: unknown[][], sheetName: string): ShiftRow[] {
  const date = parseDailyDate(rows[0] as unknown[], sheetName);
  const shift = parseDailyShift(rows[1] as unknown[]);

  // Find header row (has "SL NO" and "PLAN")
  let headerRowIdx = -1;
  let isTwoColTime = false;
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const rowStr = (rows[i] as unknown[]).map(c => String(c ?? '').trim().toLowerCase());
    if (rowStr.includes('sl no') || rowStr.includes('sl.no')) {
      headerRowIdx = i;
      // Two-col format: col[2] is empty (merged TIME SLOT column spans 2 cols)
      // Detect by checking if header row has empty col at index 2 and col[1]="time slot"
      const hasEmptyCol2 = (rowStr[2] === '' || rowStr[2] === 'time slot') && rowStr[1] === 'time slot';
      // Actually: 9-col format has "TIME SLOT" at col[1] and empty "" at col[2] (merged)
      // 8-col format has "TIME SLOT" at col[1] and "PLAN" at col[2]
      isTwoColTime = rowStr[2] === '' || rowStr[2] === 'time slot';
      break;
    }
  }

  if (headerRowIdx < 0) return [];

  const results: ShiftRow[] = [];

  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const row = rows[i] as unknown[];
    // Stop at TOTAL row or empty rows
    const firstCell = String(row[0] ?? '').trim().toUpperCase();
    if (firstCell === 'TOTAL' || firstCell === 'GRAND TOTAL') break;
    if (row.every(c => c === '' || c === null || c === undefined)) continue;
    if (!row[0] || (typeof row[0] === 'string' && !row[0].trim())) continue;

    const slNo = toNum(row[0]);
    if (slNo === 0 && typeof row[0] !== 'number') continue;

    let timeSlot: string;
    let planIdx: number;
    let actualIdx: number;
    let lossIdx: number;
    let reasonIdx: number;
    let agencyIdx: number;

    if (isTwoColTime) {
      // [slNo, time1, time2, plan, actual, loss, reason, agency]
      timeSlot = parseTimeSlot(row[1], row[2], true);
      planIdx = 3; actualIdx = 4; lossIdx = 5; reasonIdx = 6; agencyIdx = 7;
    } else {
      // [slNo, timeRange, plan, actual, loss, reason, agency]
      timeSlot = parseTimeSlot(row[1], null, false);
      planIdx = 2; actualIdx = 3; lossIdx = 4; reasonIdx = 5; agencyIdx = 6;
    }

    results.push({
      date,
      shift,
      slNo,
      timeSlot,
      plan: toNum(row[planIdx]),
      actual: toNum(row[actualIdx]),
      lossMinutes: toNum(row[lossIdx]),
      reason: normalizeStr(row[reasonIdx]),
      agency: normalizeStr(row[agencyIdx]),
    });
  }

  return results;
}

// ─── Parse Cumm Losses sheet ───────────────────────────────────────────────

function parseCummLosses(rows: unknown[][]): LossEvent[] {
  // Header row: Sl.No | Date | Time in Min | Reason | Agency
  const headerRow = (rows[0] as unknown[]).map(c => String(c ?? '').trim().toLowerCase());
  const dateIdx = headerRow.findIndex(c => c === 'date');
  const timeIdx = headerRow.findIndex(c => c.includes('time in min') || c === 'time in min');
  const reasonIdx = headerRow.findIndex(c => c === 'reason');
  const agencyIdx = headerRow.findIndex(c => c === 'agency');

  const results: LossEvent[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] as unknown[];
    if (row.every(c => c === '' || c === null || c === undefined)) continue;
    const slNo = toNum(row[0]);
    const rawDate = row[dateIdx ?? 1];
    let date = '';
    if (typeof rawDate === 'number' && rawDate > 40000) {
      date = excelSerialToISO(rawDate);
    } else if (typeof rawDate === 'string') {
      date = rawDate.trim();
    }
    if (!date) continue;

    results.push({
      slNo,
      date,
      timeMinutes: toNum(row[timeIdx ?? 2]),
      reason: normalizeStr(row[reasonIdx ?? 3]),
      agency: normalizeStr(row[agencyIdx ?? 4]),
    });
  }
  return results;
}

// ─── Parse pivot sheets ────────────────────────────────────────────────────

function parseReasonPivot(rows: unknown[][]): PivotRow[] {
  return rows.slice(1)
    .filter(row => (row as unknown[])[0] && (row as unknown[])[1] !== '')
    .map(row => ({
      label: normalizeStr((row as unknown[])[0]),
      minutes: toNum((row as unknown[])[1]),
    }))
    .filter(r => r.label !== 'Unclassified' && r.minutes > 0);
}

function parseAgencyPivot(rows: unknown[][]): { agencies: PivotRow[]; reasons: PivotRow[] } {
  const agencies: PivotRow[] = [];
  const reasons: PivotRow[] = [];
  let section: 'agency' | 'reason' | 'none' = 'none';

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] as unknown[];
    const cell0 = String(row[0] ?? '').trim();
    const cell1 = String(row[1] ?? '').trim();

    if (cell0.toLowerCase() === 'agency') { section = 'agency'; continue; }
    if (cell0.toLowerCase() === 'reason') { section = 'reason'; continue; }
    if (!cell0 && !cell1) { continue; }

    const minutes = toNum(row[1]);
    if (!cell0 || minutes === 0) continue;

    const item = { label: normalizeStr(row[0]), minutes };
    if (section === 'agency') agencies.push(item);
    else if (section === 'reason') reasons.push(item);
  }
  return { agencies, reasons };
}

// ─── Main parser ───────────────────────────────────────────────────────────

export async function parseWorkbook(file: File): Promise<ParsedWorkbook> {
  const warnings: string[] = [];
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellText: false, cellDates: false });

  const shiftRows: ShiftRow[] = [];
  let lossEvents: LossEvent[] = [];
  let agencyPivot: PivotRow[] = [];
  let reasonPivot: PivotRow[] = [];

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    const type = classifySheet(rows);

    switch (type) {
      case 'daily-shift': {
        const parsed = parseDailySheet(rows, sheetName);
        shiftRows.push(...parsed);
        break;
      }
      case 'cumm-losses': {
        lossEvents = parseCummLosses(rows);
        break;
      }
      case 'reason-pivot': {
        reasonPivot = parseReasonPivot(rows);
        break;
      }
      case 'agency-pivot': {
        const { agencies, reasons } = parseAgencyPivot(rows);
        agencyPivot = agencies;
        if (reasonPivot.length === 0) reasonPivot = reasons;
        break;
      }
      default:
        warnings.push(`Sheet "${sheetName}" did not match any known format — skipped.`);
    }
  }

  // Fallback: if no Cumm Losses sheet, synthesize from shiftRows
  if (lossEvents.length === 0 && shiftRows.length > 0) {
    warnings.push('No "Cumm Losses" sheet found — aggregating loss events from daily shift sheets.');
    let slNo = 1;
    for (const row of shiftRows) {
      if (row.lossMinutes > 0 || (row.reason && row.reason !== 'Unclassified')) {
        lossEvents.push({
          slNo: slNo++,
          date: row.date,
          timeMinutes: row.lossMinutes,
          reason: row.reason,
          agency: row.agency,
        });
      }
    }
  }

  // Fallback: if no agency pivot, compute from lossEvents
  if (agencyPivot.length === 0 && lossEvents.length > 0) {
    const map = new Map<string, number>();
    for (const e of lossEvents) {
      map.set(e.agency, (map.get(e.agency) ?? 0) + e.timeMinutes);
    }
    agencyPivot = Array.from(map.entries())
      .map(([label, minutes]) => ({ label, minutes }))
      .sort((a, b) => b.minutes - a.minutes);
  }

  // Fallback: if no reason pivot, compute from lossEvents
  if (reasonPivot.length === 0 && lossEvents.length > 0) {
    const map = new Map<string, number>();
    for (const e of lossEvents) {
      map.set(e.reason, (map.get(e.reason) ?? 0) + e.timeMinutes);
    }
    reasonPivot = Array.from(map.entries())
      .map(([label, minutes]) => ({ label, minutes }))
      .sort((a, b) => b.minutes - a.minutes);
  }

  return {
    fileName: file.name,
    shiftRows,
    lossEvents,
    agencyPivot,
    reasonPivot,
    warnings,
  };
}
