import https from 'node:https';
import { google } from 'googleapis';

export const TMGT_SHEET_ID =
  process.env.TMGT_SHEET_ID || '16QEoVxN0rJ5SOIbn9GXI7O9n7Fsy1r_RGOornO-k0dE';

export const TMGT_SHEET_GIDS = {
  items: '0',
  servers: '1188325378',
  recharges: '938237423',
  accounts: '393577222',
} as const;

export const TMGT_SHEET_NAMES = {
  items: 'DANH SÁCH QUY ĐỔI VẬT PHẨM',
  servers: 'NGÀY MỞ SERVER',
  recharges: 'ĐIỂM NẠP USER',
  accounts: 'ACC USER',
} as const;

export type TmgtSheetKey = keyof typeof TMGT_SHEET_GIDS;
export type TmgtWriteMode = 'apps_script' | 'service_account' | 'readonly';

export interface TmgtExchangeItem {
  rowIndex: number;
  category: string;
  name: string;
  points: string;
  pointsNum: number;
  imageUrl: string;
  thumbUrl: string;
}

export interface TmgtServerItem {
  rowIndex: number;
  name: string;
  openDate: string;
  daysRunning: number;
  users: string[];
}

export interface TmgtRechargeUser {
  rowIndex: number;
  character: string;
  account: string;
  characterId: string;
  totalTopup: string;
  totalTopupNum: number;
  totalPoints: string;
  totalPointsNum: number;
  remainingPoints: string;
  remainingPointsNum: number;
  redemptions: { label: string; value: string; note?: string; colIndex?: number }[];
}

export interface TmgtAccountUser {
  rowIndex: number;
  character: string;
  account: string;
  characterId: string;
  password: string;
  device: string;
  lastLogin: string;
  daysInactive: string;
  daysInactiveNum: number | null;
  totalTopup: string;
  totalTopupNum: number;
  facebook: string;
  zalo: string;
}

export interface TmgtSheetsPayload {
  sheetId: string;
  lastUpdated: string;
  canWrite: boolean;
  writeMode: TmgtWriteMode;
  items: TmgtExchangeItem[];
  categories: string[];
  servers: TmgtServerItem[];
  recharges: TmgtRechargeUser[];
  rechargeRedemptionHeaders: string[];
  accounts: TmgtAccountUser[];
  summary: {
    totalItems: number;
    totalServers: number;
    newestServer: string;
    totalRechargeUsers: number;
    totalTopupVnd: number;
    totalPointsSum: number;
    totalRemainingPoints: number;
    totalAccounts: number;
    inactive30dAccounts: number;
  };
}

function getServiceAccountAuth(readonly = true) {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;

  if (
    !clientEmail ||
    !rawKey ||
    clientEmail.includes('your-project-id') ||
    rawKey.includes('MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC...')
  ) {
    return null;
  }

  return new google.auth.JWT({
    email: clientEmail,
    key: rawKey.replace(/\\n/g, '\n'),
    scopes: [
      readonly
        ? 'https://www.googleapis.com/auth/spreadsheets.readonly'
        : 'https://www.googleapis.com/auth/spreadsheets',
    ],
  });
}

export function detectTmgtWriteMode(): TmgtWriteMode {
  if (process.env.TMGT_APPS_SCRIPT_URL?.trim()) return 'apps_script';
  if (getServiceAccountAuth(false)) return 'service_account';
  return 'readonly';
}

/**
 * RFC-4180 compatible CSV parser (handles quoted commas & multiline fields)
 */
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows;
}

function parseVnNumber(val: string): number {
  if (!val) return 0;
  const digits = val.replace(/[^\d-]/g, '');
  const n = parseInt(digits, 10);
  return isNaN(n) ? 0 : n;
}

