// Đọc/ghi Google Sheet hỗ trợ qua Apps Script của chính Sheet đó (support-form/sheet/Code.js).
// Sheet chứa số Zalo của khách: chỉ dùng phía server, không ghi log nội dung.
import { SUPPORT_STATUSES, type SupportRequest, type SupportStatus } from './supportTypes';

export class SupportRowChangedError extends Error {}

function getConfig() {
  const url = process.env.SUPPORT_SCRIPT_URL?.trim();
  const secret = process.env.SUPPORT_SCRIPT_SECRET?.trim();
  return url && secret ? { url, secret } : null;
}

async function callScript(config: { url: string; secret: string }, payload: Record<string, unknown>) {
  const res = await fetch(config.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, secret: config.secret }),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Apps Script trả HTTP ${res.status}`);
  return (await res.json()) as { ok: boolean; changed?: boolean; rows?: string[][] };
}

// Trả null khi chưa cấu hình
export async function listSupportRequests(): Promise<SupportRequest[] | null> {
  const config = getConfig();
  if (!config) return null;

  const result = await callScript(config, { action: 'list' });
  // Script bản cũ không hiểu 'list' nên không trả về rows
  if (!result.ok || !Array.isArray(result.rows)) throw new Error('Apps Script từ chối hoặc chưa cập nhật');
  const values = result.rows;

  return values
    .map((row, index) => {
      const [time = '', game = '', server = '', character = '', characterId = '', zalo = '', note = '', page = '', status = ''] =
        row.map((cell) => String(cell ?? ''));
      return {
        row: index + 2,
        time,
        game,
        server,
        character,
        characterId,
        zalo,
        note,
        page,
        status: SUPPORT_STATUSES.includes(status as SupportStatus) ? (status as SupportStatus) : 'Mới',
      };
    })
    .filter((item) => item.time || item.zalo)
    .reverse();
}

export async function updateSupportStatus(row: number, time: string, zalo: string, status: SupportStatus) {
  const config = getConfig();
  if (!config) throw new Error('SUPPORT_SCRIPT_URL chưa được cấu hình');

  const result = await callScript(config, { action: 'status', row, time, zalo, status });
  if (result.changed) throw new SupportRowChangedError();
  if (!result.ok) throw new Error('Apps Script từ chối');
}
