'use client';

import React, { useId, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { AggregatedTotals, CHANNELS, ChannelConfig, GroupedTrackingItem } from '../types';

interface OrbitalTrafficHubProps {
  items: GroupedTrackingItem[];
  totals: AggregatedTotals;
  channels?: ChannelConfig[];
}

const CURVE_MAX_POINTS = 30;
const CHART_W = 640;
const CHART_H = 176;
const PAD = { top: 14, right: 92, bottom: 24, left: 44 };

function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = (sortedAsc.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

/** Đường cong mượt kiểu monotone cubic: đi qua mọi điểm, không vượt lên/xuống quá điểm lân cận. */
function smoothPath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M ${pts[0].x} ${pts[0].y}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    slope.push((pts[i + 1].y - pts[i].y) / dx[i]);
  }
  const tan: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tan.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  tan.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tan[i] = 0;
      tan[i + 1] = 0;
      continue;
    }
    const a = tan[i] / slope[i];
    const b = tan[i + 1] / slope[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      tan[i] = (3 * a * slope[i]) / h;
      tan[i + 1] = (3 * b * slope[i]) / h;
    }
  }

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const c1x = pts[i].x + dx[i] / 3;
    const c1y = pts[i].y + (tan[i] * dx[i]) / 3;
    const c2x = pts[i + 1].x - dx[i] / 3;
    const c2y = pts[i + 1].y - (tan[i + 1] * dx[i]) / 3;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  return d;
}

