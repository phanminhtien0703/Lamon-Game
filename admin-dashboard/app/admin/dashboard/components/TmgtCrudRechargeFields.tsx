'use client';

import React from 'react';
import { X, Plus, StickyNote } from 'lucide-react';
import type { TmgtRechargeUser } from '@/lib/tmgtSheets';
import {
  emptyRedemptionEntry,
  type AccountForm,
  type CrudMode,
  type RechargeForm,
  type RedemptionEntry,
} from '../utils/tmgtCrudForm';
import { TmgtLabeledInput, TmgtFormulaReadout, TMGT_LABEL_CLS } from './TmgtFormFields';
import { TmgtCrudRechargeSyncPanel } from './TmgtCrudRechargeSyncPanel';

function RedemptionEntriesField({
  entries,
  onChange,
  headers,
  maxSlots,
}: {
  entries: RedemptionEntry[];
  onChange: (entries: RedemptionEntry[]) => void;
  headers: string[];
  maxSlots: number;
}) {
  const updateEntry = (idx: number, patch: Partial<RedemptionEntry>) =>
    onChange(entries.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const removeEntry = (idx: number) =>
    onChange(entries.length > 1 ? entries.filter((_, i) => i !== idx) : [emptyRedemptionEntry()]);

  return (
    <div className="sm:col-span-2 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className={`${TMGT_LABEL_CLS} mb-0 flex items-center gap-1.5`}>
          <StickyNote className="w-3.5 h-3.5 text-amber-300" />
          <span>Lịch Sử Đổi &amp; Ghi Chú Từng Lần (tối đa {maxSlots} cột)</span>
        </label>
        {entries.length < maxSlots && (
          <button
            type="button"
            onClick={() => onChange([...entries, emptyRedemptionEntry()])}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[11px] font-bold text-cyan-200 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Thêm lần đổi</span>
          </button>
        )}
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {entries.map((entry, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-[84px_110px_1fr_32px] gap-1.5 items-center bg-[#040c1f]/75 p-2 rounded-lg border border-cyan-500/20"
          >
            <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase truncate">
              {headers[idx] || `Đổi #${idx + 1}`}
            </span>
            <input
              type="text"
              value={entry.value}
              onChange={(e) => updateEntry(idx, { value: e.target.value })}
              placeholder="VD: 2.000"
              className="w-full px-2.5 py-1.5 bg-[#030816] border border-cyan-500/25 focus:border-cyan-400 rounded text-xs text-white font-mono focus:outline-none"
            />
            <textarea
              rows={2}
              value={entry.note}
              onChange={(e) => updateEntry(idx, { note: e.target.value })}
              placeholder="Ghi chú (VD: - 1k lệnh tước vị)"
              className="w-full px-2.5 py-1.5 bg-[#030816] border border-amber-400/25 focus:border-amber-300 rounded text-xs text-amber-100 placeholder-slate-500 font-mono focus:outline-none resize-y"
            />
            <button
              type="button"
              onClick={() => removeEntry(idx)}
              title="Xóa lần đổi này"
              className="p-1.5 rounded bg-rose-500/10 hover:bg-rose-500/25 border border-rose-400/25 text-rose-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TmgtCrudRechargeFields({
  form,
  onChange,
  accountForm,
  onAccountChange,
  mode,
  existing,
  redemptionHeaders,
  maxRedemptionSlots,
  detectedServerCode,
  charIdAlreadyExists,
}: {
  form: RechargeForm;
  onChange: (patch: Partial<RechargeForm>) => void;
  accountForm: AccountForm;
  onAccountChange: (patch: Partial<AccountForm>) => void;
  mode: CrudMode;
  existing?: TmgtRechargeUser;
  redemptionHeaders: string[];
  maxRedemptionSlots: number;
  detectedServerCode: string;
  charIdAlreadyExists: boolean;
}) {
  const isEdit = mode === 'edit';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <TmgtLabeledInput
        label="Nhân Vật"
        required
        value={form.character}
        onChange={(character) => onChange({ character })}
        placeholder="Tên - S200 - TMGT"
      />
      <TmgtLabeledInput label="Tài Khoản" required value={form.account} onChange={(account) => onChange({ account })} />
      <TmgtLabeledInput label="ID Nhân Vật" value={form.characterId} onChange={(characterId) => onChange({ characterId })} />
      <TmgtLabeledInput
        label="Tổng Nạp"
        value={form.topup}
        onChange={(topup) => onChange({ topup })}
        placeholder="1.000.000 đ"
      />
      <div className="sm:col-span-2 grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#040c1f]/90 border border-cyan-500/20">
        <TmgtFormulaReadout
          box="none"
          label="Tổng Điểm (Công thức Sheet)"
          valueCls="text-sm text-amber-300"
          value={isEdit && existing?.totalPoints ? existing.totalPoints : 'Tự tính khi lưu'}
        />
        <TmgtFormulaReadout
          box="none"
          label="Còn Lại (Công thức Sheet)"
          valueCls="text-sm text-cyan-300"
          value={isEdit && existing?.remainingPoints ? existing.remainingPoints : 'Tự tính khi lưu'}
        />
      </div>

      <RedemptionEntriesField
        entries={form.entries}
        onChange={(entries) => onChange({ entries })}
        headers={redemptionHeaders}
        maxSlots={maxRedemptionSlots}
      />

      {mode === 'add' && (
        <TmgtCrudRechargeSyncPanel
          syncToAccUser={form.syncToAccUser}
          onToggleSyncToAccUser={() => onChange({ syncToAccUser: !form.syncToAccUser })}
          syncToServerSheet={form.syncToServerSheet}
          onToggleSyncToServerSheet={() => onChange({ syncToServerSheet: !form.syncToServerSheet })}
          accountForm={accountForm}
          onAccountChange={onAccountChange}
          characterId={form.characterId}
          charIdAlreadyExists={charIdAlreadyExists}
          detectedServerCode={detectedServerCode}
        />
      )}
    </div>
  );
}
