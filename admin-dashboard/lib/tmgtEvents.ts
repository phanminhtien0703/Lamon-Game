import { google } from 'googleapis';
import { TMGT_SHEET_ID } from './tmgtTypes';
import { httpsRequestText } from './tmgtHttp';
import {
  EVENT_SHEET_HEADERS,
  eventToSheetRow,
  normalizeItemName,
  sheetRowToEvent,
  type ParsedEvent,
} from './tmgtEventParser';

export const TMGT_EVENTS_SHEET_NAME = process.env.TMGT_EVENTS_SHEET_NAME || 'SỰ KIỆN FANPAGE';

/** Link CSV đã publish của tab "ẢNH TOÀN BỘ VẬT PHẨM TMGT" (trang công khai cũng dùng link này). */
const ITEM_IMAGES_CSV_URL =
  process.env.TMGT_ITEM_IMAGES_CSV_URL ||
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vRrY1AK4tcg5If5_3SDXSPtmRh5enVqcGSDLsZMXSTxRrmn59G4I51iVvK9R6Z9LnHGz0__LBaTU-y0/pub?gid=318962728&single=true&output=csv';

/** Link CSV đã publish của tab "SỰ KIỆN FANPAGE" (có thể ghi đè bằng biến môi trường). */
const EVENTS_CSV_URL =
  process.env.TMGT_EVENTS_CSV_URL ||
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vRrY1AK4tcg5If5_3SDXSPtmRh5enVqcGSDLsZMXSTxRrmn59G4I51iVvK9R6Z9LnHGz0__LBaTU-y0/pub?gid=1842281593&single=true&output=csv';

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let val = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '"') {
      if (inQ && next === '"') {
        val += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === ',' && !inQ) {
      row.push(val);
      val = '';
    } else if ((ch === '\r' || ch === '\n') && !inQ) {
      if (ch === '\r' && next === '\n') i++;
      row.push(val);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      val = '';
    } else {
      val += ch;
    }
  }
  if (val || row.length) {
    row.push(val);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  return rows;
}

async function fetchCsvRows(url: string): Promise<string[][]> {
  const res = await httpsRequestText(url, { timeoutMs: 20000, retries: 1 });
  if (res.status < 200 || res.status >= 300 || /^\s*<!DOCTYPE/i.test(res.text)) {
    throw new Error(`Không đọc được CSV (HTTP ${res.status})`);
  }
  return parseCsv(res.text);
}

export const ITEM_IMAGES_SHEET_NAME = process.env.TMGT_ITEM_IMAGES_SHEET_NAME || 'ẢNH TOÀN BỘ VẬT PHẨM TMGT';

