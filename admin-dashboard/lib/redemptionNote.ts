/**
 * Ngày đổi điểm được lưu ngay trong ghi chú (note) của ô trên Google Sheet,
 * thành một dòng riêng ở cuối. Web tự ghi lúc nhập, người dùng không phải điền.
 */
const STAMP_PREFIX = '🕒 Ngày đổi: ';
const STAMP_LINE = /(?:^|\n)🕒 Ngày đổi: ([^\n]*)\s*$/;

export function splitRedemptionNote(raw: string): { text: string; date?: string } {
  const value = (raw || '').trim();
  const match = value.match(STAMP_LINE);
  if (!match) return { text: value };
  return { text: value.slice(0, match.index).trim(), date: match[1].trim() || undefined };
}

export function joinRedemptionNote(text: string, date?: string): string {
  return [text.trim(), date ? `${STAMP_PREFIX}${date}` : ''].filter(Boolean).join('\n');
}

export function redemptionTimestamp(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** Ghi chú cũ chưa có dấu ngày: thử lấy dòng "Thời gian: dd/mm/yyyy hh:mm" nếu có. */
export function redemptionDate(date: string | undefined, text: string | undefined): string | undefined {
  return date || text?.match(/Thời gian:\s*(\d{1,2}\/\d{1,2}\/\d{4}(?:\s+\d{1,2}:\d{2})?)/)?.[1];
}
