import type React from 'react';
import { Package, Server, Coins, Users, Sparkles } from 'lucide-react';
import type { TmgtSheetKey, TmgtSheetsPayload } from '@/lib/tmgtSheets';

export type TmgtSheetTabKey =
  | 'sheet_items'
  | 'sheet_servers'
  | 'sheet_features'
  | 'sheet_recharges'
  | 'sheet_accounts';

export interface TmgtSheetTabMeta {
  key: TmgtSheetTabKey;
  sheetKey: TmgtSheetKey;
  label: string;
  shortLabel: string;
  code: string;
  icon: React.ComponentType<{ className?: string }>;
  searchPlaceholder: string;
  getCount: (summary: TmgtSheetsPayload['summary']) => number;
}

const ACCOUNT_SEARCH_PLACEHOLDER = 'Tìm nhân vật, tài khoản, ID, ghi chú...';

export const SHEET_TABS: TmgtSheetTabMeta[] = [
  {
    key: 'sheet_items',
    sheetKey: 'items',
    label: 'Vật Phẩm Quy Đổi',
    shortLabel: 'Vật Phẩm',
    code: 'VẬT PHẨM',
    icon: Package,
    searchPlaceholder: 'Tìm tên vật phẩm, loại...',
    getCount: (s) => s.totalItems,
  },
  {
    key: 'sheet_servers',
    sheetKey: 'servers',
    label: 'Ngày Mở Server',
    shortLabel: 'Server',
    code: 'MÁY CHỦ',
    icon: Server,
    searchPlaceholder: 'Tìm mã server (S202), ngày hoặc tên User...',
    getCount: (s) => s.totalServers,
  },
  {
    key: 'sheet_features',
    sheetKey: 'features',
    label: 'Lịch Tính Năng',
    shortLabel: 'Tính Năng',
    code: 'TÍNH NĂNG',
    icon: Sparkles,
    searchPlaceholder: 'Tìm tính năng, server (S202), user hoặc ngày...',
    getCount: (s) => s.totalFeatures,
  },
  {
    key: 'sheet_recharges',
    sheetKey: 'recharges',
    label: 'Điểm Nạp User',
    shortLabel: 'Điểm Nạp',
    code: 'ĐIỂM NẠP',
    icon: Coins,
    searchPlaceholder: ACCOUNT_SEARCH_PLACEHOLDER,
    getCount: (s) => s.totalRechargeUsers,
  },
  {
    key: 'sheet_accounts',
    sheetKey: 'accounts',
    label: 'Tài Khoản User',
    shortLabel: 'Tài Khoản',
    code: 'TÀI KHOẢN',
    icon: Users,
    searchPlaceholder: ACCOUNT_SEARCH_PLACEHOLDER,
    getCount: (s) => s.totalAccounts,
  },
];

export function getSheetTabMeta(tab: TmgtSheetTabKey): TmgtSheetTabMeta {
  return SHEET_TABS.find((t) => t.key === tab) || SHEET_TABS[0];
}
