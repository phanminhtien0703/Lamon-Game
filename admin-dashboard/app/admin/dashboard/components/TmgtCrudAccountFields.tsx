'use client';

import React from 'react';
import type { TmgtAccountUser } from '@/lib/tmgtSheets';
import type { AccountForm, CrudMode } from '../utils/tmgtCrudForm';
import { ACCOUNT_STATUS_OPTIONS } from '@/lib/tmgtAccountStatus';
import {
  TmgtLabeledInput,
  TmgtFormulaReadout,
  TmgtDeviceSelect,
  TMGT_LABEL_CLS,
  TMGT_INPUT_CLS,
} from './TmgtFormFields';

export function TmgtCrudAccountFields({
  form,
  onChange,
  mode,
  existing,
}: {
  form: AccountForm;
  onChange: (patch: Partial<AccountForm>) => void;
  mode: CrudMode;
  existing?: TmgtAccountUser;
}) {
  const isEdit = mode === 'edit';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <TmgtLabeledInput
        label="Nhân Vật"
        required
        value={form.character}
        onChange={(character) => onChange({ character })}
        placeholder="Tên - S199 - TMGT"
      />
      <TmgtLabeledInput label="Tài Khoản" required value={form.account} onChange={(account) => onChange({ account })} />
      <TmgtLabeledInput label="ID Nhân Vật" value={form.characterId} onChange={(characterId) => onChange({ characterId })} />
      <TmgtLabeledInput label="Mật Khẩu" value={form.password} onChange={(password) => onChange({ password })} />
      <TmgtDeviceSelect value={form.device} onChange={(device) => onChange({ device })} />
      <TmgtLabeledInput
        label="Đăng Nhập Cuối"
        value={form.lastLogin}
        onChange={(lastLogin) => onChange({ lastLogin })}
        placeholder="2026-11-30 13:00:00"
      />
      <TmgtFormulaReadout
        label="Số Ngày Chưa Vào (Công thức Sheet)"
        valueCls="text-xs sm:text-sm text-cyan-300"
        value={
          isEdit && existing?.daysInactive
            ? `${existing.daysInactive} ngày (Tự tính)`
            : 'Tự tính theo ngày đăng nhập cuối'
        }
      />
      <TmgtFormulaReadout
        label="Tổng Nạp (Công thức XLOOKUP)"
        valueCls="text-xs sm:text-sm text-emerald-300"
        value={isEdit && existing?.totalTopup ? existing.totalTopup : 'Tự lấy từ Điểm Nạp User theo ID'}
      />
      <div>
        <label className={TMGT_LABEL_CLS}>Status</label>
        <select
          value={form.status}
          onChange={(e) => onChange({ status: e.target.value })}
          className={`${TMGT_INPUT_CLS} cursor-pointer`}
        >
          {[...ACCOUNT_STATUS_OPTIONS, ...(ACCOUNT_STATUS_OPTIONS.some((o) => o === form.status) ? [] : [form.status])].map(
            (opt) => (
              <option key={opt} value={opt} className="bg-[#06132b]">
                {opt}
              </option>
            )
          )}
        </select>
      </div>
      <TmgtLabeledInput label="Link Facebook" value={form.facebook} onChange={(facebook) => onChange({ facebook })} />
      <TmgtLabeledInput label="Zalo" value={form.zalo} onChange={(zalo) => onChange({ zalo })} />
    </div>
  );
}
