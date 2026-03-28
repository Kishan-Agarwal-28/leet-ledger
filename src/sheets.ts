// ─── sheets.ts ────────────────────────────────────────────────────────────────

import type { Problem, SavedProblem } from './types';

const SHEET_NAME = 'LeetLedger';
const HEADER     = ['#', 'Title', 'URL', 'Date Added', 'Date Solved', 'Status'];
const BASE_URL   = 'https://sheets.googleapis.com/v4/spreadsheets';

// ─── Colors ───────────────────────────────────────────────────────────────────

const COLOR = {
  // Header — near-black (matches extension's foreground)
  headerBg:   { red: 0.08, green: 0.08, blue: 0.08 },
  headerFg:   { red: 1.00, green: 1.00, blue: 1.00 },

  // Unsolved row — very light grey (extension's --secondary)
  unsolvedBg: { red: 0.957, green: 0.957, blue: 0.957 },
  unsolvedFg: { red: 0.08,  green: 0.08,  blue: 0.08  },

  // Solved row — soft green tint
  solvedBg:   { red: 0.878, green: 0.973, blue: 0.910 },
  solvedFg:   { red: 0.08,  green: 0.08,  blue: 0.08  },

  // Removed row — muted, strike-through handled separately
  removedBg:  { red: 0.93,  green: 0.93,  blue: 0.93  },
  removedFg:  { red: 0.55,  green: 0.55,  blue: 0.55  },

  border:     { red: 0.80,  green: 0.80,  blue: 0.80  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function apiUrl(sheetId: string, path: string): string {
  return `${BASE_URL}/${sheetId}${path}`;
}

async function request(token: string, url: string, options: RequestInit = {}): Promise<unknown> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Sheets API error ${res.status}: ${body}`);
  }
  return res.json();
}

// ─── Get numeric sheet ID ─────────────────────────────────────────────────────
// The formatting API needs the numeric sheetId, not the spreadsheet ID string.

async function getNumericSheetId(token: string, spreadsheetId: string): Promise<number> {
  const meta = await request(
    token,
    apiUrl(spreadsheetId, '?fields=sheets.properties'),
  ) as { sheets: Array<{ properties: { title: string; sheetId: number } }> };

  const sheet = meta.sheets.find(s => s.properties.title === SHEET_NAME);
  if (!sheet) throw new Error(`Sheet "${SHEET_NAME}" not found`);
  return sheet.properties.sheetId;
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

type RgbColor = { red: number; green: number; blue: number };

function makeRowFormatRequest(
  numericSheetId: number,
  rowIndex: number,          // 0-based
  bgColor: RgbColor,
  fgColor: RgbColor,
  bold = false,
  strikethrough = false,
) {
  return {
    repeatCell: {
      range: {
        sheetId:          numericSheetId,
        startRowIndex:    rowIndex,
        endRowIndex:      rowIndex + 1,
        startColumnIndex: 0,
        endColumnIndex:   6,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: bgColor,
          textFormat: {
            foregroundColor: fgColor,
            bold,
            strikethrough,
            fontFamily: 'Roboto Mono',
            fontSize: 10,
          },
          verticalAlignment: 'MIDDLE',
          padding: { top: 6, bottom: 6, left: 10, right: 10 },
          borders: {
            bottom: { style: 'SOLID', color: COLOR.border },
            top:    { style: 'SOLID', color: COLOR.border },
          },
        },
      },
      fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment,padding,borders)',
    },
  };
}

function makeColumnWidthRequest(numericSheetId: number, colIndex: number, pixelSize: number) {
  return {
    updateDimensionProperties: {
      range: {
        sheetId:    numericSheetId,
        dimension:  'COLUMNS',
        startIndex: colIndex,
        endIndex:   colIndex + 1,
      },
      properties: { pixelSize },
      fields: 'pixelSize',
    },
  };
}

function makeRowHeightRequest(numericSheetId: number, startRow: number, endRow: number) {
  return {
    updateDimensionProperties: {
      range: {
        sheetId:    numericSheetId,
        dimension:  'ROWS',
        startIndex: startRow,
        endIndex:   endRow,
      },
      properties: { pixelSize: 36 },
      fields: 'pixelSize',
    },
  };
}

function makeFreezeRequest(numericSheetId: number) {
  return {
    updateSheetProperties: {
      properties: {
        sheetId: numericSheetId,
        gridProperties: { frozenRowCount: 1 },
      },
      fields: 'gridProperties.frozenRowCount',
    },
  };
}

async function batchUpdate(token: string, spreadsheetId: string, requests: unknown[]): Promise<void> {
  await request(token, apiUrl(spreadsheetId, ':batchUpdate'), {
    method: 'POST',
    body: JSON.stringify({ requests }),
  });
}

// ─── Format a single data row ─────────────────────────────────────────────────

async function formatDataRow(
  token: string,
  spreadsheetId: string,
  numericSheetId: number,
  rowIndex: number,         // 1-based sheet row (header = 1, first data = 2)
  status: 'Unsolved' | 'Solved' | 'Removed',
): Promise<void> {
  const zeroRow = rowIndex - 1; // batchUpdate uses 0-based

  let bg: RgbColor, fg: RgbColor, strikethrough = false;

  if (status === 'Solved') {
    bg = COLOR.solvedBg; fg = COLOR.solvedFg;
  } else if (status === 'Removed') {
    bg = COLOR.removedBg; fg = COLOR.removedFg; strikethrough = true;
  } else {
    bg = COLOR.unsolvedBg; fg = COLOR.unsolvedFg;
  }

  await batchUpdate(token, spreadsheetId, [
    makeRowFormatRequest(numericSheetId, zeroRow, bg, fg, false, strikethrough),
    makeRowHeightRequest(numericSheetId, zeroRow, zeroRow + 1),
  ]);
}

// ─── Core read / write ────────────────────────────────────────────────────────

async function readAll(token: string, sheetId: string): Promise<string[][]> {
  const range = encodeURIComponent(`${SHEET_NAME}!A:F`);
  const data  = await request(token, apiUrl(sheetId, `/values/${range}?majorDimension=ROWS`)) as { values?: string[][] };
  return data.values ?? [];
}

async function appendRow(token: string, sheetId: string, values: string[]): Promise<void> {
  const range = encodeURIComponent(`${SHEET_NAME}!A:F`);
  await request(
    token,
    apiUrl(sheetId, `/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`),
    { method: 'POST', body: JSON.stringify({ majorDimension: 'ROWS', values: [values] }) },
  );
}

async function updateRow(token: string, sheetId: string, rowIndex: number, values: string[]): Promise<void> {
  const range = encodeURIComponent(`${SHEET_NAME}!A${rowIndex}:F${rowIndex}`);
  await request(
    token,
    apiUrl(sheetId, `/values/${range}?valueInputOption=USER_ENTERED`),
    { method: 'PUT', body: JSON.stringify({ majorDimension: 'ROWS', values: [values] }) },
  );
}

// ─── Row → domain object ──────────────────────────────────────────────────────

function rowToSavedProblem(row: string[], rowIndex: number): SavedProblem {
  return {
    rowIndex,
    number:     row[0] ?? '',
    title:      row[1] ?? '',
    url:        row[2] ?? '',
    dateAdded:  row[3] ?? '',
    dateSolved: row[4] ?? '',
    status:     (row[5] as SavedProblem['status']) ?? 'Unsolved',
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function initSheet(token: string, sheetId: string): Promise<void> {
  const meta = await request(
    token,
    apiUrl(sheetId, '?fields=sheets.properties'),
  ) as { sheets: Array<{ properties: { title: string; sheetId: number } }> };

  const tabs = meta.sheets.map(s => s.properties.title);

  if (!tabs.includes(SHEET_NAME)) {
    // Create the tab
    await request(token, apiUrl(sheetId, ':batchUpdate'), {
      method: 'POST',
      body: JSON.stringify({
        requests: [{ addSheet: { properties: { title: SHEET_NAME } } }],
      }),
    });
    await appendRow(token, sheetId, HEADER);
  }

  // Get numeric sheet ID for formatting
  const numericSheetId = await getNumericSheetId(token, sheetId);

  // Style the header + freeze it + set column widths
  await batchUpdate(token, sheetId, [
    makeFreezeRequest(numericSheetId),
    makeRowFormatRequest(numericSheetId, 0, COLOR.headerBg, COLOR.headerFg, true),
    makeRowHeightRequest(numericSheetId, 0, 1),
    makeColumnWidthRequest(numericSheetId, 0, 55),   // #
    makeColumnWidthRequest(numericSheetId, 1, 260),  // Title
    makeColumnWidthRequest(numericSheetId, 2, 340),  // URL
    makeColumnWidthRequest(numericSheetId, 3, 110),  // Date Added
    makeColumnWidthRequest(numericSheetId, 4, 110),  // Date Solved
    makeColumnWidthRequest(numericSheetId, 5, 90),   // Status
  ]);
}

export async function bookmarkProblem(
  token: string, sheetId: string, problem: Problem,
): Promise<void> {
  const rows  = await readAll(token, sheetId);
  const entry = findByUrl(rows, problem.url);

  if (entry) {
    const existing = rowToSavedProblem(entry.values, entry.rowIndex);
    if (existing.status !== 'Removed') throw new Error('Already saved in your sheet.');

    await updateRow(token, sheetId, entry.rowIndex, [
      problem.number, problem.title, problem.url, fmt(), '', 'Unsolved',
    ]);

    const numericSheetId = await getNumericSheetId(token, sheetId);
    await formatDataRow(token, sheetId, numericSheetId, entry.rowIndex, 'Unsolved');
    return;
  }

  await appendRow(token, sheetId, [
    problem.number, problem.title, problem.url, fmt(), '', 'Unsolved',
  ]);

  // The new row is at position rows.length + 1 (1-based, accounting for header)
  const newRowIndex = rows.length + 1;
  const numericSheetId = await getNumericSheetId(token, sheetId);
  await formatDataRow(token, sheetId, numericSheetId, newRowIndex, 'Unsolved');
}

export async function markSolved(
  token: string, sheetId: string, problemUrl: string,
): Promise<void> {
  const rows  = await readAll(token, sheetId);
  const entry = findByUrl(rows, problemUrl);
  if (!entry) throw new Error('Problem not found in sheet.');

  const updated = [...entry.values];
  updated[4]    = fmt();
  updated[5]    = 'Solved';
  await updateRow(token, sheetId, entry.rowIndex, updated);

  const numericSheetId = await getNumericSheetId(token, sheetId);
  await formatDataRow(token, sheetId, numericSheetId, entry.rowIndex, 'Solved');
}

export async function removeProblem(
  token: string, sheetId: string, problemUrl: string,
): Promise<void> {
  const rows  = await readAll(token, sheetId);
  const entry = findByUrl(rows, problemUrl);
  if (!entry) throw new Error('Problem not found in sheet.');

  const updated = [...entry.values];
  updated[5]    = 'Removed';
  await updateRow(token, sheetId, entry.rowIndex, updated);

  const numericSheetId = await getNumericSheetId(token, sheetId);
  await formatDataRow(token, sheetId, numericSheetId, entry.rowIndex, 'Removed');
}

export async function listProblems(token: string, sheetId: string): Promise<SavedProblem[]> {
  const rows = await readAll(token, sheetId);
  return rows
    .slice(1)
    .map((row, i) => rowToSavedProblem(row, i + 2))
    .filter(p => p.status !== 'Removed');
}

export async function checkProblem(
  token: string, sheetId: string, problemUrl: string,
): Promise<SavedProblem | null> {
  const rows  = await readAll(token, sheetId);
  const entry = findByUrl(rows, problemUrl);
  if (!entry) return null;

  const problem = rowToSavedProblem(entry.values, entry.rowIndex);
  if (problem.status === 'Removed') return null;
  return problem;
}

// ─── Internal ─────────────────────────────────────────────────────────────────

function findByUrl(rows: string[][], url: string): { rowIndex: number; values: string[] } | null {
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][2] === url) return { rowIndex: i + 1, values: rows[i] };
  }
  return null;
}

export function extractSheetId(url: string): string | null {
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}