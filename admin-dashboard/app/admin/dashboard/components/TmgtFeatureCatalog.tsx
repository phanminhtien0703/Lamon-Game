'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Eye, Image as ImageIcon, Pencil, Plus, Server, Sparkles, Trash2 } from 'lucide-react';
import type { TmgtFeatureMilestone, TmgtServerItem } from '@/lib/tmgtSheets';
import { buildServerTimeline } from '../utils/featureSchedule';

interface TmgtFeatureCatalogProps {
  features: TmgtFeatureMilestone[];
  servers: TmgtServerItem[];
  search: string;
  onAddFeature: () => void;
  onEditFeature: (feature: TmgtFeatureMilestone) => void;
  onDeleteFeature: (feature: TmgtFeatureMilestone) => void;
  onOpenGallery: (feature: TmgtFeatureMilestone) => void;
}

export function TmgtFeatureCatalog({
  features,
  servers,
  search,
  onAddFeature,
  onEditFeature,
  onDeleteFeature,
  onOpenGallery,
}: TmgtFeatureCatalogProps) {
  const [selectedServerName, setSelectedServerName] = useState<string>(servers[0]?.name || '');

  const activeServer = useMemo(
    () => servers.find((s) => s.name === selectedServerName) || servers[0] || null,
    [servers, selectedServerName]
  );

  const timeline = useMemo(
    () => (activeServer ? buildServerTimeline(activeServer, features) : []),
    [activeServer, features]
  );

  const filteredCatalog = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return features;
    return features.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.packageInfo.toLowerCase().includes(q) ||
        f.note.toLowerCase().includes(q) ||
        `ngay ${f.day}`.includes(q) ||
        `ngày ${f.day}`.includes(q) ||
        String(f.day) === q
    );
  }, [features, search]);

  return (
    <div className="divide-y divide-cyan-500/20">
      {/* Section 1: Server Timeline Lookup */}
      <div className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-300" />
              <span>Lộ Trình Theo Server</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Chọn máy chủ để xem các mốc đã mở, mở hôm nay và sắp mở
            </p>
          </div>
          {servers.length > 0 && (
            <select
              value={activeServer?.name || ''}
              onChange={(e) => setSelectedServerName(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#040c1f] border border-cyan-500/35 text-xs font-mono font-semibold text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              {servers.map((sv) => (
                <option key={sv.name} value={sv.name} className="bg-[#06132b]">
                  {sv.name} · Ngày {sv.daysRunning} ({sv.users.length} User)
                </option>
              ))}
            </select>
          )}
        </div>

        {!activeServer ? (
          <div className="text-xs font-mono text-slate-400 text-center py-6">Chưa có dữ liệu server.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {timeline.map((step) => {
              const statusBadge =
                step.status === 'today'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : step.status === 'upcoming'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                  : 'bg-slate-800/80 text-slate-400 border-slate-700';
              const cardBorder =
                step.status === 'today'
                  ? 'border-emerald-400/45 bg-emerald-500/[0.06]'
                  : step.status === 'upcoming'
                  ? 'border-slate-700/70 bg-[#051026]/80 hover:border-cyan-500/40'
                  : 'border-slate-800/80 bg-[#040c1f]/50 opacity-70 hover:opacity-100';

              return (
                <button
                  key={step.feature.rowIndex}
                  type="button"
                  onClick={() => onOpenGallery(step.feature)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${cardBorder}`}
                >
                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <span className="text-[11px] font-mono font-bold text-cyan-300">
                      Ngày {step.feature.day}
                    </span>
                    <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${statusBadge}`}>
                      {step.status === 'today'
                        ? 'Hôm nay'
                        : step.status === 'upcoming'
                        ? `+${step.deltaDays}d`
                        : 'Đã mở'}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white line-clamp-1" title={step.feature.name}>
                    {step.feature.name}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 font-mono w-full">
                    <span className="truncate">{step.feature.category}</span>
                    <span className="text-cyan-300/85 inline-flex items-center gap-1 flex-shrink-0 whitespace-nowrap">
                      <Eye className="w-3 h-3" /> Chi tiết
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Full Feature Catalog Table */}
      <div>
        <div className="px-4 sm:px-5 py-3.5 bg-[#040e24]/50 border-b border-cyan-500/20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
              Kho Mốc Tính Năng ({filteredCatalog.length})
            </h4>
          </div>
          <button
            type="button"
            onClick={onAddFeature}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm Mốc</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#040c1f]/90 border-b border-cyan-500/20 text-[11px] font-mono font-bold text-cyan-200/90 uppercase whitespace-nowrap">
                <th className="py-3 px-4 w-28">Mốc</th>
                <th className="py-3 px-4 min-w-[260px]">Tính Năng &amp; Mô Tả</th>
                <th className="py-3 px-4 w-32">Gói / Giá</th>
                <th className="py-3 px-4 w-48">Server Hôm Nay</th>
                <th className="py-3 px-4 text-right w-44">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
              {filteredCatalog.map((f) => {
                const todaySv = servers.filter((s) => s.daysRunning === f.day);
                return (
                  <tr key={f.rowIndex} className="hover:bg-cyan-500/[0.04] transition">
                    <td className="py-3 px-4 font-mono font-bold text-cyan-300 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/25 text-xs">
                        <Calendar className="w-3.5 h-3.5 opacity-80 flex-shrink-0" />
                        <span>Ngày {f.day}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 align-middle">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenGallery(f)}
                          className="relative w-14 h-9 rounded-md overflow-hidden bg-[#040c1f] border border-cyan-500/30 hover:border-cyan-300 flex items-center justify-center flex-shrink-0 cursor-pointer"
                        >
                          {f.thumbUrl ? (
                            <img
                              src={f.thumbUrl}
                              alt={f.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenGallery(f)}
                            className="font-semibold text-white hover:text-cyan-200 text-left transition cursor-pointer"
                          >
                            {f.name}
                          </button>
                          <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                            {f.category}
                            {f.note ? ` · ${f.note}` : ''}
                            {f.imageUrls.length > 0 ? ` · ${f.imageUrls.length} ảnh` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono font-semibold text-amber-300 align-middle whitespace-nowrap">
                      {f.packageInfo || <span className="text-slate-600">—</span>}
                    </td>
                    <td className="py-3 px-4 align-middle">
                      {todaySv.length === 0 ? (
                        <span className="text-xs text-slate-500 font-mono">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {todaySv.map((s) => (
                            <span
                              key={s.name}
                              className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-mono font-semibold whitespace-nowrap"
                            >
                              {s.name} ({s.users.length}u)
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right align-middle whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5 flex-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenGallery(f)}
                          title="Xem chi tiết mô tả & ảnh"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>Chi tiết</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditFeature(f)}
                          title="Sửa mốc"
                          className="p-1.5 rounded-md bg-slate-800 hover:bg-indigo-500/25 border border-slate-700 hover:border-indigo-400/40 text-slate-300 hover:text-indigo-200 cursor-pointer flex-shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFeature(f)}
                          title="Xóa mốc"
                          className="p-1.5 rounded-md bg-slate-800 hover:bg-rose-500/25 border border-slate-700 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 cursor-pointer flex-shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredCatalog.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs font-mono text-slate-400">
                    Chưa có mốc tính năng phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
