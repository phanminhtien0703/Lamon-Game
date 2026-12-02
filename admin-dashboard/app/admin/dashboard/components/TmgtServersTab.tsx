'use client';

import React from 'react';
import { ArrowUpDown, Check, Clock, Copy, Flame, Plus, Users } from 'lucide-react';
import type { TmgtFeatureMilestone, TmgtServerItem } from '@/lib/tmgtSheets';
import { TmgtPaginationBar, TMGT_PAGE_SIZE } from './TmgtPaginationBar';

export type ServerStageFilter = 'all' | 'launch' | 'growth' | 'mature' | 'has_users';

interface TmgtServersTabProps {
  totalServers: number;
  newestServer: string;
  serverStats: {
    launch: number;
    growth: number;
    mature: number;
    withUsers: number;
    totalUsers: number;
    maxDays: number;
  };
  filteredServers: TmgtServerItem[];
  totalFilteredServers: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  vipUserNames: Set<string>;
  serverStage: ServerStageFilter;
  onChangeStage: (stage: ServerStageFilter) => void;
  serverSort: 'newest' | 'oldest';
  onToggleSort: () => void;
  copiedKey: string | null;
  onCopyText: (value: string, key: string) => void;
  renderHudKpiCard: (opts: {
    title: string;
    value: string | number;
    badge: string;
    subtext: string;
    accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
    icon?: React.ReactNode;
  }) => React.ReactNode;
  renderCopyBtn: (value: string, key: string, label?: string) => React.ReactNode;
  renderCrudButtons: (
    sheet: 'items' | 'servers' | 'recharges' | 'accounts',
    rowIndex: number,
    label: string,
    onEdit: () => void,
    compact?: boolean,
    characterId?: string
  ) => React.ReactNode;
  onEditServer: (sv: TmgtServerItem) => void;
  featuresByDay?: Map<number, TmgtFeatureMilestone[]>;
  onOpenFeaturesTab?: () => void;
}

