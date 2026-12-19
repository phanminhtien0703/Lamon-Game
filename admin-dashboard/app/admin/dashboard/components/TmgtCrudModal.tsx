'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { X, Save, Loader2, AlertCircle } from 'lucide-react';
import type { TmgtSheetsPayload } from '@/lib/tmgtSheets';
import { ROW_MISMATCH_CODE } from '@/lib/tmgtRowMatch';
import {
  CRUD_SHEET_TITLES,
  initItemForm,
  initServerForm,
  initRechargeForm,
  initAccountForm,
  getMaxRedemptionSlots,
  buildItemValues,
  buildServerValues,
  buildRechargeValues,
  buildRechargeNotes,
  buildAccountValues,
  detectServerCode,
  rowMatchForCrudTarget,
  type CrudMode,
  type CrudTargetRecord,
  type CrudSubmitBody,
  type ItemForm,
  type ServerForm,
  type RechargeForm,
  type AccountForm,
  type CellValue,
} from '../utils/tmgtCrudForm';
import { TmgtCrudItemFields, TmgtCrudServerFields } from './TmgtCrudItemServerFields';
import { TmgtCrudRechargeFields } from './TmgtCrudRechargeFields';
import { TmgtCrudAccountFields } from './TmgtCrudAccountFields';

export type { CrudTargetRecord } from '../utils/tmgtCrudForm';

interface TmgtCrudModalProps {
  open: boolean;
  mode: CrudMode;
  target: CrudTargetRecord | null;
  categories: string[];
  redemptionHeaders?: string[];
  existingCharacterIds?: string[];
  serverSuggestedUsers?: string[];
  canWrite: boolean;
  onClose: () => void;
  onSuccess: (
    freshData?: TmgtSheetsPayload,
    savedLabel?: string,
    extra?: { syncedAccUser?: boolean; syncedServer?: string }
  ) => void | Promise<void>;
  /** Called when the Sheet rows shifted under us (ROW_MISMATCH) so the parent can reload. */
  onRowMismatch?: () => void;
}

function usePatchState<T>(initial: T) {
  const [state, setState] = useState<T>(initial);
  const patch = useCallback((p: Partial<T>) => setState((prev) => ({ ...prev, ...p })), []);
  return [state, setState, patch] as const;
}