/** Đọc tab ảnh: tên (đã chuẩn hoá) đã có link, và tên gốc của các dòng có tên nhưng thiếu link. */
export async function fetchItemImageState(): Promise<{ have: Set<string>; noLink: Map<string, string> }> {
  const rows = await fetchCsvRows(ITEM_IMAGES_CSV_URL);
  const have = new Set<string>();
  const noLink = new Map<string, string>();
  rows.slice(1).forEach((r) => {
    const name = (r[0] || '').trim();
    const link = (r[1] || '').trim();
    if (!name) return;
    const key = normalizeItemName(name);
    if (/^https?:\/\//i.test(link.split(/[\r\n;,|]+/)[0] || '')) have.add(key);
    else noLink.set(key, name);
  });
  return { have, noLink };
}

/** Danh sách tên vật phẩm đã có link ảnh trong tab ảnh (đã chuẩn hoá để so khớp). */
export async function fetchItemsWithImages(): Promise<string[]> {
  const rows = await fetchCsvRows(ITEM_IMAGES_CSV_URL);
  const names: string[] = [];
  rows.slice(1).forEach((r) => {
    const name = (r[0] || '').trim();
    const link = (r[1] || '').trim();
    if (name && /^https?:\/\//i.test(link.split(/[\r\n;,|]+/)[0] || '')) names.push(normalizeItemName(name));
  });
  return names;
}

/** ID các sự kiện đã có (để chặn trùng). Trả null nếu chưa cấu hình link CSV của tab sự kiện. */
export async function fetchExistingEventIds(): Promise<string[] | null> {
  if (!EVENTS_CSV_URL) return null;
  const rows = await fetchCsvRows(EVENTS_CSV_URL);
  return rows.slice(1).map((r) => (r[0] || '').trim()).filter(Boolean);
}

/** Toàn bộ sự kiện trong tab (để theo dõi trong dashboard). Null nếu chưa có link CSV. */
export async function fetchAllEvents(): Promise<ParsedEvent[] | null> {
  if (!EVENTS_CSV_URL) return null;
  const rows = await fetchCsvRows(EVENTS_CSV_URL);
  return rows
    .slice(1)
    .filter((r) => (r[0] || '').trim())
    .map((r) => sheetRowToEvent(r));
}

/** Văn bản thuần: thêm dấu ' để Google Sheet không tự đổi thành ngày/công thức. */
function asTextCell(value: string, force = false): string {
  const v = String(value ?? '');
  if (!v) return '';
  if (force || /^[-=+@]/.test(v)) return "'" + v.replace(/^'+/, '');
  return v;
}

function buildSheetValues(ev: ParsedEvent): string[] {
  const row = eventToSheetRow(ev);
  // Cột BẮT ĐẦU (3) và KẾT THÚC (4) luôn giữ dạng chữ "YYYY-MM-DD HH:mm"
  return row.map((cell, idx) => asTextCell(cell, idx === 3 || idx === 4));
}

export async function appendEventToSheet(ev: ParsedEvent): Promise<{ mode: 'apps_script' | 'service_account' }> {
  const values = buildSheetValues(ev);
  if (values.length !== EVENT_SHEET_HEADERS.length) {
    throw new Error('Số cột sự kiện không khớp tiêu đề tab.');
  }

  const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL?.trim();
  if (scriptUrl) {
    const res = await httpsRequestText(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add',
        lean: true,
        sheetName: TMGT_EVENTS_SHEET_NAME,
        values,
        secret: process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '',
      }),
      timeoutMs: 25000,
      retries: 0, // ghi sheet: không tự gửi lại để tránh trùng dòng
    });
    let parsed: { ok?: boolean; error?: string } = {};
    try {
      parsed = JSON.parse(res.text);
    } catch {}
    if (res.status === 401 || res.status === 403 || res.text.includes('accounts.google.com')) {
      throw new Error('Apps Script chưa được cấp quyền Web App.');
    }
    if (res.status < 200 || res.status >= 300 || parsed.error || !parsed.ok) {
      throw new Error(parsed.error || `Apps Script lỗi HTTP ${res.status}`);
    }
    return { mode: 'apps_script' };
  }

  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;
  if (!clientEmail || !rawKey) throw new Error('READONLY_NO_CREDENTIALS');
  const auth = new google.auth.JWT({
    email: clientEmail,
    key: rawKey.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const sheets = google.sheets({ version: 'v4', auth });
  await sheets.spreadsheets.values.append({
    spreadsheetId: TMGT_SHEET_ID,
    range: `'${TMGT_EVENTS_SHEET_NAME.replace(/'/g, "''")}'!A1`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [values] },
  });
  return { mode: 'service_account' };
}

/** Sửa/xoá 1 dòng sự kiện qua Apps Script, tìm dòng theo cột ID (không phụ thuộc số thứ tự dòng). */
async function callSheetRowAction(
  sheetName: string,
  action: 'update' | 'delete',
  firstCol: string,
  values?: string[]
): Promise<void> {
  const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL?.trim();
  if (!scriptUrl) throw new Error('READONLY_NO_CREDENTIALS');
  const res = await httpsRequestText(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action,
      lean: true,
      sheetName,
      rowIndex: 2,
      match: { 0: firstCol },
      ...(values ? { values } : {}),
      secret: process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '',
    }),
    timeoutMs: 25000,
    retries: 0,
  });
  let parsed: { ok?: boolean; error?: string; code?: string } = {};
  try {
    parsed = JSON.parse(res.text);
  } catch {}
  if (res.status === 401 || res.status === 403 || res.text.includes('accounts.google.com')) {
    throw new Error('Apps Script chưa được cấp quyền Web App.');
  }
  if (parsed.code === 'ROW_MISMATCH') throw new Error('EVENT_ROW_NOT_FOUND');
  if (res.status < 200 || res.status >= 300 || parsed.error || !parsed.ok) {
    throw new Error(parsed.error || `Apps Script lỗi HTTP ${res.status}`);
  }
}