export function TmgtServersTab({
  totalServers,
  newestServer,
  serverStats,
  filteredServers,
  totalFilteredServers,
  page,
  totalPages,
  onPageChange,
  vipUserNames,
  serverStage,
  onChangeStage,
  serverSort,
  onToggleSort,
  copiedKey,
  onCopyText,
  renderHudKpiCard,
  renderCopyBtn,
  renderCrudButtons,
  onEditServer,
  featuresByDay,
  onOpenFeaturesTab,
}: TmgtServersTabProps) {
  const stageButtons: { key: ServerStageFilter; label: string }[] = [
    { key: 'all', label: `Tất cả (${totalServers})` },
    { key: 'launch', label: `Mới mở ≤ 7d (${serverStats.launch})` },
    { key: 'growth', label: `8–30 ngày (${serverStats.growth})` },
    { key: 'mature', label: `> 30 ngày (${serverStats.mature})` },
    { key: 'has_users', label: `Có User (${serverStats.withUsers})` },
  ];

  const renderUserPills = (sv: TmgtServerItem, prefix: string, centered = false) => (
    <div className={`flex flex-wrap items-center gap-1.5 ${centered ? 'justify-center' : ''}`}>
      {sv.users.length === 0 ? (
        <span className="text-xs font-mono text-slate-500">Chưa có User</span>
      ) : (
        sv.users.map((userLabel, idx) => {
          const cKey = `${prefix}-${sv.rowIndex}-${idx}`;
          const isCopied = copiedKey === cKey;
          const isVip = vipUserNames.has(userLabel.trim().toLowerCase());
          return (
            <button
              key={cKey}
              type="button"
              onClick={() => onCopyText(userLabel, cKey)}
              title={`${isVip ? 'Đã có trong Điểm Nạp VIP' : 'Chưa có trong Điểm Nạp'} • Click để copy: ${userLabel}`}
              className={`inline-flex items-center gap-1.5 max-w-full px-2 py-0.5 rounded-md text-xs font-medium border transition cursor-pointer ${
                isCopied
                  ? 'bg-cyan-500/25 border-cyan-300/60 text-white'
                  : isVip
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/45 text-emerald-200'
                  : 'bg-slate-800/70 hover:bg-slate-700/70 border-slate-600/45 text-slate-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  isVip ? 'bg-emerald-400' : 'bg-slate-400/70'
                }`}
              />
              <span className="truncate">{userLabel}</span>
              {isCopied ? (
                <Check className="w-3 h-3 text-cyan-200 flex-shrink-0" />
              ) : (
                <Copy className="w-3 h-3 opacity-60 flex-shrink-0" />
              )}
            </button>
          );
        })
      )}
      <button
        type="button"
        onClick={() => onEditServer(sv)}
        title={`Thêm / chỉnh sửa User trên ${sv.name}`}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 transition cursor-pointer"
      >
        <Plus className="w-3 h-3" />
        <span>User</span>
      </button>
    </div>
  );

  const renderTodayFeatureBadge = (day: number) => {
    const dayFeatures = featuresByDay?.get(day);
    if (!dayFeatures || dayFeatures.length === 0) return null;
    const label =
      dayFeatures.length === 1
        ? dayFeatures[0].name
        : `${dayFeatures[0].name} (+${dayFeatures.length - 1})`;
    return (
      <button
        type="button"
        onClick={() => onOpenFeaturesTab?.()}
        title={`Hôm nay mở: ${dayFeatures.map((f) => f.name).join(', ')} (Click xem Lịch Tính Năng)`}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-[10px] font-mono font-bold text-amber-200 transition cursor-pointer max-w-full"
      >
        <Flame className="w-3 h-3 text-amber-300 flex-shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {renderHudKpiCard({
          title: 'Tổng Server',
          value: totalServers,
          badge: 'HOẠT ĐỘNG',
          subtext: `Mới nhất: ${newestServer}`,
          accent: 'cyan',
        })}
        {renderHudKpiCard({
          title: 'Mới Mở (≤ 7d)',
          value: serverStats.launch,
          badge: '≤ 7 NGÀY',
          subtext: 'Máy chủ mới ra mắt',
          accent: 'emerald',
        })}
        {renderHudKpiCard({
          title: 'Tăng Trưởng (8–30d)',
          value: serverStats.growth,
          badge: '8–30 NGÀY',
          subtext: 'Giai đoạn mở rộng',
          accent: 'indigo',
        })}
        {renderHudKpiCard({
          title: 'Server Có User',
          value: `${serverStats.withUsers}/${totalServers}`,
          badge: `${serverStats.totalUsers} USER`,
          subtext: `> 30 ngày: ${serverStats.mature} server`,
          accent: 'amber',
          icon: <Users className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />,
        })}
      </div>

      <div className="hud-panel hud-corners rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-5 border-b border-cyan-500/20 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm sm:text-[15px] font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
                <span>Danh Sách Ngày Mở Server</span>
                <span className="text-[11px] sm:text-xs font-mono font-bold text-cyan-200 bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-400/35">
                  {totalFilteredServers} / {totalServers} Server
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Theo dõi ngày mở, số ngày vận hành và User theo từng server</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Đã có Điểm Nạp
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-slate-400/70" />
                  Chưa có trong Điểm Nạp
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleSort}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#040c1f]/90 border border-cyan-500/25 text-xs font-bold text-cyan-200 cursor-pointer self-start sm:self-auto"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>{serverSort === 'newest' ? 'Mới nhất trước' : 'Lâu đời nhất trước'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {stageButtons.map((st) => (
              <button
                key={st.key}
                type="button"
                onClick={() => onChangeStage(st.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                  serverStage === st.key
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-[#040c1f] text-slate-300 border border-cyan-500/25 hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile 1-Server-Per-Row List */}
        <div className="block md:hidden divide-y divide-cyan-500/15">
          {filteredServers.map((sv) => {
            const isLaunch = sv.name === newestServer;
            return (
              <div key={sv.name} className={`p-3.5 space-y-2 ${isLaunch ? 'bg-emerald-500/5' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        isLaunch ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]' : 'bg-cyan-400/70'
                      }`}
                    />
                    <span className="text-sm font-black font-mono text-white">{sv.name}</span>
                    {isLaunch && (
                      <span className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950">
                        LAUNCH
                      </span>
                    )}
                    <span className="text-xs font-mono text-slate-300">• {sv.openDate}</span>
                    <span className="text-xs font-mono font-bold text-cyan-300">• Ngày {sv.daysRunning}</span>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {renderCopyBtn(sv.name, `m-sv-${sv.name}`)}
                    {renderCrudButtons('servers', sv.rowIndex, sv.name, () => onEditServer(sv), true)}
                  </div>
                </div>
                {renderTodayFeatureBadge(sv.daysRunning)}
                {renderUserPills(sv, 'm-sv-user')}
              </div>
            );
          })}
        </div>

        {/* Desktop 1-Server-Per-Row Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase">
                <th className="py-3 px-4 text-center w-14">#</th>
                <th className="py-3 px-4 text-center">Tên Server</th>
                <th className="py-3 px-4 text-center">Ngày Ra Server</th>
                <th className="py-3 px-4 text-center w-44">Số Ngày Hoạt Động</th>
                <th className="py-3 px-4 text-center">Danh Sách User</th>
                <th className="py-3 px-4 text-center w-24">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10 text-sm">
              {filteredServers.map((sv, idx) => {
                const isLaunch = sv.name === newestServer;
                const agePct = Math.min(100, Math.max(4, Math.round((sv.daysRunning / serverStats.maxDays) * 100)));
                return (
                  <tr
                    key={sv.name}
                    className={`transition ${
                      isLaunch ? 'bg-emerald-500/[0.06] hover:bg-emerald-500/10' : 'hover:bg-cyan-500/10'
                    }`}
                  >
                    <td className="py-3 px-4 text-center font-mono text-xs text-slate-400">
                      {(page - 1) * TMGT_PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isLaunch ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]' : 'bg-cyan-400/70'
                          }`}
                        />
                        <span className="font-black font-mono text-white">{sv.name}</span>
                        {isLaunch && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">
                            LAUNCH
                          </span>
                        )}
                        {renderCopyBtn(sv.name, `d-sv-${sv.name}`)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-200">{sv.openDate}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1 w-40">
                        <span className="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Ngày {sv.daysRunning}
                        </span>
                        <div className="w-28 h-1.5 rounded-full bg-[#030816] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isLaunch ? 'bg-emerald-400' : 'bg-cyan-400/70'}`}
                            style={{ width: `${agePct}%` }}
                          />
                        </div>
                        {renderTodayFeatureBadge(sv.daysRunning)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        {sv.users.length > 0 && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/35">
                            {sv.users.length} User
                          </span>
                        )}
                        {renderUserPills(sv, 'd-sv-user', true)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex justify-center">
                        {renderCrudButtons('servers', sv.rowIndex, sv.name, () => onEditServer(sv), true)}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredServers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs font-mono text-slate-400">
                    Không tìm thấy server phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <TmgtPaginationBar
          currentCount={filteredServers.length}
          totalCount={totalFilteredServers}
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
}
