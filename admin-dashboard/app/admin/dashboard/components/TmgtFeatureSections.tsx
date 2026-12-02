'use client';

import React from 'react';
import { CalendarClock, CheckCircle2, Eye, ListChecks, Sparkles } from 'lucide-react';
import type { TmgtFeatureMilestone, TmgtServerItem, TmgtSupportLog } from '@/lib/tmgtSheets';
import {
  buildSupportCheckKey,
  type EnrichedServerUser,
  type TodayDayGroup,
  type UpcomingDayGroup,
} from '../utils/featureSchedule';
import { TmgtFeatureUserRow } from './TmgtFeatureUserRow';

function FeatureMiniCard({
  feature,
  onClick,
}: {
  feature: TmgtFeatureMilestone;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#06132b]/90 hover:bg-[#0a1d40] border border-cyan-500/20 hover:border-cyan-400/50 text-left transition cursor-pointer w-full"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="relative w-12 h-8 rounded-md overflow-hidden bg-[#040c1f] border border-cyan-500/25 flex items-center justify-center flex-shrink-0">
          {feature.thumbUrl ? (
            <img
              src={feature.thumbUrl}
              alt={feature.name}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-cyan-400/75" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-white group-hover:text-cyan-200 truncate">
              {feature.name}
            </span>
            {feature.packageInfo && (
              <span className="px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[10px] font-mono font-semibold flex-shrink-0">
                {feature.packageInfo}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {feature.category}
            {feature.note ? ` · ${feature.note}` : ''}
          </div>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-cyan-500/10 group-hover:bg-cyan-500/20 border border-cyan-500/25 text-[11px] font-semibold text-cyan-200 flex-shrink-0">
        <Eye className="w-3 h-3" />
        <span>Chi tiết</span>
      </span>
    </button>
  );
}

interface TodayRadarSectionProps {
  todayKey: string;
  todayGroup: 'by_day' | 'by_server';
  filteredDayGroups: TodayDayGroup[];
  groupedByServerToday: {
    server: TmgtServerItem;
    features: TmgtFeatureMilestone[];
    users: EnrichedServerUser[];
  }[];
  supportLogMap: Record<string, TmgtSupportLog>;
  pendingCounts: Record<string, number>;
  onToggleCheck: (serverName: string, user: EnrichedServerUser, dayNumber: number) => void;
  onOpenSupportNote: (serverName: string, user: EnrichedServerUser, dayNumber: number) => void;
  copiedKey: string | null;
  onCopyText: (value: string, key: string) => void;
  onOpenGallery: (feature: TmgtFeatureMilestone) => void;
  onOpenAccount?: (userName: string) => void;
}

export function TodayRadarSection({
  todayKey,
  todayGroup,
  filteredDayGroups,
  groupedByServerToday,
  supportLogMap,
  pendingCounts,
  onToggleCheck,
  onOpenSupportNote,
  copiedKey,
  onCopyText,
  onOpenGallery,
  onOpenAccount,
}: TodayRadarSectionProps) {
  if (filteredDayGroups.length === 0) {
    return (
      <div className="py-14 px-6 text-center space-y-2">
        <CheckCircle2 className="w-8 h-8 text-emerald-400/80 mx-auto" />
        <div className="text-sm font-semibold text-white">Không có mục nào khớp bộ lọc hôm nay</div>
        <p className="text-xs text-slate-400">
          Thử chọn &quot;Tất cả&quot; hoặc chuyển sang tab &quot;Sắp Mở&quot; để chuẩn bị trước cho user VIP.
        </p>
      </div>
    );
  }

  if (todayGroup === 'by_day') {
    return (
      <div className="divide-y divide-cyan-500/20">
        {filteredDayGroups.map((group) => {
          const totalUsers = group.servers.reduce((s, sv) => s + sv.users.length, 0);
          return (
            <div key={`day-${group.day}`}>
              {/* Day Milestone Header + Feature Cards Grid */}
              <div className="px-4 sm:px-5 py-3.5 bg-[#040e24]/75 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-mono font-bold text-xs">
                      Mốc Ngày {group.day}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-white">
                      Mở {group.features.length} tính năng hôm nay
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    {group.servers.length} server · {totalUsers} user
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                  {group.features.map((f) => (
                    <FeatureMiniCard key={f.rowIndex} feature={f} onClick={() => onOpenGallery(f)} />
                  ))}
                </div>
              </div>

              {/* Deduplicated Server & User List (1 row per server, 1 row per user) */}
              <div className="divide-y divide-slate-800/70">
                {group.servers.map(({ server, users }) => (
                  <div
                    key={`day-${group.day}-${server.name}`}
                    className="px-4 sm:px-5 py-3 flex flex-col lg:flex-row lg:items-start gap-2.5 lg:gap-5 hover:bg-cyan-500/[0.03] transition"
                  >
                    <div className="lg:w-48 flex-shrink-0 flex lg:flex-col items-baseline lg:items-start justify-between gap-1 pt-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-white">{server.name}</span>
                        <span className="text-[11px] font-mono text-cyan-300/80">
                          ({users.length} user)
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">Mở {server.openDate}</span>
                    </div>

                    <div className="flex-1 space-y-1.5 min-w-0">
                      {users.length === 0 ? (
                        <span className="text-xs font-mono text-slate-500">Chưa có User</span>
                      ) : (
                        users.map((u) => {
                          const cKey = buildSupportCheckKey(todayKey, server.name, u.name, group.day);
                          return (
                            <TmgtFeatureUserRow
                              key={`day-${group.day}-${server.name}-${u.name}`}
                              user={u}
                              idPrefix={`td-${group.day}-${server.name}-${u.name}`}
                              copiedKey={copiedKey}
                              onCopyText={onCopyText}
                              supportLog={supportLogMap[cKey]}
                              savingSupport={Boolean(pendingCounts[cKey])}
                              onToggleCheck={() => onToggleCheck(server.name, u, group.day)}
                              onOpenSupportNote={() => onOpenSupportNote(server.name, u, group.day)}
                              onOpenAccount={onOpenAccount}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Group by Server (also deduplicated: 1 server -> list of features + 1 list of users)
  return (
    <div className="divide-y divide-cyan-500/20">
      {groupedByServerToday.map(({ server, features, users }) => (
        <div key={server.name}>
          <div className="px-4 sm:px-5 py-3.5 bg-[#040e24]/75 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-sm sm:text-base font-bold font-mono text-white">{server.name}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono font-bold text-[11px]">
                  Ngày {server.daysRunning}
                </span>
                <span className="text-xs font-mono text-slate-400">· Mở {server.openDate}</span>
              </div>
              <span className="text-xs font-mono text-cyan-300">
                {features.length} tính năng · {users.length} user
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
              {features.map((f) => (
                <FeatureMiniCard
                  key={`${server.name}-${f.rowIndex}`}
                  feature={f}
                  onClick={() => onOpenGallery(f)}
                />
              ))}
            </div>
          </div>

          <div className="px-4 sm:px-5 py-3 space-y-1.5">
            {users.length === 0 ? (
              <span className="text-xs font-mono text-slate-500">Chưa có User</span>
            ) : (
              users.map((u) => {
                const cKey = buildSupportCheckKey(todayKey, server.name, u.name, server.daysRunning);
                return (
                  <TmgtFeatureUserRow
                    key={`sv-${server.name}-${u.name}`}
                    user={u}
                    idPrefix={`sv-${server.name}-${u.name}`}
                    copiedKey={copiedKey}
                    onCopyText={onCopyText}
                    supportLog={supportLogMap[cKey]}
                    savingSupport={Boolean(pendingCounts[cKey])}
                    onToggleCheck={() => onToggleCheck(server.name, u, server.daysRunning)}
                    onOpenSupportNote={() => onOpenSupportNote(server.name, u, server.daysRunning)}
                    onOpenAccount={onOpenAccount}
                  />
                );
              })
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

interface UpcomingRadarSectionProps {
  lookaheadDays: number;
  filteredUpcoming: UpcomingDayGroup[];
  copiedKey: string | null;
  onCopyText: (value: string, key: string) => void;
  onOpenGallery: (feature: TmgtFeatureMilestone) => void;
  onOpenAccount?: (userName: string) => void;
}

export function UpcomingRadarSection({
  lookaheadDays,
  filteredUpcoming,
  copiedKey,
  onCopyText,
  onOpenGallery,
  onOpenAccount,
}: UpcomingRadarSectionProps) {
  if (filteredUpcoming.length === 0) {
    return (
      <div className="py-14 px-6 text-center space-y-2">
        <ListChecks className="w-8 h-8 text-cyan-400/80 mx-auto" />
        <div className="text-sm font-semibold text-white">
          Không có server nào sắp chạm mốc trong {lookaheadDays} ngày tới
        </div>
      </div>
    );
  }

  return (
    <div className="divide-y divide-cyan-500/20">
      {filteredUpcoming.map((item) => (
        <div key={`up-${item.daysUntil}-d${item.targetDay}`}>
          <div className="px-4 sm:px-5 py-3.5 bg-[#040e24]/75 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-300 font-mono font-bold text-xs">
                  <CalendarClock className="w-3.5 h-3.5" />
                  {item.daysUntil === 1 ? 'Ngày mai' : `+${item.daysUntil} ngày`}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white">
                  Mốc Ngày {item.targetDay} ({item.features.length} tính năng)
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">{item.servers.length} server</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
              {item.features.map((f) => (
                <FeatureMiniCard key={f.rowIndex} feature={f} onClick={() => onOpenGallery(f)} />
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-800/70">
            {item.servers.map(({ server, users }) => (
              <div
                key={`up-${item.daysUntil}-d${item.targetDay}-${server.name}`}
                className="px-4 sm:px-5 py-3 flex flex-col lg:flex-row lg:items-start gap-2.5 lg:gap-5 hover:bg-cyan-500/[0.03] transition"
              >
                <div className="lg:w-48 flex-shrink-0 flex lg:flex-col items-baseline lg:items-start justify-between gap-1 pt-0.5">
                  <span className="font-mono font-bold text-sm text-white">{server.name}</span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Đang Ngày {server.daysRunning} · {users.length} user
                  </span>
                </div>
                <div className="flex-1 space-y-1.5 min-w-0">
                  {users.length === 0 ? (
                    <span className="text-xs font-mono text-slate-500">Chưa có User</span>
                  ) : (
                    users.map((u) => (
                      <TmgtFeatureUserRow
                        key={`up-${item.daysUntil}-d${item.targetDay}-${server.name}-${u.name}`}
                        user={u}
                        idPrefix={`up-${item.daysUntil}-d${item.targetDay}-${server.name}-${u.name}`}
                        copiedKey={copiedKey}
                        onCopyText={onCopyText}
                        onOpenAccount={onOpenAccount}
                      />
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
