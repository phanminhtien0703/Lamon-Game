'use client';

import React from 'react';
import type { TmgtServerItem } from '@/lib/tmgtSheets';
import type { CrudMode, ItemForm, ServerForm } from '../utils/tmgtCrudForm';
import { TmgtLabeledInput, TmgtFormulaReadout, TMGT_INPUT_CLS } from './TmgtFormFields';
import { TmgtServerUsersFields } from './TmgtServerUsersFields';

export function TmgtCrudItemFields({
  form,
  onChange,
  categories,
}: {
  form: ItemForm;
  onChange: (patch: Partial<ItemForm>) => void;
  categories: string[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <TmgtLabeledInput
          label="Loại"
          required
          list="tmgt-categories-list"
          value={form.category}
          onChange={(category) => onChange({ category })}
          placeholder="VD: Tinh Hoa, Càn Khôn..."
        />
        <datalist id="tmgt-categories-list">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <TmgtLabeledInput
        label="Điểm Quy Đổi / VP"
        required
        value={form.points}
        onChange={(points) => onChange({ points })}
        placeholder="VD: 100"
      />
      <TmgtLabeledInput
        className="sm:col-span-2"
        label="Tên Vật Phẩm"
        required
        value={form.name}
        onChange={(name) => onChange({ name })}
        placeholder="Nhập tên vật phẩm..."
      />
      <TmgtLabeledInput
        className="sm:col-span-2"
        label="Link Ảnh (Google Drive / URL)"
        value={form.image}
        onChange={(image) => onChange({ image })}
        placeholder="https://drive.google.com/file/d/..."
      />
    </div>
  );
}

export function TmgtCrudServerFields({
  form,
  onChange,
  mode,
  existing,
  suggestedUsers,
}: {
  form: ServerForm;
  onChange: (patch: Partial<ServerForm>) => void;
  mode: CrudMode;
  existing?: TmgtServerItem;
  suggestedUsers: string[];
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TmgtLabeledInput
          label="Tên Server"
          required
          value={form.name}
          onChange={(name) => onChange({ name })}
          placeholder="VD: S203"
        />
        <TmgtLabeledInput
          label="Ngày Ra Server"
          required
          value={form.openDate}
          onChange={(openDate) => onChange({ openDate })}
          placeholder="30/11/2026"
        />
        <TmgtFormulaReadout
          label="Đang Ngày Thứ (Công thức)"
          valueCls="text-xs sm:text-sm text-cyan-300"
          value={mode === 'edit' && existing ? `Day ${existing.daysRunning} (Tự tính)` : 'Tự tính theo ngày mở'}
        />
      </div>
      <TmgtServerUsersFields
        users={form.users}
        onChange={(users) => onChange({ users })}
        suggestedUsers={suggestedUsers}
        inputCls={TMGT_INPUT_CLS}
      />
    </div>
  );
}
