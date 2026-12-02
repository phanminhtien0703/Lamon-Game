'use client';

import React from 'react';
import { ArrowUpDown } from 'lucide-react';
import type { TmgtRechargeUser, TmgtSheetKey } from '@/lib/tmgtSheets';
import { TmgtPaginationBar } from './TmgtPaginationBar';

function extractServerTag(charName: string): { display: string; server: string | null } {
  const m = charName.match(/\b(S\d+)\b/i);
  return {
    display: charName,
    server: m ? m[1].toUpperCase() : null,
  };
}

interface TmgtRechargesTabProps {
  totalRechargeUsers: number;
  filteredCount: number;
  pagedRecharges: TmgtRechargeUser[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  rechargeSort: 'default' | 'newest' | 'topup_desc' | 'remain_desc';
  onChangeSort: (sort: 'default' | 'newest' | 'topup_desc' | 'remain_desc') => void;
  onEditRecharge: (u: TmgtRechargeUser) => void;
  renderRedemptionActions: (u: TmgtRechargeUser, centered?: boolean) => React.ReactNode;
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

export function TmgtRechargesTab({
  totalRechargeUsers,
  filteredCount,
  pagedRecharges,
  page,
  totalPages,
  onPageChange,
  rechargeSort,
  onChangeSort,
  onEditRecharge,
  renderRedemptionActions,
  renderCopyBtn,
  renderCrudButtons,
}: TmgtRechargesTabProps) {
  return (
    <div className="space-y-4">
      <div className="hud-panel hud-corners rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-5 border-b border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-[15px] font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
              <span>Bảng Điểm Nạp &amp; Quy Đổi VIP</span>
              <span className="text-[11px] sm:text-xs font-mono font-bold text-cyan-200 bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-400/35">
                {filteredCount} / {totalRechargeUsers} VIP
              </span>
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Theo dõi tổng nạp, tỷ lệ tiêu điểm và chi tiết từng lần quy đổi trên Google Sheet
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 bg-[#040c1f]/90 border border-cyan-500/25 rounded-lg px-3 py-1.5 text-xs self-start sm:self-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={rechargeSort}
              onChange={(e) =>
                onChangeSort(e.target.value as 'default' | 'newest' | 'topup_desc' | 'remain_desc')
              }
              className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="topup_desc" className="bg-[#06132b]">Nạp nhiều nhất</option>
              <option value="newest" className="bg-[#06132b]">Mới thêm gần nhất</option>
              <option value="remain_desc" className="bg-[#06132b]">Điểm tồn nhiều nhất</option>
              <option value="default" className="bg-[#06132b]">Thứ tự Sheet</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="block md:hidden divide-y divide-cyan-500/15">
          {pagedRecharges.map((u, idx) => {
            const spent = Math.max(0, u.totalPointsNum - u.remainingPointsNum);
            const spentPct = u.totalPointsNum > 0 ? Math.round((spent / u.totalPointsNum) * 100) : 0;
            const { server } = extractServerTag(u.character);

            return (
              <div key={`${u.account}-${idx}`} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {server && (
                        <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35">
                          {server}
                        </span>
                      )}
                      <span className="font-bold text-white text-sm truncate">{u.character}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {renderCopyBtn(u.account, `rc-acc-${idx}`, `TK: ${u.account}`)}
                      {u.characterId && renderCopyBtn(u.characterId, `rc-id-${idx}`, `ID: ${u.characterId}`)}
                      {renderCopyBtn(
                        [u.character, u.account, u.characterId].filter(Boolean).join('\t'),
                        `rc-full-${idx}`,
                        'Copy dòng'
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 font-mono">
                    <div className="text-sm font-black text-emerald-300">{u.totalTopup}</div>
                    <div className="text-xs text-cyan-300">Còn {u.remainingPoints}</div>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      {renderCrudButtons(
                        'recharges',
                        u.rowIndex,
                        u.character || u.account,
                        () => onEditRecharge(u),
                        true,
                        u.characterId
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-300">
                    <span>Đã tiêu: {spent.toLocaleString()} / {u.totalPoints}</span>
                    <span>{spentPct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#030816] overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-400 to-cyan-400" style={{ width: `${spentPct}%` }} />
                  </div>
                </div>

                {renderRedemptionActions(u, false)}
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase">
                <th className="py-3 px-4 text-center">Nhân Vật &amp; ID</th>
                <th className="py-3 px-4 text-center">Tổng Nạp</th>
                <th className="py-3 px-4 text-center w-56">Tiến Độ Dùng Điểm</th>
                <th className="py-3 px-4 text-center">Còn Lại</th>
                <th className="py-3 px-4 text-center">Lịch Sử Quy Đổi</th>
                <th className="py-3 px-4 text-center w-24">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10 text-sm">
              {pagedRecharges.map((u, idx) => {
                const spent = Math.max(0, u.totalPointsNum - u.remainingPointsNum);
                const spentPct = u.totalPointsNum > 0 ? Math.round((spent / u.totalPointsNum) * 100) : 0;
                const { server } = extractServerTag(u.character);

                return (
                  <tr key={`${u.account}-${idx}`} className="hover:bg-cyan-500/10 transition">
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {server && (
                          <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35">
                            {server}
                          </span>
                        )}
                        <span className="font-bold text-white">{u.character}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5">
                        {renderCopyBtn(u.account, `d-rc-acc-${idx}`, u.account)}
                        {u.characterId && renderCopyBtn(u.characterId, `d-rc-id-${idx}`, `ID: ${u.characterId}`)}
                        {renderCopyBtn(
                          [u.character, u.account, u.characterId].filter(Boolean).join('\t'),
                          `d-rc-full-${idx}`,
                          'Copy dòng'
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-emerald-300 whitespace-nowrap">
                      {u.totalTopup}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="space-y-1 font-mono max-w-[200px] mx-auto">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-amber-300 font-bold">{spent.toLocaleString()}</span>
                          <span className="text-slate-400">/ {u.totalPoints} ({spentPct}%)</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#030816] overflow-hidden border border-cyan-500/20">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 to-cyan-400"
                            style={{ width: `${spentPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-black text-cyan-300 text-base whitespace-nowrap">
                      {u.remainingPoints}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {renderRedemptionActions(u, true)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        {renderCrudButtons(
                          'recharges',
                          u.rowIndex,
                          u.character || u.account,
                          () => onEditRecharge(u),
                          false,
                          u.characterId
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
          currentCount={pagedRecharges.length}
          totalCount={filteredCount}
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
}
