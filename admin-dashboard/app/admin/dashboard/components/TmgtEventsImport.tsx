'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, ClipboardPaste, Eye, ExternalLink, Gift, ImageIcon, ImagePlus, ImageOff, ListChecks, Loader2, Pencil, RefreshCw, Save, Trash2, X } from 'lucide-react';
import { ITEM_RENAMED_PREFIX, getRewardErrors, normalizeItemName, parseEventPost, type EventItem, type EventPackage, type ParsedEvent } from '@/lib/tmgtEventParser';

interface MissingItem {
  name: string;
  existingName?: string;
}

interface CheckResult {
  missingImages: string[] | null;
  missingItems: MissingItem[] | null;
  duplicate: boolean;
  duplicateCheckAvailable: boolean;
}

const MAX_IMG_SIDE = 512;

/** Thu nhỏ ảnh (cạnh dài tối đa 512px, giữ nền trong suốt) -> PNG base64, để tải lên nhanh và nhẹ. */
async function fileToResizedPng(file: File): Promise<{ mimeType: string; data: string }> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Chỉ nhận ảnh PNG, JPG hoặc WEBP.');
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMG_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không xử lý được ảnh.');
  ctx.drawImage(bmp, 0, 0, w, h);
  const url = canvas.toDataURL('image/png');
  return { mimeType: 'image/png', data: url.slice(url.indexOf(',') + 1) };
}

function formatItems(items: EventItem[]) {
  return items.map((it) => (it.qty ? `${it.name} ×${it.qty}` : it.name)).join(', ');
}

type EventRow = ParsedEvent & { postText: string };

/** "YYYY-MM-DD HH:mm" (giờ VN) -> mốc thời gian (ms) */
function vnMs(dt: string): number {
  const m = dt.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  return m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+07:00`) : NaN;
}

function statusOf(e: EventRow, now: number): { key: 'running' | 'upcoming' | 'ended' | 'unknown'; label: string; cls: string } {
  const s = vnMs(e.start);
  const en = vnMs(e.end);
  if (isNaN(s) || isNaN(en)) return { key: 'unknown', label: 'Lỗi thời gian', cls: 'bg-rose-500/15 text-rose-200 border-rose-400/40' };
  if (now < s) return { key: 'upcoming', label: 'Sắp diễn ra', cls: 'bg-amber-500/15 text-amber-200 border-amber-400/40' };
  if (now <= en) return { key: 'running', label: 'Đang diễn ra', cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/40' };
  return { key: 'ended', label: 'Đã kết thúc', cls: 'bg-slate-500/15 text-slate-300 border-slate-400/30' };
}

function formatVi(dt: string) {
  const m = dt.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}/${m[1]}` : dt || '—';
}

function tierParts(label: string): { k: string; v: string } {
  const m = /^(mốc)\s+(.+)$/i.exec(label || '');
  return m ? { k: m[1], v: m[2] } : { k: '', v: label };
}

const PKG_STYLES = [
  { head: 'from-sky-700 to-cyan-600', th: 'bg-sky-500/10 text-sky-300', tier: 'text-sky-300', box: 'border-sky-400/40' },
  { head: 'from-rose-800 to-rose-600', th: 'bg-rose-500/10 text-rose-300', tier: 'text-rose-300', box: 'border-rose-400/40' },
  { head: 'from-amber-800 to-amber-600', th: 'bg-amber-500/10 text-amber-300', tier: 'text-amber-300', box: 'border-amber-400/50' },
];

