/** Trạng thái user trên sheet ACC USER (cột K "Status"). Ô trống được hiểu là "Đang chơi". */
export const ACCOUNT_STATUS_OPTIONS = [
  'Đang chơi',
  'Nghỉ game',
  'Nhảy server',
  'Mất liên lạc',
  'Đã bán acc',
] as const;

export const DEFAULT_ACCOUNT_STATUS = ACCOUNT_STATUS_OPTIONS[0];

/** Maps raw sheet text onto a known status (case-insensitive); unknown custom text is kept as-is. */
export function normalizeAccountStatus(raw: string | undefined | null): string {
  const t = (raw || '').trim();
  if (!t) return DEFAULT_ACCOUNT_STATUS;
  return ACCOUNT_STATUS_OPTIONS.find((o) => o.toLowerCase() === t.toLowerCase()) || t;
}

export const ACCOUNT_STATUS_STYLES: Record<string, string> = {
  'Đang chơi': 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  'Nghỉ game': 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  'Nhảy server': 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35',
  'Mất liên lạc': 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  'Đã bán acc': 'bg-slate-500/20 text-slate-300 border-slate-400/35',
};

/** Status được tính số ngày chưa đăng nhập (thống kê, bộ lọc, badge ngày): Đang chơi và Mất liên lạc. */
export const INACTIVITY_TRACKED_STATUSES: readonly string[] = ['Đang chơi', 'Mất liên lạc'];

export const isInactivityTracked = (status: string) => INACTIVITY_TRACKED_STATUSES.includes(status);

export const accountStatusStyle = (status: string) =>
  ACCOUNT_STATUS_STYLES[status] || 'bg-cyan-500/10 text-cyan-300 border-cyan-400/30';
