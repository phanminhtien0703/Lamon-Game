'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, Check, Copy, Loader2, Pencil, Plus, Save, StickyNote, Trash2, X } from 'lucide-react';
import type { TmgtRechargeUser, TmgtSheetsPayload } from '@/lib/tmgtSheets';
import { joinRedemptionNote, redemptionDate } from '@/lib/redemptionNote';
import { ROW_MISMATCH_CODE, rowMatchFor } from '@/lib/tmgtRowMatch';

interface TmgtRedemptionDetailModalProps {
  user: TmgtRechargeUser | null;
  canWrite: boolean;
  onClose: () => void;
  onEdit: (user: TmgtRechargeUser) => void;
  onAddRedemption: (user: TmgtRechargeUser) => void;
  onMutated: (
    freshData: TmgtSheetsPayload | undefined,
    title: string,
    detail: string,
    variant: 'edit' | 'delete'
  ) => void | Promise<void>;
  /** Called when the Sheet rows shifted under us (ROW_MISMATCH) so the parent can reload. */
  onRowMismatch?: () => void;
}

function formatRedemptionPoints(raw: string): string {
  const s = (raw || '').trim();
  if (!s || s === '—') return '—';
  const normalized = s.replace(/\s*(?:điểm|đ)\s*$/i, '').trim();
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(normalized) || /^-?\d+$/.test(normalized)) {
    const num = Number(normalized.replace(/[.,]/g, ''));
    if (!Number.isNaN(num)) {
      return num.toLocaleString('vi-VN');
    }
  }
  return s;
}

/** Ghi chú dạng phiếu: dòng toàn gạch ngang được vẽ thành đường kẻ cho đỡ vỡ dòng. */
function NoteText({ text }: { text: string }) {
  return (
    <div className="p-3 rounded-lg bg-[#030816] text-xs font-mono text-amber-100 leading-relaxed break-words">
      {text.split('\n').map((line, i) =>
        /^\s*[-=_]{5,}\s*$/.test(line) ? (
          <hr key={i} className="my-1.5 border-dashed border-amber-400/25" />
        ) : (
          <div key={i} className="whitespace-pre-wrap min-h-[0.75rem]">{line}</div>
        )
      )}
    </div>
  );
}

