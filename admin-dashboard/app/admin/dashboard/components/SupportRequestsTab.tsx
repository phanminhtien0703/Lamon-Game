'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BellRing, Check, CheckCircle2, ChevronDown, Copy, Headset, Inbox, Loader, MessageCircle, RefreshCw, Search,
} from 'lucide-react';
import { SUPPORT_STATUSES, type SupportRequest, type SupportStatus } from '@/lib/supportTypes';
import { copyTextToClipboard } from '../utils/clipboard';

// Mỗi trạng thái có màu và icon riêng (không phân biệt chỉ bằng màu)
const STATUS_META: Record<SupportStatus, { icon: typeof Inbox; text: string; stripe: string; active: string }> = {
  'Mới': { icon: BellRing, text: 'text-amber-300', stripe: 'bg-amber-400', active: 'bg-amber-400/15 border-amber-400/70 text-amber-200' },
  'Đang xử lý': { icon: Loader, text: 'text-cyan-300', stripe: 'bg-cyan-400', active: 'bg-cyan-400/15 border-cyan-400/70 text-cyan-200' },
  'Đã xong': { icon: CheckCircle2, text: 'text-emerald-300', stripe: 'bg-emerald-400', active: 'bg-emerald-400/15 border-emerald-400/70 text-emerald-200' },
};

const GAME_LOGOS: Record<string, string> = {
  'Thần Ma Giáng Thế': '/images/games/tmgt-logo.jpg',
  'Nhất Kiếm Phù Sinh': '/images/games/psm-logo.jpg',
  'Chiến Binh Thức Tỉnh': '/images/games/tbtt-logo.jpg',
};

const FOCUS = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300';
const FILTER = `min-h-[44px] rounded-lg bg-[#06112a] border border-cyan-500/30 px-3 text-sm text-slate-100 ${FOCUS}`;

