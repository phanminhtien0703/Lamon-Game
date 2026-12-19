'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Plus, Save, StickyNote, X } from 'lucide-react';
import type { TmgtRechargeUser, TmgtSheetsPayload } from '@/lib/tmgtSheets';
import { joinRedemptionNote, redemptionTimestamp } from '@/lib/redemptionNote';
import { ROW_MISMATCH_CODE, rowMatchFor } from '@/lib/tmgtRowMatch';

interface TmgtAddRedemptionModalProps {
  user: TmgtRechargeUser | null;
  redemptionHeaders?: string[];
  canWrite: boolean;
  onClose: () => void;
  onSuccess: (freshData: TmgtSheetsPayload | undefined, slotLabel: string, pointsValue: string) => void | Promise<void>;
  /** Called when the Sheet rows shifted under us (ROW_MISMATCH) so the parent can reload. */
  onRowMismatch?: () => void;
}

export function TmgtAddRedemptionModal({
  user,
  redemptionHeaders = [],
  canWrite,
  onClose,
  onSuccess,
  onRowMismatch,
}: TmgtAddRedemptionModalProps) {
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setPoints('');
    setNote('');
    setError(null);
  }, [user]);

  if (!user) return null;

  const totalSlots = Math.max(14, redemptionHeaders.length);
  const maxColIdx = 5 + totalSlots;

  const usedCols = new Set(
    user.redemptions.map((r) => r.colIndex).filter((c): c is number => typeof c === 'number')
  );
  let nextColIdx = 6;
  if (usedCols.size > 0) {
    nextColIdx = maxColIdx + 1;
    for (let c = 6; c <= maxColIdx; c++) {
      if (!usedCols.has(c)) {
        nextColIdx = c;
        break;
      }
    }
  } else if (user.redemptions.length >= totalSlots) {
    nextColIdx = maxColIdx + 1;
  } else {
    nextColIdx = 6 + user.redemptions.length;
  }

  const slotIdx = nextColIdx - 6;
  const slotLabel = redemptionHeaders[slotIdx] || `ĐỔI ${slotIdx + 1}`;
  const isFull = nextColIdx > maxColIdx;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    const cleanPoints = points.trim();
    if (!cleanPoints) {
      setError('Vui lòng nhập số điểm quy đổi');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const values = Array.from({ length: nextColIdx + 1 }, (_, i) => (i === nextColIdx ? cleanPoints : null));
      const cleanNote = note.trim();
      const notes = { [nextColIdx]: joinRedemptionNote(cleanNote, redemptionTimestamp()) };

      const res = await fetch('/api/admin/tmgt-sheets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          sheet: 'recharges',
          rowIndex: user.rowIndex,
          match: rowMatchFor.recharges(user),
          values,
          notes,
        }),
      });

      const json = (await res.json()) as { error?: string; code?: string; data?: TmgtSheetsPayload };
      if (!res.ok) {
        if (json.code === ROW_MISMATCH_CODE) onRowMismatch?.();
        throw new Error(json.error || 'Không thể lưu lần đổi điểm mới');
      }

      await onSuccess(json.data, slotLabel, cleanPoints);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center sm:p-4"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-lg hud-panel hud-corners rounded-2xl p-5 sm:p-6 border border-emerald-400/50 shadow-[0_0_40px_rgba(16,185,129,0.2)] space-y-4 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:rounded-none max-sm:border-0 max-sm:flex max-sm:flex-col max-sm:overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-start justify-between max-sm:justify-center max-sm:px-10 max-sm:text-center gap-3 pb-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <div className="max-sm:hidden w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/45 flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.25)]">
              <Plus className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-white">
                Thêm Lịch Sử Đổi Điểm
              </h3>
              <p className="text-xs font-mono text-emerald-300 mt-0.5">
                {isFull ? `Đã hết cột trống (${totalSlots}/${totalSlots})` : `Ghi vào ô ${slotLabel} • Dòng #${user.rowIndex}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="max-sm:absolute max-sm:right-0 max-sm:top-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#040c1f]/90 border border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div>
            <div className="font-bold text-white text-sm font-sans">{user.character}</div>
            <div className="text-slate-300 mt-0.5">
              TK: <span className="text-cyan-200">{user.account}</span>
              {user.characterId ? ` • ID: ${user.characterId}` : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 uppercase">Điểm còn lại</div>
            <div className="text-base font-black text-cyan-300">{user.remainingPoints}</div>
          </div>
        </div>

        {!canWrite && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2">
            <span className="font-bold">Đang ở chế độ Chỉ Đọc, chưa thể lưu thay đổi.</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isFull ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200 text-center space-y-2">
            <p>Người chơi này đã dùng hết {totalSlots} cột lịch sử quy đổi.</p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/30 text-white font-bold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 max-sm:flex-1 max-sm:flex max-sm:flex-col">
            <div>
              <label className="block text-[11px] font-mono font-bold text-cyan-200 uppercase mb-1">
                Số Điểm Quy Đổi ({slotLabel})
              </label>
              <input
                type="text"
                required
                autoFocus
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                placeholder="VD: 1.800"
                className="w-full px-3 py-2 bg-[#040c1f] border border-cyan-500/30 focus:border-emerald-400 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-amber-200 uppercase mb-1 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-300" />
                <span>Ghi Chú Chi Tiết</span>
              </label>
              <textarea
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Đổi 900 Lệnh Tước Vị..."
                className="w-full px-3 py-2 bg-[#040c1f] border border-amber-400/25 focus:border-amber-300 rounded-lg text-xs sm:text-sm text-amber-100 placeholder-slate-500 focus:outline-none font-mono resize-y"
              />
            </div>

            <div className="pt-2 border-t border-cyan-500/20 flex items-center justify-end gap-2 max-sm:!mt-auto max-sm:[&>button]:flex-1 max-sm:[&>button]:h-10 max-sm:[&>button]:justify-center">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-slate-300 hover:text-white cursor-pointer disabled:opacity-40"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shadow-[0_0_16px_rgba(16,185,129,0.35)] cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Đang lưu...' : `Thêm ${slotLabel}`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
