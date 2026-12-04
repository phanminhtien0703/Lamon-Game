'use client';

import React, { useState } from 'react';
import { Check, Code2, Copy, KeyRound, X } from 'lucide-react';
import { APPS_SCRIPT_SNIPPET } from './tmgtAppsScriptSnippet';

interface TmgtSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function TmgtSetupModal({ open, onClose }: TmgtSetupModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl hud-panel hud-corners rounded-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-amber-300" />
            <h3 className="text-sm sm:text-base font-black uppercase text-white">
              Kích Hoạt Thêm / Sửa / Xóa Trực Tiếp Lên Google Sheet
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          <li>
            Mở Google Sheet của bồ → chọn <strong>Tiện ích mở rộng (Extensions) → Apps Script</strong>.
          </li>
          <li>Xóa code mặc định, dán đoạn code bên dưới vào và nhấn Lưu.</li>
          <li>
            Bấm <strong>Triển khai (Deploy) → Triển khai mới (New deployment) → Ứng dụng web (Web app)</strong>, chọn
            quyền truy cập <strong>Bất kỳ ai (Anyone)</strong> rồi copy link <code className="text-cyan-300">/exec</code>.
          </li>
          <li>
            Dán <code className="text-emerald-300">TMGT_APPS_SCRIPT_URL=&lt;link_vừa_copy&gt;</code> vào{' '}
            <code className="text-cyan-200">admin-dashboard/.env.local</code> rồi restart server là xong!
          </li>
        </ol>

        <div className="rounded-xl bg-[#030814] border border-cyan-500/30 overflow-hidden">
          <div className="px-3 py-2 bg-[#061228] border-b border-cyan-500/20 flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-200 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5" />
              Apps Script Webhook (Code.gs)
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500 text-slate-950 font-black text-[11px] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã Copy!' : 'Copy Code'}</span>
            </button>
          </div>
          <pre className="p-3 text-[11px] font-mono text-emerald-200 overflow-x-auto max-h-64">
            {APPS_SCRIPT_SNIPPET}
          </pre>
        </div>
      </div>
    </div>
  );
}
