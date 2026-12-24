'use client';

import React from 'react';
import { ArrowUpDown, Clock, ExternalLink, Eye, EyeOff, ShieldAlert, Smartphone, Sparkles, Users } from 'lucide-react';
import type { TmgtAccountUser, TmgtSheetKey } from '@/lib/tmgtSheets';
import { TmgtPaginationBar } from './TmgtPaginationBar';
import { TmgtSelect, LIST_HEADER_CLS, LIST_CONTROL_CLS } from './TmgtSelect';
import { ACCOUNT_STATUS_OPTIONS, accountStatusStyle, isInactivityTracked } from '@/lib/tmgtAccountStatus';

function StatusSelect({
  account,
  saving,
  onChange,
}: {
  account: TmgtAccountUser;
  saving: boolean;
  onChange: (acc: TmgtAccountUser, status: string) => void;
}) {
  const options = ACCOUNT_STATUS_OPTIONS.some((o) => o === account.status)
    ? [...ACCOUNT_STATUS_OPTIONS]
    : [...ACCOUNT_STATUS_OPTIONS, account.status];
  return (
    <select
      value={account.status}
      onChange={(e) => onChange(account, e.target.value)}
      aria-label={`Trạng thái ${account.character || account.account}`}
      className={`text-xs font-bold rounded-lg px-2 py-1 border cursor-pointer focus:outline-none ${saving ? 'opacity-70' : ''} ${accountStatusStyle(account.status)}`}
    >
      {options.map((opt) => (
        <option key={opt} value={opt} className="bg-[#06132b] text-slate-100">
          {opt}
        </option>
      ))}
    </select>
  );
}

function extractServerTag(charName: string): { display: string; server: string | null } {
  const m = charName.match(/\b(S\d+)\b/i);
  return {
    display: charName,
    server: m ? m[1].toUpperCase() : null,
  };
}

