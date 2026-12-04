import type {
  TmgtAccountUser,
  TmgtExchangeItem,
  TmgtFeatureMilestone,
  TmgtRechargeUser,
  TmgtServerItem,
  TmgtSheetKey,
  TmgtSheetsPayload,
  TmgtSupportLog,
} from './tmgtTypes';

/**
 * Identity of a sheet row: 0-based column index → expected display value.
 * Sent with every update/delete so the writer can confirm `rowIndex` still points
 * at the same record (rows shift when someone inserts/deletes directly in Google Sheets).
 * Mirrored by `cellMatches_` / `resolveTargetRow_` in apps-script/Code.js — keep in sync.
 */
export type TmgtRowMatch = Record<number, string>;

export const ROW_MISMATCH_CODE = 'ROW_MISMATCH';

export const rowMatchFor = {
  items: (it: TmgtExchangeItem): TmgtRowMatch => ({ 1: it.name }),
  servers: (sv: TmgtServerItem): TmgtRowMatch => ({ 0: sv.name }),
  recharges: (u: TmgtRechargeUser): TmgtRowMatch => ({ 0: u.character, 1: u.account }),
  accounts: (a: TmgtAccountUser): TmgtRowMatch => ({ 0: a.character, 1: a.account }),
  features: (f: TmgtFeatureMilestone): TmgtRowMatch => ({ 0: String(f.day), 1: f.name }),
  supportLogs: (l: TmgtSupportLog): TmgtRowMatch => ({
    0: l.dateKey,
    1: l.serverName,
    2: String(l.day),
    3: l.character,
  }),
};

/** Builds the match for a row of the loaded payload, or undefined if the row is not in it. */
export function rowMatchFromPayload(
  data: TmgtSheetsPayload | null | undefined,
  sheet: TmgtSheetKey,
  rowIndex: number
): TmgtRowMatch | undefined {
  if (!data) return undefined;
  const find = <T extends { rowIndex: number }>(list: T[] | undefined) =>
    (list || []).find((r) => r.rowIndex === rowIndex);
  switch (sheet) {
    case 'items': {
      const r = find(data.items);
      return r && rowMatchFor.items(r);
    }
    case 'servers': {
      const r = find(data.servers);
      return r && rowMatchFor.servers(r);
    }
    case 'recharges': {
      const r = find(data.recharges);
      return r && rowMatchFor.recharges(r);
    }
    case 'accounts': {
      const r = find(data.accounts);
      return r && rowMatchFor.accounts(r);
    }
    case 'features': {
      const r = find(data.features);
      return r && rowMatchFor.features(r);
    }
    case 'supportLogs': {
      const r = find(data.supportLogs);
      return r && rowMatchFor.supportLogs(r);
    }
  }
}

/** Keeps only `{ [non-negative int]: string }` entries from an untrusted request body. */
export function sanitizeRowMatch(raw: unknown): TmgtRowMatch | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: TmgtRowMatch = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const col = Number(k);
    if (!Number.isInteger(col) || col < 0 || col > 200 || typeof v !== 'string') continue;
    out[col] = v;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeCell(raw: string): string {
  const s = String(raw ?? '')
    .trim()
    .replace(/^'+/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  const iso = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  return s;
}

export function cellMatches(actual: string, expected: string): boolean {
  const a = normalizeCell(actual);
  const e = normalizeCell(expected);
  if (a === e) return true;
  // "8" vs "08", "1.000" vs "1000"
  if (/^-?[\d.,]+$/.test(a) && /^-?[\d.,]+$/.test(e)) {
    return Number(a.replace(/[.,]/g, '')) === Number(e.replace(/[.,]/g, ''));
  }
  return false;
}

export function rowMatches(rowValues: string[], match: TmgtRowMatch): boolean {
  return Object.entries(match).every(([col, expected]) => cellMatches(rowValues[Number(col)] ?? '', expected));
}

export class TmgtRowMismatchError extends Error {
  readonly code = ROW_MISMATCH_CODE;
}

export const ROW_MISMATCH_MESSAGE =
  'Google Sheet vừa thay đổi (có dòng bị chèn/xóa) nên không còn khớp bản ghi bạn chọn — chưa có gì bị ghi. Dữ liệu đang được tải lại, hãy kiểm tra rồi thao tác lại.';
