'use client';

import React from 'react';

export const TMGT_INPUT_CLS =
  'w-full px-3 py-2 bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-400 rounded-lg text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none font-mono';
export const TMGT_LABEL_CLS = 'block text-[11px] font-mono font-bold text-cyan-200 uppercase mb-1';

export function TmgtLabeledInput({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  list,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  list?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className={TMGT_LABEL_CLS}>{label}</label>
      <input
        type="text"
        required={required}
        list={list}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={TMGT_INPUT_CLS}
      />
    </div>
  );
}

const READOUT_BOX_CLS = {
  panel: 'p-2.5 rounded-lg bg-[#040c1f]/90 border border-cyan-500/20',
  inset: 'p-2.5 rounded-lg bg-[#030816]/90 border border-cyan-500/20',
  none: '',
} as const;

/** Read-only box for a column the Google Sheet fills by formula. */
export function TmgtFormulaReadout({
  label,
  value,
  valueCls,
  box = 'panel',
}: {
  label: string;
  value: React.ReactNode;
  valueCls: string;
  box?: keyof typeof READOUT_BOX_CLS;
}) {
  return (
    <div className={READOUT_BOX_CLS[box] || undefined}>
      <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">{label}</div>
      <div className={`font-mono font-bold mt-0.5 ${valueCls}`}>{value}</div>
    </div>
  );
}

const DEVICE_OPTIONS = ['Android', 'IOS', 'Android + IOS'];

/** Device picker that keeps a non-standard value already stored on the sheet selectable. */
export function TmgtDeviceSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const trimmed = value.trim();
  const hasCustomValue =
    trimmed !== '' && !DEVICE_OPTIONS.some((opt) => opt.toLowerCase() === trimmed.toLowerCase());
  return (
    <div>
      <label className={TMGT_LABEL_CLS}>Thiết Bị</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${TMGT_INPUT_CLS} cursor-pointer`}>
        {DEVICE_OPTIONS.map((opt) => (
          <option key={opt} value={opt} className="bg-[#06132b]">
            {opt}
          </option>
        ))}
        {hasCustomValue && (
          <option value={trimmed} className="bg-[#06132b]">
            {trimmed}
          </option>
        )}
      </select>
    </div>
  );
}

export function TmgtToggleSwitch({
  checked,
  onToggle,
  onLabel,
  offLabel,
  sizeCls,
  onCls,
  offCls,
}: {
  checked: boolean;
  onToggle: () => void;
  onLabel: string;
  offLabel: string;
  sizeCls: string;
  onCls: string;
  offCls: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`${sizeCls} rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border ${
        checked ? onCls : offCls
      }`}
    >
      {checked ? onLabel : offLabel}
    </button>
  );
}