function toDriveThumbUrl(url: string): string {
  if (!url) return '';
  const m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && m[1]) {
    return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w120`;
  }
  return url;
}

interface HttpsResponseText {
  status: number;
  text: string;
}

/**
 * Forces IPv4 (`family: 4`) because Node's undici `fetch` Happy-Eyeballs IPv6 probe
 * frequently hits `UND_ERR_CONNECT_TIMEOUT` against Google endpoints on Windows.
 */
async function httpsRequestTextOnce(
  url: string,
  options: {
    method?: 'GET' | 'POST';
    body?: string;
    headers?: Record<string, string>;
    timeoutMs?: number;
  } = {},
  redirectsLeft = 6
): Promise<HttpsResponseText> {
  const method = options.method || 'GET';
  const timeoutMs = options.timeoutMs ?? 20000;
  const reqHeaders: Record<string, string> = {
    'Cache-Control': 'no-cache',
    ...(options.headers || {}),
  };
  if (options.body !== undefined && method === 'POST') {
    reqHeaders['Content-Length'] = String(Buffer.byteLength(options.body, 'utf8'));
  }

  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method,
        family: 4,
        headers: reqHeaders,
      },
      (res) => {
        const status = res.statusCode || 0;
        const location = res.headers.location;
        if ([301, 302, 303, 307, 308].includes(status) && location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(location, url).toString();
          const switchToGet = status === 301 || status === 302 || status === 303;
          const nextHeaders = { ...(options.headers || {}) };
          if (switchToGet) {
            delete nextHeaders['Content-Type'];
            delete nextHeaders['content-type'];
          }
          resolve(
            httpsRequestTextOnce(
              nextUrl,
              {
                method: switchToGet ? 'GET' : method,
                body: switchToGet ? undefined : options.body,
                headers: nextHeaders,
                timeoutMs,
              },
              redirectsLeft - 1
            )
          );
          return;
        }

        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on('end', () => {
          resolve({ status, text: Buffer.concat(chunks).toString('utf8') });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Request timeout after ${timeoutMs}ms`));
    });
    req.on('error', reject);

    if (options.body !== undefined && method === 'POST') {
      req.write(options.body, 'utf8');
    }
    req.end();
  });
}

async function httpsRequestText(
  url: string,
  options: {
    method?: 'GET' | 'POST';
    body?: string;
    headers?: Record<string, string>;
    timeoutMs?: number;
    retries?: number;
  } = {}
): Promise<HttpsResponseText> {
  const maxRetries = options.retries ?? 2;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await httpsRequestTextOnce(url, options);
      if (res.status >= 502 && res.status <= 504 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

async function fetchTabCsv(gid: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${TMGT_SHEET_ID}/gviz/tq?tqx=out:csv&gid=${gid}&_cb=${Date.now()}`;
  const res = await httpsRequestText(url, { method: 'GET', timeoutMs: 20000, retries: 2 });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Không thể tải tab gid=${gid} (HTTP ${res.status})`);
  }
  if (res.text.includes('<!DOCTYPE html>') || res.text.includes('<html')) {
    throw new Error(`Sheet gid=${gid} chưa bật quyền xem công khai hoặc trả về HTML`);
  }
  return parseCSV(res.text);
}

interface AppsScriptTabsSnapshot {
  items?: string[][];
  servers?: string[][];
  recharges?: string[][];
  rechargeNotes?: string[][];
  accounts?: string[][];
}

