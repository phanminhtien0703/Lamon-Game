'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Flame, Sparkles } from 'lucide-react';
import type { TodaySupportSummary } from '../utils/featureSchedule';

interface TmgtTodaySummaryWidgetProps {
  summary: TodaySupportSummary | null;
  onOpenFeatures: () => void;
}

export function TmgtTodaySummaryWidget({
  summary,
  onOpenFeatures,
}: TmgtTodaySummaryWidgetProps) {
  if (!summary) return null;

  const hasTodayWork = summary.todayServerCount > 0;
  const totalDormant = summary.dormantVipTodayCount + summary.dormantVipUpcomingCount;
  if (!hasTodayWork && totalDormant === 0) return null;

  return (
    <section className="hud-panel rounded-xl px-3.5 sm:px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-emerald-500/30 bg-gradient-to-r from-[#06182c]/95 via-[#051226]/95 to-[#06152b]/95">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0">
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center">
            {hasTodayWork ? (
              <Flame className="w-4 h-4 text-emerald-300" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300" />
            )}
          </div>
          <div>
            <div className="text-xs font-bold text-white flex flex-wrap items-center gap-2">
              <span>Việc Cần Hỗ Trợ Hôm Nay</span>
              {hasTodayWork && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono text-[11px]">
                  {summary.todayFeatureCount} tính năng · {summary.todayServerCount} SV · {summary.todayUserCount} user
                  {summary.todayVipCount > 0 ? ` (${summary.todayVipCount} VIP)` : ''}
                </span>
              )}
              {totalDormant > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/35 text-rose-200 font-mono text-[11px]">
                  <AlertTriangle className="w-3 h-3 text-rose-400" />
                  <span>{totalDormant} VIP nghỉ ≥10d</span>
                </span>
              )}
            </div>

            {summary.serverHighlights.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {summary.serverHighlights.slice(0, 5).map((sv) => (
                  <button
                    key={sv.serverName}
                    type="button"
                    onClick={onOpenFeatures}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#040c1f] hover:bg-cyan-500/15 border border-cyan-500/25 text-[11px] font-mono text-slate-200 transition cursor-pointer"
                  >
                    <span className="font-bold text-cyan-300">{sv.serverName}</span>
                    <span className="text-slate-400">N{sv.day}</span>
                    <span className="text-emerald-300">{sv.userCount}u</span>
                    {sv.dormantVipCount > 0 && (
                      <span className="text-rose-300 font-bold">· {sv.dormantVipCount} off</span>
                    )}
                  </button>
                ))}
                {summary.serverHighlights.length > 5 && (
                  <span className="text-[11px] font-mono text-slate-400">
                    +{summary.serverHighlights.length - 5} SV khác
                  </span>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 mt-0.5">
                Có {summary.dormantVipUpcomingCount} VIP nghỉ ≥ 10 ngày trên server sắp mở tính năng 1–3 ngày tới.
              </p>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenFeatures}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_0_14px_rgba(16,185,129,0.3)] transition cursor-pointer flex-shrink-0 self-start lg:self-center whitespace-nowrap"
      >
        <span>Mở Lịch Tính Năng</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </section>
  );
}