export function TmgtRedemptionDetailModal({
  user,
  canWrite,
  onClose,
  onEdit,
  onAddRedemption,
  onMutated,
  onRowMismatch,
}: TmgtRedemptionDetailModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [editingColIdx, setEditingColIdx] = useState<number | null>(null);
  const [editPoints, setEditPoints] = useState('');
  const [editNote, setEditNote] = useState('');
  const [confirmDeleteColIdx, setConfirmDeleteColIdx] = useState<number | null>(null);
  const [busyColIdx, setBusyColIdx] = useState<number | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    setEditingColIdx(null);
    setConfirmDeleteColIdx(null);
    setModalError(null);
  }, [user?.rowIndex]);

  if (!user) return null;

  const handleCopyNote = async (noteText: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(noteText);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {}
  };

  const patchSingleRedemption = async (
    colIndex: number,
    label: string,
    nextVal: string,
    nextNote: string,
    mode: 'edit' | 'delete'
  ) => {
    setModalError(null);
    setBusyColIdx(colIndex);
    try {
      const values = Array.from({ length: colIndex + 1 }, (_, i) => (i === colIndex ? nextVal : null));
      const res = await fetch('/api/admin/tmgt-sheets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          sheet: 'recharges',
          rowIndex: user.rowIndex,
          match: rowMatchFor.recharges(user),
          values,
          notes: { [colIndex]: nextNote },
        }),
      });
      const json = (await res.json()) as { error?: string; code?: string; data?: TmgtSheetsPayload };
      if (!res.ok) {
        if (json.code === ROW_MISMATCH_CODE) onRowMismatch?.();
        throw new Error(json.error || 'Không thể cập nhật lần đổi điểm');
      }

      setEditingColIdx(null);
      setConfirmDeleteColIdx(null);
      const userLabel = user.character || user.account;
      if (mode === 'edit') {
        await onMutated(
          json.data,
          'Cập nhật lần đổi điểm thành công',
          `Đã cập nhật ${label} (${formatRedemptionPoints(nextVal)} điểm) cho "${userLabel}".`,
          'edit'
        );
      } else {
        await onMutated(
          json.data,
          'Đã xóa lần đổi điểm',
          `Đã xóa ${label} và ghi chú tương ứng của "${userLabel}".`,
          'delete'
        );
      }
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setBusyColIdx(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => {
        if (busyColIdx === null) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl hud-panel hud-corners rounded-2xl max-sm:rounded-none max-sm:border-0 p-4 sm:p-6 border border-cyan-400/50 shadow-[0_0_40px_rgba(34,211,238,0.2)] space-y-3 max-sm:h-[100dvh] max-h-[100dvh] sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-center justify-center px-10 min-h-[36px] flex-shrink-0">
          <h3 className="flex items-center justify-center gap-2 text-center text-sm sm:text-base font-black uppercase tracking-wide text-white">
            <StickyNote className="w-4 h-4 text-amber-300" />
            <span>Lịch sử đổi điểm</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
              {user.redemptions.length} lần
            </span>
          </h3>
          <button
            type="button"
            disabled={busyColIdx !== null}
            onClick={onClose}
            aria-label="Đóng"
            className="absolute right-0 top-0 w-9 h-9 grid place-items-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#040c1f]/90 border border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 flex-shrink-0">
          <div className="min-w-0">
            <div className="font-bold text-white text-sm truncate">{user.character}</div>
            <div className="text-xs font-mono text-slate-400 mt-0.5 break-all">
              TK <span className="text-cyan-200">{user.account}</span>
              {user.characterId ? ` · ID ${user.characterId}` : ''}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 font-mono text-xs font-bold text-center">
            <span className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300">Nạp {user.totalTopup}</span>
            <span className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-200">Còn {user.remainingPoints}</span>
          </div>
        </div>

        {!canWrite && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2 flex-shrink-0">
            <span className="font-bold">Đang ở chế độ Chỉ Đọc, chưa thể lưu thay đổi.</span>
          </div>
        )}

        {modalError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2 flex-shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{modalError}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {user.redemptions.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#030816]/80 border border-cyan-500/20 text-xs font-mono text-slate-400 text-center">
              Người chơi này chưa có lần quy đổi điểm nào.
            </div>
          ) : (
            user.redemptions.map((item, idx) => {
              const colIdx = item.colIndex;
              const isEditingThis = colIdx !== undefined && editingColIdx === colIdx;
              const isConfirmingDelete = colIdx !== undefined && confirmDeleteColIdx === colIdx;
              const isBusyThis = colIdx !== undefined && busyColIdx === colIdx;

              return (
                <div
                  key={`${item.label}-${idx}`}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    item.note
                      ? 'bg-[#040c1f]/90 border-amber-400/35'
                      : 'bg-[#040c1f]/75 border-cyan-500/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-[11px] font-black px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 uppercase whitespace-nowrap">
                          {item.label}
                        </span>
                        <span className="text-[15px] font-black text-amber-300 whitespace-nowrap">
                          {formatRedemptionPoints(item.value)} điểm
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                        <CalendarDays className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                        <span>{redemptionDate(item.date, item.note) || 'Chưa lưu ngày đổi'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {item.note && !isEditingThis && (
                        <button
                          type="button"
                          onClick={() => handleCopyNote(item.note!, idx)}
                          title="Sao chép ghi chú"
                          aria-label="Sao chép ghi chú"
                          className="w-9 h-9 grid place-items-center rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 cursor-pointer"
                        >
                          {copiedIdx === idx ? (
                            <Check className="w-4 h-4 text-emerald-300" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      {colIdx !== undefined && !isEditingThis && !isConfirmingDelete && (
                        <>
                          <button
                            type="button"
                            disabled={busyColIdx !== null}
                            onClick={() => {
                              setConfirmDeleteColIdx(null);
                              setModalError(null);
                              setEditingColIdx(colIdx);
                              setEditPoints(item.value === '—' ? '' : item.value);
                              setEditNote(item.note || '');
                            }}
                            title={`Sửa ${item.label}`}
                            aria-label={`Sửa ${item.label}`}
                            className="w-9 h-9 grid place-items-center rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 cursor-pointer disabled:opacity-40"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={busyColIdx !== null}
                            onClick={() => {
                              setEditingColIdx(null);
                              setModalError(null);
                              setConfirmDeleteColIdx(colIdx);
                            }}
                            title={`Xóa ${item.label}`}
                            aria-label={`Xóa ${item.label}`}
                            className="w-9 h-9 grid place-items-center rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isConfirmingDelete && colIdx !== undefined && (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-rose-200 font-semibold">
                        Xóa <strong>{item.label}</strong> ({formatRedemptionPoints(item.value)} điểm) và ghi chú?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() => setConfirmDeleteColIdx(null)}
                          className="px-2.5 py-1 rounded bg-[#040c1f] border border-cyan-500/25 text-slate-300 font-bold cursor-pointer disabled:opacity-40"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() => patchSingleRedemption(colIdx, item.label, '', '', 'delete')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer disabled:opacity-60"
                        >
                          {isBusyThis && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{isBusyThis ? 'Đang xóa...' : 'Xác nhận xóa'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {isEditingThis && colIdx !== undefined ? (
                    <div className="p-3 rounded-lg bg-[#030816] border border-indigo-400/40 space-y-2.5">
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-cyan-200 uppercase mb-1">
                          Số Điểm Quy Đổi ({item.label})
                        </label>
                        <input
                          type="text"
                          value={editPoints}
                          onChange={(e) => setEditPoints(e.target.value)}
                          placeholder="VD: 2.700"
                          className="w-full px-2.5 py-1.5 bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-400 rounded text-xs text-white font-mono focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-amber-200 uppercase mb-1">
                          Ghi Chú
                        </label>
                        <textarea
                          rows={4}
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Nhập hoặc xóa trắng để gỡ ghi chú..."
                          className="w-full px-2.5 py-1.5 bg-[#040c1f] border border-amber-400/25 focus:border-amber-300 rounded text-xs text-amber-100 font-mono focus:outline-none resize-y"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() => setEditingColIdx(null)}
                          className="px-3 py-1.5 rounded bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-slate-300 cursor-pointer disabled:opacity-40"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() =>
                            patchSingleRedemption(
                              colIdx,
                              item.label,
                              editPoints.trim(),
                              joinRedemptionNote(editNote, item.date),
                              'edit'
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
                        >
                          {isBusyThis ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          <span>{isBusyThis ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                        </button>
                      </div>
                    </div>
                  ) : item.note ? (
                    <NoteText text={item.note} />
                  ) : (
                    <div className="text-[11px] font-mono text-slate-500">
                      Không có ghi chú cho lần đổi này.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-cyan-500/20 flex flex-wrap max-sm:flex-nowrap items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2 max-sm:flex-1 max-sm:[&>button]:whitespace-nowrap max-sm:[&>button]:flex-1 max-sm:[&>button]:h-10 max-sm:[&>button]:justify-center">
            <button
              type="button"
              disabled={busyColIdx !== null}
              onClick={() => {
                onClose();
                onAddRedemption(user);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm lần đổi</span>
            </button>
            <button
              type="button"
              disabled={busyColIdx !== null}
              onClick={() => {
                onClose();
                onEdit(user);
              }}
              className="px-3 py-2 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/40 text-xs font-bold text-indigo-200 hover:text-white transition cursor-pointer disabled:opacity-40"
            >
              Sửa toàn bộ
            </button>
          </div>
          <button
            type="button"
            disabled={busyColIdx !== null}
            onClick={onClose}
            className="max-sm:h-10 flex-shrink-0 px-4 py-2 rounded-lg bg-[#040c1f] hover:bg-slate-800 border border-cyan-500/30 text-slate-200 text-xs font-bold transition cursor-pointer disabled:opacity-40"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
