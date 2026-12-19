'use client';

import React from 'react';
import { ArrowUpDown } from 'lucide-react';
import type { TmgtRechargeUser, TmgtSheetKey } from '@/lib/tmgtSheets';
import { TmgtPaginationBar } from './TmgtPaginationBar';
import { TmgtSelect, LIST_HEADER_CLS } from './TmgtSelect';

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
        <div className={LIST_HEADER_CLS}>
          <TmgtSelect
            icon={<ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />}
            label="Sắp xếp"
            value={rechargeSort}
            onChange={onChangeSort}
            options={[
              { value: 'topup_desc', label: 'Nạp nhiều nhất' },
              { value: 'newest', label: 'Mới thêm gần nhất' },
              { value: 'remain_desc', label: 'Điểm tồn nhiều nhất' },
              { value: 'default', label: 'Thứ tự gốc' },
            ]}
            className="lg:w-64"
          />
        </div>

        {/* Mobile Cards */}
        <div className="block md:hidden divide-y divide-cyan-500/15">
          {pagedRecharges.map((u, idx) => {
            const spent = Math.max(0, u.totalPointsNum - u.remainingPointsNum);
            const spentPct = u.totalPointsNum > 0 ? Math.round((spent / u.totalPointsNum) * 100) : 0;
            const { server } = extractServerTag(u.character);

            // Tên trong sheet thường kèm "- S180 - TMGT", đã có nhãn server nên bỏ bớt
            const shortName = u.character.split(/\s*-\s*S\d+\b/i)[0] || u.character;

            return (
              <div key={`${u.account}-${idx}`} className="p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {server && (
                      <span className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35 flex-shrink-0">
                        {server}
                      </span>
                    )}
                    <span className="font-bold text-white text-[15px] truncate" title={u.character}>
                      {shortName}
                    </span>
                  </div>
                  <span className="font-mono text-[15px] font-black text-emerald-300 flex-shrink-0">{u.totalTopup}</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 [&_button]:min-h-[28px] [&_button]:px-2">
                  {renderCopyBtn(u.account, `rc-acc-${idx}`, `TK: ${u.account}`)}
                  {u.characterId && renderCopyBtn(u.characterId, `rc-id-${idx}`, `ID: ${u.characterId}`)}
                  {renderCopyBtn(
                    [u.character, u.account, u.characterId].filter(Boolean).join('\t'),
                    `rc-full-${idx}`,
                    'Sao chép dòng'
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 font-mono">
                    <span className="text-[11px] text-slate-400">
                      Đã tiêu {spent.toLocaleString('vi-VN')} / {u.totalPoints} · {spentPct}%
                    </span>
                    <span className="text-xs font-bold text-cyan-300 flex-shrink-0">Còn {u.remainingPoints}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#030816] overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-400 to-cyan-400" style={{ width: `${spentPct}%` }} />
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex-1 min-w-0 [&>div]:flex-nowrap [&>div]:gap-1.5 [&_button]:flex-auto [&_button]:gap-1 [&_button]:text-[11px] [&_button:first-child>svg]:hidden [&_button]:h-9 [&_button]:justify-center [&_button]:whitespace-nowrap [&_button]:px-1.5">
                    {renderRedemptionActions(u, false)}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 [&_button]:w-8 [&_button]:h-9 [&_button]:grid [&_button]:place-items-center">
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
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase whitespace-nowrap">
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
                          'Sao chép dòng'
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-emerald-300 whitespace-nowrap">
                      {u.totalTopup}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="space-y-1 font-mono max-w-[200px] mx-auto">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-amber-300 font-bold">{spent.toLocaleString('vi-VN')}</span>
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
