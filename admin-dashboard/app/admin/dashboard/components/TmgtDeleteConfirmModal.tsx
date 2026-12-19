'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trash2, Users, X } from 'lucide-react';
import type { TmgtSheetKey } from '@/lib/tmgtSheets';

interface TmgtDeleteConfirmModalProps {
  open: boolean;
  sheetKey?: TmgtSheetKey;
  sheetLabel: string;
  recordLabel: string;
  rowIndex?: number;
  characterId?: string;
  matchedAccPreview?: { character: string; account: string; count: number } | null;
  matchedServerNames?: string[];
  deleting: boolean;
  onCancel: () => void;
  onConfirm: (opts: { syncDeleteAccUser: boolean; syncDeleteServerUser: boolean }) => void;
}

export function TmgtDeleteConfirmModal({
  open,
  sheetKey,
  sheetLabel,
  recordLabel,
  rowIndex,
  characterId,
  matchedAccPreview,
  matchedServerNames = [],
  deleting,
  onCancel,
  onConfirm,
}: TmgtDeleteConfirmModalProps) {
  const [syncDeleteAcc, setSyncDeleteAcc] = useState(true);
  const [syncDeleteServer, setSyncDeleteServer] = useState(true);

  useEffect(() => {
    if (open) {
      setSyncDeleteAcc(true);
      setSyncDeleteServer(true);
    }
  }, [open, rowIndex, characterId]);

  if (!open) return null;

  const canSyncDeleteAcc =
    sheetKey === 'recharges' &&
    Boolean(characterId?.trim()) &&
    Boolean(matchedAccPreview && matchedAccPreview.count > 0);
  const willSyncDeleteAcc = canSyncDeleteAcc && syncDeleteAcc;
  const canSyncDeleteServer =
    (sheetKey === 'recharges' || sheetKey === 'accounts') && matchedServerNames.length > 0;
  const willSyncDeleteServer = canSyncDeleteServer && syncDeleteServer;
  const syncCount = 1 + (willSyncDeleteAcc ? 1 : 0) + (willSyncDeleteServer ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center sm:p-4"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-md hud-panel hud-corners rounded-2xl p-5 sm:p-6 border border-rose-400/50 shadow-[0_0_40px_rgba(244,63,94,0.2)] space-y-4 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:rounded-none max-sm:border-0 max-sm:flex max-sm:flex-col max-sm:overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-start justify-between max-sm:justify-center max-sm:px-10 max-sm:text-center gap-3">
          <div className="flex items-center gap-3">
            <div className="max-sm:hidden w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/45 flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(244,63,94,0.25)]">
              <AlertTriangle className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-white">
                Xác Nhận Xóa Dữ Liệu
              </h3>
              <p className="text-[11px] font-mono text-rose-300 uppercase mt-0.5">
                {sheetLabel} {rowIndex ? `• Dòng #${rowIndex}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="max-sm:absolute max-sm:right-0 max-sm:top-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#040c1f]/90 border border-rose-500/25 space-y-1.5">
          <div className="text-xs text-slate-300">
            Bồ có chắc chắn muốn xóa bản ghi sau này?
          </div>
          <div className="text-sm font-black text-white font-mono break-words">
            &ldquo;{recordLabel || `Dòng #${rowIndex}`}&rdquo;
          </div>
          {characterId && (
            <div className="text-[11px] font-mono text-cyan-300">
              ID Nhân Vật: {characterId}
            </div>
          )}
          <div className="text-[11px] text-rose-300/90 pt-1">
            Lưu ý: Dữ liệu sẽ bị xóa vĩnh viễn và không thể hoàn tác.
          </div>
        </div>

        {sheetKey === 'recharges' && (
          <div className="rounded-xl border border-cyan-500/25 bg-[#040c1f]/85 p-3">
            {canSyncDeleteAcc && matchedAccPreview ? (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/35 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Users className="w-4 h-4 text-rose-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">
                      Xóa chung bên Tài Khoản User
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      Khớp ID <strong className="text-cyan-300 font-mono">{characterId}</strong>:{' '}
                      <span className="text-rose-200">{matchedAccPreview.character}</span>
                      {matchedAccPreview.count > 1 ? ` (${matchedAccPreview.count} dòng)` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={syncDeleteAcc}
                  disabled={deleting}
                  onClick={() => setSyncDeleteAcc((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border disabled:opacity-50 ${
                    syncDeleteAcc
                      ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                      : 'bg-[#030816] text-slate-300 border-cyan-500/25 hover:border-cyan-400/50'
                  }`}
                >
                  {syncDeleteAcc ? 'XÓA CHUNG' : 'KHÔNG XÓA'}
                </button>
              </div>
            ) : (
              <div className="text-[11px] font-mono text-slate-400">
                {characterId?.trim()
                  ? `Không tìm thấy ID nhân vật "${characterId.trim()}" bên Tài Khoản User.`
                  : 'Bản ghi này chưa có ID nhân vật để đối chiếu xóa bên Tài Khoản User.'}
              </div>
            )}
          </div>
        )}

        {canSyncDeleteServer && (
          <div className="rounded-xl border border-cyan-500/25 bg-[#040c1f]/85 p-3">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Gỡ tên khỏi Ngày Mở Server</div>
                <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                  Đang gắn ở: <strong className="text-amber-300 font-mono">{matchedServerNames.join(', ')}</strong>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={syncDeleteServer}
                disabled={deleting}
                onClick={() => setSyncDeleteServer((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border disabled:opacity-50 ${
                  syncDeleteServer
                    ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                    : 'bg-[#030816] text-slate-300 border-cyan-500/25 hover:border-cyan-400/50'
                }`}
              >
                {syncDeleteServer ? 'GỠ CHUNG' : 'GIỮ LẠI'}
              </button>
            </div>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2.5 max-sm:!mt-auto max-sm:[&>button]:flex-1 max-sm:[&>button]:h-10 max-sm:[&>button]:justify-center">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-[#040c1f] hover:bg-slate-800/80 border border-cyan-500/25 text-xs font-bold text-slate-200 hover:text-white transition cursor-pointer disabled:opacity-40"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() =>
              onConfirm({
                syncDeleteAccUser: willSyncDeleteAcc,
                syncDeleteServerUser: willSyncDeleteServer,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-black shadow-[0_0_16px_rgba(244,63,94,0.35)] transition cursor-pointer disabled:opacity-60"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            <span>{deleting ? 'Đang xóa...' : syncCount > 1 ? `Xóa cả ${syncCount} mục` : 'Xác nhận xóa'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