/** Dựng toạ độ, đường cong mượt và các chỉ số thống kê từ chuỗi lượt truy cập. */
function buildCurve(values: number[]) {
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((acc, v) => acc + v, 0);
  const stats = {
    min: sorted[0],
    p50: percentile(sorted, 0.5),
    avg: sum / values.length,
    p95: percentile(sorted, 0.95),
    p99: percentile(sorted, 0.99),
    max: sorted[sorted.length - 1],
  };
  const lowThreshold = percentile(sorted, 0.1);

  // Trục Y không bắt đầu từ 0 khi dữ liệu ít, để thấy rõ biến động giữa các kỳ.
  const span = stats.max - stats.min;
  const pad = Math.max(span * 0.35, stats.max * 0.05, 1);
  const yMin = Math.max(0, Math.floor(stats.min - pad));
  const yMax = Math.ceil(stats.max + pad);
  const plotW = CHART_W - PAD.left - PAD.right;
  const plotH = CHART_H - PAD.top - PAD.bottom;
  const yOf = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;
  const step = values.length > 1 ? plotW / (values.length - 1) : plotW;
  const points = values.map((v, i) => ({
    v,
    x: values.length > 1 ? PAD.left + i * step : PAD.left + plotW / 2,
    y: yOf(v),
  }));

  const linePath = smoothPath(points);
  const baseY = PAD.top + plotH;
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`
      : '';

  return { stats, lowThreshold, yMin, yMax, yOf, baseY, step, points, linePath, areaPath };
}

export default function OrbitalTrafficHub({
  items,
  totals,
  channels = CHANNELS,
}: OrbitalTrafficHubProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Các kỳ gần nhất theo thứ tự thời gian cho biểu đồ đường "Nhịp truy cập"
  const recentBars = useMemo(() => {
    const sorted = [...items].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
    return sorted.slice(-CURVE_MAX_POINTS);
  }, [items]);

  const curve = useMemo(() => buildCurve(recentBars.map((b) => b.total)), [recentBars]);
  const gradId = useId().replace(/:/g, '');

  // Top 4 channels for orbital node callouts
  const topChannels = useMemo(() => {
    const grand = totals.grandTotal || 1;
    return channels.map((ch) => ({
      ...ch,
      clicks: Number(totals[ch.key]) || 0,
      share: Math.round(((Number(totals[ch.key]) || 0) / grand) * 1000) / 10,
    }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 4);
  }, [totals, channels]);

  const activeBar = hoverIdx !== null ? recentBars[hoverIdx] : recentBars[recentBars.length - 1];

  return (
    <div className="hud-panel hud-corners rounded-xl p-3.5 sm:p-5 flex flex-col justify-between gap-4 overflow-hidden">
      {/* Top Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-cyan-500/20">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
          <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-cyan-200">
            TRUNG TÂM LƯU LƯỢNG
          </span>
        </div>
      </div>

      {/* Central Orbital Radar & Telemetry Callouts */}
      <div className="relative flex flex-col items-center justify-center py-2 sm:py-4">
        {/* Background radial glow */}
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.18) 0%, rgba(99,102,241,0.06) 45%, transparent 72%)',
          }}
        />

        {/* Floating Callouts (Top Left & Top Right on sm+) */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 items-center gap-2 sm:gap-4 relative z-10">
          {/* Left Callout Stack */}
          <div className="space-y-2 order-2 sm:order-1">
            {topChannels.slice(0, 2).map((ch) => (
              <div
                key={ch.key}
                className="p-2.5 rounded-lg bg-[#051025]/90 border border-cyan-400/30 shadow-[0_0_12px_rgba(34,211,238,0.08)]"
              >
                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-200 uppercase font-bold">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: ch.color }} />
                    <span className="truncate">{ch.label}</span>
                  </span>
                  <span className="text-cyan-300 font-mono">{ch.share}%</span>
                </div>
                <div className="text-base sm:text-lg font-black font-mono text-white mt-0.5">
                  {ch.clicks.toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          {/* Center Orbital Ring */}
          <div className="col-span-2 sm:col-span-1 order-1 sm:order-2 flex items-center justify-center my-1">
            <div className="relative w-36 h-36 sm:w-48 sm:h-48 flex items-center justify-center">
              {/* Outer dashed orbital ring */}
              <svg viewBox="0 0 180 180" className="absolute inset-0 w-full h-full animate-hud-spin">
                <circle
                  cx="90"
                  cy="90"
                  r="84"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.35)"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                />
                <circle cx="90" cy="6" r="3" fill="#38bdf8" />
                <circle cx="90" cy="174" r="2.5" fill="#818cf8" />
              </svg>

              {/* Middle counter-rotating arc ring */}
              <svg viewBox="0 0 180 180" className="absolute inset-0 w-full h-full animate-hud-spin-reverse">
                <circle
                  cx="90"
                  cy="90"
                  r="68"
                  fill="none"
                  stroke="rgba(34, 211, 238, 0.55)"
                  strokeWidth="2"
                  strokeDasharray="65 30 25 35"
                />
              </svg>

              {/* Inner glowing core */}
              <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-[#040d21]/95 border border-cyan-400/55 shadow-[0_0_28px_rgba(34,211,238,0.28)] flex flex-col items-center justify-center text-center px-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                  TỔNG CLICK
                </span>
                <span className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight mt-0.5">
                  {totals.grandTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Right Callout Stack */}
          <div className="space-y-2 order-3">
            {topChannels.slice(2, 4).map((ch) => (
              <div
                key={ch.key}
                className="p-2.5 rounded-lg bg-[#051025]/90 border border-cyan-400/30 shadow-[0_0_12px_rgba(34,211,238,0.08)]"
              >
                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-200 uppercase font-bold">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: ch.color }} />
                    <span className="truncate">{ch.label}</span>
                  </span>
                  <span className="text-cyan-300 font-mono">{ch.share}%</span>
                </div>
                <div className="text-base sm:text-lg font-black font-mono text-white mt-0.5">
                  {ch.clicks.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Nhịp truy cập trực tiếp: đường cong lượt truy cập theo kỳ, kèm P50 / P95 */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#040c1e]/90 border border-cyan-500/25 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-8 rounded-full bg-gradient-to-b from-sky-400 to-violet-500" />
            <div>
              <div className="text-sm font-extrabold uppercase tracking-wider text-slate-100">
                NHỊP TRUY CẬP TRỰC TIẾP
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {curve
                  ? `${recentBars.length} kỳ gần nhất · đỉnh ${curve.stats.max.toLocaleString()} clicks`
                  : 'Chưa có dữ liệu'}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Bình thường
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Thấp
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              P95
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              P50
            </span>
          </div>
        </div>

        {curve && (
          <>
            <div className="text-xs font-mono text-cyan-200 min-h-[18px]">
              {activeBar && (
                <span>
                  {activeBar.label}: <strong className="text-white">{activeBar.total.toLocaleString()}</strong> clicks
                </span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Biểu đồ nhịp truy cập theo kỳ"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id={`${gradId}-line`} x1={PAD.left} y1="0" x2={CHART_W - PAD.right} y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="55%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
                <linearGradient id={`${gradId}-area`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Lưới ngang mờ + nhãn trục Y (thấp nhất / cao nhất của khung) */}
              {[0, 0.5, 1].map((t) => {
                const y = PAD.top + (CHART_H - PAD.top - PAD.bottom) * t;
                return <line key={t} x1={PAD.left} x2={CHART_W - PAD.right} y1={y} y2={y} stroke="rgba(34,211,238,0.12)" />;
              })}
              <text x={PAD.left - 8} y={curve.baseY + 4} textAnchor="end" className="fill-slate-400" fontSize="13" fontFamily="monospace">
                {curve.yMin.toLocaleString()}
              </text>
              <text x={PAD.left - 8} y={PAD.top + 4} textAnchor="end" className="fill-slate-400" fontSize="13" fontFamily="monospace">
                {curve.yMax.toLocaleString()}
              </text>

              {curve.points.length > 1 && (
                <>
                  <path d={curve.areaPath} fill={`url(#${gradId}-area)`} />
                  <path d={curve.linePath} fill="none" stroke={`url(#${gradId}-line)`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </>
              )}

              {/* Đường tham chiếu P95 / P50 */}
              {[
                { v: curve.stats.p95, color: '#f59e0b', label: 'P95' },
                { v: curve.stats.p50, color: '#22d3ee', label: 'P50' },
              ].map((ref) => (
                <g key={ref.label}>
                  <line x1={PAD.left} x2={CHART_W - PAD.right} y1={curve.yOf(ref.v)} y2={curve.yOf(ref.v)} stroke={ref.color} strokeOpacity="0.8" strokeDasharray="5 4" />
                  <text x={CHART_W - PAD.right + 6} y={curve.yOf(ref.v) + 4} fill={ref.color} fontSize="13" fontFamily="monospace">
                    {ref.label} {Math.round(ref.v).toLocaleString()}
                  </text>
                </g>
              ))}

              {/* Điểm dữ liệu + vùng chạm để xem chi tiết từng kỳ */}
              {curve.points.map((pt, idx) => {
                const low = pt.v <= curve.lowThreshold;
                const active = hoverIdx === idx;
                return (
                  <g key={recentBars[idx].key} onMouseEnter={() => setHoverIdx(idx)}>
                    <rect
                      x={pt.x - curve.step / 2}
                      y={PAD.top}
                      width={curve.step}
                      height={CHART_H - PAD.top - PAD.bottom}
                      fill="transparent"
                    />
                    {active && (
                      <line x1={pt.x} x2={pt.x} y1={PAD.top} y2={curve.baseY} stroke="rgba(255,255,255,0.25)" />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={active ? 6.5 : 4.5}
                      fill={low ? '#f43f5e' : '#34d399'}
                      stroke="#040c1e"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 12}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="monospace"
                      className={active ? 'fill-cyan-200' : 'fill-white'}
                    >
                      {pt.v.toLocaleString()}
                    </text>
                    <title>{`${recentBars[idx].label}: ${pt.v.toLocaleString()} clicks`}</title>
                  </g>
                );
              })}

              {/* Nhãn trục X: kỳ cũ nhất và mới nhất */}
              <text x={PAD.left} y={CHART_H - 4} className="fill-slate-400" fontSize="13" fontFamily="monospace">
                {recentBars[0].label}
              </text>
              <text x={CHART_W - PAD.right} y={CHART_H - 4} textAnchor="end" className="fill-slate-400" fontSize="13" fontFamily="monospace">
                {recentBars[recentBars.length - 1].label}
              </text>
            </svg>
          </>
        )}
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-slate-300 max-sm:hidden">
        <a
          href="#dataTableSection"
          className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-bold transition"
        >
          <span>Xem bảng chi tiết</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
