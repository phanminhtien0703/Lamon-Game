'use client';

import React from 'react';
import { ArrowUpDown, ExternalLink, Image as ImageIcon, LayoutGrid, List } from 'lucide-react';
import type { TmgtExchangeItem, TmgtSheetKey } from '@/lib/tmgtSheets';
import { TmgtPaginationBar } from './TmgtPaginationBar';

function getItemRarity(points: number): {
  label: string;
  border: string;
  badge: string;
  glow: string;
} {
  if (points >= 500) {
    return {
      label: 'CỰC PHẨM',
      border: 'border-rose-400/50 hover:border-rose-300',
      badge: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
      glow: 'shadow-[0_0_16px_rgba(244,63,94,0.16)]',
    };
  }
  if (points >= 100) {
    return {
      label: 'TRÂN PHẨM',
      border: 'border-amber-400/45 hover:border-amber-300',
      badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      glow: 'shadow-[0_0_14px_rgba(251,191,36,0.14)]',
    };
  }
  if (points >= 15) {
    return {
      label: 'QUÝ HIẾM',
      border: 'border-cyan-400/40 hover:border-cyan-300',
      badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
      glow: 'shadow-[0_0_12px_rgba(34,211,238,0.12)]',
    };
  }
  return {
    label: 'PHỔ THÔNG',
    border: 'border-slate-600/50 hover:border-cyan-400/40',
    badge: 'bg-slate-700/50 text-slate-200 border-slate-500/40',
    glow: '',
  };
}

