import type {
  TmgtSheetsPayload,
  TmgtExchangeItem,
  TmgtServerItem,
  TmgtRechargeUser,
  TmgtAccountUser,
} from '@/lib/tmgtSheets';
import type { TmgtSheetTabKey } from '../components/tmgtSheetTabs';

type CsvCell = string | number;

export interface CsvTable {
  name: string;
  headers: string[];
  rows: CsvCell[][];
}

/** First redemption column on the ĐIỂM NẠP USER sheet (column G). */
const REDEMPTION_START_COL = 6;

function buildServersTable(servers: TmgtServerItem[]): CsvTable {
  const maxUsers = Math.max(1, ...servers.map((s) => s.users.length));
  const userHeaders = Array.from({ length: maxUsers }, (_, idx) => `User ${idx + 1}`);
  return {
    name: 'tmgt-servers',
    headers: ['Tên Server', 'Ngày Mở', 'Số Ngày Hoạt Động', ...userHeaders],
    rows: servers.map((s) => [
      s.name,
      s.openDate,
      s.daysRunning,
      ...Array.from({ length: maxUsers }, (_, idx) => s.users[idx] || ''),
    ]),
  };
}

function buildRechargesTable(recharges: TmgtRechargeUser[], dynHeaders: string[]): CsvTable {
  return {
    name: 'tmgt-diem-nap',
    headers: [
      'Nhân Vật',
      'Tài Khoản',
      'ID',
      'Tổng Nạp',
      'Tổng Điểm',
      'Còn Lại',
      ...dynHeaders,
      'Ghi Chú Quy Đổi (Notes)',
    ],
    rows: recharges.map((u) => {
      const byCol = new Map<number, string>();
      u.redemptions.forEach((r, idx) => {
        const cIdx = typeof r.colIndex === 'number' ? r.colIndex : REDEMPTION_START_COL + idx;
        byCol.set(cIdx, r.value);
      });
      const dynCols = dynHeaders.map((_, idx) => byCol.get(REDEMPTION_START_COL + idx) || '');
      const notesSummary = u.redemptions
        .filter((r) => Boolean(r.note))
        .map((r) => `[${r.label}] ${r.note}`)
        .join('\n---\n');
      return [u.character, u.account, u.characterId, u.totalTopup, u.totalPoints, u.remainingPoints, ...dynCols, notesSummary];
    }),
  };
}

/** Builds the CSV table for the active tab from the currently filtered rows (features export all rows). */
export function buildTmgtSheetCsvTable(
  tab: TmgtSheetTabKey,
  data: TmgtSheetsPayload,
  filtered: {
    items: TmgtExchangeItem[];
    servers: TmgtServerItem[];
    recharges: TmgtRechargeUser[];
    accounts: TmgtAccountUser[];
  }
): CsvTable {
  switch (tab) {
    case 'sheet_items':
      return {
        name: 'tmgt-vat-pham',
        headers: ['Loại', 'Tên Vật Phẩm', 'Điểm Quy Đổi', 'Liên Kết Ảnh'],
        rows: filtered.items.map((i) => [i.category, i.name, i.points, i.imageUrl]),
      };
    case 'sheet_servers':
      return buildServersTable(filtered.servers);
    case 'sheet_features':
      return {
        name: 'tmgt-tinh-nang-theo-ngay',
        headers: ['Ngày', 'Tên Tính Năng', 'Nhóm', 'Gói / Giá', 'Ảnh', 'Ghi Chú CSKH'],
        rows: (data.features || []).map((f) => [f.day, f.name, f.category, f.packageInfo, f.imageUrl, f.note]),
      };
    case 'sheet_recharges':
      return buildRechargesTable(filtered.recharges, data.rechargeRedemptionHeaders || []);
    default:
      return {
        name: 'tmgt-acc-user',
        headers: ['Nhân Vật', 'Tài Khoản', 'ID', 'Thiết Bị', 'Đăng Nhập Cuối', 'Ngày Chưa Vào', 'Tổng Nạp', 'Facebook', 'Zalo', 'Trạng Thái'],
        rows: filtered.accounts.map((a) => [
          a.character,
          a.account,
          a.characterId,
          a.device,
          a.lastLogin,
          a.daysInactive,
          a.totalTopup,
          a.facebook,
          a.zalo,
          a.status,
        ]),
      };
  }
}

/** Downloads a UTF-8 (BOM) CSV so Excel renders Vietnamese correctly. */
export function downloadCsvTable({ name, headers, rows }: CsvTable): void {
  const escape = (v: CsvCell) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
