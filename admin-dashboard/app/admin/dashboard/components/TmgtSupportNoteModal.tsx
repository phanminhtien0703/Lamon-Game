'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Save, StickyNote, X } from 'lucide-react';
import type { TmgtSupportLog } from '@/lib/tmgtSheets';
import type { EnrichedServerUser } from '../utils/featureSchedule';

export interface SupportNoteTarget {
  serverName: string;
  day: number;
  user: EnrichedServerUser;
  existingLog?: TmgtSupportLog;
}

interface TmgtSupportNoteModalProps {
  target: SupportNoteTarget | null;
  saving: boolean;
  onClose: () => void;
  onSave: (note: string) => Promise<void>;
}

const QUICK_SUPPORT_NOTES = [
  'Đã nhắc sự kiện',
  'Đã gửi hướng dẫn',
  'Hẹn tối nay onl',
  'Đã hoàn thành',
  'Chưa phản hồi',
];

export function TmgtSupportNoteModal({
  target,
  saving,
  onClose,
  onSave,
}: TmgtSupportNoteModalProps) {
  const [note, setNote] = useState('');

  useEffect(() => {
    setNote(target?.existingLog?.note || '');
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(note.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm sm:p-4"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="hud-panel hud-corners w-full max-w-md rounded-xl overflow-hidden shadow-2xl border border-cyan-500/35 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:max-w-none max-sm:rounded-none max-sm:border-0 max-sm:flex max-sm:flex-col max-sm:overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative max-sm:!justify-center max-sm:px-10 max-sm:text-center px-4 py-3 border-b border-cyan-500/20 flex items-center justify-between bg-[#040e24]/90">
          <div className="flex items-center gap-2 min-w-0">
            <StickyNote className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <h3 className="text-sm font-bold text-white truncate">
              Ghi chú hỗ trợ · {target.serverName} (Ngày {target.day})
            </h3>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="max-sm:absolute max-sm:right-2 max-sm:top-1/2 max-sm:-translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 max-sm:flex-1 max-sm:flex max-sm:flex-col">
          <div className="px-3 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/20 text-xs space-y-0.5">
            <div className="font-semibold text-white">{target.user.name}</div>
            {target.user.account && (
              <div className="text-[11px] font-mono text-cyan-300">TK: {target.user.account}</div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-slate-400">Chọn nhanh</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SUPPORT_NOTES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNote(preset)}
                  className={`px-2 py-1 rounded-md text-[11px] border transition cursor-pointer ${
                    note.trim() === preset
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-semibold'
                      : 'bg-slate-800/80 hover:bg-cyan-500/15 border-slate-700 text-slate-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 block">
              Nội dung ghi chú CSKH (lưu vào tab HỖ TRỢ TÍNH NĂNG)
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Đã nhắc full Kim Tự Tháp, hẹn tối nạp..."
              className="w-full px-3 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-400 text-xs text-white placeholder-slate-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 max-sm:!mt-auto max-sm:[&_button]:h-10 max-sm:[&_button]:justify-center">
            {target.existingLog?.note ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => onSave('')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition cursor-pointer"
              >
                Xóa ghi chú
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">Lưu xong sẽ tự đánh dấu Đã hỗ trợ</span>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Lưu ghi chú</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