function buildTmgtPayloadFromRows(
  itemRows: string[][],
  serverRows: string[][],
  rechargeRows: string[][],
  accountRows: string[][],
  rechargeNotes?: string[][]
): TmgtSheetsPayload {

  // 1. DANH SÁCH QUY ĐỔI VẬT PHẨM (rowIndex is 1-based Sheet row: header=1, first data=2)
  const items: TmgtExchangeItem[] = [];
  const categorySet = new Set<string>();
  for (let i = 1; i < itemRows.length; i++) {
    const r = itemRows[i];
    const category = (r[0] || '').trim();
    const name = (r[1] || '').trim();
    const points = (r[2] || '').trim();
    const imageUrl = (r[3] || r[4] || '').trim();
    if (!name && !category) continue;
    if (category) categorySet.add(category);
    items.push({
      rowIndex: i + 1,
      category: category || 'Khác',
      name,
      points: points || '0',
      pointsNum: parseVnNumber(points),
      imageUrl,
      thumbUrl: toDriveThumbUrl(imageUrl),
    });
  }

  // 2. NGÀY MỞ SERVER
  const servers: TmgtServerItem[] = [];
  for (let i = 1; i < serverRows.length; i++) {
    const r = serverRows[i];
    const name = (r[0] || '').trim();
    const openDate = (r[1] || '').trim();
    const daysRunning = parseVnNumber(r[2] || '0');
    if (!name) continue;
    const users = r
      .slice(3)
      .map((u) => (u || '').trim())
      .filter(Boolean);
    servers.push({ rowIndex: i + 1, name, openDate, daysRunning, users });
  }
  servers.sort((a, b) => a.daysRunning - b.daysRunning || b.rowIndex - a.rowIndex);

  // 3. ĐIỂM NẠP USER (supports dynamic column expansion past column T)
  const rechargeHeader = rechargeRows[0] || [];
  let lastHeaderIdx = rechargeHeader.length - 1;
  while (lastHeaderIdx >= 6 && !(rechargeHeader[lastHeaderIdx] || '').trim()) {
    lastHeaderIdx--;
  }
  const headerColCount = Math.max(lastHeaderIdx + 1, 20);
  const rechargeRedemptionHeaders: string[] = [];
  for (let c = 6; c < headerColCount; c++) {
    rechargeRedemptionHeaders.push((rechargeHeader[c] || `ĐỔI ${c - 5}`).trim());
  }

  const recharges: TmgtRechargeUser[] = [];
  for (let i = 1; i < rechargeRows.length; i++) {
    const r = rechargeRows[i];
    const character = (r[0] || '').trim();
    const account = (r[1] || '').trim();
    const characterId = (r[2] || '').trim();
    if (!character && !account) continue;

    const totalTopup = (r[3] || '0 đ').trim();
    const totalPoints = (r[4] || '0').trim();
    const remainingPoints = (r[5] || '0').trim();

    const redemptions: { label: string; value: string; note?: string; colIndex?: number }[] = [];
    const noteRow = rechargeNotes?.[i] || [];
    const maxRedCols = Math.max(headerColCount, r.length, noteRow.length);
    for (let c = 6; c < maxRedCols; c++) {
      const val = (r[c] || '').trim();
      const note = (noteRow[c] || '').trim();
      if (val || note) {
        const label = (rechargeHeader[c] || `ĐỔI ${c - 5}`).trim();
        redemptions.push({
          label,
          value: val || '—',
          colIndex: c,
          ...(note ? { note } : {}),
        });
      }
    }

    recharges.push({
      rowIndex: i + 1,
      character,
      account,
      characterId,
      totalTopup,
      totalTopupNum: parseVnNumber(totalTopup),
      totalPoints,
      totalPointsNum: parseVnNumber(totalPoints),
      remainingPoints,
      remainingPointsNum: parseVnNumber(remainingPoints),
      redemptions,
    });
  }

  // 4. ACC USER
  const accounts: TmgtAccountUser[] = [];
  for (let i = 1; i < accountRows.length; i++) {
    const r = accountRows[i];
    const character = (r[0] || '').trim();
    const account = (r[1] || '').trim();
    if (!character && !account) continue;

    const daysInactive = (r[6] || '').trim();
    const parsedInactive = daysInactive !== '' && /\d/.test(daysInactive) ? parseVnNumber(daysInactive) : null;
    const totalTopup = (r[7] || '').trim();

    accounts.push({
      rowIndex: i + 1,
      character,
      account,
      characterId: (r[2] || '').trim(),
      password: (r[3] || '').trim(),
      device: (r[4] || '').trim(),
      lastLogin: (r[5] || '').trim(),
      daysInactive,
      daysInactiveNum: parsedInactive,
      totalTopup,
      totalTopupNum: parseVnNumber(totalTopup),
      facebook: (r[8] || '').trim(),
      zalo: (r[9] || '').trim(),
    });
  }

  const totalTopupVnd = recharges.reduce((s, u) => s + u.totalTopupNum, 0);
  const totalPointsSum = recharges.reduce((s, u) => s + u.totalPointsNum, 0);
  const totalRemainingPoints = recharges.reduce((s, u) => s + u.remainingPointsNum, 0);
  const inactive30dAccounts = accounts.filter(
    (a) => a.daysInactiveNum !== null && a.daysInactiveNum >= 30
  ).length;

  const writeMode = detectTmgtWriteMode();

  return {
    sheetId: TMGT_SHEET_ID,
    lastUpdated: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    canWrite: writeMode !== 'readonly',
    writeMode,
    items,
    categories: Array.from(categorySet),
    servers,
    recharges,
    rechargeRedemptionHeaders,
    accounts,
    summary: {
      totalItems: items.length,
      totalServers: servers.length,
      newestServer: servers[0]?.name || 'N/A',
      totalRechargeUsers: recharges.length,
      totalTopupVnd,
      totalPointsSum,
      totalRemainingPoints,
      totalAccounts: accounts.length,
      inactive30dAccounts,
    },
  };
}

