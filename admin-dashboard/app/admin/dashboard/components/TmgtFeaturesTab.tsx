'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, BellRing, CalendarClock, Flame, Layers, Server, Users } from 'lucide-react';
import type {
  TmgtAccountUser,
  TmgtFeatureMilestone,
  TmgtRechargeUser,
  TmgtServerItem,
  TmgtSupportLog,
} from '@/lib/tmgtSheets';
import {
  buildSupportCheckKey,
  buildTodayDayGroups,
  filterServersToPlayingUsers,
  buildUpcomingDayGroups,
  createUserEnricher,
  getLocalDateKey,
  isDormantVip,
  type EnrichedServerUser,
} from '../utils/featureSchedule';
import {
  useOptimisticSupport,
  type DeleteSupportLogFn,
  type SaveSupportLogFn,
} from '../utils/useOptimisticSupport';
import { TodayRadarSection, UpcomingRadarSection } from './TmgtFeatureSections';
import { TmgtFeatureCatalog } from './TmgtFeatureCatalog';
import { TmgtFeatureGalleryModal } from './TmgtFeatureGalleryModal';
import { TmgtSupportNoteModal, type SupportNoteTarget } from './TmgtSupportNoteModal';

type FeatureSubTab = 'today' | 'upcoming' | 'catalog';
type TodayFilterMode = 'all' | 'has_users' | 'vip_only' | 'vip_dormant' | 'unchecked';
type UpcomingFilterMode = 'all' | 'vip_only' | 'vip_dormant';
type TodayGroupMode = 'by_day' | 'by_server';

interface TmgtFeaturesTabProps {
  features: TmgtFeatureMilestone[];
  servers: TmgtServerItem[];
  recharges: TmgtRechargeUser[];
  accounts: TmgtAccountUser[];
  supportLogs: TmgtSupportLog[];
  search: string;
  copiedKey: string | null;
  onCopyText: (value: string, key: string) => void;
  onAddFeature: () => void;
  onEditFeature: (feature: TmgtFeatureMilestone) => void;
  onDeleteFeature: (feature: TmgtFeatureMilestone) => void;
  onSaveSupportLog: SaveSupportLogFn;
  onDeleteSupportLog: DeleteSupportLogFn;
  onOpenAccount?: (userName: string) => void;
  renderHudKpiCard: (opts: {
    title: string;
    value: string | number;
    badge: string;
    subtext: string;
    accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
    icon?: React.ReactNode;
  }) => React.ReactNode;
}

