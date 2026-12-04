'use client';

import React from 'react';
import { Users } from 'lucide-react';
import type { AccountForm } from '../utils/tmgtCrudForm';
import { TmgtLabeledInput, TmgtFormulaReadout, TmgtDeviceSelect, TmgtToggleSwitch } from './TmgtFormFields';

/** Add-mode options of a new ĐIỂM NẠP USER row: copy to ACC USER and attach to the NGÀY MỞ SERVER row. */
export function TmgtCrudRechargeSyncPanel({
  syncToAccUser,
  onToggleSyncToAccUser,
  syncToServerSheet,
  onToggleSyncToServerSheet,
  accountForm,
  onAccountChange,
  characterId,
  charIdAlreadyExists,
  detectedServerCode,
}: {
  syncToAccUser: boolean;
  onToggleSyncToAccUser: () => void;
  syncToServerSheet: boolean;
  onToggleSyncToServerSheet: () => void;
  accountForm: AccountForm;
  onAccountChange: (patch: Partial<AccountForm>) => void;
  characterId: string;
  charIdAlreadyExists: boolean;
  detectedServerCode: string;
}) {
  return (
    <div className="sm:col-span-2 rounded-xl border border-cyan-500/30 bg-[#040c1f]/85 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center flex-shrink-0">
            <Users className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">Đồng thời thêm sang sheet Acc User</div>
            <div className="text-[11px] text-slate-400">
              Tự copy Nhân vật, Tài khoản, ID (Tổng nạp tự động theo công thức XLOOKUP)
            </div>
          </div>
        </div>

        <TmgtToggleSwitch
          checked={syncToAccUser}
          onToggle={onToggleSyncToAccUser}
          onLabel="ĐANG BẬT"
          offLabel="KHÔNG THÊM"
          sizeCls="px-3 py-1.5"
          onCls="bg-emerald-400 text-slate-950 border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]"
          offCls="bg-[#030816] text-slate-300 border-cyan-500/25 hover:border-cyan-400/50"
        />
      </div>

      {charIdAlreadyExists && (
        <div className="text-[11px] font-mono text-amber-200 bg-amber-500/10 border border-amber-400/35 rounded-lg px-2.5 py-1.5">
          Lưu ý: ID nhân vật &ldquo;{characterId.trim()}&rdquo; đã có trong sheet Acc User (tắt nút trên nếu không muốn
          thêm trùng).
        </div>
      )}

      {syncToAccUser && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-cyan-500/15">
          <TmgtLabeledInput
            label="Mật Khẩu (Acc User)"
            value={accountForm.password}
            onChange={(password) => onAccountChange({ password })}
            placeholder="Tuỳ chọn"
          />
          <TmgtDeviceSelect value={accountForm.device} onChange={(device) => onAccountChange({ device })} />
          <TmgtLabeledInput
            label="Đăng Nhập Lần Cuối"
            value={accountForm.lastLogin}
            onChange={(lastLogin) => onAccountChange({ lastLogin })}
            placeholder="VD: 2026-11-30 14:00:00"
          />
          <TmgtFormulaReadout
            box="inset"
            label="Số Ngày Chưa Vào (Công thức Sheet)"
            valueCls="text-xs text-cyan-300"
            value="Tự tính theo ngày đăng nhập cuối"
          />
          <TmgtLabeledInput
            label="Link Facebook"
            value={accountForm.facebook}
            onChange={(facebook) => onAccountChange({ facebook })}
            placeholder="Tuỳ chọn"
          />
          <TmgtLabeledInput
            label="Zalo"
            value={accountForm.zalo}
            onChange={(zalo) => onAccountChange({ zalo })}
            placeholder="Tuỳ chọn"
          />
        </div>
      )}

      <div className="pt-2 border-t border-cyan-500/15 flex items-center justify-between gap-2">
        <div className="text-[11px] text-slate-300">
          <span className="font-bold text-cyan-200">Gắn User vào sheet Ngày Mở Server:</span>{' '}
          {detectedServerCode ? (
            <span className="font-mono text-emerald-300 font-bold">→ Server {detectedServerCode}</span>
          ) : (
            <span className="text-slate-400">Nhập tên dạng &ldquo;Tên - S203 - TMGT&rdquo; để tự nhận server</span>
          )}
        </div>
        <TmgtToggleSwitch
          checked={syncToServerSheet}
          onToggle={onToggleSyncToServerSheet}
          onLabel="TỰ GẮN"
          offLabel="BỎ QUA"
          sizeCls="px-2.5 py-1"
          onCls="bg-cyan-500 text-slate-950 border-cyan-400"
          offCls="bg-[#030816] text-slate-400 border-cyan-500/25"
        />
      </div>
    </div>
  );
}
