'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

export interface TmgtToastData {
  id: number;
  title: string;
  detail?: string;
  variant: 'add' | 'edit' | 'delete';
}

interface TmgtToastProps {
  toast: TmgtToastData | null;
  onClose: () => void;
}

export function TmgtToast({ toast, onClose }: TmgtToastProps) {
  const [dockedTop, setDockedTop] = useState(false);

  useEffect(() => {
    if (!toast) {
      setDockedTop(false);
      return;
    }
    setDockedTop(false);
    const moveTimer = window.setTimeout(() => {
      setDockedTop(true);
    }, 750);
    return () => window.clearTimeout(moveTimer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        top: dockedTop ? '16px' : '50%',
        transform: dockedTop ? 'translate(-50%, 0)' : 'translate(-50%, -50%)',
      }}
      className="fixed left-1/2 z-[60] max-w-md w-[calc(100vw-2rem)] pointer-events-auto transition-all duration-500 ease-out"
    >
      <div
        className={`hud-panel rounded-xl px-4 py-3 border backdrop-blur-md shadow-[0_16px_48px_rgba(0,0,0,0.75)] flex items-start gap-3 ${
          toast.variant === 'delete'
            ? 'border-amber-400/60 bg-[#061128]/95'
            : toast.variant === 'edit'
            ? 'border-cyan-400/60 bg-[#061128]/95'
            : 'border-emerald-400/65 bg-[#061128]/95'
        }`}
      >
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${
            toast.variant === 'delete'
              ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
              : toast.variant === 'edit'
              ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
              : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
            {toast.title}
          </div>
          {toast.detail && (
            <div className="text-xs text-slate-300 mt-0.5 leading-snug break-words">
              {toast.detail}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer flex-shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
