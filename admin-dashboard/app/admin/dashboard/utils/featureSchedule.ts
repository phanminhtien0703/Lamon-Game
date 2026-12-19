import type {
  TmgtAccountUser,
  TmgtFeatureMilestone,
  TmgtRechargeUser,
  TmgtServerItem,
  TmgtSheetsPayload,
  TmgtSupportLog,
} from '@/lib/tmgtSheets';
import { DEFAULT_ACCOUNT_STATUS } from '@/lib/tmgtAccountStatus';

export interface EnrichedServerUser {
  name: string;
  account: string;
  isVip: boolean;
  totalTopup: string;
  totalTopupNum: number;
  remainingPoints: string;
  daysInactiveNum: number | null;
  zalo: string;
  facebook: string;
  device: string;
}

export interface ServerWithEnrichedUsers {
  server: TmgtServerItem;
  users: EnrichedServerUser[];
}

export interface TodayDayGroup {
  day: number;
  features: TmgtFeatureMilestone[];
  servers: ServerWithEnrichedUsers[];
}

export interface UpcomingDayGroup {
  daysUntil: number;
  targetDay: number;
  features: TmgtFeatureMilestone[];
  servers: ServerWithEnrichedUsers[];
}

export interface ServerTimelineItem {
  status: 'opened' | 'today' | 'upcoming';
  deltaDays: number;
  feature: TmgtFeatureMilestone;
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildSupportCheckKey(
  dateKey: string,
  serverName: string,
  userName: string,
  dayNumber: number
): string {
  return `${dateKey}::${serverName.trim().toLowerCase()}::${userName.trim().toLowerCase()}::day${dayNumber}`;
}

export function buildSupportLogMap(supportLogs: TmgtSupportLog[]): Record<string, TmgtSupportLog> {
  const map: Record<string, TmgtSupportLog> = {};
  for (const log of supportLogs) {
    const key = buildSupportCheckKey(log.dateKey, log.serverName, log.character, log.day);
    map[key] = log;
  }
  return map;
}

export function formatSupportTimestamp(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${hh}:${mi} ${dd}/${mm}/${yyyy}`;
}

export function groupFeaturesByDay(
  features: TmgtFeatureMilestone[]
): Map<number, TmgtFeatureMilestone[]> {
  const map = new Map<number, TmgtFeatureMilestone[]>();
  for (const f of features) {
    const list = map.get(f.day) || [];
    list.push(f);
    map.set(f.day, list);
  }
  return map;
}

/**
 * Lịch tính năng chỉ cần user đang chơi: bỏ khỏi danh sách server những user có Tài Khoản User
 * mang status khác "Đang chơi". User chưa có dòng trong Tài Khoản User vẫn giữ lại.
 */
export function filterServersToPlayingUsers(
  servers: TmgtServerItem[],
  accounts: TmgtAccountUser[]
): TmgtServerItem[] {
  const statusByChar = new Map<string, string>();
  for (const a of accounts) {
    const key = a.character.trim().toLowerCase();
    if (key && !statusByChar.has(key)) statusByChar.set(key, a.status);
  }
  return servers.map((sv) => ({
    ...sv,
    users: sv.users.filter((u) => {
      const st = statusByChar.get(u.trim().toLowerCase());
      return st === undefined || st === DEFAULT_ACCOUNT_STATUS;
    }),
  }));
}

export function createUserEnricher(
  recharges: TmgtRechargeUser[],
  accounts: TmgtAccountUser[]
): (userName: string) => EnrichedServerUser {
  const rechargeMap = new Map<string, TmgtRechargeUser>();
  for (const r of recharges) {
    const key = r.character.trim().toLowerCase();
    if (key && !rechargeMap.has(key)) rechargeMap.set(key, r);
  }

  const accountByChar = new Map<string, TmgtAccountUser>();
  const accountById = new Map<string, TmgtAccountUser>();
  for (const a of accounts) {
    const cKey = a.character.trim().toLowerCase();
    const idKey = a.characterId.trim().toLowerCase();
    if (cKey && !accountByChar.has(cKey)) accountByChar.set(cKey, a);
    if (idKey && !accountById.has(idKey)) accountById.set(idKey, a);
  }

  return (userName: string): EnrichedServerUser => {
    const norm = userName.trim().toLowerCase();
    const rc = rechargeMap.get(norm);
    const acc =
      accountByChar.get(norm) ||
      (rc?.characterId ? accountById.get(rc.characterId.trim().toLowerCase()) : undefined);

    return {
      name: userName,
      account: acc?.account || rc?.account || '',
      isVip: Boolean(rc),
      totalTopup: rc?.totalTopup || acc?.totalTopup || '',
      totalTopupNum: rc?.totalTopupNum ?? acc?.totalTopupNum ?? 0,
      remainingPoints: rc?.remainingPoints || '',
      daysInactiveNum: acc?.daysInactiveNum ?? null,
      zalo: acc?.zalo || '',
      facebook: acc?.facebook || '',
      device: acc?.device || '',
    };
  };
}

export function buildTodayDayGroups(
  features: TmgtFeatureMilestone[],
  servers: TmgtServerItem[],
  enrichUser: (name: string) => EnrichedServerUser
): TodayDayGroup[] {
  const featuresByDay = groupFeaturesByDay(features);
  const serversByDay = new Map<number, ServerWithEnrichedUsers[]>();
  for (const sv of servers) {
    const list = serversByDay.get(sv.daysRunning) || [];
    list.push({ server: sv, users: sv.users.map(enrichUser) });
    serversByDay.set(sv.daysRunning, list);
  }

  const groups: TodayDayGroup[] = [];
  const sortedDays = Array.from(featuresByDay.keys()).sort((a, b) => a - b);
  for (const day of sortedDays) {
    const matchedServers = serversByDay.get(day);
    if (matchedServers && matchedServers.length > 0) {
      groups.push({
        day,
        features: featuresByDay.get(day) || [],
        servers: matchedServers,
      });
    }
  }
  return groups;
}

export function buildUpcomingDayGroups(
  features: TmgtFeatureMilestone[],
  servers: TmgtServerItem[],
  enrichUser: (name: string) => EnrichedServerUser,
  maxLookaheadDays = 3
): UpcomingDayGroup[] {
  const featuresByDay = groupFeaturesByDay(features);
  const sortedDays = Array.from(featuresByDay.keys()).sort((a, b) => a - b);
  const results: UpcomingDayGroup[] = [];

  for (let delta = 1; delta <= maxLookaheadDays; delta++) {
    for (const targetDay of sortedDays) {
      const neededRunningDay = targetDay - delta;
      if (neededRunningDay < 1) continue;
      const matched = servers
        .filter((sv) => sv.daysRunning === neededRunningDay)
        .map((sv) => ({ server: sv, users: sv.users.map(enrichUser) }));
      if (matched.length > 0) {
        results.push({
          daysUntil: delta,
          targetDay,
          features: featuresByDay.get(targetDay) || [],
          servers: matched,
        });
      }
    }
  }
  return results;
}

export function buildServerTimeline(
  server: TmgtServerItem,
  features: TmgtFeatureMilestone[]
): ServerTimelineItem[] {
  return features.map((feature) => {
    const deltaDays = feature.day - server.daysRunning;
    const status = deltaDays < 0 ? 'opened' : deltaDays === 0 ? 'today' : 'upcoming';
    return { status, deltaDays, feature };
  });
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export function isDormantVip(user: EnrichedServerUser, minOfflineDays = 10): boolean {
  return user.isVip && user.daysInactiveNum !== null && user.daysInactiveNum >= minOfflineDays;
}

export interface TodaySupportSummary {
  todayFeatureCount: number;
  todayServerCount: number;
  todayUserCount: number;
  todayVipCount: number;
  dormantVipTodayCount: number;
  dormantVipUpcomingCount: number;
  serverHighlights: {
    serverName: string;
    day: number;
    featureCount: number;
    userCount: number;
    vipCount: number;
    dormantVipCount: number;
  }[];
}

export function summarizeTodayFeatureSupport(
  data: TmgtSheetsPayload,
  todayKey = getLocalDateKey()
): TodaySupportSummary {
  const enrich = createUserEnricher(data.recharges || [], data.accounts || []);
  const playingServers = filterServersToPlayingUsers(data.servers || [], data.accounts || []);
  const todayGroups = buildTodayDayGroups(data.features || [], playingServers, enrich);
  const upcomingGroups = buildUpcomingDayGroups(data.features || [], playingServers, enrich, 3);
  const logMap = buildSupportLogMap(data.supportLogs || []);

  let todayFeatureCount = 0;
  let todayServerCount = 0;
  let todayUserCount = 0;
  let todayVipCount = 0;
  let dormantVipTodayCount = 0;
  const serverHighlights: TodaySupportSummary['serverHighlights'] = [];

  for (const g of todayGroups) {
    let dayHasPendingServer = false;
    for (const s of g.servers) {
      if (s.users.length === 0) continue;
      const pendingUsers = s.users.filter(
        (u) => !logMap[buildSupportCheckKey(todayKey, s.server.name, u.name, g.day)]
      );
      if (pendingUsers.length === 0) continue;

      dayHasPendingServer = true;
      todayServerCount++;
      todayUserCount += pendingUsers.length;
      const vipCount = pendingUsers.filter((u) => u.isVip).length;
      const dormantCount = pendingUsers.filter((u) => isDormantVip(u)).length;
      todayVipCount += vipCount;
      dormantVipTodayCount += dormantCount;
      serverHighlights.push({
        serverName: s.server.name,
        day: g.day,
        featureCount: g.features.length,
        userCount: pendingUsers.length,
        vipCount,
        dormantVipCount: dormantCount,
      });
    }
    if (dayHasPendingServer) {
      todayFeatureCount += g.features.length;
    }
  }

  let dormantVipUpcomingCount = 0;
  for (const ug of upcomingGroups) {
    for (const s of ug.servers) {
      dormantVipUpcomingCount += s.users.filter((u) => isDormantVip(u)).length;
    }
  }

  return {
    todayFeatureCount,
    todayServerCount,
    todayUserCount,
    todayVipCount,
    dormantVipTodayCount,
    dormantVipUpcomingCount,
    serverHighlights,
  };
}
