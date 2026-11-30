'use client';

import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, AlertCircle, Copy, Check, KeyRound, Code2, Trash2, AlertTriangle, Plus, StickyNote, Users, Pencil } from 'lucide-react';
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

interface TmgtSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function TmgtSetupModal({ open, onClose }: TmgtSetupModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl hud-panel hud-corners rounded-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-amber-300" />
            <h3 className="text-sm sm:text-base font-black uppercase text-white">
              Kích Hoạt Thêm / Sửa / Xóa Trực Tiếp Lên Google Sheet
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          <li>
            Mở Google Sheet của bồ → chọn <strong>Tiện ích mở rộng (Extensions) → Apps Script</strong>.
          </li>
          <li>Xóa code mặc định, dán đoạn code bên dưới vào và nhấn Lưu.</li>
          <li>
            Bấm <strong>Triển khai (Deploy) → Triển khai mới (New deployment) → Ứng dụng web (Web app)</strong>, chọn
            quyền truy cập <strong>Bất kỳ ai (Anyone)</strong> rồi copy link <code className="text-cyan-300">/exec</code>.
          </li>
          <li>
            Dán <code className="text-emerald-300">TMGT_APPS_SCRIPT_URL=&lt;link_vừa_copy&gt;</code> vào{' '}
            <code className="text-cyan-200">admin-dashboard/.env.local</code> rồi restart server là xong!
          </li>
        </ol>

        <div className="rounded-xl bg-[#030814] border border-cyan-500/30 overflow-hidden">
          <div className="px-3 py-2 bg-[#061228] border-b border-cyan-500/20 flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-200 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5" />
              Apps Script Webhook (Code.gs)
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500 text-slate-950 font-black text-[11px] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã Copy!' : 'Copy Code'}</span>
            </button>
          </div>
          <pre className="p-3 text-[11px] font-mono text-emerald-200 overflow-x-auto max-h-64">
            {APPS_SCRIPT_SNIPPET}
          </pre>
        </div>
      </div>
    </div>
  );
}

interface TmgtDeleteConfirmModalProps {
  open: boolean;
  sheetKey?: TmgtSheetKey;
  sheetLabel: string;
  recordLabel: string;
  rowIndex?: number;
  characterId?: string;
  matchedAccPreview?: { character: string; account: string; count: number } | null;
  matchedServerNames?: string[];
  deleting: boolean;
  onCancel: () => void;
  onConfirm: (opts: { syncDeleteAccUser: boolean; syncDeleteServerUser: boolean }) => void;
}

