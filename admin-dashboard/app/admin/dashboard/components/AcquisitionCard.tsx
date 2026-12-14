'use client';

import React, { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Flame, Minus, Target, TrendingUp } from 'lucide-react';
import { CHANNELS, type ChannelConfig, type DailyTrackingItem } from '../types';
import { buildTodayVsYesterday } from '../utils/dayCompare';

interface AcquisitionCardProps {
  chronologicalItems: DailyTrackingItem[];
  channels?: ChannelConfig[];
}

function shortDate(d: string): string {
  const parts = d.split('/');
  return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : d;
}

export default function AcquisitionCard({ chronologicalItems, channels = CHANNELS }: AcquisitionCardProps) {
  const summary = useMemo(
    () => buildTodayVsYesterday(chronologicalItems, channels),
    [chronologicalItems, channels]
  );

  const activeChannels = useMemo(
    () => summary.channels.filter((c) => c.today > 0 || c.yesterday > 0),
    [summary.channels]
  );

  const quietChannels = useMemo(
    () => summary.channels.filter((c) => c.today === 0 && c.yesterday === 0),
    [summary.channels]
  );

  const maxChannelVal = useMemo(() => {
    let max = 1;
    for (const c of activeChannels) {
      if (c.today > max) max = c.today;
      if (c.yesterday > max) max = c.yesterday;
    }
    return max;
  }, [activeChannels]);

  const isAhead = summary.diffTotal > 0;
  const isTied = summary.diffTotal === 0 && summary.todayTotal > 0;
  const ringRadius = 50;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedPct = Math.max(0, Math.min(summary.progressPercent, 100));
  const strokeOffset = ringCircumference * (1 - clampedPct / 100);
  const ringColor = isAhead ? '#34d399' : isTied ? '#38bdf8' : '#22d3ee';

  return (
    <div className="hud-panel hud-corners rounded-xl p-3.5 sm:p-5 flex flex-col justify-between">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-cyan-500/20">
          <div>
            <h3 className="text-sm sm:text-[15px] font-extrabold uppercase tracking-wider text-white">
              {summary.isActualToday ? 'Hôm Nay vs Hôm Qua' : 'Mới Nhất vs Ngày Trước'}
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
              Ngày hôm nay tốt hơn ngày hôm qua 1 chút
            </p>
          </div>
          <div
            className={`p-2 rounded-lg border ${
              isAhead
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                : 'bg-cyan-500/15 border-cyan-400/30 text-cyan-300'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        {!summary.hasData ? (
          <div className="py-12 text-center text-xs font-mono text-slate-400">
            Chưa có dữ liệu theo ngày để so sánh.
          </div>
        ) : (
          <>
            {/* Compact Radial Beat-Yesterday Ring */}
            <div className="flex flex-col items-center py-1">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(34, 211, 238, 0.14)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={ringRadius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeOffset}
                    style={{
                      filter: `drop-shadow(0 0 6px ${ringColor}66)`,
                      transition: 'stroke-dashoffset 0.5s ease',
                    }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-cyan-300/80">
                    {shortDate(summary.todayDate)} vs {shortDate(summary.yesterdayDate)}
                  </span>
                  <span className="text-2xl font-black font-mono text-white leading-tight tabular-nums">
                    {summary.todayTotal.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    hôm qua {summary.yesterdayTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 mt-1 text-[11px] font-mono">
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded border font-bold ${
                    isAhead
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                      : isTied
                      ? 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200'
                      : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                  }`}
                >
                  {summary.diffTotal > 0 ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : summary.diffTotal < 0 ? (
                    <ArrowDownRight className="w-3 h-3" />
                  ) : (
                    <Minus className="w-3 h-3" />
                  )}
                  <span>
                    {summary.diffTotal >= 0 ? `+${summary.diffTotal}` : summary.diffTotal}
                    {summary.diffPercent !== null
                      ? ` (${summary.diffPercent >= 0 ? '+' : ''}${summary.diffPercent}%)`
                      : ''}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1 text-slate-300">
                  {isAhead ? (
                    <>
                      <Flame className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300 font-semibold">Vượt mục tiêu ngày!</span>
                    </>
                  ) : (
                    <>
                      <Target className="w-3.5 h-3.5 text-cyan-300" />
                      <span>
                        Cần <strong className="text-amber-300">+{summary.clicksNeeded}</strong> để vượt
                      </span>
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Active Channel Comparison List (Borderless, Single Overlaid Track) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 px-2 text-[10px] font-mono uppercase text-slate-400">
                <span>Nguồn có biến động</span>
                <div className="flex items-center gap-1.5 flex-shrink-0 tabular-nums">
                  <span className="w-10 text-center text-cyan-300/90">Nay</span>
                  <span className="w-10 text-center">Qua</span>
                  <span className="w-14 text-center">Thay đổi</span>
                </div>
              </div>

              {activeChannels.map((ch) => {
                const todayWidth = Math.round((ch.today / maxChannelVal) * 100);
                const yestWidth = Math.round((ch.yesterday / maxChannelVal) * 100);
                const diffColor =
                  ch.diff > 0
                    ? 'text-emerald-300'
                    : ch.diff < 0
                    ? 'text-rose-300'
                    : 'text-slate-400';

                return (
                  <div
                    key={ch.key}
                    className="px-2 py-1.5 rounded-lg hover:bg-cyan-500/5 transition space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: ch.color, boxShadow: `0 0 6px ${ch.color}` }}
                        />
                        <span className="font-semibold text-slate-100 truncate">{ch.label}</span>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono flex-shrink-0 tabular-nums">
                        <span className="w-10 text-center text-white font-bold">{ch.today}</span>
                        <span className="w-10 text-center text-slate-400 text-[11px]">{ch.yesterday}</span>
                        <span className={`w-14 text-center text-[11px] font-bold ${diffColor}`}>
                          {ch.diff > 0 ? `+${ch.diff}` : ch.diff}
                        </span>
                      </div>
                    </div>

                    {/* Overlaid Comparison Track: Yesterday (subtle slate) + Today (channel glow) */}
                    <div className="relative w-full h-1.5 rounded-full bg-[#020612] overflow-hidden">
                      {ch.yesterday > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-slate-500/35"
                          style={{ width: `${Math.max(yestWidth, 3)}%` }}
                          title={`Hôm qua: ${ch.yesterday}`}
                        />
                      )}
                      {ch.today > 0 && (
                        <div
                          className="relative h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(todayWidth, 3)}%`,
                            backgroundColor: ch.color,
                          }}
                          title={`Hôm nay: ${ch.today}`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {quietChannels.length > 0 && (
                <div className="px-2 pt-1.5 text-[10px] font-mono text-slate-500 truncate" title={quietChannels.map((c) => c.label).join(', ')}>
                  Chưa phát sinh (0/0): {quietChannels.map((c) => c.label).join(' · ')}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer Takeaways */}
      {summary.hasData && (
        <div className="pt-2.5 border-t border-cyan-500/20 mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
          <span>
            Tăng tốt:{' '}
            <strong className="text-emerald-300">
              {summary.topGainer ? `${summary.topGainer.label} +${summary.topGainer.diff}` : 'Chưa có'}
            </strong>
          </span>
          <span>
            Cần kéo:{' '}
            <strong className="text-amber-300">
              {summary.topDropper ? `${summary.topDropper.label} ${summary.topDropper.diff}` : 'Không giảm'}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