export function TmgtCrudModal({
  open,
  mode,
  target,
  categories,
  redemptionHeaders = [],
  existingCharacterIds = [],
  serverSuggestedUsers = [],
  canWrite,
  onClose,
  onSuccess,
  onRowMismatch,
}: TmgtCrudModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [itemForm, setItemForm, patchItem] = usePatchState<ItemForm>(initItemForm(undefined, []));
  const [serverForm, setServerForm, patchServer] = usePatchState<ServerForm>(initServerForm());
  const [rechargeForm, setRechargeForm, patchRecharge] = usePatchState<RechargeForm>(initRechargeForm(undefined, 'add'));
  const [accountForm, setAccountForm, patchAccount] = usePatchState<AccountForm>(initAccountForm());

  useEffect(() => {
    if (!open || !target) return;
    setError(null);

    if (target.sheet === 'items') {
      setItemForm(initItemForm(target.data, categories));
    } else if (target.sheet === 'servers') {
      setServerForm(initServerForm(target.data));
    } else if (target.sheet === 'recharges') {
      setRechargeForm(initRechargeForm(target.data, mode));
      // Blank Tài Khoản User extras for the optional "sync to Tài Khoản User" panel
      setAccountForm(initAccountForm());
    } else if (target.sheet === 'accounts') {
      setAccountForm(initAccountForm(target.data));
    }
    // Reset only when the modal opens or its target changes (mode always changes together with target).
  }, [open, target, categories]);

  if (!open || !target) return null;

  const maxRedemptionSlots = getMaxRedemptionSlots(redemptionHeaders, rechargeForm.entries);
  const isRecharge = target.sheet === 'recharges';
  const detectedServerCode = isRecharge ? detectServerCode(rechargeForm.character) : '';
  const willSyncAccUser = mode === 'add' && isRecharge && rechargeForm.syncToAccUser;
  const willSyncServer =
    mode === 'add' &&
    isRecharge &&
    rechargeForm.syncToServerSheet &&
    detectedServerCode !== '' &&
    rechargeForm.character.trim() !== '';
  const rcIdNorm = rechargeForm.characterId.trim().toLowerCase();
  const charIdAlreadyExists =
    willSyncAccUser && rcIdNorm !== '' && existingCharacterIds.some((id) => id.trim().toLowerCase() === rcIdNorm);

  const buildValues = (): CellValue[] => {
    switch (target.sheet) {
      case 'items':
        return buildItemValues(itemForm);
      case 'servers':
        return buildServerValues(serverForm, mode === 'edit' && target.data ? target.data.users.length : 0);
      case 'recharges':
        return buildRechargeValues(rechargeForm, maxRedemptionSlots);
      default:
        return buildAccountValues(accountForm, accountForm);
    }
  };

  const savedLabel = (): string => {
    switch (target.sheet) {
      case 'items':
        return itemForm.name.trim();
      case 'servers':
        return serverForm.name.trim();
      case 'recharges':
        return rechargeForm.character.trim() || rechargeForm.account.trim();
      default:
        return accountForm.character.trim() || accountForm.account.trim();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const body: CrudSubmitBody = {
        action: mode === 'add' ? 'add' : 'update',
        sheet: target.sheet,
        rowIndex: mode === 'edit' ? target.data?.rowIndex : undefined,
        match: mode === 'edit' ? rowMatchForCrudTarget(target) : undefined,
        values: buildValues(),
        notes: isRecharge ? buildRechargeNotes(rechargeForm, maxRedemptionSlots) : undefined,
        secondaryAdd: willSyncAccUser
          ? { sheet: 'accounts', values: buildAccountValues(rechargeForm, accountForm) }
          : undefined,
        serverUserSync: willSyncServer
          ? { serverName: detectedServerCode, userName: rechargeForm.character.trim() }
          : undefined,
      };

      const res = await fetch('/api/admin/tmgt-sheets', {
        method: mode === 'add' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = (await res.json()) as {
        error?: string;
        code?: string;
        syncedServer?: string;
        data?: TmgtSheetsPayload;
      };
      if (!res.ok) {
        if (json.code === ROW_MISMATCH_CODE) onRowMismatch?.();
        throw new Error(json.error || 'Không thể lưu dữ liệu');
      }

      await onSuccess(json.data, savedLabel(), {
        syncedAccUser: willSyncAccUser,
        syncedServer: json.syncedServer,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setSaving(false);
    }
  };

  const sheetTitle = CRUD_SHEET_TITLES[target.sheet];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center sm:p-4">
      <div className="w-full max-w-xl hud-panel hud-corners rounded-2xl p-4 sm:p-6 sm:max-h-[90vh] overflow-y-auto space-y-4 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:rounded-none max-sm:border-0 max-sm:flex max-sm:flex-col max-sm:overflow-y-auto">
        <div className="relative flex items-center justify-between max-sm:justify-center max-sm:px-10 max-sm:text-center pb-3 border-b border-cyan-500/20">
          <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
            {mode === 'add' ? `+ Thêm Mới ${sheetTitle}` : `Sửa ${sheetTitle}`}
            {mode === 'edit' && <span className="max-sm:hidden"> (Dòng #{target.data?.rowIndex})</span>}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="max-sm:absolute max-sm:right-0 max-sm:top-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!canWrite && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs space-y-1.5">
            <span className="font-bold">Đang ở chế độ Chỉ Đọc, chưa thể lưu thay đổi.</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 max-sm:flex-1 max-sm:flex max-sm:flex-col">
          {target.sheet === 'items' && (
            <TmgtCrudItemFields form={itemForm} onChange={patchItem} categories={categories} />
          )}

          {target.sheet === 'servers' && (
            <TmgtCrudServerFields
              form={serverForm}
              onChange={patchServer}
              mode={mode}
              existing={target.data}
              suggestedUsers={serverSuggestedUsers}
            />
          )}

          {target.sheet === 'recharges' && (
            <TmgtCrudRechargeFields
              form={rechargeForm}
              onChange={patchRecharge}
              accountForm={accountForm}
              onAccountChange={patchAccount}
              mode={mode}
              existing={target.data}
              redemptionHeaders={redemptionHeaders}
              maxRedemptionSlots={maxRedemptionSlots}
              detectedServerCode={detectedServerCode}
              charIdAlreadyExists={charIdAlreadyExists}
            />
          )}

          {target.sheet === 'accounts' && (
            <TmgtCrudAccountFields form={accountForm} onChange={patchAccount} mode={mode} existing={target.data} />
          )}

          <div className="max-sm:!mt-auto sticky -bottom-4 sm:-bottom-6 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-[#06132b] border-t border-cyan-500/20 flex items-center justify-end gap-2 max-sm:[&>button]:flex-1 max-sm:[&>button]:h-10 max-sm:[&>button]:justify-center">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{mode === 'add' ? 'Thêm mới' : 'Lưu thay đổi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