export function TmgtDeleteConfirmModal({
  open,
  sheetKey,
  sheetLabel,
  recordLabel,
  rowIndex,
  characterId,
  matchedAccPreview,
  matchedServerNames = [],
  deleting,
  onCancel,
  onConfirm,
}: TmgtDeleteConfirmModalProps) {
  const [syncDeleteAcc, setSyncDeleteAcc] = useState(true);
  const [syncDeleteServer, setSyncDeleteServer] = useState(true);

  useEffect(() => {
    if (open) {
      setSyncDeleteAcc(true);
      setSyncDeleteServer(true);
    }
  }, [open, rowIndex, characterId]);

  if (!open) return null;

  const canSyncDeleteAcc =
    sheetKey === 'recharges' &&
    Boolean(characterId?.trim()) &&
    Boolean(matchedAccPreview && matchedAccPreview.count > 0);
  const willSyncDeleteAcc = canSyncDeleteAcc && syncDeleteAcc;
  const canSyncDeleteServer =
    (sheetKey === 'recharges' || sheetKey === 'accounts') && matchedServerNames.length > 0;
  const willSyncDeleteServer = canSyncDeleteServer && syncDeleteServer;
  const syncCount = 1 + (willSyncDeleteAcc ? 1 : 0) + (willSyncDeleteServer ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-md hud-panel hud-corners rounded-2xl p-5 sm:p-6 border border-rose-400/50 shadow-[0_0_40px_rgba(244,63,94,0.2)] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/45 flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(244,63,94,0.25)]">
              <AlertTriangle className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-white">
                Xác Nhận Xóa Dữ Liệu
              </h3>
              <p className="text-[11px] font-mono text-rose-300 uppercase mt-0.5">
                {sheetLabel} {rowIndex ? `• Dòng #${rowIndex}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#040c1f]/90 border border-rose-500/25 space-y-1.5">
          <div className="text-xs text-slate-300">
            Bồ có chắc chắn muốn xóa bản ghi sau khỏi Google Sheet?
          </div>
          <div className="text-sm font-black text-white font-mono break-words">
            &ldquo;{recordLabel || `Dòng #${rowIndex}`}&rdquo;
          </div>
          {characterId && (
            <div className="text-[11px] font-mono text-cyan-300">
              ID Nhân Vật: {characterId}
            </div>
          )}
          <div className="text-[11px] text-rose-300/90 pt-1">
            Lưu ý: Dòng này sẽ bị xóa trực tiếp trên Google Sheet và không thể hoàn tác.
          </div>
        </div>

        {sheetKey === 'recharges' && (
          <div className="rounded-xl border border-cyan-500/25 bg-[#040c1f]/85 p-3">
            {canSyncDeleteAcc && matchedAccPreview ? (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/35 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Users className="w-4 h-4 text-rose-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">
                      Xóa chung bên sheet Acc User
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      Khớp ID <strong className="text-cyan-300 font-mono">{characterId}</strong>:{' '}
                      <span className="text-rose-200">{matchedAccPreview.character}</span>
                      {matchedAccPreview.count > 1 ? ` (${matchedAccPreview.count} dòng)` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={syncDeleteAcc}
                  disabled={deleting}
                  onClick={() => setSyncDeleteAcc((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border disabled:opacity-50 ${
                    syncDeleteAcc
                      ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                      : 'bg-[#030816] text-slate-300 border-cyan-500/25 hover:border-cyan-400/50'
                  }`}
                >
                  {syncDeleteAcc ? 'XÓA CHUNG' : 'KHÔNG XÓA'}
                </button>
              </div>
            ) : (
              <div className="text-[11px] font-mono text-slate-400">
                {characterId?.trim()
                  ? `Không tìm thấy ID nhân vật "${characterId.trim()}" bên sheet Acc User.`
                  : 'Bản ghi này chưa có ID nhân vật để đối chiếu xóa bên Acc User.'}
              </div>
            )}
          </div>
        )}

        {canSyncDeleteServer && (
          <div className="rounded-xl border border-cyan-500/25 bg-[#040c1f]/85 p-3">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Gỡ tên khỏi sheet Ngày Mở Server</div>
                <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                  Đang gắn ở: <strong className="text-amber-300 font-mono">{matchedServerNames.join(', ')}</strong>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={syncDeleteServer}
                disabled={deleting}
                onClick={() => setSyncDeleteServer((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex-shrink-0 border disabled:opacity-50 ${
                  syncDeleteServer
                    ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                    : 'bg-[#030816] text-slate-300 border-cyan-500/25 hover:border-cyan-400/50'
                }`}
              >
                {syncDeleteServer ? 'GỠ CHUNG' : 'GIỮ LẠI'}
              </button>
            </div>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-[#040c1f] hover:bg-slate-800/80 border border-cyan-500/25 text-xs font-bold text-slate-200 hover:text-white transition cursor-pointer disabled:opacity-40"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() =>
              onConfirm({
                syncDeleteAccUser: willSyncDeleteAcc,
                syncDeleteServerUser: willSyncDeleteServer,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-black shadow-[0_0_16px_rgba(244,63,94,0.35)] transition cursor-pointer disabled:opacity-60"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            <span>{deleting ? 'Đang xóa...' : syncCount > 1 ? `Xóa cả ${syncCount} sheet` : 'Xác nhận xóa'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface TmgtRedemptionDetailModalProps {
  user: TmgtRechargeUser | null;
  canWrite: boolean;
  onClose: () => void;
  onEdit: (user: TmgtRechargeUser) => void;
  onAddRedemption: (user: TmgtRechargeUser) => void;
  onMutated: (
    freshData: TmgtSheetsPayload | undefined,
    title: string,
    detail: string,
    variant: 'edit' | 'delete'
  ) => void | Promise<void>;
  onOpenSetupGuide: () => void;
}

function formatRedemptionPoints(raw: string): string {
  const s = (raw || '').trim();
  if (!s || s === '—') return '—';
  const normalized = s.replace(/\s*(?:điểm|đ)\s*$/i, '').trim();
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(normalized) || /^-?\d+$/.test(normalized)) {
    const num = Number(normalized.replace(/[.,]/g, ''));
    if (!Number.isNaN(num)) {
      return num.toLocaleString('vi-VN');
    }
  }
  return s;
}

export function TmgtRedemptionDetailModal({
  user,
  canWrite,
  onClose,
  onEdit,
  onAddRedemption,
  onMutated,
  onOpenSetupGuide,
}: TmgtRedemptionDetailModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [editingColIdx, setEditingColIdx] = useState<number | null>(null);
  const [editPoints, setEditPoints] = useState('');
  const [editNote, setEditNote] = useState('');
  const [confirmDeleteColIdx, setConfirmDeleteColIdx] = useState<number | null>(null);
  const [busyColIdx, setBusyColIdx] = useState<number | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    setEditingColIdx(null);
    setConfirmDeleteColIdx(null);
    setModalError(null);
  }, [user?.rowIndex]);

  if (!user) return null;

  const handleCopyNote = async (noteText: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(noteText);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {}
  };

  const patchSingleRedemption = async (
    colIndex: number,
    label: string,
    nextVal: string,
    nextNote: string,
    mode: 'edit' | 'delete'
  ) => {
    setModalError(null);
    setBusyColIdx(colIndex);
    try {
      const values = Array.from({ length: colIndex + 1 }, (_, i) => (i === colIndex ? nextVal : null));
      const res = await fetch('/api/admin/tmgt-sheets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          sheet: 'recharges',
          rowIndex: user.rowIndex,
          values,
          notes: { [colIndex]: nextNote },
        }),
      });
      const json = (await res.json()) as { error?: string; code?: string; data?: TmgtSheetsPayload };
      if (!res.ok) {
        if (json.code === 'READONLY_NO_CREDENTIALS') {
          onClose();
          onOpenSetupGuide();
          return;
        }
        throw new Error(json.error || 'Không thể cập nhật lần đổi điểm');
      }

      setEditingColIdx(null);
      setConfirmDeleteColIdx(null);
      const userLabel = user.character || user.account;
      if (mode === 'edit') {
        await onMutated(
          json.data,
          'Cập nhật lần đổi điểm thành công',
          `Đã cập nhật ${label} (${formatRedemptionPoints(nextVal)} điểm) cho "${userLabel}".`,
          'edit'
        );
      } else {
        await onMutated(
          json.data,
          'Đã xóa lần đổi điểm',
          `Đã xóa ${label} và ghi chú tương ứng của "${userLabel}".`,
          'delete'
        );
      }
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setBusyColIdx(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (busyColIdx === null) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl hud-panel hud-corners rounded-2xl p-5 sm:p-6 border border-cyan-400/50 shadow-[0_0_40px_rgba(34,211,238,0.2)] space-y-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-cyan-500/20 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.2)]">
              <StickyNote className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-white">
                Chi Tiết Lịch Sử Đổi Điểm
              </h3>
              <p className="text-xs font-mono text-cyan-300 mt-0.5">
                Tổng cộng <strong className="text-amber-300">{user.redemptions.length}</strong> lần quy đổi
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busyColIdx !== null}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#040c1f]/90 border border-cyan-500/20 flex flex-wrap items-center justify-between gap-3 text-xs font-mono flex-shrink-0">
          <div>
            <div className="font-bold text-white text-sm font-sans">{user.character}</div>
            <div className="text-slate-300 mt-0.5">
              TK: <span className="text-cyan-200">{user.account}</span>
              {user.characterId ? ` • ID: ${user.characterId}` : ''}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
              Nạp: {user.totalTopup}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-black">
              Còn: {user.remainingPoints}
            </span>
          </div>
        </div>

        {!canWrite && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2 flex-shrink-0">
            <span>Google Sheet chưa nối quyền ghi.</span>
            <button
              type="button"
              onClick={onOpenSetupGuide}
              className="px-2 py-1 rounded bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer"
            >
              Kết nối Ghi Sheet
            </button>
          </div>
        )}

        {modalError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2 flex-shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{modalError}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {user.redemptions.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#030816]/80 border border-cyan-500/20 text-xs font-mono text-slate-400 text-center">
              Người chơi này chưa có lần quy đổi điểm nào.
            </div>
          ) : (
            user.redemptions.map((item, idx) => {
              const colIdx = item.colIndex;
              const isEditingThis = colIdx !== undefined && editingColIdx === colIdx;
              const isConfirmingDelete = colIdx !== undefined && confirmDeleteColIdx === colIdx;
              const isBusyThis = colIdx !== undefined && busyColIdx === colIdx;

              return (
                <div
                  key={`${item.label}-${idx}`}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    item.note
                      ? 'bg-[#040c1f]/90 border-amber-400/35'
                      : 'bg-[#040c1f]/75 border-cyan-500/20'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-[11px] font-black px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 uppercase">
                        {item.label}
                      </span>
                      <span className="text-sm font-black text-amber-300">
                        {formatRedemptionPoints(item.value)} điểm
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.note && !isEditingThis && (
                        <button
                          type="button"
                          onClick={() => handleCopyNote(item.note!, idx)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[11px] font-mono font-bold text-cyan-200 cursor-pointer"
                        >
                          {copiedIdx === idx ? (
                            <Check className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedIdx === idx ? 'Đã Copy' : 'Copy Note'}</span>
                        </button>
                      )}

                      {colIdx !== undefined && !isEditingThis && !isConfirmingDelete && (
                        <>
                          <button
                            type="button"
                            disabled={busyColIdx !== null}
                            onClick={() => {
                              setConfirmDeleteColIdx(null);
                              setModalError(null);
                              setEditingColIdx(colIdx);
                              setEditPoints(item.value === '—' ? '' : item.value);
                              setEditNote(item.note || '');
                            }}
                            title={`Sửa ${item.label}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/35 text-[11px] font-bold text-indigo-200 hover:text-white transition cursor-pointer disabled:opacity-40"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyColIdx !== null}
                            onClick={() => {
                              setEditingColIdx(null);
                              setModalError(null);
                              setConfirmDeleteColIdx(colIdx);
                            }}
                            title={`Xóa ${item.label}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-[11px] font-bold text-rose-200 hover:text-white transition cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Xóa</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isConfirmingDelete && colIdx !== undefined && (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-rose-200 font-semibold">
                        Xóa <strong>{item.label}</strong> ({formatRedemptionPoints(item.value)} điểm) và ghi chú?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() => setConfirmDeleteColIdx(null)}
                          className="px-2.5 py-1 rounded bg-[#040c1f] border border-cyan-500/25 text-slate-300 font-bold cursor-pointer disabled:opacity-40"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() => patchSingleRedemption(colIdx, item.label, '', '', 'delete')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer disabled:opacity-60"
                        >
                          {isBusyThis && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{isBusyThis ? 'Đang xóa...' : 'Xác nhận xóa'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {isEditingThis && colIdx !== undefined ? (
                    <div className="p-3 rounded-lg bg-[#030816] border border-indigo-400/40 space-y-2.5">
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-cyan-200 uppercase mb-1">
                          Số Điểm Quy Đổi ({item.label})
                        </label>
                        <input
                          type="text"
                          value={editPoints}
                          onChange={(e) => setEditPoints(e.target.value)}
                          placeholder="VD: 2.700"
                          className="w-full px-2.5 py-1.5 bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-400 rounded text-xs text-white font-mono focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-amber-200 uppercase mb-1">
                          Ghi Chú Google Sheet (Cell Note)
                        </label>
                        <textarea
                          rows={4}
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Nhập hoặc xóa trắng để gỡ ghi chú..."
                          className="w-full px-2.5 py-1.5 bg-[#040c1f] border border-amber-400/25 focus:border-amber-300 rounded text-xs text-amber-100 font-mono focus:outline-none resize-y"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() => setEditingColIdx(null)}
                          className="px-3 py-1.5 rounded bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-slate-300 cursor-pointer disabled:opacity-40"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={isBusyThis}
                          onClick={() =>
                            patchSingleRedemption(
                              colIdx,
                              item.label,
                              editPoints.trim(),
                              editNote.trim(),
                              'edit'
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
                        >
                          {isBusyThis ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          <span>{isBusyThis ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                        </button>
                      </div>
                    </div>
                  ) : item.note ? (
                    <div className="p-3 rounded-lg bg-[#030816] border border-amber-400/25 text-xs font-mono text-amber-100 leading-relaxed whitespace-pre-line">
                      {item.note}
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono text-slate-500">
                      Không có ghi chú trên Google Sheet cho lần đổi này.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyColIdx !== null}
              onClick={() => {
                onClose();
                onAddRedemption(user);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm lần đổi</span>
            </button>
            <button
              type="button"
              disabled={busyColIdx !== null}
              onClick={() => {
                onClose();
                onEdit(user);
              }}
              className="px-3 py-2 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/40 text-xs font-bold text-indigo-200 hover:text-white transition cursor-pointer disabled:opacity-40"
            >
              Sửa toàn bộ
            </button>
          </div>
          <button
            type="button"
            disabled={busyColIdx !== null}
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#040c1f] hover:bg-slate-800 border border-cyan-500/30 text-slate-200 text-xs font-bold transition cursor-pointer disabled:opacity-40"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

interface TmgtAddRedemptionModalProps {
  user: TmgtRechargeUser | null;
  redemptionHeaders?: string[];
  canWrite: boolean;
  onClose: () => void;
  onSuccess: (freshData: TmgtSheetsPayload | undefined, slotLabel: string, pointsValue: string) => void | Promise<void>;
  onOpenSetupGuide: () => void;
}

export function TmgtAddRedemptionModal({
  user,
  redemptionHeaders = [],
  canWrite,
  onClose,
  onSuccess,
  onOpenSetupGuide,
}: TmgtAddRedemptionModalProps) {
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setPoints('');
    setNote('');
    setError(null);
  }, [user]);

  if (!user) return null;

  const totalSlots = Math.max(14, redemptionHeaders.length);
  const maxColIdx = 5 + totalSlots;

  const usedCols = new Set(
    user.redemptions.map((r) => r.colIndex).filter((c): c is number => typeof c === 'number')
  );
  let nextColIdx = 6;
  if (usedCols.size > 0) {
    nextColIdx = maxColIdx + 1;
    for (let c = 6; c <= maxColIdx; c++) {
      if (!usedCols.has(c)) {
        nextColIdx = c;
        break;
      }
    }
  } else if (user.redemptions.length >= totalSlots) {
    nextColIdx = maxColIdx + 1;
  } else {
    nextColIdx = 6 + user.redemptions.length;
  }

  const slotIdx = nextColIdx - 6;
  const slotLabel = redemptionHeaders[slotIdx] || `ĐỔI ${slotIdx + 1}`;
  const isFull = nextColIdx > maxColIdx;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    const cleanPoints = points.trim();
    if (!cleanPoints) {
      setError('Vui lòng nhập số điểm quy đổi');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const values = Array.from({ length: nextColIdx + 1 }, (_, i) => (i === nextColIdx ? cleanPoints : null));
      const cleanNote = note.trim();
      const notes = cleanNote ? { [nextColIdx]: cleanNote } : undefined;

      const res = await fetch('/api/admin/tmgt-sheets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          sheet: 'recharges',
          rowIndex: user.rowIndex,
          values,
          notes,
        }),
      });

      const json = (await res.json()) as { error?: string; code?: string; data?: TmgtSheetsPayload };
      if (!res.ok) {
        if (json.code === 'READONLY_NO_CREDENTIALS') {
          onClose();
          onOpenSetupGuide();
          return;
        }
        throw new Error(json.error || 'Không thể lưu lần đổi điểm mới');
      }

      await onSuccess(json.data, slotLabel, cleanPoints);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-lg hud-panel hud-corners rounded-2xl p-5 sm:p-6 border border-emerald-400/50 shadow-[0_0_40px_rgba(16,185,129,0.2)] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/45 flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.25)]">
              <Plus className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-white">
                Thêm Lịch Sử Đổi Điểm
              </h3>
              <p className="text-xs font-mono text-emerald-300 mt-0.5">
                {isFull ? `Đã hết cột trống (${totalSlots}/${totalSlots})` : `Ghi vào ô ${slotLabel} • Dòng #${user.rowIndex}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#040c1f]/90 border border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div>
            <div className="font-bold text-white text-sm font-sans">{user.character}</div>
            <div className="text-slate-300 mt-0.5">
              TK: <span className="text-cyan-200">{user.account}</span>
              {user.characterId ? ` • ID: ${user.characterId}` : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 uppercase">Điểm còn lại</div>
            <div className="text-base font-black text-cyan-300">{user.remainingPoints}</div>
          </div>
        </div>

        {!canWrite && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2">
            <span>Google Sheet chưa nối quyền ghi.</span>
            <button
              type="button"
              onClick={onOpenSetupGuide}
              className="px-2 py-1 rounded bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer flex-shrink-0"
            >
              Kết nối Ghi Sheet
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isFull ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200 text-center space-y-2">
            <p>Người chơi này đã dùng hết {totalSlots} cột lịch sử quy đổi trên Google Sheet.</p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/30 text-white font-bold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-mono font-bold text-cyan-200 uppercase mb-1">
                Số Điểm Quy Đổi ({slotLabel})
              </label>
              <input
                type="text"
                required
                autoFocus
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                placeholder="VD: 1.800"
                className="w-full px-3 py-2 bg-[#040c1f] border border-cyan-500/30 focus:border-emerald-400 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-amber-200 uppercase mb-1 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-300" />
                <span>Ghi Chú Chi Tiết (lưu thành Note ô Sheet)</span>
              </label>
              <textarea
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Đổi 900 Lệnh Tước Vị..."
                className="w-full px-3 py-2 bg-[#040c1f] border border-amber-400/25 focus:border-amber-300 rounded-lg text-xs sm:text-sm text-amber-100 placeholder-slate-500 focus:outline-none font-mono resize-y"
              />
            </div>

            <div className="pt-2 border-t border-cyan-500/20 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-slate-300 hover:text-white cursor-pointer disabled:opacity-40"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shadow-[0_0_16px_rgba(16,185,129,0.35)] cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Đang lưu...' : `Thêm ${slotLabel}`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
