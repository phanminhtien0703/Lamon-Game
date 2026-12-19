'use client';

import React from 'react';

export type HudKpiAccent = 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';

export interface TmgtHudKpiCardProps {
  title: string;
  value: string | number;
  badge?: string;
  subtext?: string;
  accent?: HudKpiAccent;
  icon?: React.ReactNode;
}

const PALETTES: Record<HudKpiAccent, { title: string; val: string; badge: string; line: string }> = {
  cyan: {
    title: 'text-cyan-200',
    val: 'text-white',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    line: 'from-cyan-400/70 via-sky-400/30 to-transparent',
  },
  emerald: {
    title: 'text-emerald-200',
    val: 'text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    line: 'from-emerald-400/70 via-teal-400/30 to-transparent',
  },
  amber: {
    title: 'text-amber-200',
    val: 'text-amber-300',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    line: 'from-amber-400/70 via-orange-400/30 to-transparent',
  },
  rose: {
    title: 'text-rose-200',
    val: 'text-rose-300',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    line: 'from-rose-400/70 via-pink-400/30 to-transparent',
  },
  indigo: {
    title: 'text-indigo-200',
    val: 'text-indigo-300',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35',
    line: 'from-indigo-400/70 via-blue-400/30 to-transparent',
  },
};

export function TmgtHudKpiCard({ title, value, badge, subtext, accent = 'cyan', icon }: TmgtHudKpiCardProps) {
  const palette = PALETTES[accent];
  return (
    <div className="hud-panel hud-corners rounded-xl overflow-hidden flex flex-col">
      <div className="px-2 py-2.5 sm:p-3 text-center flex-1 flex flex-col items-center justify-center gap-1.5">
        <div className={`flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wide leading-tight [&_svg]:flex-shrink-0 ${palette.title}`}>
          {icon}
          <span>{title}</span>
        </div>
        <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
          <span className={`text-lg sm:text-xl font-bold font-mono leading-none tracking-tight tabular-nums ${palette.val}`}>
            {value}
          </span>
          {badge && (
            <span className={`text-[10px] font-mono font-bold leading-none px-1.5 py-0.5 rounded-md border ${palette.badge}`}>
              {badge}
            </span>
          )}
        </div>
        {subtext && <div className="max-w-full text-[10px] sm:text-[11px] text-slate-300 truncate">{subtext}</div>}
      </div>
      <div className={`h-0.5 w-full bg-gradient-to-r ${palette.line}`} />
    </div>
  );
}

/** Render-prop adapter kept for the tab components' `renderHudKpiCard` prop. */
export const renderHudKpiCard = (opts: TmgtHudKpiCardProps) => <TmgtHudKpiCard {...opts} />;
