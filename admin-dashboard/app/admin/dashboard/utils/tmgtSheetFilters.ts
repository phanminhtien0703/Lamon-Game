import type {
  TmgtExchangeItem,
  TmgtServerItem,
  TmgtRechargeUser,
  TmgtAccountUser,
} from '@/lib/tmgtSheets';
import { isInactivityTracked } from '@/lib/tmgtAccountStatus';
import type { ServerStageFilter } from '../components/TmgtServersTab';

export type ItemSort = 'default' | 'pts_desc' | 'pts_asc';
export type ItemViewMode = 'grid' | 'table';
export type ServerSort = 'newest' | 'oldest';
export type RechargeSort = 'default' | 'newest' | 'topup_desc' | 'remain_desc';
export type AccountFilter = 'all' | 'lt10' | 'gte10' | 'gte15';
export type AccountSort = 'default' | 'newest' | 'topup_desc' | 'inactive_desc' | 'inactive_asc';

const normalizeQuery = (search: string) => search.toLowerCase().trim();

export function filterItems(
  items: TmgtExchangeItem[],
  opts: { search: string; category: string; sort: ItemSort }
): TmgtExchangeItem[] {
  const q = normalizeQuery(opts.search);
  const list = items.filter((it) => {
    if (opts.category !== 'ALL' && it.category !== opts.category) return false;
    if (q && !it.name.toLowerCase().includes(q) && !it.category.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
  if (opts.sort === 'pts_desc') return [...list].sort((a, b) => b.pointsNum - a.pointsNum);
  if (opts.sort === 'pts_asc') return [...list].sort((a, b) => a.pointsNum - b.pointsNum);
  return list;
}

export function computeServerStats(servers: TmgtServerItem[]) {
  const launch = servers.filter((s) => s.daysRunning <= 7).length;
  const growth = servers.filter((s) => s.daysRunning > 7 && s.daysRunning <= 30).length;
  const mature = servers.filter((s) => s.daysRunning > 30).length;
  const withUsers = servers.filter((s) => s.users.length > 0).length;
  const totalUsers = servers.reduce((sum, s) => sum + s.users.length, 0);
  const maxDays = Math.max(...servers.map((s) => s.daysRunning), 1);
  return { launch, growth, mature, withUsers, totalUsers, maxDays };
}

export function filterServers(
  servers: TmgtServerItem[],
  opts: { search: string; stage: ServerStageFilter; sort: ServerSort }
): TmgtServerItem[] {
  const q = normalizeQuery(opts.search);
  const list = servers.filter((sv) => {
    if (opts.stage === 'launch' && sv.daysRunning > 7) return false;
    if (opts.stage === 'growth' && (sv.daysRunning <= 7 || sv.daysRunning > 30)) return false;
    if (opts.stage === 'mature' && sv.daysRunning <= 30) return false;
    if (opts.stage === 'has_users' && sv.users.length === 0) return false;
    if (
      q &&
      !sv.name.toLowerCase().includes(q) &&
      !sv.openDate.toLowerCase().includes(q) &&
      !sv.users.some((u) => u.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });
  return opts.sort === 'oldest'
    ? [...list].sort((a, b) => b.daysRunning - a.daysRunning)
    : [...list].sort((a, b) => a.daysRunning - b.daysRunning);
}

export function filterRecharges(
  recharges: TmgtRechargeUser[],
  opts: { search: string; sort: RechargeSort }
): TmgtRechargeUser[] {
  const q = normalizeQuery(opts.search);
  const list = recharges.filter((u) => {
    if (!q) return true;
    return (
      u.character.toLowerCase().includes(q) ||
      u.account.toLowerCase().includes(q) ||
      u.characterId.toLowerCase().includes(q) ||
      u.redemptions.some((r) => (r.note || '').toLowerCase().includes(q))
    );
  });
  if (opts.sort === 'newest') return [...list].sort((a, b) => b.rowIndex - a.rowIndex);
  if (opts.sort === 'topup_desc') return [...list].sort((a, b) => b.totalTopupNum - a.totalTopupNum);
  if (opts.sort === 'remain_desc') return [...list].sort((a, b) => b.remainingPointsNum - a.remainingPointsNum);
  return list;
}

/** Retention buckets: <10d, >=10d, >=15d inactive. */
export function computeAccountStats(allAccounts: TmgtAccountUser[]) {
  // Acc đã bán / nghỉ game không tính vào thống kê số ngày chưa vào
  const accounts = allAccounts.filter((a) => isInactivityTracked(a.status));
  const inactiveAtLeast = (a: TmgtAccountUser, days: number) =>
    a.daysInactiveNum !== null && a.daysInactiveNum >= days;
  const lt10 = accounts.filter((a) => a.daysInactiveNum !== null && a.daysInactiveNum < 10).length;
  const gte15 = accounts.filter((a) => inactiveAtLeast(a, 15)).length;
  // Nhóm 10–14 ngày (>= 10 và < 15)
  const gte10 = accounts.filter((a) => inactiveAtLeast(a, 10) && !inactiveAtLeast(a, 15)).length;
  return { lt10, gte10, gte15, total: accounts.length || 1 };
}

export function filterAccounts(
  accounts: TmgtAccountUser[],
  opts: { search: string; filter: AccountFilter; sort: AccountSort; status?: string }
): TmgtAccountUser[] {
  const q = normalizeQuery(opts.search);
  const list = accounts.filter((a) => {
    const days = a.daysInactiveNum;
    if (opts.status && opts.status !== 'all' && a.status !== opts.status) return false;
    if (opts.filter !== 'all' && !isInactivityTracked(a.status)) return false;
    if (opts.filter === 'lt10' && (days === null || days >= 10)) return false;
    if (opts.filter === 'gte10' && (days === null || days < 10 || days >= 15)) return false;
    if (opts.filter === 'gte15' && (days === null || days < 15)) return false;
    if (q) {
      return (
        a.character.toLowerCase().includes(q) ||
        a.account.toLowerCase().includes(q) ||
        a.characterId.toLowerCase().includes(q) ||
        a.zalo.toLowerCase().includes(q)
      );
    }
    return true;
  });
  if (opts.sort === 'newest') return [...list].sort((a, b) => b.rowIndex - a.rowIndex);
  if (opts.sort === 'topup_desc') return [...list].sort((a, b) => b.totalTopupNum - a.totalTopupNum);
  if (opts.sort === 'inactive_desc') {
    return [...list].sort((a, b) => (b.daysInactiveNum ?? -1) - (a.daysInactiveNum ?? -1));
  }
  if (opts.sort === 'inactive_asc') {
    return [...list].sort((a, b) => (a.daysInactiveNum ?? 9999) - (b.daysInactiveNum ?? 9999));
  }
  return list;
}

export function buildVipUserNames(recharges: TmgtRechargeUser[]): Set<string> {
  return new Set(recharges.map((r) => r.character.trim().toLowerCase()).filter(Boolean));
}

/** Tài Khoản User rows sharing a characterId — previewed before a recharge row is deleted with sync. */
export function findMatchedAccPreview(accounts: TmgtAccountUser[], characterId: string | undefined) {
  const targetNorm = characterId?.trim().toLowerCase();
  if (!targetNorm) return null;
  const matches = accounts.filter((a) => a.characterId.trim().toLowerCase() === targetNorm);
  if (matches.length === 0) return null;
  return {
    character: matches[0].character || matches[0].account,
    account: matches[0].account,
    count: matches.length,
  };
}

export function findServersContainingUser(servers: TmgtServerItem[], userName: string): string[] {
  const norm = userName.trim().toLowerCase();
  return servers.filter((sv) => sv.users.some((u) => u.trim().toLowerCase() === norm)).map((sv) => sv.name);
}