interface TmgtAccountsTabProps {
  totalAccounts: number;
  accountStats: {
    lt10: number;
    gte10: number;
    gte15: number;
    total: number;
  };
  filteredCount: number;
  pagedAccounts: TmgtAccountUser[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  accountFilter: 'all' | 'lt10' | 'gte10' | 'gte15';
  onChangeFilter: (f: 'all' | 'lt10' | 'gte10' | 'gte15') => void;
  accountSort: 'default' | 'newest' | 'topup_desc' | 'inactive_desc' | 'inactive_asc';
  onChangeSort: (s: 'default' | 'newest' | 'topup_desc' | 'inactive_desc' | 'inactive_asc') => void;
  allAccounts: TmgtAccountUser[];
  statusFilter: string;
  onChangeStatusFilter: (status: string) => void;
  onChangeStatus: (acc: TmgtAccountUser, status: string) => void;
  statusSavingKeys: Set<string>;
  showPasswords: boolean;
  onTogglePasswords: () => void;
  cleaningSheet: boolean;
  onCleanupEmptyRows: () => void;
  onEditAccount: (acc: TmgtAccountUser) => void;
  renderHudKpiCard: (opts: {
    title: string;
    value: string | number;
    badge?: string;
    subtext?: string;
    accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
    icon?: React.ReactNode;
  }) => React.ReactNode;
  renderCopyBtn: (value: string, idKey: string, label?: string) => React.ReactNode;
  renderCrudButtons: (
    sheet: TmgtSheetKey,
    rowIndex: number,
    label: string,
    onEdit: () => void,
    compact?: boolean,
    characterId?: string
  ) => React.ReactNode;
}

export function TmgtAccountsTab({
  totalAccounts,
  accountStats,
  filteredCount,
  pagedAccounts,
  page,
  totalPages,
  onPageChange,
  accountFilter,
  onChangeFilter,
  accountSort,
  onChangeSort,
  allAccounts,
  statusFilter,
  onChangeStatusFilter,
  onChangeStatus,
  statusSavingKeys,
  showPasswords,
  onTogglePasswords,
  cleaningSheet,
  onCleanupEmptyRows,
  onEditAccount,
  renderHudKpiCard,
  renderCopyBtn,
  renderCrudButtons,
}: TmgtAccountsTabProps) {
  // Known statuses plus any custom text found in the sheet
  const statusOptions = [
    ...ACCOUNT_STATUS_OPTIONS,
    ...Array.from(new Set(allAccounts.map((a) => a.status))).filter(
      (st) => !ACCOUNT_STATUS_OPTIONS.some((o) => o === st)
    ),
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {renderHudKpiCard({
          title: 'Tổng Tài Khoản',
          value: totalAccounts,
          accent: 'cyan',
          icon: <Users className="w-3.5 h-3.5" />,
        })}
        {renderHudKpiCard({
          title: 'Dưới 10 ngày',
          value: accountStats.lt10,
          badge: `${Math.round((accountStats.lt10 / accountStats.total) * 100)}%`,
          accent: 'emerald',
          icon: <Sparkles className="w-3.5 h-3.5" />,
        })}
        {renderHudKpiCard({
          title: '10 – 14 ngày',
          value: accountStats.gte10,
          badge: `${Math.round((accountStats.gte10 / accountStats.total) * 100)}%`,
          accent: 'amber',
          icon: <Clock className="w-3.5 h-3.5" />,
        })}
        {renderHudKpiCard({
          title: 'Từ 15 ngày',
          value: accountStats.gte15,
          badge: `${Math.round((accountStats.gte15 / accountStats.total) * 100)}%`,
          accent: 'rose',
          icon: <ShieldAlert className="w-3.5 h-3.5" />,
        })}
      </div>

      <div className="hud-panel hud-corners rounded-xl overflow-hidden">
        <div className={LIST_HEADER_CLS}>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            <TmgtSelect
              icon={<Clock className="w-3.5 h-3.5 text-cyan-400" />}
              label="Lọc theo số ngày chưa vào"
              value={accountFilter}
              onChange={onChangeFilter}
              options={[
                { value: 'all', label: `Mọi số ngày (${totalAccounts})` },
                { value: 'lt10', label: `Dưới 10 ngày (${accountStats.lt10})` },
                { value: 'gte10', label: `10–14 ngày (${accountStats.gte10})` },
                { value: 'gte15', label: `Từ 15 ngày (${accountStats.gte15})` },
              ]}
              className="col-span-2"
            />
            <TmgtSelect
              icon={<Users className="w-3.5 h-3.5 text-cyan-400" />}
              label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={onChangeStatusFilter}
              options={[
                { value: 'all', label: `Mọi trạng thái (${allAccounts.length})` },
                ...statusOptions.map((o) => ({ value: o as string, label: `${o} (${allAccounts.filter((acc) => acc.status === o).length})` })),
              ]}
              className="col-span-2"
            />
            <TmgtSelect
              icon={<ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />}
              label="Sắp xếp"
              value={accountSort}
              onChange={onChangeSort}
              options={[
                { value: 'default', label: 'Thứ tự gốc' },
                { value: 'newest', label: 'Mới thêm gần nhất' },
                { value: 'topup_desc', label: 'Nạp cao nhất' },
                { value: 'inactive_asc', label: 'Mới đăng nhập gần đây' },
                { value: 'inactive_desc', label: 'Lâu chưa vào nhất' },
              ]}
              className="col-span-2"
            />
            <button type="button" onClick={onTogglePasswords} className={`${LIST_CONTROL_CLS} justify-center hover:bg-cyan-500/15 transition cursor-pointer`}>
              {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPasswords ? 'Ẩn MK' : 'Hiện MK'}</span>
            </button>
            <button
              type="button"
              disabled={cleaningSheet}
              onClick={onCleanupEmptyRows}
              title="Xóa các dòng trống định dạng thừa ở cuối Tài Khoản User (chừa sẵn 30 dòng đệm an toàn)"
              className={`${LIST_CONTROL_CLS} justify-center !text-emerald-200 !border-emerald-400/35 hover:bg-emerald-500/15 transition cursor-pointer disabled:opacity-50`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${cleaningSheet ? 'animate-spin' : ''}`} />
              <span>{cleaningSheet ? 'Đang dọn...' : 'Dọn dòng trống'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="block md:hidden divide-y divide-cyan-500/15">
          {pagedAccounts.map((a, idx) => {
            const { server } = extractServerTag(a.character);
            const shortName = a.character.split(/\s*-\s*S\d+\b/i)[0] || a.character;
            return (
              <div key={`${a.account}-${idx}`} className="p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {server && (
                      <span className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35 flex-shrink-0">
                        {server}
                      </span>
                    )}
                    <span className="font-bold text-white text-[15px] truncate" title={a.character}>
                      {shortName}
                    </span>
                  </div>
                  {a.totalTopup && (
                    <span className="font-mono text-[15px] font-black text-emerald-300 flex-shrink-0">{a.totalTopup}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 [&_button]:min-h-[28px] [&_button]:px-2">
                  {renderCopyBtn(a.account, `m-acc-${idx}`, `TK: ${a.account}`)}
                  {a.characterId && renderCopyBtn(a.characterId, `m-id-${idx}`, `ID: ${a.characterId}`)}
                  {renderCopyBtn(
                    [a.character, a.account, a.characterId].filter(Boolean).join('\t'),
                    `m-full-${idx}`,
                    'Sao chép dòng'
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                  <StatusSelect
                    account={a}
                    saving={statusSavingKeys.has(`${a.rowIndex}-${a.account}`)}
                    onChange={onChangeStatus}
                  />
                  {a.device && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#040c1f] border border-cyan-500/20 text-slate-200">
                      <Smartphone className="w-3 h-3 text-cyan-400" />
                      {a.device}
                    </span>
                  )}
                  {a.daysInactive !== '' && isInactivityTracked(a.status) && (
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        a.daysInactiveNum !== null && a.daysInactiveNum >= 15
                          ? 'bg-rose-500/15 text-rose-300 border border-rose-400/30'
                          : a.daysInactiveNum !== null && a.daysInactiveNum < 10
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {a.daysInactive} ngày chưa vào
                    </span>
                  )}
                  {a.password && (
                    <span className="inline-flex items-center gap-1">
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-200 border border-amber-400/25">
                        {showPasswords ? a.password : '••••••••'}
                      </span>
                      {renderCopyBtn(a.password, `m-pw-${idx}`)}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
                    {a.facebook && (
                      <a
                        href={a.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 h-9 text-cyan-300 font-bold"
                      >
                        <span>Facebook</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {a.zalo && renderCopyBtn(a.zalo, `m-zalo-${idx}`, `Zalo: ${a.zalo}`)}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 [&_button]:w-9 [&_button]:h-9 [&_button]:grid [&_button]:place-items-center">
                    {renderCrudButtons('accounts', a.rowIndex, a.character || a.account, () => onEditAccount(a), true)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase whitespace-nowrap">
                <th className="py-3 px-4 text-center">Nhân Vật &amp; ID</th>
                <th className="py-3 px-4 text-center">Mật Khẩu</th>
                <th className="py-3 px-4 text-center">Thiết Bị</th>
                <th className="py-3 px-4 text-center">Đăng Nhập Cuối</th>
                <th className="py-3 px-4 text-center">Tổng Nạp</th>
                <th className="py-3 px-4 text-center">Liên Hệ</th>
                <th className="py-3 px-4 text-center">Trạng Thái</th>
                <th className="py-3 px-4 text-center w-24">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10 text-sm">
              {pagedAccounts.map((a, idx) => {
                const { server } = extractServerTag(a.character);
                return (
                  <tr key={`${a.account}-${idx}`} className="hover:bg-cyan-500/10 transition">
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {server && (
                          <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35">
                            {server}
                          </span>
                        )}
                        <span className="font-bold text-white">{a.character}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5 [&_button]:whitespace-nowrap [&_button]:flex-shrink-0">
                        {renderCopyBtn(a.account, `d-acc-${idx}`, a.account)}
                        {a.characterId && renderCopyBtn(a.characterId, `d-id-${idx}`, `ID: ${a.characterId}`)}
                        {renderCopyBtn(
                          [a.character, a.account, a.characterId].filter(Boolean).join('\t'),
                          `d-full-${idx}`,
                          'Sao chép dòng'
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-center">
                      {a.password ? (
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <span className="text-amber-200">{showPasswords ? a.password : '••••••••'}</span>
                          {renderCopyBtn(a.password, `d-pw-${idx}`)}
                        </div>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-center">
                      {a.device ? (
                        <span
                          className={`px-2 py-0.5 rounded font-bold border ${
                            /android/i.test(a.device)
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400/30'
                              : 'bg-indigo-500/10 text-indigo-300 border-indigo-400/30'
                          }`}
                        >
                          {a.device}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="text-xs font-mono text-slate-200">{a.lastLogin || '—'}</div>
                      {a.daysInactive !== '' && isInactivityTracked(a.status) && (
                        <span
                          className={`inline-block text-[11px] font-mono font-bold px-2 py-0.5 rounded mt-1 ${
                            a.daysInactiveNum !== null && a.daysInactiveNum >= 15
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-400/30'
                              : a.daysInactiveNum !== null && a.daysInactiveNum < 10
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                          }`}
                        >
                          {a.daysInactiveNum !== null && a.daysInactiveNum < 10
                            ? `< 10 NGÀY • ${a.daysInactive} ngày`
                            : a.daysInactiveNum !== null && a.daysInactiveNum >= 15
                            ? `≥ 15 NGÀY • ${a.daysInactive} ngày`
                            : `10–14 NGÀY • ${a.daysInactive} ngày`}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-emerald-300 whitespace-nowrap">
                      {a.totalTopup || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-center">
                      <div className="flex flex-col items-center gap-1">
                        {a.facebook && (
                          <a
                            href={a.facebook}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-bold"
                          >
                            <span>Facebook</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {a.zalo && renderCopyBtn(a.zalo, `d-zalo-${idx}`, `Zalo: ${a.zalo}`)}
                        {!a.facebook && !a.zalo && <span className="text-slate-500">—</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <StatusSelect
                        account={a}
                        saving={statusSavingKeys.has(`${a.rowIndex}-${a.account}`)}
                        onChange={onChangeStatus}
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        {renderCrudButtons('accounts', a.rowIndex, a.character || a.account, () =>
                          onEditAccount(a)
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <TmgtPaginationBar
          currentCount={pagedAccounts.length}
          totalCount={filteredCount}
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
}
