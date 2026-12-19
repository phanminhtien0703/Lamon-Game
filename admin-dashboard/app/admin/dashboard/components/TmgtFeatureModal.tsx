'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CalendarClock, Loader2, Save, X } from 'lucide-react';
import type { TmgtFeatureMilestone, TmgtSheetsPayload } from '@/lib/tmgtSheets';
import { ROW_MISMATCH_CODE, rowMatchFor } from '@/lib/tmgtRowMatch';
import { TMGT_INPUT_CLS, TMGT_LABEL_CLS } from './TmgtFormFields';

interface TmgtFeatureModalProps {
  open: boolean;
  mode: 'add' | 'edit';
  feature?: TmgtFeatureMilestone;
  categories: string[];
  canWrite: boolean;
  onClose: () => void;
  onSuccess: (freshData?: TmgtSheetsPayload, savedLabel?: string) => void | Promise<void>;
  /** Called when the Sheet rows shifted under us (ROW_MISMATCH) so the parent can reload. */
  onRowMismatch?: () => void;
}

export function TmgtFeatureModal({
  open,
  mode,
  feature,
  categories,
  canWrite,
  onClose,
  onSuccess,
  onRowMismatch,
}: TmgtFeatureModalProps) {
  const [day, setDay] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [packageInfo, setPackageInfo] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDay(feature ? String(feature.day) : '');
    setName(feature?.name || '');
    setCategory(feature?.category || categories[0] || 'Hệ thống');
    setPackageInfo(feature?.packageInfo || '');
    setImageUrl(feature?.imageUrl || '');
    setNote(feature?.note || '');
  }, [open, feature, categories]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dayNum = Number(day.trim());
    if (!Number.isFinite(dayNum) || dayNum < 1) {
      setError('Ngày mở tính năng phải là số nguyên >= 1.');
      return;
    }
    if (!name.trim()) {
      setError('Vui lòng nhập tên tính năng.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/tmgt-sheets', {
        method: mode === 'add' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode === 'add' ? 'add' : 'update',
          sheet: 'features',
          rowIndex: mode === 'edit' ? feature?.rowIndex : undefined,
          match: mode === 'edit' && feature ? rowMatchFor.features(feature) : undefined,
          values: [
            String(Math.floor(dayNum)),
            name.trim(),
            category.trim() || 'Chung',
            packageInfo.trim(),
            imageUrl.trim(),
            note.trim(),
          ],
        }),
      });
      const json = (await res.json()) as { error?: string; code?: string; data?: TmgtSheetsPayload };
      if (!res.ok) {
        if (json.code === ROW_MISMATCH_CODE) onRowMismatch?.();
        throw new Error(json.error || 'Không thể lưu mốc tính năng');
      }
      await onSuccess(json.data, `Ngày ${Math.floor(dayNum)} - ${name.trim()}`);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setSaving(false);
    }
  };

  const inputCls = TMGT_INPUT_CLS;
  const labelCls = TMGT_LABEL_CLS;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center sm:p-4">
      <div className="w-full max-w-lg hud-panel hud-corners rounded-2xl p-4 sm:p-6 sm:max-h-[90vh] overflow-y-auto space-y-4 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:max-w-none max-sm:rounded-none max-sm:border-0 max-sm:flex max-sm:flex-col">
        <div className="relative max-sm:!justify-center max-sm:px-10 max-sm:text-center flex items-center justify-between pb-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-amber-300" />
            <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
              {mode === 'add'
                ? '+ Thêm Mốc Tính Năng'
                : `Sửa Mốc Tính Năng (Dòng #${feature?.rowIndex})`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="max-sm:absolute max-sm:right-2 max-sm:top-1/2 max-sm:-translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!canWrite && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2">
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Ngày Mở Server *</label>
              <input
                type="number"
                min={1}
                required
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="VD: 8"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Nhóm / Phân Loại</label>
              <input
                type="text"
                list="tmgt-feature-cats"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="VD: Cơ giáp, Chuyển phái..."
                className={inputCls}
              />
              <datalist id="tmgt-feature-cats">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className={labelCls}>Tên Tính Năng *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: CHUYỂN PHÁI THÁNH TĂNG"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Giá Gói / Gợi Ý</label>
              <input
                type="text"
                value={packageInfo}
                onChange={(e) => setPackageInfo(e.target.value)}
                placeholder="VD: 360K VNĐ"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Liên Kết Ảnh Bìa (ngăn cách nhiều ảnh bằng |)</label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/features/anh-1.jpg | https://..."
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Ghi Chú CSKH</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Nhắc user VIP chuẩn bị kích hoạt gói chuyển phái..."
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-cyan-500/20 max-sm:[&>button]:flex-1 max-sm:!mt-auto max-sm:[&_button]:h-10 max-sm:[&_button]:justify-center">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-[0_0_14px_rgba(34,211,238,0.35)] cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{mode === 'add' ? 'Thêm Mới' : 'Lưu Thay Đổi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
