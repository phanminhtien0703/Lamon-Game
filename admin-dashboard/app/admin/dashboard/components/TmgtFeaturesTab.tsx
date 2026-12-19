'use client';

import React, { useMemo, useState } from 'react';
import { ChevronRight, AlertTriangle, BellRing, CalendarClock, Flame, Layers, Server, Users, Filter } from 'lucide-react';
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
import { TmgtSelect } from './TmgtSelect';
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
    badge?: string;
    subtext?: string;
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
          accent: 'emerald',
          icon: <Flame className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />,
        })}
        {renderHudKpiCard({
          title: 'Server Có User',
          value: `${stats.todayServersWithUsers}/${stats.todayServers}`,
          accent: 'cyan',
          icon: <Server className="w-3.5 h-3.5 text-cyan-300 flex-shrink-0" />,
        })}
        {renderHudKpiCard({
          title: 'User Cần Hỗ Trợ',
          value: `${stats.doneCount}/${stats.totalUsersToday}`,
          badge: `${stats.vipUsersToday} VIP`,
          accent: 'amber',
          icon: <Users className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />,
        })}
        {renderHudKpiCard({
          title: `Sắp Mở (${lookaheadDays} ngày)`,
          value: stats.upcomingFeatureCount,
          accent: 'indigo',
          icon: <BellRing className="w-3.5 h-3.5 text-indigo-300 flex-shrink-0" />,
        })}
      </div>

      {/* VIP nghỉ lâu trên server có tính năng hôm nay / sắp mở: bấm để lọc */}
      {(stats.dormantVipToday > 0 || stats.dormantVipUpcoming > 0) && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-[13px] font-bold text-rose-100">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" aria-hidden="true" />
            <span>VIP nghỉ ≥ 10 ngày, cần nhắn kéo lại</span>
          </div>
          <div className="flex items-stretch gap-2">
            {stats.dormantVipToday > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSubTab('today');
                  setTodayFilter('vip_dormant');
                }}
                className="flex-1 sm:flex-none min-h-[44px] flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 cursor-pointer transition text-left"
              >
                <span>
                  <span className="block text-[11px] text-slate-300 whitespace-nowrap">Hôm nay</span>
                  <span className="block text-sm font-black text-rose-100 whitespace-nowrap">{stats.dormantVipToday} VIP</span>
                </span>
                <ChevronRight className="w-4 h-4 text-rose-300 flex-shrink-0" aria-hidden="true" />
              </button>
            )}
            {stats.dormantVipUpcoming > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSubTab('upcoming');
                  setUpcomingFilter('vip_dormant');
                }}
                className="flex-1 sm:flex-none min-h-[44px] flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 cursor-pointer transition text-left"
              >
                <span>
                  <span className="block text-[11px] text-slate-300 whitespace-nowrap">Sắp mở {lookaheadDays} ngày</span>
                  <span className="block text-sm font-black text-amber-100 whitespace-nowrap">{stats.dormantVipUpcoming} VIP</span>
                </span>
                <ChevronRight className="w-4 h-4 text-amber-300 flex-shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single Unified Main HUD Panel */}
      <div className="hud-panel hud-corners rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-[#040c1f] rounded-lg border border-cyan-500/25 gap-1">
            {[
              { key: 'today' as FeatureSubTab, short: `Hôm Nay (${stats.todayFeatures})`, label: `Hôm Nay Mở Gì (${stats.todayFeatures})`, icon: Flame },
              { key: 'upcoming' as FeatureSubTab, short: `Sắp Mở (${stats.upcomingFeatureCount})`, label: `Sắp Mở (${stats.upcomingFeatureCount})`, icon: CalendarClock },
              { key: 'catalog' as FeatureSubTab, short: `Kho Mốc (${features.length})`, label: `Lộ Trình & Kho Mốc (${features.length})`, icon: Layers },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSubTab(t.key)}
                  className={`inline-flex max-sm:flex-col items-center justify-center gap-1 sm:gap-1.5 px-1 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white font-medium'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          {subTab === 'today' && (
            <div className="grid grid-cols-2 sm:flex gap-2">
              <TmgtSelect
                icon={<Filter className="w-3.5 h-3.5 text-cyan-400" />}
                label="Lọc user hôm nay"
                value={todayFilter}
                onChange={setTodayFilter}
                options={[
                  { value: 'has_users', label: 'SV có User' },
                  { value: 'all', label: 'Tất cả' },
                  { value: 'vip_only', label: 'Chỉ VIP' },
                  { value: 'vip_dormant', label: `VIP nghỉ${stats.dormantVipToday > 0 ? ` (${stats.dormantVipToday})` : ''}` },
                  { value: 'unchecked', label: 'Chưa hỗ trợ' },
                ]}
              />
              <TmgtSelect
                icon={<Layers className="w-3.5 h-3.5 text-cyan-400" />}
                label="Cách gom nhóm"
                value={todayGroup}
                onChange={setTodayGroup}
                options={[
                  { value: 'by_day', label: 'Theo ngày' },
                  { value: 'by_server', label: 'Theo server' },
                ]}
              />
            </div>
          )}

          {subTab === 'upcoming' && (
            <div className="grid grid-cols-2 sm:flex gap-2">
              <TmgtSelect
                icon={<Filter className="w-3.5 h-3.5 text-cyan-400" />}
                label="Lọc mốc sắp mở"
                value={upcomingFilter}
                onChange={setUpcomingFilter}
                options={[
                  { value: 'all', label: 'Tất cả' },
                  { value: 'vip_only', label: 'Chỉ VIP' },
                  { value: 'vip_dormant', label: `VIP nghỉ${stats.dormantVipUpcoming > 0 ? ` (${stats.dormantVipUpcoming})` : ''}` },
                ]}
              />
              <TmgtSelect
                icon={<CalendarClock className="w-3.5 h-3.5 text-cyan-400" />}
                label="Số ngày xem trước"
                value={String(lookaheadDays)}
                onChange={(v) => setLookaheadDays(Number(v) as 1 | 3 | 7)}
                options={[1, 3, 7].map((d) => ({ value: String(d), label: `${d} ngày tới` }))}
              />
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
