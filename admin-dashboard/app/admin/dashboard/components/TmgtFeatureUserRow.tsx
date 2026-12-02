'use client';

import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Crown,
  ExternalLink,
  MessageCircle,
  StickyNote,
  User,
  UserCheck,
} from 'lucide-react';
import type { TmgtSupportLog } from '@/lib/tmgtSheets';
import { isHttpUrl, type EnrichedServerUser } from '../utils/featureSchedule';

interface TmgtFeatureUserRowProps {
  user: EnrichedServerUser;
  idPrefix: string;
  copiedKey: string | null;
  onCopyText: (value: string, key: string) => void;
  supportLog?: TmgtSupportLog;
  savingSupport?: boolean;
  onToggleCheck?: () => void;
  onOpenSupportNote?: () => void;
  onOpenAccount?: (userName: string) => void;
}

function ContactChip({
  label,
  value,
  copyId,
  copiedKey,
  onCopyText,
}: {
  label: string;
  value: string;
  copyId: string;
  copiedKey: string | null;
  onCopyText: (value: string, key: string) => void;
}) {
  if (!value.trim()) return null;

  if (isHttpUrl(value)) {
    return (
      <a
        href={value.trim()}
        target="_blank"
        rel="noopener noreferrer"
        title={`Mở ${label}: ${value}`}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800/80 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-400/45 text-[11px] font-medium text-slate-200 hover:text-cyan-200 transition"
      >
        <MessageCircle className="w-3 h-3 text-cyan-400" />
        <span>{label}</span>
        <ExternalLink className="w-2.5 h-2.5 opacity-60" />
      </a>
    );
  }

  const isCopied = copiedKey === copyId;
  return (
    <button
      type="button"
      onClick={() => onCopyText(value.trim(), copyId)}
      title={`Copy ${label}: ${value}`}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-mono transition cursor-pointer ${
        isCopied
          ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
          : 'bg-slate-800/80 hover:bg-cyan-500/15 border-slate-700 hover:border-cyan-400/40 text-slate-300 hover:text-cyan-200'
      }`}
    >
      <MessageCircle className="w-3 h-3 text-cyan-400" />
      <span className="max-w-[110px] truncate">{value}</span>
      {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-300" /> : <Copy className="w-2.5 h-2.5 opacity-50" />}
    </button>
  );
}

export function TmgtFeatureUserRow({
  user,
  idPrefix,
  copiedKey,
  onCopyText,
  supportLog,
  savingSupport = false,
  onToggleCheck,
  onOpenSupportNote,
  onOpenAccount,
}: TmgtFeatureUserRowProps) {
  const checked = Boolean(supportLog);
  const nameCopied = copiedKey === `${idPrefix}-name`;
  const accountCopied = copiedKey === `${idPrefix}-account`;
  const isOfflineWarn = user.daysInactiveNum !== null && user.daysInactiveNum >= 10;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border transition ${
        checked
          ? 'bg-emerald-950/25 border-emerald-500/30 opacity-75'
          : 'bg-[#061126]/90 hover:bg-[#091938] border-slate-700/60 hover:border-cyan-500/35'
      }`}
    >
      {/* Left: Character identity + VIP + Inactive status */}
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => onCopyText(user.name, `${idPrefix}-name`)}
          title={`Click để copy tên: ${user.name}`}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-cyan-200 transition cursor-pointer"
        >
          <span
            className={`w-2 h-2 rounded-full flex-shrink-0 ${
              user.isVip ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.6)]' : 'bg-slate-500'
            }`}
          />
          <span className={checked ? 'line-through text-slate-400' : ''}>{user.name}</span>
          {nameCopied ? (
            <Check className="w-3 h-3 text-emerald-400" />
          ) : (
            <Copy className="w-3 h-3 text-slate-500 group-hover:text-cyan-300 transition" />
          )}
        </button>

        {user.account && (
          <button
            type="button"
            onClick={() => onCopyText(user.account, `${idPrefix}-account`)}
            title={`Click để copy tài khoản: ${user.account}`}
            className={`group inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-mono transition cursor-pointer ${
              accountCopied
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/25 hover:border-cyan-400/45 text-cyan-200'
            }`}
          >
            <User className="w-2.5 h-2.5 text-cyan-400 flex-shrink-0" />
            <span>{user.account}</span>
            {accountCopied ? (
              <Check className="w-2.5 h-2.5 text-emerald-300" />
            ) : (
              <Copy className="w-2.5 h-2.5 opacity-50 group-hover:opacity-100" />
            )}
          </button>
        )}

        {user.isVip && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-400/25 text-[10px] font-mono font-semibold text-amber-300">
            <Crown className="w-2.5 h-2.5" />
            <span>VIP{user.totalTopup ? ` · ${user.totalTopup}` : ''}</span>
          </span>
        )}

        {isOfflineWarn && (
          <span
            title={`Chưa đăng nhập ${user.daysInactiveNum} ngày`}
            className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-rose-300/90"
          >
            <AlertTriangle className="w-2.5 h-2.5" />
            <span>Off {user.daysInactiveNum}d</span>
          </span>
        )}
      </div>

      {/* Right: Contact & Checklist */}
      <div className="flex flex-wrap items-center gap-1.5">
        <ContactChip
          label="Zalo"
          value={user.zalo}
          copyId={`${idPrefix}-zalo`}
          copiedKey={copiedKey}
          onCopyText={onCopyText}
        />
        <ContactChip
          label="FB"
          value={user.facebook}
          copyId={`${idPrefix}-fb`}
          copiedKey={copiedKey}
          onCopyText={onCopyText}
        />

        {isOfflineWarn && onOpenAccount && (
          <button
            type="button"
            onClick={() => onOpenAccount(user.name)}
            title={`Mở tab Acc User và lọc tới ${user.name}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-[11px] font-semibold text-rose-200 transition cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-3 h-3 text-rose-300" />
            <span>Acc User</span>
          </button>
        )}

        {supportLog?.note && onOpenSupportNote && (
          <button
            type="button"
            onClick={onOpenSupportNote}
            title={`Ghi chú CSKH${supportLog.updatedAt ? ` (${supportLog.updatedAt})` : ''}: ${supportLog.note}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[11px] text-amber-200 transition cursor-pointer max-w-[190px]"
          >
            <StickyNote className="w-3 h-3 text-amber-300 flex-shrink-0" />
            <span className="truncate">{supportLog.note}</span>
          </button>
        )}

        {onOpenSupportNote && !supportLog?.note && (
          <button
            type="button"
            onClick={onOpenSupportNote}
            title="Thêm ghi chú CSKH lên Google Sheet"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800/70 hover:bg-cyan-500/15 border border-slate-700 hover:border-cyan-400/40 text-[11px] font-medium text-slate-300 hover:text-cyan-200 transition cursor-pointer"
          >
            <StickyNote className="w-3 h-3 text-cyan-400" />
            <span>Note</span>
          </button>
        )}

        {onToggleCheck && (
          <button
            type="button"
            onClick={onToggleCheck}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
              checked
                ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                : 'bg-slate-800/70 hover:bg-emerald-500/15 border-slate-700 hover:border-emerald-400/40 text-slate-300 hover:text-emerald-200'
            }`}
          >
            {checked ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{checked ? 'Đã hỗ trợ' : 'Đánh dấu'}</span>
            {savingSupport && (
              <span
                title="Đang đồng bộ lên Google Sheet..."
                className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse ml-0.5"
              />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