export async function fetchTmgtSheetsData(): Promise<TmgtSheetsPayload> {
  const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL?.trim();
  const secret = process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '';

  if (scriptUrl) {
    try {
      const res = await httpsRequestText(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'readAll', secret }),
        timeoutMs: 20000,
        retries: 1,
      });
      if (res.status >= 200 && res.status < 300) {
        const parsed = JSON.parse(res.text) as { ok?: boolean; snapshot?: AppsScriptTabsSnapshot };
        if (parsed.ok && parsed.snapshot?.items && parsed.snapshot?.servers && parsed.snapshot?.recharges && parsed.snapshot?.accounts) {
          return buildTmgtPayloadFromRows(
            parsed.snapshot.items,
            parsed.snapshot.servers,
            parsed.snapshot.recharges,
            parsed.snapshot.accounts,
            parsed.snapshot.rechargeNotes
          );
        }
      }
    } catch (err) {
      console.warn('Apps Script readAll fallback to CSV:', err);
    }
  }

  const [itemRows, serverRows, rechargeRows, accountRows] = await Promise.all([
    fetchTabCsv(TMGT_SHEET_GIDS.items),
    fetchTabCsv(TMGT_SHEET_GIDS.servers),
    fetchTabCsv(TMGT_SHEET_GIDS.recharges),
    fetchTabCsv(TMGT_SHEET_GIDS.accounts),
  ]);
  return buildTmgtPayloadFromRows(itemRows, serverRows, rechargeRows, accountRows);
}

export interface TmgtMutationPayload {
  action: 'add' | 'update' | 'delete' | 'cleanup';
  sheet: TmgtSheetKey;
  rowIndex?: number;
  values?: (string | null)[];
  notes?: Record<number, string>;
  secondaryAdd?: {
    sheet: TmgtSheetKey;
    values: (string | null)[];
    notes?: Record<number, string>;
  };
  secondaryDelete?: {
    sheet: TmgtSheetKey;
    matchColIndex: number;
    matchValue: string;
  };
  serverUserSync?: {
    serverName: string;
    userName: string;
  };
  serverUserDelete?: {
    serverName?: string;
    userName: string;
  };
}

