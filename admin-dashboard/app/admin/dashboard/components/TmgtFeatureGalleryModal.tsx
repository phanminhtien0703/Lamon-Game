'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Pencil,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import type { TmgtFeatureMilestone, TmgtServerItem } from '@/lib/tmgtSheets';

interface TmgtFeatureGalleryModalProps {
  feature: TmgtFeatureMilestone | null;
  servers?: TmgtServerItem[];
  copiedKey?: string | null;
  onCopyText?: (value: string, key: string) => void;
  onEdit?: (feature: TmgtFeatureMilestone) => void;
  onClose: () => void;
}

export function TmgtFeatureGalleryModal({
  feature,
  servers = [],
  copiedKey,
  onCopyText,
  onEdit,
  onClose,
}: TmgtFeatureGalleryModalProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [feature?.rowIndex]);

  useEffect(() => {
    if (!feature) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (feature.imageUrls.length > 1) {
        if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % feature.imageUrls.length);
        if (e.key === 'ArrowLeft')
          setIndex((i) => (i - 1 + feature.imageUrls.length) % feature.imageUrls.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [feature, onClose]);

  const { todayServers, upcomingServers } = useMemo(() => {
    if (!feature) return { todayServers: [], upcomingServers: [] };
    const today = servers.filter((s) => s.daysRunning === feature.day);
    const upcoming = servers
      .filter((s) => s.daysRunning < feature.day && feature.day - s.daysRunning <= 3)
      .sort((a, b) => b.daysRunning - a.daysRunning);
    return { todayServers: today, upcomingServers: upcoming };
  }, [feature, servers]);

  if (!feature) return null;

  const images = feature.imageUrls;
  const hasImages = images.length > 0;
  const activeUrl = hasImages ? images[Math.min(index, images.length - 1)] : '';
  const summaryCopyText = [
    `[Ngày ${feature.day}] ${feature.name}`,
    feature.packageInfo ? `Gói/Giá: ${feature.packageInfo}` : '',
    feature.note ? `Chi tiết: ${feature.note}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const copyId = `detail-copy-${feature.rowIndex}`;
  const isCopied = copiedKey === copyId;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center sm:p-5"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          hasImages ? 'max-w-5xl' : 'max-w-2xl'
        } hud-panel hud-corners rounded-2xl overflow-hidden flex flex-col sm:max-h-[90vh] max-sm:h-[100dvh] max-sm:max-w-none max-sm:rounded-none max-sm:border-0`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-cyan-500/20 flex items-center justify-center sm:justify-between gap-3 bg-[#040c1f]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono font-bold text-[11px]">
              Ngày {feature.day}
            </span>
            <h3 className="text-sm sm:text-base font-bold text-white truncate">{feature.name}</h3>
            {feature.packageInfo && (
              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-mono font-semibold">
                {feature.packageInfo}
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 flex-shrink-0">
            {onCopyText && (
              <button
                type="button"
                onClick={() => onCopyText(summaryCopyText, copyId)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  isCopied
                    ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                    : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/30 text-cyan-200'
                }`}
              >
                {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isCopied ? 'Đã sao chép' : 'Sao chép mô tả'}</span>
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(feature);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-500/25 border border-slate-700 hover:border-indigo-400/40 text-xs font-semibold text-slate-200 hover:text-indigo-200 cursor-pointer transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sửa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: 2-Column Balanced Split when images exist */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 bg-[#030917]">
          {hasImages && (
            <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-cyan-500/20 bg-slate-950/90 flex flex-col justify-between">
              <div className="relative flex-1 flex items-center justify-center p-3 sm:p-4 min-h-[260px]">
                <img
                  src={activeUrl}
                  alt={`${feature.name} - ảnh ${index + 1}`}
                  className="max-h-[56vh] w-auto object-contain rounded-lg border border-slate-800"
                />
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/85 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-400/35 text-white transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIndex((i) => (i + 1) % images.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/85 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-400/35 text-white transition cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              <div className="px-3.5 py-2.5 border-t border-slate-800/80 bg-[#040c1f] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {images.map((url, idx) => (
                    <button
                      key={url + idx}
                      type="button"
                      onClick={() => setIndex(idx)}
                      className={`rounded-md overflow-hidden border-2 flex-shrink-0 transition cursor-pointer ${
                        idx === index
                          ? 'border-cyan-400'
                          : 'border-transparent opacity-55 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="" className="w-14 h-9 object-cover" />
                    </button>
                  ))}
                </div>
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-white flex-shrink-0"
                >
                  <span>
                    {index + 1}/{images.length}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {/* Right: Structured Details */}
          <div className={`${hasImages ? 'lg:col-span-5' : 'lg:col-span-12'} p-4 sm:p-5 space-y-4`}>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-[#051026] border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-slate-400">Mốc mở</div>
                <div className="font-mono font-bold text-emerald-300 mt-0.5">Ngày {feature.day}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#051026] border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-slate-400">Phân loại</div>
                <div className="font-semibold text-cyan-200 mt-0.5">{feature.category}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-cyan-300">
                <FileText className="w-3.5 h-3.5" />
                <span>Mô tả &amp; Hướng dẫn CSKH</span>
              </div>
              <div className="p-3 rounded-xl bg-[#051026] border border-slate-800 text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                {feature.note ||
                  `Tính năng "${feature.name}" mở ở Ngày ${feature.day} kể từ khi mở server.${
                    feature.packageInfo ? ` Gói/chi phí tham khảo: ${feature.packageInfo}.` : ''
                  }`}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-emerald-300">
                <Server className="w-3.5 h-3.5" />
                <span>Server liên quan</span>
              </div>
              {todayServers.length === 0 && upcomingServers.length === 0 ? (
                <div className="text-xs text-slate-500 font-mono">
                  Hiện chưa có server nào mở hôm nay hoặc trong 3 ngày tới.
                </div>
              ) : (
                <div className="space-y-2">
                  {todayServers.map((s) => (
                    <div
                      key={s.name}
                      className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold text-emerald-300">{s.name} · Hôm nay</span>
                        <span className="text-slate-300">{s.users.length} user</span>
                      </div>
                      {s.users.length > 0 && (
                        <div className="text-[11px] text-slate-300">{s.users.join(', ')}</div>
                      )}
                    </div>
                  ))}
                  {upcomingServers.map((s) => (
                    <div
                      key={s.name}
                      className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold text-amber-300">
                          {s.name} · Còn {feature.day - s.daysRunning} ngày
                        </span>
                        <span className="text-slate-300">{s.users.length} user</span>
                      </div>
                      {s.users.length > 0 && (
                        <div className="text-[11px] text-slate-300">{s.users.join(', ')}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!hasImages && (
              <div className="p-3 rounded-lg border border-dashed border-slate-700 text-xs text-slate-400 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-slate-500" />
                <span>Chưa có ảnh minh họa cho mốc này.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer (điện thoại) */}
        <div className="sm:hidden flex items-center gap-2 p-3 border-t border-cyan-500/20 bg-[#040c1f] flex-shrink-0">
          {onCopyText && (
            <button
              type="button"
              onClick={() => onCopyText(summaryCopyText, copyId)}
              className={`flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
                isCopied
                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                  : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200'
              }`}
            >
              {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{isCopied ? 'Đã sao chép' : 'Sao chép mô tả'}</span>
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(feature);
              }}
              className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer bg-indigo-500/15 border-indigo-400/40 text-indigo-200"
            >
              <Pencil className="w-4 h-4" />
              <span>Sửa</span>
            </button>
          )}
          <button type="button" onClick={onClose} className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer bg-[#040c1f] border-cyan-500/30 text-slate-200">
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>
      </div>
    </div>
  );
}
