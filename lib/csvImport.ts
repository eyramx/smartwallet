/** Minimal RFC4180-ish CSV parser for single-line quoted fields. */
export function parseCsvGrid(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let inQuotes = false;

  const pushCell = () => {
    row.push(cur);
    cur = "";
  };

  const pushRow = () => {
    pushCell();
    if (row.some((c) => c.trim().length > 0)) {
      rows.push(row.map((c) => c.trim()));
    }
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && c === ",") {
      pushCell();
      continue;
    }
    if (!inQuotes && (c === "\n" || c === "\r")) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      pushRow();
      continue;
    }
    cur += c;
  }
  pushRow();
  return rows;
}

export function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, "_");
}

export interface ParsedImportRow {
  date: Date;
  description: string;
  amount: number;
  categoryName: string | null;
}

/** Maps CSV column indices (0-based) to logical fields. */
export type CsvColumnMapping = {
  date: number;
  description: number;
  amount: number;
  /** Column index for category name, or null to ignore */
  category: number | null;
};

export function inferColumnMapping(headers: string[]): CsvColumnMapping {
  const normalized = headers.map(normalizeHeader);

  const findIdx = (keys: string[]) => {
    for (let i = 0; i < normalized.length; i++) {
      if (keys.includes(normalized[i])) return i;
    }
    return -1;
  };

  let date = findIdx(["date", "txn_date", "transaction_date", "posted", "posted_date"]);
  let description = findIdx([
    "description",
    "memo",
    "note",
    "details",
    "payee",
    "merchant",
    "narration",
  ]);
  let amount = findIdx(["amount", "value", "sum", "debit", "credit"]);
  const category = findIdx(["category", "category_name", "cat"]);

  const n = headers.length;
  if (date < 0 || date >= n) date = Math.min(0, Math.max(0, n - 1));
  if (description < 0 || description >= n)
    description = Math.min(1, Math.max(0, n - 1));
  if (amount < 0 || amount >= n)
    amount = Math.min(2, Math.max(0, n - 1));

  return {
    date,
    description,
    amount,
    category: category >= 0 && category < n ? category : null,
  };
}

export function mappingUsesDistinctCoreColumns(m: CsvColumnMapping): boolean {
  const core = new Set([m.date, m.description, m.amount]);
  return core.size === 3;
}

export function rowsFromCsvMapped(
  grid: string[][],
  mapping: CsvColumnMapping,
): { rows: ParsedImportRow[]; errors: string[] } {
  const errors: string[] = [];
  if (grid.length < 2) {
    errors.push("CSV needs a header row and at least one data row.");
    return { rows: [], errors };
  }

  const headerLen = grid[0].length;
  const idx = mapping;

  const badIdx = (i: number | null) =>
    i !== null && (i < 0 || i >= headerLen);

  if (
    badIdx(idx.date) ||
    badIdx(idx.description) ||
    badIdx(idx.amount) ||
    badIdx(idx.category)
  ) {
    errors.push("One or more column choices are out of range.");
    return { rows: [], errors };
  }

  if (!mappingUsesDistinctCoreColumns(idx)) {
    errors.push("Date, Description, and Amount must map to three different columns.");
    return { rows: [], errors };
  }

  const rows: ParsedImportRow[] = [];

  for (let r = 1; r < grid.length; r++) {
    const line = grid[r];
    const rawDate = line[idx.date]?.trim();
    const desc = line[idx.description]?.trim();
    const rawAmt =
      line[idx.amount]?.trim()?.replace(/^"+|"+$/g, "") ?? "";
    const catCol = idx.category;
    const cat =
      catCol !== null ? line[catCol]?.trim() || null : null;

    if (!rawDate || !desc) {
      errors.push(`Row ${r + 1}: missing date or description.`);
      continue;
    }

    const amtClean = rawAmt.replace(/,/g, "").replace(/^[^\d.-]+/, "");
    const amount = Math.abs(parseFloat(amtClean));
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push(`Row ${r + 1}: invalid amount "${rawAmt}".`);
      continue;
    }

    const parsed = Date.parse(rawDate);
    const date = Number.isFinite(parsed)
      ? new Date(parsed)
      : new Date(rawDate);
    if (Number.isNaN(date.getTime())) {
      errors.push(`Row ${r + 1}: invalid date "${rawDate}".`);
      continue;
    }

    rows.push({
      date,
      description: desc,
      amount,
      categoryName: cat,
    });
  }

  return { rows, errors };
}

export function rowsFromCsvGrid(
  grid: string[][],
): { rows: ParsedImportRow[]; errors: string[] } {
  if (grid.length < 2) {
    return {
      rows: [],
      errors: ["CSV needs a header row and at least one data row."],
    };
  }
  const mapping = inferColumnMapping(grid[0]);
  return rowsFromCsvMapped(grid, mapping);
}