/** Bảng quà giống trang Sự Kiện công khai: Mốc | Phần thưởng | Ảnh. */
function RewardTable({ title, tiers, style, haveImages }: { title: string; tiers: EventPackage['tiers']; style: (typeof PKG_STYLES)[number]; haveImages: Set<string> | null }) {
  return (
    <article className={`rounded-xl border ${style.box} overflow-hidden bg-[#050f22]`}>
      <div className={`px-4 py-2.5 bg-gradient-to-r ${style.head} text-white font-black text-center tracking-wide`}>{title}</div>
      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className={`${style.th} text-[11px] uppercase tracking-wider`}>
            <th scope="col" className="w-24 sm:w-32 py-2 border-r border-white/10">Mốc sự kiện</th>
            <th scope="col" className="py-2 border-r border-white/10">Phần thưởng</th>
            <th scope="col" className="w-14 py-2">Ảnh</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((t, ti) => {
            const p = tierParts(t.label);
            const items = t.items.length ? t.items : [{ name: '—', qty: '' }];
            return items.map((it, k) => (
              <tr key={`${t.label}-${k}`} className={`${k === 0 ? 'border-t border-white/15' : 'border-t border-white/5'} ${ti % 2 ? 'bg-white/[0.025]' : ''}`}>
                {k === 0 && (
                  <th scope="row" rowSpan={items.length} className={`border-r border-white/10 px-1 py-2 text-center align-middle ${style.tier}`}>
                    <div aria-hidden="true">💥</div>
                    {p.k && <div className="text-[10px] uppercase tracking-widest opacity-75">{p.k}</div>}
                    <div className="text-base font-black leading-tight">{p.v}</div>
                  </th>
                )}
                <td className="border-r border-white/10 px-3 py-2 align-middle text-slate-200">
                  • {it.name}
                  {it.qty && <span className="ml-1.5 font-black text-sky-300">×{it.qty}</span>}
                </td>
                <td className="px-1 py-1 text-center align-middle">
                  {haveImages === null || it.name === '—' ? (
                    <span className="text-slate-600">–</span>
                  ) : haveImages.has(normalizeItemName(it.name)) ? (
                    <span title="Đã có ảnh" className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-cyan-400/50 bg-cyan-500/10 text-cyan-300">
                      <ImageIcon className="w-4 h-4" />
                    </span>
                  ) : (
                    <span title="Chưa có ảnh" className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-300">
                      <ImageOff className="w-4 h-4" />
                    </span>
                  )}
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </article>
  );
}

function EventPreview({ ev, haveImages }: { ev: ParsedEvent; haveImages: Set<string> | null }) {
  return (
    <div className="space-y-4 text-sm">
      <ul className="list-disc pl-5 space-y-1.5 text-slate-200">
        {ev.scope && (
          <li>
            <b className="text-white">Phạm vi:</b> {ev.scope}
          </li>
        )}
        {ev.rules.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      {ev.packages.map((pkg, i) => (
        <RewardTable key={pkg.name} title={`💌 ${pkg.name}`} tiers={pkg.tiers} style={PKG_STYLES[i % 2]} haveImages={haveImages} />
      ))}
      {ev.bonus && ev.bonus.items.length > 0 && (
        <RewardTable
          title="🎁 Phần thưởng nhận thêm"
          tiers={[{ label: ev.bonus.label || 'Nhận thêm', items: ev.bonus.items }]}
          style={PKG_STYLES[2]}
          haveImages={haveImages}
        />
      )}
      {ev.notes.length > 0 && (
        <ul className="list-disc pl-5 space-y-1 text-xs text-slate-400">
          {ev.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TmgtEventsImport() {
  const [post, setPost] = useState('');
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const reqId = useRef(0);
  const [list, setList] = useState<EventRow[] | null>(null);
  const [listError, setListError] = useState('');
  const [listLoading, setListLoading] = useState(false);
  const [haveImages, setHaveImages] = useState<Set<string> | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [listMessage, setListMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [imgInputs, setImgInputs] = useState<Record<string, string>>({});
  const [imgBusy, setImgBusy] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, string>>({});
  const [imgAdded, setImgAdded] = useState<string[]>([]);
  const [popup, setPopup] = useState<{ title: string; text: string } | null>(null);

  // Popup thành công tự đóng sau 5 giây
  useEffect(() => {
    if (!popup) return;
    const t = window.setTimeout(() => setPopup(null), 5000);
    return () => window.clearTimeout(t);
  }, [popup]);

  async function loadList() {
    setListLoading(true);
    setListError('');
    try {
      const res = await fetch('/api/admin/events', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setList(data.events as EventRow[]);
        setHaveImages(Array.isArray(data.haveImages) ? new Set<string>(data.haveImages) : null);
      }
      else setListError(data.error || 'Không đọc được danh sách sự kiện.');
    } catch {
      setListError('Mất kết nối, chưa đọc được danh sách.');
    } finally {
      setListLoading(false);
    }
  }

  useEffect(() => {
    loadList();
  }, []);

  const detail = useMemo(() => (list || []).find((x) => x.id === detailId) || null, [list, detailId]);

  useEffect(() => {
    if (!detailId) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setDetailId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailId]);

  useEffect(() => {
    if (!editingId) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') cancelEdit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId]);

  const sortedList = useMemo(() => {
    const now = Date.now();
    const rank = { running: 0, upcoming: 1, ended: 2, unknown: 3 } as const;
    return (list || [])
      .map((e) => ({ e, st: statusOf(e, now) }))
      .sort((a, b) => rank[a.st.key] - rank[b.st.key] || vnMs(b.e.start) - vnMs(a.e.start));
  }, [list]);

  const event = useMemo(() => (post.trim() ? parseEventPost(post) : null), [post]);

  // Tự kiểm tra ảnh + trùng ID sau khi ngừng gõ/dán 600ms
  useEffect(() => {
    setCheck(null);
    setMessage(null);
    if (!post.trim()) return;
    const id = ++reqId.current;
    const timer = window.setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch('/api/admin/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'check', post, originalId: editingId || undefined }),
        });
        const data = await res.json();
        if (id === reqId.current && res.ok) setCheck(data as CheckResult);
      } catch {
        /* bỏ qua: chỉ là kiểm tra phụ */
      } finally {
        if (id === reqId.current) setChecking(false);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [post, editingId]);

  const blocking: string[] = [];
  if (event) {
    if (!event.title) blocking.push('Chưa có tên sự kiện');
    if (!event.start || !event.end) blocking.push('Chưa tách được thời gian');
    if (event.packages.length === 0) blocking.push('Chưa thấy gói quà nào');
    blocking.push(...getRewardErrors(event));
    if (event.warnings.some((w) => w.startsWith(ITEM_RENAMED_PREFIX))) blocking.push('Tên vật phẩm bị thay đổi so với bài đăng');
    if (check?.duplicate) blocking.push(`Đã có sự kiện "${event.id}" trong sheet`);
  }
  const canSave = Boolean(event) && blocking.length === 0 && !saving;

  function toRow(ev: ParsedEvent): EventRow {
    return { ...ev, postText: post };
  }

  async function handleSave() {
    if (!canSave || !event) return;
    setSaving(true);
    setMessage(null);
    const isEdit = Boolean(editingId);
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: isEdit ? 'update' : 'save', post, originalId: editingId || undefined }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const saved = toRow(event);
        // Cập nhật danh sách tại chỗ (sheet publish có thể chậm vài phút mới đổi)
        setList((cur) => {
          const rest = (cur || []).filter((x) => x.id !== (editingId || saved.id));
          return isEdit ? (cur || []).map((x) => (x.id === editingId ? saved : x)) : [...rest, saved];
        });
        setMessage({
          kind: 'ok',
          text: isEdit
            ? `Đã cập nhật sự kiện "${event.title}". Trang sự kiện sẽ đổi sau vài phút.`
            : `Đã lưu sự kiện "${event.title}". Trang sự kiện sẽ hiện sau vài phút.`,
        });
        setPopup({
          title: isEdit ? 'Cập nhật thành công' : 'Lưu thành công',
          text: isEdit ? `Đã cập nhật sự kiện "${event.title}".` : `Đã lưu sự kiện "${event.title}".`,
        });
        setEditingId(null);
        setPost('');
      } else {
        setMessage({ kind: 'error', text: data.error || 'Không thể lưu sự kiện.' });
      }
    } catch {
      setMessage({ kind: 'error', text: 'Mất kết nối, chưa lưu được. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadImage(item: MissingItem, file: File | null | undefined) {
    if (!file) return;
    setImgBusy(item.name);
    setImgErrors((cur) => ({ ...cur, [item.name]: '' }));
    try {
      const img = await fileToResizedPng(file);
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upload_image', name: item.name, existingName: item.existingName, ...img }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setImgAdded((cur) => [...cur, item.name]);
        setHaveImages((cur) => (cur ? new Set(cur).add(normalizeItemName(item.name)) : cur));
        setPopup({ title: 'Đã tải ảnh lên', text: `Đã lưu ảnh lên Drive và gắn cho "${item.name}" trong sheet.` });
      } else {
        setImgErrors((cur) => ({ ...cur, [item.name]: data.error || 'Không thể tải ảnh lên.' }));
      }
    } catch (err) {
      setImgErrors((cur) => ({ ...cur, [item.name]: err instanceof Error ? err.message : 'Không thể tải ảnh lên.' }));
    } finally {
      setImgBusy(null);
    }
  }

  function firstImageFile(list: DataTransfer | null): File | undefined {
    return Array.from(list?.files || []).find((f) => f.type.startsWith('image/'));
  }

  async function handleAddImage(item: MissingItem) {
    const link = (imgInputs[item.name] || '').trim();
    if (!link) {
      setImgErrors((cur) => ({ ...cur, [item.name]: 'Hãy dán link ảnh Google Drive.' }));
      return;
    }
    setImgBusy(item.name);
    setImgErrors((cur) => ({ ...cur, [item.name]: '' }));
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_image', name: item.name, link, existingName: item.existingName }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setImgAdded((cur) => [...cur, item.name]);
        setHaveImages((cur) => (cur ? new Set(cur).add(normalizeItemName(item.name)) : cur));
        setPopup({ title: 'Đã thêm ảnh', text: `Đã gắn ảnh cho "${item.name}" vào sheet ảnh vật phẩm.` });
      } else {
        setImgErrors((cur) => ({ ...cur, [item.name]: data.error || 'Không thể thêm ảnh.' }));
      }
    } catch {
      setImgErrors((cur) => ({ ...cur, [item.name]: 'Mất kết nối, chưa thêm được.' }));
    } finally {
      setImgBusy(null);
    }
  }

  function startEdit(row: EventRow) {
    setEditingId(row.id);
    setPost(row.postText);
    setConfirmDeleteId(null);
    setListMessage(null);
    window.setTimeout(() => textareaRef.current?.focus(), 300);
  }

  function cancelEdit() {
    setEditingId(null);
    setPost('');
    setMessage(null);
  }

  async function handleDelete(row: EventRow) {
    setBusyId(row.id);
    setListMessage(null);
    try {
      const res = await fetch('/api/admin/events', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: row.id }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setList((cur) => (cur || []).filter((x) => x.id !== row.id));
        if (editingId === row.id) cancelEdit();
        setListMessage({ kind: 'ok', text: `Đã xoá sự kiện "${row.title}".` });
        setPopup({ title: 'Xoá thành công', text: `Đã xoá sự kiện "${row.title}".` });
      } else {
        setListMessage({ kind: 'error', text: data.error || 'Không thể xoá sự kiện.' });
      }
    } catch {
      setListMessage({ kind: 'error', text: 'Mất kết nối, chưa xoá được.' });
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-4 max-w-5xl">
      {detail && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-detail-title"
          onClick={() => setDetailId(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-cyan-400/40 bg-[#061226] shadow-[0_0_40px_rgba(34,211,238,0.18)]"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 p-4 border-b border-cyan-500/20">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {detail.tag && <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-black tracking-widest">{detail.tag}</span>}
                  <h3 id="event-detail-title" className="text-base sm:text-lg font-black text-white break-words">{detail.title}</h3>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {formatVi(detail.start)} → {formatVi(detail.end)} · ID: {detail.id}
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setDetailId(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg border border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto">
              <EventPreview ev={detail} haveImages={haveImages} />
            </div>
            <div className="p-3 border-t border-cyan-500/20 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const row = detail;
                  setDetailId(null);
                  startEdit(row);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-400/40 text-amber-200 text-xs hover:bg-amber-500/10 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" /> Sửa
              </button>
              <button
                type="button"
                onClick={() => setDetailId(null)}
                className="px-4 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-black text-xs hover:bg-cyan-400 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {popup && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="events-popup-title"
          onClick={() => setPopup(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-emerald-400/50 bg-[#061226] p-6 text-center shadow-[0_0_40px_rgba(16,185,129,0.25)]"
            onClick={(e) => e.stopPropagation()}
          >
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 id="events-popup-title" className="text-lg font-black text-white">{popup.title}</h3>
            <p className="text-sm text-slate-300 mt-1 break-words">{popup.text}</p>
            <button
              type="button"
              autoFocus
              onClick={() => setPopup(null)}
              className="mt-5 px-6 py-2 rounded-lg bg-emerald-500 text-slate-950 font-black text-sm hover:bg-emerald-400 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
      <div>
        <h1 className="text-base sm:text-2xl font-black text-white tracking-wide uppercase flex items-center gap-2">
          <ClipboardPaste className="w-5 h-5 text-amber-300" />
          <span>{editingId ? 'Sửa Sự Kiện Fanpage' : 'Thêm Sự Kiện Fanpage'}</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Dán nguyên bài đăng fanpage vào ô bên dưới. Hệ thống tự tách thời gian, quy tắc, gói quà và kiểm tra ảnh vật phẩm.
        </p>
      </div>

      <div
        className={
          editingId
            ? 'fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-3 sm:p-6'
            : 'contents'
        }
        {...(editingId ? { role: 'dialog', 'aria-modal': true, 'aria-label': 'Sửa sự kiện' } : {})}
      >
        <div
          className={
            editingId
              ? 'w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-amber-400/40 bg-[#061226] shadow-[0_0_40px_rgba(245,158,11,0.15)] overflow-hidden'
              : 'contents'
          }
        >
          {editingId && (
            <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-amber-400/30 bg-[#08162e]">
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-amber-300" /> Sửa sự kiện
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canSave}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black text-xs sm:text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-emerald-400 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Đang lưu...' : 'Cập nhật'}</span>
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  aria-label="Đóng"
                  className="p-1.5 rounded-lg border border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          <div className={editingId ? 'flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-4' : 'contents'}>
      <section className="hud-panel hud-corners rounded-xl p-3 sm:p-4 space-y-3">
        {editingId && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs sm:text-sm flex items-center justify-between gap-2">
            <span>
              Đang sửa sự kiện <b>{editingId}</b>. Chỉnh nội dung bên dưới rồi bấm &quot;Cập nhật sự kiện&quot;.
            </span>
            <button type="button" onClick={cancelEdit} className="flex items-center gap-1 px-2 py-1 rounded border border-amber-400/40 hover:bg-amber-500/10 cursor-pointer">
              <X className="w-3.5 h-3.5" /> Huỷ sửa
            </button>
          </div>
        )}
        <textarea
          ref={textareaRef}
          value={post}
          onChange={(e) => setPost(e.target.value)}
          placeholder="Dán bài đăng sự kiện vào đây..."
          rows={10}
          className="w-full rounded-lg bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-300 outline-none p-3 text-xs sm:text-sm text-slate-100 font-mono"
        />
        {message && (
          <div
            className={`p-3 rounded-lg text-xs sm:text-sm flex items-center gap-2 border ${
              message.kind === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/40 text-rose-200'
            }`}
          >
            {message.kind === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{message.text}</span>
          </div>
        )}
      </section>

      {event && (
        <section className="hud-panel hud-corners rounded-xl p-3 sm:p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {event.tag && (
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-black tracking-widest">
                    {event.tag}
                  </span>
                )}
                <h2 className="text-lg sm:text-xl font-black text-white break-words">{event.title || '(chưa có tên)'}</h2>
              </div>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">ID: {event.id || '—'}</p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-black text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-emerald-400 transition cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Đang lưu...' : editingId ? 'Cập nhật sự kiện' : 'Lưu sự kiện'}</span>
            </button>
          </div>

          {blocking.length > 0 && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-400/40 text-rose-200 text-xs sm:text-sm">
              <b>Chưa thể lưu:</b> {blocking.join(' · ')}
            </div>
          )}
          {event.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs sm:text-sm space-y-1">
              {event.warnings.map((w) => (
                <div key={w} className="flex gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="p-3 rounded-lg bg-[#040c1f] border border-cyan-500/20 space-y-1">
              <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                <CalendarClock className="w-4 h-4" /> Thời gian
              </div>
              <div className="text-slate-200">
                {formatVi(event.start)} → {formatVi(event.end)}
              </div>
              <div className="text-slate-400">Phạm vi: {event.scope || '—'}</div>
            </div>
            <div className="p-3 rounded-lg bg-[#040c1f] border border-cyan-500/20">
              <div className="text-cyan-300 font-bold mb-1">Quy tắc ({event.rules.length})</div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                {event.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-3">
            {event.packages.map((pkg) => (
              <div key={pkg.name} className="p-3 rounded-lg bg-[#040c1f] border border-amber-400/25">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold mb-2">
                  <Gift className="w-4 h-4" /> {pkg.name} · {pkg.tiers.length} mốc
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {pkg.tiers.map((t) => (
                    <li key={t.label}>
                      <b className="text-white">{t.label}:</b> {formatItems(t.items)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {event.bonus && (
            <div className="p-3 rounded-lg bg-[#040c1f] border border-fuchsia-400/25 text-xs sm:text-sm">
              <b className="text-fuchsia-300">Quà nhận thêm ({event.bonus.label}):</b>{' '}
              <span className="text-slate-300">{formatItems(event.bonus.items)}</span>
            </div>
          )}

          <div className="p-3 rounded-lg bg-[#040c1f] border border-cyan-500/20 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-bold text-cyan-300 mb-1">
              <ImageOff className="w-4 h-4" /> Ảnh vật phẩm
              {checking && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
            </div>
            {!check ? (
              <span className="text-slate-500">{checking ? 'Đang kiểm tra...' : 'Chưa kiểm tra.'}</span>
            ) : check.missingImages === null ? (
              <span className="text-slate-500">Không đọc được tab ảnh để kiểm tra.</span>
            ) : (check.missingItems || check.missingImages.map((n): MissingItem => ({ name: n }))).filter((m) => !imgAdded.includes(m.name)).length === 0 ? (
              <span className="text-emerald-300">Tất cả vật phẩm đều đã có ảnh.</span>
            ) : (
              <>
                <p className="text-amber-200 mb-2">
                  Vật phẩm chưa có ảnh (vẫn lưu được sự kiện). Bấm &quot;Tải ảnh lên&quot; (hoặc kéo thả / Ctrl+V dán ảnh vào khung) để tự lưu lên Drive và ghi vào tab &quot;ẢNH TOÀN BỘ VẬT PHẨM TMGT&quot;. Đã có sẵn link Drive thì dán vào ô rồi bấm &quot;Thêm&quot;:
                </p>
                <ul className="space-y-2">
                  {(check.missingItems || check.missingImages.map((n): MissingItem => ({ name: n })))
                    .filter((m) => !imgAdded.includes(m.name))
                    .map((m) => (
                      <li
                        key={m.name}
                        className="p-2 rounded-lg bg-[#020817] border border-amber-400/20"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          const f = firstImageFile(e.dataTransfer);
                          if (f) {
                            e.preventDefault();
                            handleUploadImage(m, f);
                          }
                        }}
                        onPaste={(e) => {
                          const f = firstImageFile(e.clipboardData);
                          if (f) {
                            e.preventDefault();
                            handleUploadImage(m, f);
                          }
                        }}
                      >
                        <div className="text-slate-200 font-bold text-xs sm:text-sm mb-1.5">{m.name}</div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="url"
                            value={imgInputs[m.name] || ''}
                            onChange={(e) => setImgInputs((cur) => ({ ...cur, [m.name]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleAddImage(m);
                            }}
                            placeholder="https://drive.google.com/file/d/.../view"
                            aria-label={`Link ảnh cho ${m.name}`}
                            className="flex-1 min-w-0 rounded-lg bg-[#040c1f] border border-cyan-500/30 focus:border-cyan-300 outline-none px-3 py-2 text-xs text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddImage(m)}
                            disabled={imgBusy === m.name}
                            className="flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-cyan-500 text-slate-950 font-black text-xs hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
                          >
                            {imgBusy === m.name ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                            Thêm
                          </button>
                          <label
                            className={`flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-emerald-400/50 text-emerald-200 font-bold text-xs hover:bg-emerald-500/10 cursor-pointer ${imgBusy === m.name ? 'opacity-50 pointer-events-none' : ''}`}
                          >
                            <ImagePlus className="w-3.5 h-3.5" /> Tải ảnh lên
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="sr-only"
                              onChange={(e) => {
                                handleUploadImage(m, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        {m.existingName && <p className="text-[11px] text-slate-500 mt-1">Đã có dòng này trong sheet nhưng trống link — sẽ điền vào dòng đó.</p>}
                        {imgErrors[m.name] && <p className="text-[11px] text-rose-300 mt-1">{imgErrors[m.name]}</p>}
                      </li>
                    ))}
                </ul>
              </>
            )}
            {check && !check.duplicateCheckAvailable && (
              <p className="text-slate-500 mt-2">Chưa kiểm tra được trùng sự kiện (chưa cấu hình link CSV của tab sự kiện).</p>
            )}
          </div>
        </section>
      )}
          </div>
        </div>
      </div>

      <section className="hud-panel hud-corners rounded-xl p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wide flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-cyan-300" /> Sự kiện đã đăng {list ? `(${list.length})` : ''}
          </h2>
          <div className="flex items-center gap-2">
            <a
              href="/games/than-ma-giang-the/su-kien/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/30 text-cyan-200 text-xs hover:bg-cyan-500/10"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Xem trang
            </a>
            <button
              type="button"
              onClick={loadList}
              disabled={listLoading}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/30 text-cyan-200 text-xs hover:bg-cyan-500/10 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${listLoading ? 'animate-spin' : ''}`} /> Tải lại
            </button>
          </div>
        </div>

        {listMessage && (
          <div className={`p-3 rounded-lg text-xs sm:text-sm border ${listMessage.kind === 'ok' ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200' : 'bg-rose-500/10 border-rose-400/40 text-rose-200'}`}>
            {listMessage.text}
          </div>
        )}
        {listError && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-400/40 text-rose-200 text-xs sm:text-sm">{listError}</div>}
        {!listError && list && list.length === 0 && <p className="text-xs sm:text-sm text-slate-400">Chưa có sự kiện nào trong sheet.</p>}
        {!list && !listError && <p className="text-xs sm:text-sm text-slate-500">Đang tải...</p>}

        {sortedList.length > 0 && (
          <ul className="space-y-2">
            {sortedList.map(({ e, st }) => (
              <li key={e.id} className="rounded-lg bg-[#040c1f] border border-cyan-500/20 overflow-hidden">
                <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {e.tag && <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-black tracking-widest">{e.tag}</span>}
                      <span className="font-bold text-white text-sm break-words">{e.title}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {formatVi(e.start)} → {formatVi(e.end)} · {e.packages.length} gói · {e.packages.reduce((n, p) => n + p.tiers.length, 0)} mốc{e.bonus ? ' · có quà nhận thêm' : ''}
                    </div>
                    <div className="text-[11px] font-mono text-slate-600">ID: {e.id}</div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full border text-[11px] font-black whitespace-nowrap ${st.cls}`}>{st.label}</span>
                </div>
                <div className="px-3 pb-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailId(e.id)}
                    aria-haspopup="dialog"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/30 text-cyan-200 text-xs hover:bg-cyan-500/10 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Xem chi tiết
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(e)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-400/40 text-amber-200 text-xs hover:bg-amber-500/10 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Sửa
                  </button>
                  {confirmDeleteId === e.id ? (
                    <span className="flex items-center gap-2 text-xs text-rose-200">
                      Xoá sự kiện này?
                      <button
                        type="button"
                        onClick={() => handleDelete(e)}
                        disabled={busyId === e.id}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500 text-white font-bold hover:bg-rose-400 disabled:opacity-50 cursor-pointer"
                      >
                        {busyId === e.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} Xoá
                      </button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-2.5 py-1.5 rounded-lg border border-slate-500/40 text-slate-300 hover:bg-slate-500/10 cursor-pointer">
                        Không
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(e.id)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-400/40 text-rose-200 text-xs hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xoá
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-slate-500">Danh sách đọc từ sheet đã publish nên có thể chậm vài phút sau khi lưu. Sau khi sửa/xoá, trang công khai cũng đổi sau vài phút.</p>
      </section>
    </div>
  );
}
