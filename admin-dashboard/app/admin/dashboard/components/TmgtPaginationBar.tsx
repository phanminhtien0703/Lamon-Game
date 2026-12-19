'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const TMGT_PAGE_SIZE = 10;

export function paginateList<T>(items: T[], page: number, pageSize = TMGT_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    paged: items.slice(start, start + pageSize),
    currentPage,
    totalPages,
  };
}

interface TmgtPaginationBarProps {
  currentCount: number;
  totalCount: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function TmgtPaginationBar({
  currentCount,
  totalCount,
  page,
  totalPages,
  onPageChange,
}: TmgtPaginationBarProps) {
  const buildPages = (): (number | 'dots')[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'dots')[] = [1];
    if (page > 3) pages.push('dots');
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (page < totalPages - 2) pages.push('dots');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="px-4 py-3 border-t border-cyan-500/20 bg-[#040c1f]/80 flex flex-wrap items-center justify-center sm:justify-between gap-2 text-xs font-mono">
      <span className="text-slate-300">
        Hiển thị <strong className="text-white">{currentCount}</strong> /{' '}
        <strong className="text-cyan-300">{totalCount}</strong> dòng • Trang{' '}
        <strong className="text-white">{page}</strong>/{totalPages}
      </span>

      <div className={`flex items-center gap-1 ${totalPages <= 1 ? 'max-sm:hidden' : ''}`}>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          title="Trang trước"
          className="p-1.5 rounded-lg border border-cyan-500/25 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {buildPages().map((entry, idx) =>
          entry === 'dots' ? (
            <span key={`dots-${idx}`} className="px-1.5 text-slate-500">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                entry === page
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_10px_rgba(34,211,238,0.35)]'
                  : 'border border-cyan-500/20 text-slate-300 hover:text-white hover:border-cyan-400/45'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          title="Trang sau"
          className="p-1.5 rounded-lg border border-cyan-500/25 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