export async function updateEventInSheet(originalId: string, ev: ParsedEvent): Promise<void> {
  const values = buildSheetValues(ev);
  if (values.length !== EVENT_SHEET_HEADERS.length) throw new Error('Số cột sự kiện không khớp tiêu đề tab.');
  await callSheetRowAction(TMGT_EVENTS_SHEET_NAME, 'update', originalId, values);
}

export async function deleteEventFromSheet(originalId: string): Promise<void> {
  await callSheetRowAction(TMGT_EVENTS_SHEET_NAME, 'delete', originalId);
}

/** Chuẩn hoá link Google Drive về dạng .../file/d/ID/view; trả null nếu không phải link Drive hợp lệ. */
export function normalizeDriveLink(raw: string): string | null {
  const t = raw.trim();
  const m =
    t.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})/i) ||
    t.match(/^https:\/\/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]{10,})/i);
  return m ? `https://drive.google.com/file/d/${m[1]}/view?usp=drive_link` : null;
}

/**
 * Gắn link ảnh cho 1 vật phẩm trong tab ảnh toàn bộ vật phẩm:
 * dòng đã có tên (thiếu link) -> điền link vào dòng đó; chưa có -> thêm dòng mới.
 */
export async function setItemImageLink(name: string, link: string, existingName?: string): Promise<void> {
  const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL?.trim();
  if (!scriptUrl) throw new Error('READONLY_NO_CREDENTIALS');
  if (existingName) {
    await callSheetRowAction(ITEM_IMAGES_SHEET_NAME, 'update', existingName, [existingName, link]);
    return;
  }
  const res = await httpsRequestText(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'add',
      lean: true,
      sheetName: ITEM_IMAGES_SHEET_NAME,
      values: [asTextCell(name), link],
      secret: process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '',
    }),
    timeoutMs: 25000,
    retries: 0,
  });
  let parsed: { ok?: boolean; error?: string } = {};
  try {
    parsed = JSON.parse(res.text);
  } catch {}
  if (res.status < 200 || res.status >= 300 || parsed.error || !parsed.ok) {
    throw new Error(parsed.error || `Apps Script lỗi HTTP ${res.status}`);
  }
}

/** Gửi ảnh (base64) cho Apps Script lưu vào thư mục Drive; trả về link Drive. */
export async function uploadItemImageToDrive(fileName: string, mimeType: string, base64: string): Promise<string> {
  const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL?.trim();
  if (!scriptUrl) throw new Error('READONLY_NO_CREDENTIALS');
  const res = await httpsRequestText(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'uploadImage',
      fileName,
      mimeType,
      base64,
      secret: process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '',
    }),
    timeoutMs: 60000,
    retries: 0,
  });
  let parsed: { ok?: boolean; error?: string; link?: string } = {};
  try {
    parsed = JSON.parse(res.text);
  } catch {}
  if (res.status === 401 || res.status === 403 || res.text.includes('accounts.google.com')) {
    throw new Error('Apps Script chưa được cấp quyền Web App.');
  }
  // Bản Apps Script cũ chưa có action uploadImage -> rơi vào nhánh "Sheet not found"
  if (parsed.error === 'Sheet not found' || /Unknown action/i.test(parsed.error || '')) {
    throw new Error('APPS_SCRIPT_OUTDATED');
  }
  if (res.status < 200 || res.status >= 300 || parsed.error || !parsed.ok || !parsed.link) {
    throw new Error(parsed.error || `Apps Script lỗi HTTP ${res.status}`);
  }
  return parsed.link;
}
