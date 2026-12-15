export const TMGT_SHEET_ID =
  process.env.TMGT_SHEET_ID || '16QEoVxN0rJ5SOIbn9GXI7O9n7Fsy1r_RGOornO-k0dE';

export const TMGT_SHEET_GIDS = {
  items: '0',
  servers: '1188325378',
  recharges: '938237423',
  accounts: '393577222',
  features: process.env.TMGT_FEATURES_GID || '501133853',
  supportLogs: process.env.TMGT_SUPPORT_LOGS_GID || '',
} as const;

export const TMGT_SHEET_NAMES = {
  items: 'DANH SÁCH QUY ĐỔI VẬT PHẨM',
  servers: 'NGÀY MỞ SERVER',
  recharges: 'ĐIỂM NẠP USER',
  accounts: 'ACC USER',
  features: 'TÍNH NĂNG THEO NGÀY',
  supportLogs: 'HỖ TRỢ TÍNH NĂNG',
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
  /** Cột K "Status": Đang chơi / Nghỉ game / Nhảy server... (trống = Đang chơi). */
  status: string;
}

export interface TmgtFeatureMilestone {
  rowIndex: number;
  day: number;
  name: string;
  category: string;
  packageInfo: string;
  imageUrl: string;
  imageUrls: string[];
  thumbUrl: string;
  note: string;
}

export interface TmgtSupportLog {
  rowIndex: number;
  dateKey: string;
  serverName: string;
  day: number;
  character: string;
  account: string;
  note: string;
  updatedAt: string;
}

export interface TmgtSheetsPayload {
  sheetId: string;
  featuresGid?: string;
  supportLogsGid?: string;
  lastUpdated: string;
  canWrite: boolean;
  writeMode: TmgtWriteMode;
  items: TmgtExchangeItem[];
  categories: string[];
  servers: TmgtServerItem[];
  recharges: TmgtRechargeUser[];
  rechargeRedemptionHeaders: string[];
  accounts: TmgtAccountUser[];
  features: TmgtFeatureMilestone[];
  supportLogs: TmgtSupportLog[];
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
    totalFeatures: number;
  };
}

export interface TmgtMutationPayload {
  action: 'add' | 'update' | 'delete' | 'cleanup';
  sheet: TmgtSheetKey;
  /** Quick write: skip reading the whole workbook back (the caller already updated its own state). */
  lean?: boolean;
  rowIndex?: number;
  /** Identity of the row at rowIndex (see lib/tmgtRowMatch.ts); checked before update/delete. */
  match?: Record<number, string>;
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
