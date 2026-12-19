'use client';

import React from 'react';

/** Shared look of the list headers: compact dropdowns and buttons. */
export const LIST_HEADER_CLS = 'p-3 sm:p-4 border-b border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3';
export const LIST_CONTROL_CLS =
  'inline-flex items-center gap-1.5 h-10 sm:h-9 px-3 rounded-lg bg-[#040c1f]/90 border border-cyan-500/25 text-xs font-bold text-cyan-200 min-w-0';

export function TmgtSelect<T extends string>({
  icon,
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  icon: React.ReactNode;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <label className={`${LIST_CONTROL_CLS} focus-within:border-cyan-400 cursor-pointer [&_svg]:flex-shrink-0 ${className}`}>
      {icon}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="min-w-0 flex-1 w-full bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#06132b]">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