// Sheet lưu giờ Việt Nam dạng "dd/MM/yyyy HH:mm:ss"
function timeAgo(value: string) {
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return '';
  const minutes = Math.floor((Date.now() - Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6]}+07:00`)) / 60000);
  if (minutes < 1) return 'vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
  return `${Math.floor(minutes / 1440)} ngày trước`;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-100 break-words">{children}</dd>
    </div>
  );
}

export default function SupportRequestsTab() {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingRow, setSavingRow] = useState<number | null>(null);
  const [status, setStatus] = useState('');
  const [game, setGame] = useState('');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/support', { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setConfigured(body.configured);
      setRequests(body.requests);
      setError('');
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Không tải được danh sách');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const changeStatus = async (item: SupportRequest, next: SupportStatus) => {
    setSavingRow(item.row);
    setNotice('');
    try {
      const res = await fetch('/api/admin/support', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ row: item.row, time: item.time, zalo: item.zalo, status: next }),
      });
      if (!res.ok) setNotice((await res.json()).error || 'Không lưu được trạng thái');
    } catch {
      setNotice('Không lưu được trạng thái');
    }
    await load();
    setSavingRow(null);
  };

  const copy = async (key: string, value: string) => {
    try {
      await copyTextToClipboard(value);
    } catch {
      return;
    }
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  const games = useMemo(() => Array.from(new Set(requests.map((r) => r.game).filter(Boolean))), [requests]);
  const visible = requests.filter(
    (r) =>
      (!status || r.status === status) &&
      (!game || r.game === game) &&
      (!query.trim() || r.zalo.includes(query.trim()))
  );
  const counts = SUPPORT_STATUSES.map((s) => ({ value: s, count: requests.filter((r) => r.status === s).length }));

  return (
    <section className="space-y-4">
      <header className="hud-panel hud-corners rounded-xl p-3 sm:p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center flex-shrink-0">
            <Headset className="w-6 h-6 text-cyan-300" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black text-white tracking-wide uppercase">Trung tâm hỗ trợ</h1>
            <p className="text-xs text-slate-400">Yêu cầu từ người chơi · tự cập nhật mỗi 30 giây</p>
          </div>
        </div>
        <button
          onClick={load}
          aria-label="Làm mới"
          className={`min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-bold text-cyan-200 transition cursor-pointer ${FOCUS}`}
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Làm mới</span>
        </button>
      </header>

      {!configured && (
        <p className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-sm">
          Chưa cấu hình. Thêm <code>SUPPORT_SCRIPT_URL</code> và <code>SUPPORT_SCRIPT_SECRET</code> vào <code>.env.local</code> rồi khởi động lại.
        </p>
      )}
      {[error, notice].filter(Boolean).map((message) => (
        <p key={message} role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/40 text-rose-200 text-sm">
          {message}
        </p>
      ))}

      {/* Ô trạng thái kiêm bộ lọc */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5" role="group" aria-label="Lọc theo trạng thái">
        {[{ value: '', count: requests.length }, ...counts].map(({ value, count }) => {
          const meta = value ? STATUS_META[value as SupportStatus] : null;
          const Icon = meta?.icon || Inbox;
          const selected = status === value;
          return (
            <button
              key={value || 'all'}
              onClick={() => setStatus(value)}
              aria-pressed={selected}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${FOCUS} ${
                selected ? meta?.active || 'bg-slate-400/15 border-slate-300/60 text-white' : 'bg-[#06112a]/80 border-cyan-500/20 hover:border-cyan-400/50 text-slate-300'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                <Icon className={`w-4 h-4 ${meta?.text || 'text-slate-300'}`} aria-hidden="true" />
                {value || 'Tất cả'}
              </span>
              <span className="block mt-1 text-2xl font-black font-mono tabular-nums text-white">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <label className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
          <input
            aria-label="Tìm theo số Zalo"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm số Zalo"
            inputMode="tel"
            className={`${FILTER} w-full pl-9`}
          />
        </label>
        <select aria-label="Lọc theo game" value={game} onChange={(e) => setGame(e.target.value)} className={FILTER}>
          <option value="">Mọi game</option>
          {games.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Đang tải...</p>
      ) : visible.length === 0 ? (
        <div className="hud-panel rounded-xl p-8 flex flex-col items-center gap-2 text-sm text-slate-400">
          <Inbox className="w-8 h-8 text-cyan-400/60" aria-hidden="true" />
          {requests.length ? 'Không có yêu cầu khớp bộ lọc.' : 'Chưa có yêu cầu nào.'}
        </div>
      ) : (
        <ul className="space-y-3 [container-type:inline-size]">
          {visible.map((r) => {
            const meta = STATUS_META[r.status];
            const StatusIcon = meta.icon;
            const logo = GAME_LOGOS[r.game];
            const zaloKey = `zalo-${r.row}`;
            const idKey = `id-${r.row}`;
            return (
              <li key={r.row} className="hud-panel rounded-xl overflow-hidden flex">
                <span className={`w-1.5 flex-shrink-0 ${meta.stripe}`} aria-hidden="true" />
                {/* Màn rộng: một hàng ngang. Màn hẹp: thông tin xếp lưới */}
                <article className="flex-1 min-w-0 p-3 sm:p-4 grid grid-cols-2 md:grid-cols-3 [@container(min-width:1080px)]:grid-cols-[240px_minmax(0,.6fr)_minmax(0,.9fr)_minmax(0,.9fr)_minmax(0,1.4fr)_minmax(0,1fr)_225px_140px] gap-x-3 gap-y-3 [@container(min-width:1080px)]:items-center">
                  <div className="col-span-2 md:col-span-3 [@container(min-width:1080px)]:col-span-1 flex items-center gap-3 min-w-0">
                    {logo ? (
                      <img src={logo} alt="" width={44} height={44} className="w-11 h-11 flex-shrink-0 rounded-lg object-cover border border-cyan-400/30" />
                    ) : (
                      <span className="w-11 h-11 flex-shrink-0 rounded-lg bg-slate-700/50 border border-cyan-400/30 flex items-center justify-center">
                        <Headset className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-white">{r.game}</h2>
                      <p className="text-xs text-slate-400" title={r.time}>
                        {timeAgo(r.time)} · <span className="font-mono">{r.time.slice(0, 16)}</span>
                      </p>
                    </div>
                  </div>

                  <dl className="contents">
                    <Field label="Server">{r.server || '—'}</Field>
                    <Field label="Nhân vật">{r.character || '—'}</Field>
                    <Field label="ID">
                      {r.characterId || '—'}
                      {r.characterId && (
                        <button onClick={() => copy(idKey, r.characterId)} aria-label={`Chép ID ${r.characterId}`} className={`ml-1 p-1 align-middle rounded text-slate-400 hover:text-cyan-200 cursor-pointer ${FOCUS}`}>
                          {copied === idKey ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </Field>
                    <Field label="Ghi chú">
                      <span className="whitespace-pre-wrap">{r.note || 'Không có ghi chú'}</span>
                    </Field>
                    <Field label="Gửi từ">{r.page || '—'}</Field>
                    <Field label="Zalo">
                      <span className="flex items-center gap-x-1 whitespace-nowrap">
                        {/^0\d{9}$/.test(r.zalo) ? (
                          <a
                            href={`https://zalo.me/${r.zalo}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 rounded text-sky-300 hover:text-sky-200 ${FOCUS}`}
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                            <span className="font-bold">Nhắn Zalo</span>
                            <span className="font-mono text-slate-100">{r.zalo}</span>
                          </a>
                        ) : (
                          <span className="font-mono">{r.zalo || '—'}</span>
                        )}
                        {r.zalo && (
                          <button onClick={() => copy(zaloKey, r.zalo)} aria-label={`Chép số ${r.zalo}`} className={`p-1.5 rounded text-slate-400 hover:text-cyan-200 cursor-pointer ${FOCUS}`}>
                            {copied === zaloKey ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                          </button>
                        )}
                      </span>
                    </Field>
                  </dl>

                  <label className={`col-span-2 md:col-span-3 [@container(min-width:1080px)]:col-span-1 justify-self-start [@container(min-width:1080px)]:justify-self-end relative flex items-center ${meta.text}`}>
                    <StatusIcon className="absolute left-3 w-4 h-4 pointer-events-none" aria-hidden="true" />
                    <select
                      aria-label={`Trạng thái của ${r.zalo}`}
                      value={r.status}
                      disabled={savingRow !== null}
                      onChange={(e) => changeStatus(r, e.target.value as SupportStatus)}
                      className={`min-h-[40px] appearance-none rounded-full border pl-9 pr-9 text-xs font-bold cursor-pointer disabled:opacity-50 ${meta.active} ${FOCUS}`}
                    >
                      {SUPPORT_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-[#06112a] text-slate-100">
                          {s}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 w-4 h-4 pointer-events-none" aria-hidden="true" />
                  </label>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
