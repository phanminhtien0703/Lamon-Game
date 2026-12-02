'use client';

import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, AlertCircle, Plus, StickyNote, Users } from 'lucide-react';
import type {
  TmgtExchangeItem,
  TmgtServerItem,
  TmgtRechargeUser,
  TmgtAccountUser,
  TmgtSheetKey,
  TmgtSheetsPayload,
} from '@/lib/tmgtSheets';
import { TmgtServerUsersFields } from './TmgtServerUsersFields';

export const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheets = ss.getSheets();
    var targetSheet = null;
    for (var i = 0; i < sheets.length; i++) {
      if (String(sheets[i].getSheetId()) === String(payload.gid)) {
        targetSheet = sheets[i];
        break;
      }
    }
    if (!targetSheet && payload.sheetName) {
      targetSheet = ss.getSheetByName(payload.sheetName);
    }
    if (!targetSheet) {
      return ContentService.createTextOutput(JSON.stringify({ error: 'Sheet not found' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var action = payload.action;
    var rowIndex = Number(payload.rowIndex || 0);
    var values = payload.values || [];

    if (action === 'add') {
      targetSheet.appendRow(values);
    } else if (action === 'update') {
      if (rowIndex < 2) throw new Error('Invalid rowIndex');
      targetSheet.getRange(rowIndex, 1, 1, values.length).setValues([values]);
    } else if (action === 'delete') {
      if (rowIndex < 2) throw new Error('Invalid rowIndex');
      targetSheet.deleteRow(rowIndex);
    } else {
      throw new Error('Unknown action: ' + action);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

export type CrudTargetRecord =
  | { sheet: 'items'; data?: TmgtExchangeItem }
  | { sheet: 'servers'; data?: TmgtServerItem }
  | { sheet: 'recharges'; data?: TmgtRechargeUser }
  | { sheet: 'accounts'; data?: TmgtAccountUser };

interface TmgtCrudModalProps {
  open: boolean;
  mode: 'add' | 'edit';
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
  onOpenSetupGuide: () => void;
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
  onOpenSetupGuide,
}: TmgtCrudModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Item fields
  const [itemCategory, setItemCategory] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemPoints, setItemPoints] = useState('');
  const [itemImage, setItemImage] = useState('');

  // Server fields
  const [serverName, setServerName] = useState('');
  const [serverDate, setServerDate] = useState('');
  const [serverUsers, setServerUsers] = useState<string[]>([]);

  // Recharge fields
  const [rcChar, setRcChar] = useState('');
  const [rcAcc, setRcAcc] = useState('');
  const [rcId, setRcId] = useState('');
  const [rcTopup, setRcTopup] = useState('');
  const [rcEntries, setRcEntries] = useState<{ value: string; note: string }[]>([{ value: '', note: '' }]);
  const [syncToAccUser, setSyncToAccUser] = useState(true);
  const [syncToServerSheet, setSyncToServerSheet] = useState(true);

  // Account fields
  const [accChar, setAccChar] = useState('');
  const [accName, setAccName] = useState('');
  const [accId, setAccId] = useState('');
  const [accPass, setAccPass] = useState('');
  const [accDevice, setAccDevice] = useState('Android');
  const [accLastLogin, setAccLastLogin] = useState('');
  const [accFb, setAccFb] = useState('');
  const [accZalo, setAccZalo] = useState('');

  useEffect(() => {
    if (!open || !target) return;
    setError(null);

    if (target.sheet === 'items') {
      const d = target.data;
      setItemCategory(d?.category || categories[0] || '');
      setItemName(d?.name || '');
      setItemPoints(d?.points || '');
      setItemImage(d?.imageUrl || '');
    } else if (target.sheet === 'servers') {
      const d = target.data;
      setServerName(d?.name || '');
      setServerDate(d?.openDate || '');
      setServerUsers(d?.users?.length ? d.users : []);
    } else if (target.sheet === 'recharges') {
      const d = target.data;
      setRcChar(d?.character || '');
      setRcAcc(d?.account || '');
      setRcId(d?.characterId || '');
      setRcTopup(d?.totalTopup || '');
      setRcEntries(
        d?.redemptions && d.redemptions.length > 0
          ? d.redemptions.map((r) => ({ value: r.value === '—' ? '' : r.value, note: r.note || '' }))
          : [{ value: '', note: '' }]
      );
      setSyncToAccUser(mode === 'add');
      setSyncToServerSheet(mode === 'add');
      setAccPass('');
      setAccDevice('Android');
      setAccLastLogin('');
      setAccFb('');
      setAccZalo('');
    } else if (target.sheet === 'accounts') {
      const d = target.data;
      setAccChar(d?.character || '');
      setAccName(d?.account || '');
      setAccId(d?.characterId || '');
      setAccPass(d?.password || '');
      setAccDevice(d?.device || 'Android');
      setAccLastLogin(d?.lastLogin || '');
      setAccFb(d?.facebook || '');
      setAccZalo(d?.zalo || '');
    }
  }, [open, target, categories]);

  if (!open || !target) return null;

  const maxRedemptionSlots = Math.max(14, redemptionHeaders.length, rcEntries.length);

  const buildValues = (): (string | null)[] => {
    if (target.sheet === 'items') {
      return [itemCategory.trim(), itemName.trim(), itemPoints.trim(), itemImage.trim(), itemImage.trim()];
    }
    if (target.sheet === 'servers') {
      const cleanedUsers = serverUsers.map((u) => u.trim()).filter(Boolean);
      const prevUserCount = mode === 'edit' && target.data ? target.data.users.length : 0;
      const userSlotCount = Math.max(4, prevUserCount, cleanedUsers.length);
      const paddedUsers = Array.from({ length: userSlotCount }, (_, idx) => cleanedUsers[idx] || '');
      return [
        serverName.trim(),
        serverDate.trim(),
        null, // Server đang ngày bao nhiêu: công thức =TODAY()-B+1 trên Google Sheet
        ...paddedUsers,
      ];
    }
    if (target.sheet === 'recharges') {
      const cleaned = rcEntries.filter((item) => item.value.trim() || item.note.trim());
      const slotCount = Math.max(maxRedemptionSlots, cleaned.length);
      const paddedRed = Array.from({ length: slotCount }, (_, i) => cleaned[i]?.value.trim() || '');
      return [
        rcChar.trim(),
        rcAcc.trim(),
        rcId.trim(),
        rcTopup.trim(),
        null, // Tổng điểm: công thức trên Google Sheet
        null, // Còn lại: công thức trên Google Sheet
        ...paddedRed,
      ];
    }
    return [
      accChar.trim(),
      accName.trim(),
      accId.trim(),
      accPass.trim(),
      accDevice.trim(),
      accLastLogin.trim(),
      null, // Số ngày chưa đăng nhập: tự tính bằng công thức trên Google Sheet
      null, // Tổng nạp: tự lấy bằng công thức XLOOKUP theo ID từ sheet Điểm Nạp User
      accFb.trim(),
      accZalo.trim(),
    ];
  };

  const buildNotes = (): Record<number, string> | undefined => {
    if (target.sheet !== 'recharges') return undefined;
    const cleaned = rcEntries.filter((item) => item.value.trim() || item.note.trim());
    const slotCount = Math.max(maxRedemptionSlots, cleaned.length);
    const notesMap: Record<number, string> = {};
    for (let i = 0; i < slotCount; i++) {
      notesMap[6 + i] = cleaned[i]?.note.trim() || '';
    }
    return notesMap;
  };

  const willSyncAccUser = mode === 'add' && target.sheet === 'recharges' && syncToAccUser;
  const detectedServerCode =
    target.sheet === 'recharges'
      ? rcChar.match(/\b(S\d+)\b/i)?.[1]?.toUpperCase() || ''
      : '';
  const willSyncServer =
    mode === 'add' &&
    target.sheet === 'recharges' &&
    syncToServerSheet &&
    detectedServerCode !== '' &&
    rcChar.trim() !== '';
  const charIdAlreadyExists =
    willSyncAccUser &&
    rcId.trim() !== '' &&
    existingCharacterIds.some((id) => id.trim().toLowerCase() === rcId.trim().toLowerCase());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const secondaryAdd = willSyncAccUser
        ? {
            sheet: 'accounts' as TmgtSheetKey,
            values: [
              rcChar.trim(),
              rcAcc.trim(),
              rcId.trim(),
              accPass.trim(),
              accDevice.trim(),
              accLastLogin.trim(),
              null, // Số ngày chưa đăng nhập: tự tính bằng công thức trên Google Sheet
              null, // Tổng nạp: tự lấy bằng công thức XLOOKUP theo ID từ sheet Điểm Nạp User
              accFb.trim(),
              accZalo.trim(),
            ],
          }
        : undefined;

      const res = await fetch('/api/admin/tmgt-sheets', {
        method: mode === 'add' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode === 'add' ? 'add' : 'update',
          sheet: target.sheet as TmgtSheetKey,
          rowIndex: mode === 'edit' ? target.data?.rowIndex : undefined,
          values: buildValues(),
          notes: buildNotes(),
          secondaryAdd,
          serverUserSync: willSyncServer
            ? { serverName: detectedServerCode, userName: rcChar.trim() }
            : undefined,
        }),
      });

      const json = (await res.json()) as {
        error?: string;
        syncedServer?: string;
        data?: TmgtSheetsPayload;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Không thể lưu dữ liệu');
      }

      const savedLabel =
        target.sheet === 'items'
          ? itemName.trim()
          : target.sheet === 'servers'
          ? serverName.trim()
          : target.sheet === 'recharges'
          ? rcChar.trim() || rcAcc.trim()
          : accChar.trim() || accName.trim();

      await onSuccess(json.data, savedLabel, {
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

  const sheetTitle =
    target.sheet === 'items'
      ? 'Vật Phẩm Quy Đổi'
      : target.sheet === 'servers'
      ? 'Server'
      : target.sheet === 'recharges'
      ? 'Điểm Nạp User'
      : 'Tài Khoản User';

  const inputCls =
    'w-full px-3 py-2 bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-400 rounded-lg text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none font-mono';
  const labelCls = 'block text-[11px] font-mono font-bold text-cyan-200 uppercase mb-1';

  const deviceOptions = ['Android', 'IOS', 'Android + IOS'];
  const renderDeviceSelect = () => {
    const trimmedDevice = accDevice.trim();
    const hasCustomValue =
      trimmedDevice !== '' && !deviceOptions.some((opt) => opt.toLowerCase() === trimmedDevice.toLowerCase());
    return (
      <div>
        <label className={labelCls}>Thiết Bị</label>
        <select
          value={accDevice}
          onChange={(e) => setAccDevice(e.target.value)}
          className={`${inputCls} cursor-pointer`}
        >
          <option value="Android" className="bg-[#06132b]">Android</option>
          <option value="IOS" className="bg-[#06132b]">IOS</option>
          <option value="Android + IOS" className="bg-[#06132b]">Android + IOS</option>
          {hasCustomValue && (
            <option value={trimmedDevice} className="bg-[#06132b]">{trimmedDevice}</option>
          )}
        </select>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl hud-panel hud-corners rounded-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
          <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
            {mode === 'add' ? `+ Thêm Mới ${sheetTitle}` : `Sửa ${sheetTitle} (Dòng #${target.data?.rowIndex})`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!canWrite && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs space-y-1.5">
            <div className="font-bold flex items-center justify-between gap-2">
              <span>Google Sheet đang ở chế độ Chỉ Đọc (chưa nối quyền ghi).</span>
              <button
                type="button"
                onClick={onOpenSetupGuide}
                className="px-2 py-1 rounded bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer flex-shrink-0"
              >
                Bật ghi Sheet (2 phút)
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {target.sheet === 'items' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Loại</label>
                <input
                  type="text"
                  required
                  list="tmgt-categories-list"
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  placeholder="VD: Tinh Hoa, Càn Khôn..."
                  className={inputCls}
                />
                <datalist id="tmgt-categories-list">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={labelCls}>Điểm Quy Đổi / VP</label>
                <input
                  type="text"
                  required
                  value={itemPoints}
                  onChange={(e) => setItemPoints(e.target.value)}
                  placeholder="VD: 100"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Tên Vật Phẩm</label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Nhập tên vật phẩm..."
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Link Ảnh (Google Drive / URL)</label>
                <input
                  type="text"
                  value={itemImage}
                  onChange={(e) => setItemImage(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {target.sheet === 'servers' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Tên Server</label>
                  <input
                    type="text"
                    required
                    value={serverName}
                    onChange={(e) => setServerName(e.target.value)}
                    placeholder="VD: S203"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Ngày Ra Server</label>
                  <input
                    type="text"
                    required
                    value={serverDate}
                    onChange={(e) => setServerDate(e.target.value)}
                    placeholder="30/11/2026"
                    className={inputCls}
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-[#040c1f]/90 border border-cyan-500/20">
                  <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Đang Ngày Thứ (Công thức)
                  </div>
                  <div className="text-xs sm:text-sm font-mono font-bold text-cyan-300 mt-0.5">
                    {mode === 'edit' && target.data ? `Day ${target.data.daysRunning} (Tự tính)` : 'Tự tính theo ngày mở'}
                  </div>
                </div>
              </div>
              <TmgtServerUsersFields
                users={serverUsers}
                onChange={setServerUsers}
                suggestedUsers={serverSuggestedUsers}
                inputCls={inputCls}
              />
            </div>
          )}

          {target.sheet === 'recharges' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Nhân Vật</label>
                <input
                  type="text"
                  required
                  value={rcChar}
                  onChange={(e) => setRcChar(e.target.value)}
                  placeholder="Tên - S200 - TMGT"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tài Khoản</label>
                <input
                  type="text"
                  required
                  value={rcAcc}
                  onChange={(e) => setRcAcc(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ID Nhân Vật</label>
                <input type="text" value={rcId} onChange={(e) => setRcId(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Tổng Nạp</label>
                <input
                  type="text"
                  value={rcTopup}
                  onChange={(e) => setRcTopup(e.target.value)}
                  placeholder="1.000.000 đ"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#040c1f]/90 border border-cyan-500/20">
                <div>
                  <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Tổng Điểm (Công thức Sheet)
                  </div>
                  <div className="text-sm font-mono font-bold text-amber-300 mt-0.5">
                    {mode === 'edit' && target.data?.totalPoints ? target.data.totalPoints : 'Tự tính khi lưu'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Còn Lại (Công thức Sheet)
                  </div>
                  <div className="text-sm font-mono font-bold text-cyan-300 mt-0.5">
                    {mode === 'edit' && target.data?.remainingPoints ? target.data.remainingPoints : 'Tự tính khi lưu'}
                  </div>
                </div>
              </div>
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className={`${labelCls} mb-0 flex items-center gap-1.5`}>
                    <StickyNote className="w-3.5 h-3.5 text-amber-300" />
                    <span>Lịch Sử Đổi &amp; Ghi Chú Từng Lần (tối đa {maxRedemptionSlots} cột)</span>
                  </label>
                  {rcEntries.length < maxRedemptionSlots && (
                    <button
                      type="button"
                      onClick={() => setRcEntries((prev) => [...prev, { value: '', note: '' }])}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[11px] font-bold text-cyan-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Thêm lần đổi</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {rcEntries.map((entry, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-[84px_110px_1fr_32px] gap-1.5 items-center bg-[#040c1f]/75 p-2 rounded-lg border border-cyan-500/20"
                    >
                      <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase truncate">
                        {redemptionHeaders[idx] || `Đổi #${idx + 1}`}
                      </span>
                      <input
                        type="text"
                        value={entry.value}
                        onChange={(e) =>
                          setRcEntries((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it))
                          )
                        }
                        placeholder="VD: 2.000"
                        className="w-full px-2.5 py-1.5 bg-[#030816] border border-cyan-500/25 focus:border-cyan-400 rounded text-xs text-white font-mono focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={entry.note}
                        onChange={(e) =>
                          setRcEntries((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, note: e.target.value } : it))
                          )
                        }
                        placeholder="Ghi chú (VD: - 1k lệnh tước vị)"
                        className="w-full px-2.5 py-1.5 bg-[#030816] border border-amber-400/25 focus:border-amber-300 rounded text-xs text-amber-100 placeholder-slate-500 font-mono focus:outline-none resize-y"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setRcEntries((prev) =>
                            prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ value: '', note: '' }]
                          )
                        }
                        title="Xóa lần đổi này"
                        className="p-1.5 rounded bg-rose-500/10 hover:bg-rose-500/25 border border-rose-400/25 text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {mode === 'add' && (
                <div className="sm:col-span-2 rounded-xl border border-cyan-500/30 bg-[#040c1f]/85 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center flex-shrink-0">
                        <Users className="w-4 h-4 text-emerald-300" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">
                          Đồng thời thêm sang sheet Acc User
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Tự copy Nhân vật, Tài khoản, ID (Tổng nạp tự động theo công thức XLOOKUP)
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={syncToAccUser}
                      onClick={() => setSyncToAccUser((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border ${
                        syncToAccUser
                          ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                          : 'bg-[#030816] text-slate-300 border-cyan-500/25 hover:border-cyan-400/50'
                      }`}
                    >
                      {syncToAccUser ? 'ĐANG BẬT' : 'KHÔNG THÊM'}
                    </button>
                  </div>

                  {charIdAlreadyExists && (
                    <div className="text-[11px] font-mono text-amber-200 bg-amber-500/10 border border-amber-400/35 rounded-lg px-2.5 py-1.5">
                      Lưu ý: ID nhân vật &ldquo;{rcId.trim()}&rdquo; đã có trong sheet Acc User (tắt nút trên nếu không muốn thêm trùng).
                    </div>
                  )}

                  {syncToAccUser && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-cyan-500/15">
                      <div>
                        <label className={labelCls}>Mật Khẩu (Acc User)</label>
                        <input
                          type="text"
                          value={accPass}
                          onChange={(e) => setAccPass(e.target.value)}
                          placeholder="Tuỳ chọn"
                          className={inputCls}
                        />
                      </div>
                      {renderDeviceSelect()}
                      <div>
                        <label className={labelCls}>Đăng Nhập Lần Cuối</label>
                        <input
                          type="text"
                          value={accLastLogin}
                          onChange={(e) => setAccLastLogin(e.target.value)}
                          placeholder="VD: 2026-11-30 14:00:00"
                          className={inputCls}
                        />
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#030816]/90 border border-cyan-500/20">
                        <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                          Số Ngày Chưa Vào (Công thức Sheet)
                        </div>
                        <div className="text-xs font-mono font-bold text-cyan-300 mt-0.5">
                          Tự tính theo ngày đăng nhập cuối
                        </div>
                      </div>
                      <div>
                        <label className={labelCls}>Link Facebook</label>
                        <input
                          type="text"
                          value={accFb}
                          onChange={(e) => setAccFb(e.target.value)}
                          placeholder="Tuỳ chọn"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Zalo</label>
                        <input
                          type="text"
                          value={accZalo}
                          onChange={(e) => setAccZalo(e.target.value)}
                          placeholder="Tuỳ chọn"
                          className={inputCls}
                        />
                      </div>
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
                    <button
                      type="button"
                      role="switch"
                      aria-checked={syncToServerSheet}
                      onClick={() => setSyncToServerSheet((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border ${
                        syncToServerSheet
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                          : 'bg-[#030816] text-slate-400 border-cyan-500/25'
                      }`}
                    >
                      {syncToServerSheet ? 'TỰ GẮN' : 'BỎ QUA'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {target.sheet === 'accounts' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Nhân Vật</label>
                <input
                  type="text"
                  required
                  value={accChar}
                  onChange={(e) => setAccChar(e.target.value)}
                  placeholder="Tên - S199 - TMGT"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tài Khoản</label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ID Nhân Vật</label>
                <input type="text" value={accId} onChange={(e) => setAccId(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Mật Khẩu</label>
                <input type="text" value={accPass} onChange={(e) => setAccPass(e.target.value)} className={inputCls} />
              </div>
              {renderDeviceSelect()}
              <div>
                <label className={labelCls}>Đăng Nhập Cuối</label>
                <input
                  type="text"
                  value={accLastLogin}
                  onChange={(e) => setAccLastLogin(e.target.value)}
                  placeholder="2026-11-30 13:00:00"
                  className={inputCls}
                />
              </div>
              <div className="p-2.5 rounded-lg bg-[#040c1f]/90 border border-cyan-500/20">
                <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                  Số Ngày Chưa Vào (Công thức Sheet)
                </div>
                <div className="text-xs sm:text-sm font-mono font-bold text-cyan-300 mt-0.5">
                  {mode === 'edit' && target.data?.daysInactive
                    ? `${target.data.daysInactive} ngày (Tự tính)`
                    : 'Tự tính theo ngày đăng nhập cuối'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#040c1f]/90 border border-cyan-500/20">
                <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                  Tổng Nạp (Công thức XLOOKUP)
                </div>
                <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300 mt-0.5">
                  {mode === 'edit' && target.data?.totalTopup
                    ? target.data.totalTopup
                    : 'Tự lấy từ Điểm Nạp User theo ID'}
                </div>
              </div>
              <div>
                <label className={labelCls}>Link Facebook</label>
                <input type="text" value={accFb} onChange={(e) => setAccFb(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Zalo</label>
                <input type="text" value={accZalo} onChange={(e) => setAccZalo(e.target.value)} className={inputCls} />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-cyan-500/20 flex items-center justify-end gap-2">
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
              <span>{mode === 'add' ? 'Thêm vào Sheet' : 'Lưu thay đổi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