export async function mutateTmgtSheet(
  payload: TmgtMutationPayload
): Promise<{
  ok: true;
  mode: TmgtWriteMode;
  data?: TmgtSheetsPayload;
  deletedRows?: number;
  syncedServer?: string;
  removedFromServers?: string[];
}> {
  const writeMode = detectTmgtWriteMode();
  if (writeMode === 'readonly') {
    throw new Error('READONLY_NO_CREDENTIALS');
  }

  const gid = TMGT_SHEET_GIDS[payload.sheet];
  const sheetName = TMGT_SHEET_NAMES[payload.sheet];
  if (!gid || !sheetName) {
    throw new Error('Tab Google Sheet không hợp lệ');
  }

  if ((payload.action === 'update' || payload.action === 'delete') && (!payload.rowIndex || payload.rowIndex < 2)) {
    throw new Error('Thiếu rowIndex hợp lệ để sửa/xóa');
  }

  // Option A: Google Apps Script Webhook
  if (writeMode === 'apps_script') {
    const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL!.trim();
    const secret = process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '';
    const secondaryPayload =
      payload.action === 'add' && payload.secondaryAdd
        ? {
            gid: TMGT_SHEET_GIDS[payload.secondaryAdd.sheet],
            sheetName: TMGT_SHEET_NAMES[payload.secondaryAdd.sheet],
            values: payload.secondaryAdd.values || [],
            notes: payload.secondaryAdd.notes,
          }
        : undefined;

    const secondaryDeletePayload =
      payload.action === 'delete' && payload.secondaryDelete && payload.secondaryDelete.matchValue.trim()
        ? {
            gid: TMGT_SHEET_GIDS[payload.secondaryDelete.sheet],
            sheetName: TMGT_SHEET_NAMES[payload.secondaryDelete.sheet],
            matchColIndex: payload.secondaryDelete.matchColIndex,
            matchValue: payload.secondaryDelete.matchValue.trim(),
          }
        : undefined;

    const serverUserSyncPayload =
      payload.action === 'add' &&
      payload.serverUserSync?.serverName?.trim() &&
      payload.serverUserSync?.userName?.trim()
        ? {
            serverName: payload.serverUserSync.serverName.trim(),
            userName: payload.serverUserSync.userName.trim(),
          }
        : undefined;

    const serverUserDeletePayload =
      payload.action === 'delete' && payload.serverUserDelete?.userName?.trim()
        ? {
            serverName: payload.serverUserDelete.serverName?.trim() || undefined,
            userName: payload.serverUserDelete.userName.trim(),
          }
        : undefined;

    const res = await httpsRequestText(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: payload.action,
        gid,
        sheetName,
        rowIndex: payload.rowIndex,
        values: payload.values || [],
        notes: payload.notes,
        secondaryAdd: secondaryPayload,
        secondaryDelete: secondaryDeletePayload,
        serverUserSync: serverUserSyncPayload,
        serverUserDelete: serverUserDeletePayload,
        secret,
      }),
      timeoutMs: 25000,
      retries: 1,
    });

    const text = res.text;
    let parsed: {
      ok?: boolean;
      error?: string;
      deletedRows?: number;
      syncedServer?: string | null;
      removedFromServers?: string[];
      snapshot?: AppsScriptTabsSnapshot;
    } = {};
    try {
      parsed = JSON.parse(text);
    } catch {}

    if (res.status === 401 || res.status === 403 || (!parsed.ok && text.includes('accounts.google.com'))) {
      throw new Error(
        `Apps Script chưa được cấp quyền Web App (HTTP ${res.status}). Hãy mở Apps Script Editor → Triển khai → Quản lý bản triển khai → Cấp quyền truy cập 1 lần.`
      );
    }

    if (res.status < 200 || res.status >= 300 || parsed.error) {
      throw new Error(parsed.error || `Apps Script lỗi HTTP ${res.status}`);
    }

    let data: TmgtSheetsPayload | undefined;
    if (parsed.snapshot?.items && parsed.snapshot?.servers && parsed.snapshot?.recharges && parsed.snapshot?.accounts) {
      data = buildTmgtPayloadFromRows(
        parsed.snapshot.items,
        parsed.snapshot.servers,
        parsed.snapshot.recharges,
        parsed.snapshot.accounts,
        parsed.snapshot.rechargeNotes
      );
    }

    return {
      ok: true,
      mode: 'apps_script',
      data,
      deletedRows: parsed.deletedRows,
      syncedServer: parsed.syncedServer || undefined,
      removedFromServers: Array.isArray(parsed.removedFromServers) ? parsed.removedFromServers : undefined,
    };
  }

  if (payload.action === 'cleanup') {
    throw new Error('Tính năng dọn dòng trống chỉ hỗ trợ qua Google Apps Script.');
  }

  // Option B: Google Service Account API v4
  const auth = getServiceAccountAuth(false);
  if (!auth) throw new Error('Service Account không hợp lệ');
  const sheets = google.sheets({ version: 'v4', auth });
  const quotedName = `'${sheetName.replace(/'/g, "''")}'`;

  if (payload.action === 'add') {
    const rawVals = payload.values || [];
    await sheets.spreadsheets.values.append({
      spreadsheetId: TMGT_SHEET_ID,
      range: `${quotedName}!A1`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [rawVals.map((v) => (v === null || v === undefined ? '' : v))] },
    });

    if (payload.secondaryAdd && TMGT_SHEET_NAMES[payload.secondaryAdd.sheet]) {
      const secName = `'${TMGT_SHEET_NAMES[payload.secondaryAdd.sheet].replace(/'/g, "''")}'`;
      await sheets.spreadsheets.values.append({
        spreadsheetId: TMGT_SHEET_ID,
        range: `${secName}!A1`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [payload.secondaryAdd.values.map((v) => (v === null || v === undefined ? '' : v))],
        },
      });
    }
    return { ok: true, mode: 'service_account' };
  }

  if (payload.action === 'update') {
    const rIdx = payload.rowIndex!;
    const rawVals = payload.values || [];
    const colToA1 = (colNum: number) => {
      let n = colNum;
      let s = '';
      while (n > 0) {
        const mod = (n - 1) % 26;
        s = String.fromCharCode(65 + mod) + s;
        n = Math.floor((n - 1) / 26);
      }
      return s;
    };
    const dataUpdates: { range: string; values: string[][] }[] = [];
    let segStart = -1;
    let segVals: string[] = [];
    const flush = (endIdx: number) => {
      if (segStart !== -1 && segVals.length > 0) {
        const startCol = colToA1(segStart + 1);
        const endCol = colToA1(endIdx);
        dataUpdates.push({
          range: `${quotedName}!${startCol}${rIdx}:${endCol}${rIdx}`,
          values: [segVals],
        });
      }
      segStart = -1;
      segVals = [];
    };
    rawVals.forEach((v, idx) => {
      if (v === null || v === undefined) {
        flush(idx);
      } else {
        if (segStart === -1) segStart = idx;
        segVals.push(v);
      }
    });
    flush(rawVals.length);

    if (dataUpdates.length > 0) {
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: TMGT_SHEET_ID,
        requestBody: { valueInputOption: 'USER_ENTERED', data: dataUpdates },
      });
    }
    return { ok: true, mode: 'service_account' };
  }

  // delete
  const rIdx = payload.rowIndex!;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: TMGT_SHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: Number(gid),
              dimension: 'ROWS',
              startIndex: rIdx - 1,
              endIndex: rIdx,
            },
          },
        },
      ],
    },
  });

  if (payload.secondaryDelete && payload.secondaryDelete.matchValue.trim()) {
    const secSheet = payload.secondaryDelete.sheet;
    const secName = `'${TMGT_SHEET_NAMES[secSheet].replace(/'/g, "''")}'`;
    const secGid = Number(TMGT_SHEET_GIDS[secSheet]);
    const targetNorm = payload.secondaryDelete.matchValue.trim().toLowerCase();
    const colLetter = String.fromCharCode(65 + payload.secondaryDelete.matchColIndex);
    const colRes = await sheets.spreadsheets.values.get({
      spreadsheetId: TMGT_SHEET_ID,
      range: `${secName}!${colLetter}:${colLetter}`,
    });
    const rows = colRes.data.values || [];
    const deleteRequests = [];
    for (let r = rows.length - 1; r >= 1; r--) {
      if (String(rows[r]?.[0] || '').trim().toLowerCase() === targetNorm) {
        deleteRequests.push({
          deleteDimension: {
            range: {
              sheetId: secGid,
              dimension: 'ROWS',
              startIndex: r,
              endIndex: r + 1,
            },
          },
        });
      }
    }
    if (deleteRequests.length > 0) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: TMGT_SHEET_ID,
        requestBody: { requests: deleteRequests },
      });
    }
  }

  return { ok: true, mode: 'service_account' };
}
