import type {
  TmgtExchangeItem,
  TmgtServerItem,
  TmgtRechargeUser,
  TmgtAccountUser,
  TmgtSheetKey,
} from '@/lib/tmgtSheets';
import { joinRedemptionNote, redemptionTimestamp } from '@/lib/redemptionNote';
import { rowMatchFor, type TmgtRowMatch } from '@/lib/tmgtRowMatch';
import { DEFAULT_ACCOUNT_STATUS } from '@/lib/tmgtAccountStatus';

export type CrudTargetRecord =
  | { sheet: 'items'; data?: TmgtExchangeItem }
  | { sheet: 'servers'; data?: TmgtServerItem }
  | { sheet: 'recharges'; data?: TmgtRechargeUser }
  | { sheet: 'accounts'; data?: TmgtAccountUser };

export type CrudMode = 'add' | 'edit';
export type CellValue = string | null;

export interface ItemForm {
  category: string;
  name: string;
  points: string;
  image: string;
}

export interface ServerForm {
  name: string;
  openDate: string;
  users: string[];
}

export interface RedemptionEntry {
  value: string;
  note: string;
  /** Ngày đổi đã lưu; dòng mới thêm sẽ được đóng dấu khi lưu. */
  date?: string;
  isNew?: boolean;
}

export interface RechargeForm {
  character: string;
  account: string;
  characterId: string;
  topup: string;
  entries: RedemptionEntry[];
  syncToAccUser: boolean;
  syncToServerSheet: boolean;
}

/** Also holds the extra Tài Khoản User fields typed in the recharge "sync to Tài Khoản User" panel. */
export interface AccountForm {
  character: string;
  account: string;
  characterId: string;
  password: string;
  device: string;
  lastLogin: string;
  facebook: string;
  zalo: string;
  status: string;
}

export const CRUD_SHEET_TITLES: Record<CrudTargetRecord['sheet'], string> = {
  items: 'Vật Phẩm Quy Đổi',
  servers: 'Server',
  recharges: 'Điểm Nạp User',
  accounts: 'Tài Khoản User',
};

/** First redemption column on ĐIỂM NẠP USER (column G); notes are keyed by this 0-based index. */
const REDEMPTION_START_COL = 6;
const MIN_REDEMPTION_SLOTS = 14;
/** Server rows always write at least this many user columns so stale names get cleared. */
const MIN_SERVER_USER_SLOTS = 4;
const DEFAULT_DEVICE = 'Android';

export const emptyRedemptionEntry = (): RedemptionEntry => ({ value: '', note: '', isNew: true });

export const initItemForm = (d: TmgtExchangeItem | undefined, categories: string[]): ItemForm => ({
  category: d?.category || categories[0] || '',
  name: d?.name || '',
  points: d?.points || '',
  image: d?.imageUrl || '',
});

export const initServerForm = (d?: TmgtServerItem): ServerForm => ({
  name: d?.name || '',
  openDate: d?.openDate || '',
  users: d?.users?.length ? d.users : [],
});

export const initRechargeForm = (d: TmgtRechargeUser | undefined, mode: CrudMode): RechargeForm => ({
  character: d?.character || '',
  account: d?.account || '',
  characterId: d?.characterId || '',
  topup: d?.totalTopup || '',
  entries:
    d?.redemptions && d.redemptions.length > 0
      ? d.redemptions.map((r) => ({ value: r.value === '—' ? '' : r.value, note: r.note || '', date: r.date }))
      : [emptyRedemptionEntry()],
  syncToAccUser: mode === 'add',
  syncToServerSheet: mode === 'add',
});

export const initAccountForm = (d?: TmgtAccountUser): AccountForm => ({
  character: d?.character || '',
  account: d?.account || '',
  characterId: d?.characterId || '',
  password: d?.password || '',
  device: d?.device || DEFAULT_DEVICE,
  lastLogin: d?.lastLogin || '',
  facebook: d?.facebook || '',
  zalo: d?.zalo || '',
  status: d?.status || DEFAULT_ACCOUNT_STATUS,
});

