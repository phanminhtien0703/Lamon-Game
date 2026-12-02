import https from 'node:https';
import { TMGT_SHEET_ID, type TmgtSupportLog } from './tmgtTypes';

/**
 * RFC-4180 compatible CSV parser (handles quoted commas & multiline fields)
 */
export function parseCSV(text: string): string[][] {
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

export function parseVnNumber(val: string): number {
  if (!val) return 0;
  const digits = val.replace(/[^\d-]/g, '');
  const n = parseInt(digits, 10);
  return isNaN(n) ? 0 : n;
}

export function toDriveThumbUrl(url: string): string {
  if (!url) return '';
  const m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && m[1]) {
    return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w120`;
  }
  return url;
}

export interface HttpsResponseText {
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

export async function httpsRequestText(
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

export async function fetchTabCsv(gid: string): Promise<string[][]> {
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

/** Normalizes both YYYY-MM-DD and DD/MM/YYYY sheet values to YYYY-MM-DD. */
export function normalizeSupportDateKey(raw: string): string {
  const s = raw.trim().replace(/^'+/, '');
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return s;
}

export function parseSupportLogRows(rows: string[][] = []): TmgtSupportLog[] {
  const logs: TmgtSupportLog[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const dateKey = normalizeSupportDateKey(r[0] || '');
    const serverName = (r[1] || '').trim();
    const day = parseVnNumber(r[2] || '0');
    const character = (r[3] || '').trim();
    if (!dateKey || !serverName || !character || day <= 0) continue;
    logs.push({
      rowIndex: i + 1,
      dateKey,
      serverName,
      day,
      character,
      account: (r[4] || '').trim(),
      note: (r[5] || '').trim(),
      updatedAt: (r[6] || '').trim(),
    });
  }
  return logs;
}
