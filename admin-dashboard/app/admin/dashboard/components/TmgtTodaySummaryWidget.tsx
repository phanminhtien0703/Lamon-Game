'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Flame } from 'lucide-react';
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

  const totalDormant = summary.dormantVipTodayCount + summary.dormantVipUpcomingCount;
  if (summary.todayServerCount === 0) return null;

  return (
    <section className="hud-panel rounded-xl px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-emerald-500/30">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 text-[13px]">
        <Flame className="w-4 h-4 text-emerald-300 flex-shrink-0" aria-hidden="true" />
        <span className="font-bold text-white">Hỗ trợ hôm nay</span>
        <span className="text-slate-300">{summary.todayUserCount} user</span>
        {totalDormant > 0 && (
          <span className="inline-flex items-center gap-1 text-rose-300">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            {totalDormant} VIP nghỉ
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenFeatures}
        className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-3 py-2 sm:py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_0_14px_rgba(16,185,129,0.3)] transition cursor-pointer flex-shrink-0 whitespace-nowrap"
      >
        <span>Mở Lịch Tính Năng</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </section>
  );
}
