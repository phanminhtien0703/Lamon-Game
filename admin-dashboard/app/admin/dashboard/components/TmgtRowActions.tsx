'use client';

import React from 'react';
import { Eye, Copy, Check, Plus, Pencil, Trash2, StickyNote } from 'lucide-react';
import type { TmgtRechargeUser } from '@/lib/tmgtSheets';

export function TmgtCopyButton({
  value,
  label,
  copied,
  onCopy,
}: {
  value: string;
  label?: string;
  copied: boolean;
  onCopy: () => void;
}) {
  if (!value) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onCopy();
      }}
      title={`Sao chép ${value}`}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[11px] transition cursor-pointer ${
        copied
          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
          : 'bg-[#040c1f] text-cyan-200 border border-cyan-500/25 hover:border-cyan-400/60 hover:text-white'
      }`}
    >
      {label && <span>{label}</span>}
      {copied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3 opacity-75" />}
    </button>
  );
}

export function TmgtCrudButtons({
  onEdit,
  onDelete,
  deleting,
  compact = false,
}: {
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
  compact?: boolean;
}) {
  const btnPad = compact ? 'p-1' : 'p-1.5';
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
        }}
        title="Sửa dòng này"
        className={`${btnPad} rounded bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 hover:text-white transition cursor-pointer`}
      >
        <Pencil className="w-3 h-3" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        disabled={deleting}
        title="Xóa dòng này"
        className={`${btnPad} rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 hover:text-white transition cursor-pointer disabled:opacity-50`}
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </>
  );
}

export function TmgtRedemptionActions({
  user,
  centered = false,
  onViewHistory,
  onAddRedemption,
}: {
  user: TmgtRechargeUser;
  centered?: boolean;
  onViewHistory: () => void;
  onAddRedemption: () => void;
}) {
  const count = user.redemptions.length;
  const hasNotes = user.redemptions.some((r) => Boolean(r.note));
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${centered ? 'justify-center' : ''}`}>
      <button
        type="button"
        onClick={onViewHistory}
        title={`Xem chi tiết ${count} lần đổi điểm`}
        className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
          count > 0
            ? hasNotes
              ? 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-400/40 text-amber-200'
              : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/35 text-cyan-200'
            : 'bg-[#040c1f] hover:bg-slate-800 border-slate-600/40 text-slate-400'
        }`}
      >
        <Eye className="w-3.5 h-3.5" />
        <span>Xem chi tiết</span>
        {count > 0 && <span className="px-1.5 py-0.2 rounded bg-white/10 text-white text-[10px]">{count}</span>}
        {hasNotes && <StickyNote className="w-3 h-3 text-amber-300" />}
      </button>

      <button
        type="button"
        onClick={onAddRedemption}
        title="Thêm lần đổi điểm mới cho user này"
        className="inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border border-dashed border-emerald-400/50 bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-300 transition cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Đổi điểm</span>
      </button>
    </div>
  );
}