export const getMaxRedemptionSlots = (headers: string[], entries: RedemptionEntry[]) =>
  Math.max(MIN_REDEMPTION_SLOTS, headers.length, entries.length);

const filledEntries = (entries: RedemptionEntry[]) =>
  entries.filter((item) => item.value.trim() || item.note.trim());

export function buildItemValues(f: ItemForm): CellValue[] {
  const image = f.image.trim();
  return [f.category.trim(), f.name.trim(), f.points.trim(), image, image];
}

export function buildServerValues(f: ServerForm, prevUserCount: number): CellValue[] {
  const cleanedUsers = f.users.map((u) => u.trim()).filter(Boolean);
  const userSlotCount = Math.max(MIN_SERVER_USER_SLOTS, prevUserCount, cleanedUsers.length);
  const paddedUsers = Array.from({ length: userSlotCount }, (_, idx) => cleanedUsers[idx] || '');
  return [
    f.name.trim(),
    f.openDate.trim(),
    null, // Server đang ngày bao nhiêu: công thức =TODAY()-B+1 trên Google Sheet
    ...paddedUsers,
  ];
}

export function buildRechargeValues(f: RechargeForm, maxSlots: number): CellValue[] {
  const cleaned = filledEntries(f.entries);
  const slotCount = Math.max(maxSlots, cleaned.length);
  const paddedRed = Array.from({ length: slotCount }, (_, i) => cleaned[i]?.value.trim() || '');
  return [
    f.character.trim(),
    f.account.trim(),
    f.characterId.trim(),
    f.topup.trim(),
    null, // Tổng điểm: công thức trên Google Sheet
    null, // Còn lại: công thức trên Google Sheet
    ...paddedRed,
  ];
}

/** Cell notes per redemption column; empty strings clear notes of removed entries. */
export function buildRechargeNotes(f: RechargeForm, maxSlots: number): Record<number, string> {
  const cleaned = filledEntries(f.entries);
  const slotCount = Math.max(maxSlots, cleaned.length);
  const notesMap: Record<number, string> = {};
  const now = redemptionTimestamp();
  for (let i = 0; i < slotCount; i++) {
    const entry = cleaned[i];
    notesMap[REDEMPTION_START_COL + i] = entry
      ? joinRedemptionNote(entry.note, entry.date || (entry.isNew ? now : undefined))
      : '';
  }
  return notesMap;
}

/** ACC USER row; identity columns come from `identity` so the recharge form can reuse it. */
export function buildAccountValues(
  identity: { character: string; account: string; characterId: string },
  f: AccountForm
): CellValue[] {
  return [
    identity.character.trim(),
    identity.account.trim(),
    identity.characterId.trim(),
    f.password.trim(),
    f.device.trim(),
    f.lastLogin.trim(),
    null, // Số ngày chưa đăng nhập: tự tính bằng công thức trên Google Sheet
    null, // Tổng nạp: tự lấy bằng công thức XLOOKUP theo ID từ sheet Điểm Nạp User
    f.facebook.trim(),
    f.zalo.trim(),
    f.status.trim() || DEFAULT_ACCOUNT_STATUS,
  ];
}

/** Identity of the record being edited (undefined when adding). */
export function rowMatchForCrudTarget(target: CrudTargetRecord): TmgtRowMatch | undefined {
  switch (target.sheet) {
    case 'items':
      return target.data && rowMatchFor.items(target.data);
    case 'servers':
      return target.data && rowMatchFor.servers(target.data);
    case 'recharges':
      return target.data && rowMatchFor.recharges(target.data);
    case 'accounts':
      return target.data && rowMatchFor.accounts(target.data);
  }
}

/** Extracts the server code from character names like "Tên - S203 - TMGT". */
export const detectServerCode = (character: string) => character.match(/\b(S\d+)\b/i)?.[1]?.toUpperCase() || '';

export interface CrudSubmitBody {
  action: 'add' | 'update';
  sheet: TmgtSheetKey;
  rowIndex?: number;
  match?: TmgtRowMatch;
  values: CellValue[];
  notes?: Record<number, string>;
  secondaryAdd?: { sheet: TmgtSheetKey; values: CellValue[] };
  serverUserSync?: { serverName: string; userName: string };
}