interface TmgtItemsTabProps {
  allItems: TmgtExchangeItem[];
  categories: string[];
  filteredCount: number;
  pagedItems: TmgtExchangeItem[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  itemSort: 'default' | 'pts_desc' | 'pts_asc';
  onChangeSort: (sort: 'default' | 'pts_desc' | 'pts_asc') => void;
  itemViewMode: 'grid' | 'table';
  onChangeViewMode: (mode: 'grid' | 'table') => void;
  onEditItem: (it: TmgtExchangeItem) => void;
  renderHudKpiCard: (opts: {
    title: string;
    value: string | number;
    badge: string;
    subtext: string;
    accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
    icon?: React.ReactNode;
  }) => React.ReactNode;
  renderCopyBtn: (value: string, idKey: string, label?: string) => React.ReactNode;
  renderCrudButtons: (
    sheet: TmgtSheetKey,
    rowIndex: number,
    label: string,
    onEdit: () => void,
    compact?: boolean,
    characterId?: string
  ) => React.ReactNode;
}

export function TmgtItemsTab({
  allItems,
  categories,
  filteredCount,
  pagedItems,
  page,
  totalPages,
  onPageChange,
  selectedCategory,
  onSelectCategory,
  itemSort,
  onChangeSort,
  itemViewMode,
  onChangeViewMode,
  onEditItem,
  renderHudKpiCard,
  renderCopyBtn,
  renderCrudButtons,
}: TmgtItemsTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {renderHudKpiCard({
          title: 'Tổng Vật Phẩm',
          value: allItems.length,
          badge: 'VẬT PHẨM',
          subtext: 'Tổng số vật phẩm quy đổi',
          accent: 'cyan',
        })}
        {renderHudKpiCard({
          title: 'Số Nhóm Loại',
          value: categories.length,
          badge: 'PHÂN LOẠI',
          subtext: 'Phân loại danh mục game',
          accent: 'indigo',
        })}
        {renderHudKpiCard({
          title: 'Điểm Cao Nhất',
          value: Math.max(...allItems.map((i) => i.pointsNum), 0).toLocaleString(),
          badge: 'CAO NHẤT',
          subtext: 'Mốc quy đổi tối đa',
          accent: 'amber',
        })}
        {renderHudKpiCard({
          title: 'Có Hình Ảnh',
          value: `${allItems.filter((i) => i.imageUrl).length} / ${allItems.length}`,
          badge: 'HÌNH ẢNH',
          subtext: 'Vật phẩm đã gắn hình ảnh',
          accent: 'emerald',
        })}
      </div>

      <div className="hud-panel hud-corners rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 lg:flex-wrap no-scrollbar">
            <button
              type="button"
              onClick={() => onSelectCategory('ALL')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer flex-shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-[#040c1f] text-slate-200 border border-cyan-500/25 hover:text-white'
              }`}
            >
              Tất cả ({allItems.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer flex-shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-[#040c1f] text-slate-300 border border-cyan-500/20 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="inline-flex items-center gap-1 bg-[#040c1f] border border-cyan-500/25 rounded-lg px-2 py-1 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              <select
                value={itemSort}
                onChange={(e) => onChangeSort(e.target.value as 'default' | 'pts_desc' | 'pts_asc')}
                className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="default" className="bg-[#06132b]">Thứ tự Sheet</option>
                <option value="pts_desc" className="bg-[#06132b]">Điểm: Cao → Thấp</option>
                <option value="pts_asc" className="bg-[#06132b]">Điểm: Thấp → Cao</option>
              </select>
            </div>

            <div className="flex items-center p-0.5 bg-[#040c1f] border border-cyan-500/25 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeViewMode('grid')}
                title="Hiển thị dạng thẻ"
                className={`p-1.5 rounded-md transition cursor-pointer ${
                  itemViewMode === 'grid' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('table')}
                title="Hiển thị dạng bảng"
                className={`p-1.5 rounded-md transition cursor-pointer ${
                  itemViewMode === 'table' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {itemViewMode === 'grid' ? (
          <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pagedItems.map((it, idx) => {
              const rarity = getItemRarity(it.pointsNum);
              return (
                <div
                  key={`${it.name}-${idx}`}
                  className={`p-3 rounded-xl bg-[#040d21]/90 border ${rarity.border} ${rarity.glow} transition flex flex-col justify-between gap-2.5`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#07152e] border border-cyan-500/30 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {it.thumbUrl ? (
                        <img
                          src={it.thumbUrl}
                          alt={it.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-500" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-[9.5px] font-mono font-black px-1.5 py-0.2 rounded border ${rarity.badge}`}>
                          {rarity.label}
                        </span>
                        <span className="text-[10px] font-mono text-cyan-300/80 truncate">{it.category}</span>
                      </div>
                      <div className="font-bold text-white text-xs sm:text-[13px] mt-1 line-clamp-2 leading-snug">
                        {it.name}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-cyan-500/15 flex items-center justify-between gap-2">
                    <div className="font-mono">
                      <span className="text-base font-black text-amber-300">{it.points}</span>
                      <span className="text-[10px] text-slate-400 ml-1">điểm</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {renderCopyBtn(it.name, `item-${idx}`)}
                      {it.imageUrl && (
                        <a
                          href={it.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Mở ảnh Drive gốc"
                          className="p-1 rounded bg-cyan-500/10 hover:bg-cyan-500/25 border border-cyan-500/25 text-cyan-200"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {renderCrudButtons('items', it.rowIndex, it.name, () => onEditItem(it), true)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase">
                  <th className="py-3 px-4 w-16 text-center">Ảnh</th>
                  <th className="py-3 px-4 w-28 text-center">Cấp Độ</th>
                  <th className="py-3 px-4 w-40 text-center">Loại</th>
                  <th className="py-3 px-4 text-center">Tên Vật Phẩm</th>
                  <th className="py-3 px-4 text-center w-36">Điểm / VP</th>
                  <th className="py-3 px-4 text-center w-28">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10 text-sm">
                {pagedItems.map((it, idx) => {
                  const rarity = getItemRarity(it.pointsNum);
                  return (
                    <tr key={`${it.name}-${idx}`} className="hover:bg-cyan-500/10 transition">
                      <td className="py-2.5 px-4 text-center">
                        <div className="w-9 h-9 mx-auto rounded-lg bg-[#040c1f] border border-cyan-500/25 flex items-center justify-center overflow-hidden">
                          {it.thumbUrl ? (
                            <img
                              src={it.thumbUrl}
                              alt={it.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded border ${rarity.badge}`}>
                          {rarity.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-cyan-200 font-mono text-center">{it.category}</td>
                      <td className="py-2.5 px-4 font-bold text-white text-center">{it.name}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-black text-amber-300 text-base">
                        {it.points}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {renderCopyBtn(it.name, `tbl-item-${idx}`)}
                          {it.imageUrl && (
                            <a
                              href={it.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded bg-cyan-500/10 border border-cyan-400/30 text-cyan-200"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {renderCrudButtons('items', it.rowIndex, it.name, () => onEditItem(it), true)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <TmgtPaginationBar
          currentCount={pagedItems.length}
          totalCount={filteredCount}
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
}
