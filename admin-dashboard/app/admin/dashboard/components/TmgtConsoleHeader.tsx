'use client';

import React from 'react';
import {
  Search,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  FileSpreadsheet,
  Terminal,
  Plus,
  KeyRound,
} from 'lucide-react';
import { TMGT_SHEET_ID, type TmgtSheetsPayload } from '@/lib/tmgtTypes';
import { SHEET_TABS, type TmgtSheetTabKey, type TmgtSheetTabMeta } from './tmgtSheetTabs';

const ghostBtnCls =
  'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#040c1f]/90 hover:bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 text-xs font-semibold transition';

interface TmgtConsoleHeaderProps {
  activeMeta: TmgtSheetTabMeta;
  data: TmgtSheetsPayload | null;
  refreshing: boolean;
  onAdd: () => void;
  onOpenSetupGuide: () => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  onBackToDashboard: () => void;
}

/** Title + action buttons of the TMGT LiveOps console. */
export function TmgtConsoleHeader({
  activeMeta,
  data,
  refreshing,
  onAdd,
  onOpenSetupGuide,
  onRefresh,
  onExportCsv,
  onBackToDashboard,
}: TmgtConsoleHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 shadow-[0_0_18px_rgba(34,211,238,0.22)] flex items-center justify-center flex-shrink-0">
          <Terminal className="w-5 h-5 text-cyan-300" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-2xl font-black text-white tracking-wide uppercase font-sans">
              TMGT // LiveOps Console
            </h1>
            <span className="text-[10px] sm:text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
              {activeMeta.code}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            {activeMeta.label} • Đồng bộ trực tiếp Google Sheets lúc{' '}
            <span className="font-mono text-cyan-200">{data?.lastUpdated || '--:--:--'}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-[0_0_16px_rgba(34,211,238,0.35)] transition cursor-pointer active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm Mới</span>
        </button>

        {data && !data.canWrite && (
          <button
            type="button"
            onClick={onOpenSetupGuide}
            title="Cấu hình Apps Script hoặc Service Account để lưu Thêm/Sửa/Xóa vào Google Sheet"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-xs font-bold text-amber-200 transition cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-300" />
            <span>Kết nối Ghi Sheet</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className={`${ghostBtnCls} text-slate-200 hover:text-white cursor-pointer disabled:opacity-50`}
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Đồng bộ</span>
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          disabled={!data}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-bold text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.14)] transition cursor-pointer disabled:opacity-40"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
          <span>Xuất CSV</span>
        </button>

        <a
          href={`https://docs.google.com/spreadsheets/d/${data?.sheetId || TMGT_SHEET_ID}/edit`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${ghostBtnCls} text-cyan-200 hover:text-white`}
        >
          <span>Google Sheet</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="px-3 py-2 rounded-lg bg-[#040c1f]/90 hover:bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer"
        >
          ← Dashboard
        </button>
      </div>
    </div>
  );
}

interface TmgtSheetTabsBarProps {
  activeSheetTab: TmgtSheetTabKey;
  onSelectSheetTab: (tab: TmgtSheetTabKey) => void;
  summary?: TmgtSheetsPayload['summary'];
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
}

/** Sticky tab switcher + global search (sticky below TopNav on tablet/desktop, normal flow on mobile). */
export function TmgtSheetTabsBar({
  activeSheetTab,
  onSelectSheetTab,
  summary,
  search,
  onSearchChange,
  searchPlaceholder,
}: TmgtSheetTabsBarProps) {
  return (
    <section className="hud-panel hud-corners rounded-xl p-3 sm:p-3.5 md:sticky md:top-16 md:z-20 bg-[#051026]/95 backdrop-blur-md shadow-[0_8px_24px_rgba(2,6,23,0.65)]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center p-1 bg-[#040c1f] rounded-lg border border-cyan-500/25 gap-1 overflow-x-auto no-scrollbar">
          {SHEET_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSheetTab === tab.key;
            const count = summary ? tab.getCount(summary) : undefined;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectSheetTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition cursor-pointer flex-shrink-0 ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                    : 'text-slate-200 hover:text-white font-semibold'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {count !== undefined && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      isActive ? 'bg-slate-950/20 text-slate-950 font-black' : 'bg-cyan-500/15 text-cyan-300'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-cyan-400/80 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-8 pr-3 py-2 bg-[#040c1f]/95 border border-cyan-500/30 focus:border-cyan-400 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none font-mono"
          />
        </div>
      </div>
    </section>
  );
}

export function TmgtLoadErrorBanner({ message }: { message: string }) {
  return (
    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/40 text-rose-200 text-xs sm:text-sm flex items-center gap-2.5">
      <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function TmgtMutationErrorBanner({
  message,
  showSetupGuide,
  onOpenSetupGuide,
  onDismiss,
}: {
  message: string;
  showSetupGuide: boolean;
  onOpenSetupGuide: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <span>{message}</span>
      </div>
      <div className="flex items-center gap-2">
        {showSetupGuide && (
          <button
            type="button"
            onClick={onOpenSetupGuide}
            className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            Mở hướng dẫn 2 phút
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="px-2 py-1 rounded bg-[#040c1f] border border-amber-400/30 text-xs font-bold text-amber-200 cursor-pointer"
        >
          Đóng
        </button>
      </div>
    </div>
  );
}