export function TmgtFeaturesTab({
  features,
  servers: allServers,
  recharges,
  accounts,
  supportLogs,
  search,
  copiedKey,
  onCopyText,
  onAddFeature,
  onEditFeature,
  onDeleteFeature,
  onSaveSupportLog,
  onDeleteSupportLog,
  onOpenAccount,
  renderHudKpiCard,
}: TmgtFeaturesTabProps) {
  const [subTab, setSubTab] = useState<FeatureSubTab>('today');
  const [todayFilter, setTodayFilter] = useState<TodayFilterMode>('has_users');
  const [upcomingFilter, setUpcomingFilter] = useState<UpcomingFilterMode>('all');
  const [todayGroup, setTodayGroup] = useState<TodayGroupMode>('by_day');
  const [lookaheadDays, setLookaheadDays] = useState<1 | 3 | 7>(3);
  const [noteTarget, setNoteTarget] = useState<SupportNoteTarget | null>(null);
  const [galleryFeature, setGalleryFeature] = useState<TmgtFeatureMilestone | null>(null);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const {
    effectiveLogMap: supportLogMap,
    pendingCounts,
    toggleSupport: handleToggleSupport,
    saveSupportNote,
  } = useOptimisticSupport({
    supportLogs,
    todayKey,
    onSaveSupportLog,
    onDeleteSupportLog,
  });

  const handleOpenSupportNote = (
    serverName: string,
    user: EnrichedServerUser,
    dayNumber: number
  ) => {
    const key = buildSupportCheckKey(todayKey, serverName, user.name, dayNumber);
    setNoteTarget({ serverName, day: dayNumber, user, existingLog: supportLogMap[key] });
  };

  const handleSaveSupportNote = async (noteText: string) => {
    if (!noteTarget) return;
    const { serverName, day, user } = noteTarget;
    saveSupportNote(serverName, user, day, noteText);
    setNoteTarget(null);
  };

  // Lịch tính năng chỉ hiển thị user đang chơi
  const servers = useMemo(() => filterServersToPlayingUsers(allServers, accounts), [allServers, accounts]);

  const enrichUser = useMemo(() => createUserEnricher(recharges, accounts), [recharges, accounts]);

  const todayGroups = useMemo(
    () => buildTodayDayGroups(features, servers, enrichUser),
    [features, servers, enrichUser]
  );

  const upcomingGroups = useMemo(
    () => buildUpcomingDayGroups(features, servers, enrichUser, lookaheadDays),
    [features, servers, enrichUser, lookaheadDays]
  );

  const stats = useMemo(() => {
    let todayFeatures = 0;
    const serverSet = new Set<string>();
    const serverWithUserSet = new Set<string>();
    let totalUsersToday = 0;
    let vipUsersToday = 0;
    let dormantVipToday = 0;
    let doneCount = 0;

    for (const g of todayGroups) {
      todayFeatures += g.features.length;
      for (const s of g.servers) {
        serverSet.add(s.server.name);
        if (s.users.length > 0) serverWithUserSet.add(s.server.name);
        for (const u of s.users) {
          totalUsersToday++;
          if (u.isVip) vipUsersToday++;
          if (isDormantVip(u)) dormantVipToday++;
          const cKey = buildSupportCheckKey(todayKey, s.server.name, u.name, g.day);
          if (supportLogMap[cKey]) doneCount++;
        }
      }
    }

    const upcomingFeatureCount = upcomingGroups.reduce((sum, g) => sum + g.features.length, 0);
    let dormantVipUpcoming = 0;
    for (const ug of upcomingGroups) {
      for (const s of ug.servers) {
        dormantVipUpcoming += s.users.filter((u) => isDormantVip(u)).length;
      }
    }

    return {
      todayFeatures,
      todayServers: serverSet.size,
      todayServersWithUsers: serverWithUserSet.size,
      totalUsersToday,
      vipUsersToday,
      dormantVipToday,
      dormantVipUpcoming,
      doneCount,
      upcomingFeatureCount,
    };
  }, [todayGroups, upcomingGroups, supportLogMap, todayKey]);

  const filteredDayGroups = useMemo(() => {
    const q = search.toLowerCase().trim();
    const keepUser = (u: EnrichedServerUser, serverName: string, day: number) => {
      if (todayFilter === 'vip_only' && !u.isVip) return false;
      if (todayFilter === 'vip_dormant' && !isDormantVip(u)) return false;
      if (todayFilter === 'unchecked') {
        const key = buildSupportCheckKey(todayKey, serverName, u.name, day);
        if (supportLogMap[key]) return false;
      }
      return true;
    };

    return todayGroups
      .map((g) => {
        const dayHits =
          !q ||
          String(g.day) === q ||
          `ngày ${g.day}`.includes(q) ||
          g.features.some(
            (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
          );

        const filteredServers = g.servers
          .map((s) => {
            const svHits = !q || s.server.name.toLowerCase().includes(q);
            const users = s.users.filter((u) => {
              if (!keepUser(u, s.server.name, g.day)) return false;
              if (
                !dayHits &&
                !svHits &&
                !u.name.toLowerCase().includes(q) &&
                !u.account.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });
            return { server: s.server, users };
          })
          .filter((s) => {
            if (!dayHits && !s.server.name.toLowerCase().includes(q) && s.users.length === 0) {
              return false;
            }
            if (todayFilter !== 'all' && s.users.length === 0) return false;
            return true;
          });

        return { day: g.day, features: g.features, servers: filteredServers };
      })
      .filter((g) => g.servers.length > 0);
  }, [todayGroups, todayFilter, search, supportLogMap, todayKey]);

  const groupedByServerToday = useMemo(() => {
    const list: {
      server: TmgtServerItem;
      features: TmgtFeatureMilestone[];
      users: EnrichedServerUser[];
    }[] = [];
    for (const g of filteredDayGroups) {
      for (const s of g.servers) {
        list.push({ server: s.server, features: g.features, users: s.users });
      }
    }
    return list.sort((a, b) => a.server.daysRunning - b.server.daysRunning);
  }, [filteredDayGroups]);

  const filteredUpcoming = useMemo(() => {
    const q = search.toLowerCase().trim();
    return upcomingGroups
      .map((g) => {
        const fHit =
          !q ||
          String(g.targetDay) === q ||
          g.features.some(
            (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
          );
        const svs = g.servers
          .map((s) => {
            const svHit = !q || s.server.name.toLowerCase().includes(q);
            const users = s.users.filter((u) => {
              if (upcomingFilter === 'vip_only' && !u.isVip) return false;
              if (upcomingFilter === 'vip_dormant' && !isDormantVip(u)) return false;
              if (
                !fHit &&
                !svHit &&
                !u.name.toLowerCase().includes(q) &&
                !u.account.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });
            return { server: s.server, users };
          })
          .filter((s) => {
            if (!fHit && !s.server.name.toLowerCase().includes(q) && s.users.length === 0) return false;
            if (upcomingFilter !== 'all' && s.users.length === 0) return false;
            return true;
          });
        return { ...g, servers: svs };
      })
      .filter((g) => g.servers.length > 0);
  }, [upcomingGroups, upcomingFilter, search]);

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {renderHudKpiCard({
          title: 'Mở Hôm Nay',
          value: stats.todayFeatures,
          badge: 'TODAY',
          subtext: `${stats.todayServers} server chạm mốc hôm nay`,
          accent: 'emerald',
          icon: <Flame className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />,
        })}
        {renderHudKpiCard({
          title: 'Server Có User',
          value: `${stats.todayServersWithUsers}/${stats.todayServers}`,
          badge: 'MÁY CHỦ',
          subtext: 'Server hôm nay mở & có người chơi',
          accent: 'cyan',
          icon: <Server className="w-3.5 h-3.5 text-cyan-300 flex-shrink-0" />,
        })}
        {renderHudKpiCard({
          title: 'User Cần Hỗ Trợ',
          value: `${stats.doneCount}/${stats.totalUsersToday}`,
          badge: `${stats.vipUsersToday} VIP`,
          subtext: 'Checklist CSKH đã nhắn hôm nay',
          accent: 'amber',
          icon: <Users className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />,
        })}
        {renderHudKpiCard({
          title: `Sắp Mở (${lookaheadDays}d)`,
          value: stats.upcomingFeatureCount,
          badge: 'UPCOMING',
          subtext: 'Tính năng sắp mở để báo trước VIP',
          accent: 'indigo',
          icon: <BellRing className="w-3.5 h-3.5 text-indigo-300 flex-shrink-0" />,
        })}
      </div>

      {/* Dormant VIP Alert Banner (when VIPs offline >=7d are on today/upcoming unlock servers) */}
      {(stats.dormantVipToday > 0 || stats.dormantVipUpcoming > 0) && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-400/35 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>
              Phát hiện{' '}
              {stats.dormantVipToday > 0 && (
                <strong className="text-white">{stats.dormantVipToday} VIP nghỉ ≥ 10 ngày</strong>
              )}
              {stats.dormantVipToday > 0 && stats.dormantVipUpcoming > 0 ? ' (hôm nay) và ' : ''}
              {stats.dormantVipUpcoming > 0 && (
                <strong className="text-amber-200">
                  {stats.dormantVipUpcoming} VIP nghỉ ≥ 10 ngày
                </strong>
              )}
              {stats.dormantVipUpcoming > 0 ? ` (sắp mở ${lookaheadDays} ngày tới)` : ' trên server mở tính năng hôm nay'}
              {' '}— nên nhắn kéo user quay lại game!
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {stats.dormantVipToday > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSubTab('today');
                  setTodayFilter('vip_dormant');
                }}
                className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-[11px] font-bold text-rose-100 cursor-pointer transition"
              >
                Lọc VIP ngủ đông (Hôm nay)
              </button>
            )}
            {stats.dormantVipUpcoming > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSubTab('upcoming');
                  setUpcomingFilter('vip_dormant');
                }}
                className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-[11px] font-bold text-amber-100 cursor-pointer transition"
              >
                Lọc VIP ngủ đông (Sắp mở)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single Unified Main HUD Panel */}
      <div className="hud-panel hud-corners rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-[#040c1f] rounded-lg border border-cyan-500/25 gap-1 overflow-x-auto no-scrollbar">
            {[
              { key: 'today' as FeatureSubTab, label: `Hôm Nay Mở Gì (${stats.todayFeatures})`, icon: Flame },
              { key: 'upcoming' as FeatureSubTab, label: `Sắp Mở (${stats.upcomingFeatureCount})`, icon: CalendarClock },
              { key: 'catalog' as FeatureSubTab, label: `Lộ Trình & Kho Mốc (${features.length})`, icon: Layers },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSubTab(t.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition cursor-pointer flex-shrink-0 ${
                    active
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white font-medium'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {subTab === 'today' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-[#040c1f] rounded-lg border border-cyan-500/20 gap-0.5">
                {(
                  [
                    { key: 'has_users', label: 'SV có User' },
                    { key: 'all', label: 'Tất cả' },
                    { key: 'vip_only', label: 'Chỉ VIP' },
                    { key: 'vip_dormant', label: `VIP nghỉ ≥10d${stats.dormantVipToday > 0 ? ` (${stats.dormantVipToday})` : ''}` },
                    { key: 'unchecked', label: 'Chưa hỗ trợ' },
                  ] as { key: TodayFilterMode; label: string }[]
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setTodayFilter(f.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      todayFilter === f.key
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                value={todayGroup}
                onChange={(e) => setTodayGroup(e.target.value as TodayGroupMode)}
                className="px-2.5 py-1.5 rounded-lg bg-[#040c1f] border border-cyan-500/25 text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="by_day" className="bg-[#06132b]">Gom theo Mốc Ngày</option>
                <option value="by_server" className="bg-[#06132b]">Gom theo Server</option>
              </select>
            </div>
          )}

          {subTab === 'upcoming' && (
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <div className="inline-flex items-center p-0.5 bg-[#040c1f] rounded-lg border border-cyan-500/20 gap-0.5">
                {(
                  [
                    { key: 'all', label: 'Tất cả' },
                    { key: 'vip_only', label: 'Chỉ VIP' },
                    { key: 'vip_dormant', label: `VIP nghỉ ≥10d${stats.dormantVipUpcoming > 0 ? ` (${stats.dormantVipUpcoming})` : ''}` },
                  ] as { key: UpcomingFilterMode; label: string }[]
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setUpcomingFilter(f.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      upcomingFilter === f.key
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center p-0.5 bg-[#040c1f] rounded-lg border border-cyan-500/25 gap-0.5">
                {([1, 3, 7] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setLookaheadDays(d)}
                    className={`px-3 py-1 rounded-md text-xs font-mono font-semibold transition cursor-pointer ${
                      lookaheadDays === d
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    +{d} ngày tới
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {subTab === 'today' && (
          <TodayRadarSection
            todayKey={todayKey}
            todayGroup={todayGroup}
            filteredDayGroups={filteredDayGroups}
            groupedByServerToday={groupedByServerToday}
            supportLogMap={supportLogMap}
            pendingCounts={pendingCounts}
            onToggleCheck={handleToggleSupport}
            onOpenSupportNote={handleOpenSupportNote}
            copiedKey={copiedKey}
            onCopyText={onCopyText}
            onOpenGallery={setGalleryFeature}
            onOpenAccount={onOpenAccount}
          />
        )}

        {subTab === 'upcoming' && (
          <UpcomingRadarSection
            lookaheadDays={lookaheadDays}
            filteredUpcoming={filteredUpcoming}
            copiedKey={copiedKey}
            onCopyText={onCopyText}
            onOpenGallery={setGalleryFeature}
            onOpenAccount={onOpenAccount}
          />
        )}

        {subTab === 'catalog' && (
          <TmgtFeatureCatalog
            features={features}
            servers={servers}
            search={search}
            onAddFeature={onAddFeature}
            onEditFeature={onEditFeature}
            onDeleteFeature={onDeleteFeature}
            onOpenGallery={setGalleryFeature}
          />
        )}
      </div>

      <TmgtFeatureGalleryModal
        feature={galleryFeature}
        servers={servers}
        copiedKey={copiedKey}
        onCopyText={onCopyText}
        onEdit={onEditFeature}
        onClose={() => setGalleryFeature(null)}
      />

      <TmgtSupportNoteModal
        target={noteTarget}
        saving={false}
        onClose={() => setNoteTarget(null)}
        onSave={handleSaveSupportNote}
      />
    </div>
  );
}
