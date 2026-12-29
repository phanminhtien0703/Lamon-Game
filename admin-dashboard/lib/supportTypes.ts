export const SUPPORT_STATUSES = ['Mới', 'Đang xử lý', 'Đã xong'] as const;

export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export interface SupportRequest {
  row: number;
  time: string;
  game: string;
  server: string;
  character: string;
  characterId: string;
  zalo: string;
  note: string;
  page: string;
  status: SupportStatus;
}
