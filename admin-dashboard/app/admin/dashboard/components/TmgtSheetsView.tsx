'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type {
  TmgtSheetsPayload,
  TmgtSheetKey,
  TmgtExchangeItem,
  TmgtServerItem,
  TmgtRechargeUser,
  TmgtAccountUser,
  TmgtFeatureMilestone,
} from '@/lib/tmgtSheets';
import {
  TmgtCrudModal,
  TmgtSetupModal,
  TmgtDeleteConfirmModal,
  TmgtRedemptionDetailModal,
  TmgtAddRedemptionModal,
  type CrudTargetRecord,
} from './TmgtSheetModals';
import { TmgtServersTab, type ServerStageFilter } from './TmgtServersTab';
import { TmgtItemsTab } from './TmgtItemsTab';
import { TmgtRechargesTab } from './TmgtRechargesTab';
import { TmgtAccountsTab } from './TmgtAccountsTab';
import { TmgtFeaturesTab } from './TmgtFeaturesTab';
import { TmgtFeatureModal } from './TmgtFeatureModal';
import { TmgtToast, type TmgtToastData } from './TmgtToast';
import { renderHudKpiCard } from './TmgtHudKpiCard';
import { TmgtCopyButton, TmgtCrudButtons, TmgtRedemptionActions } from './TmgtRowActions';
import {
  TmgtConsoleHeader,
  TmgtSheetTabsBar,
  TmgtLoadErrorBanner,
  TmgtMutationErrorBanner,
} from './TmgtConsoleHeader';
import { getSheetTabMeta, type TmgtSheetTabKey } from './tmgtSheetTabs';
import { paginateList, TMGT_PAGE_SIZE } from './TmgtPaginationBar';
import { groupFeaturesByDay } from '../utils/featureSchedule';
import { ROW_MISMATCH_CODE, rowMatchFor, rowMatchFromPayload } from '@/lib/tmgtRowMatch';
import { copyTextToClipboard } from '../utils/clipboard';
import { buildTmgtSheetCsvTable, downloadCsvTable } from '../utils/tmgtCsvExport';
import { useTmgtSheetMutations } from '../utils/useTmgtSheetMutations';
import {
  filterItems,
  computeServerStats,
  filterServers,
  filterRecharges,
  computeAccountStats,
  filterAccounts,
  buildVipUserNames,
  findMatchedAccPreview,
  findServersContainingUser,
  type ItemSort,
  type ItemViewMode,
  type ServerSort,
  type RechargeSort,
  type AccountFilter,
  type AccountSort,
} from '../utils/tmgtSheetFilters';

export type { TmgtSheetTabKey } from './tmgtSheetTabs';

type EditTarget =
  | { sheet: 'items'; data: TmgtExchangeItem }
  | { sheet: 'servers'; data: TmgtServerItem }
  | { sheet: 'recharges'; data: TmgtRechargeUser }
  | { sheet: 'accounts'; data: TmgtAccountUser };

interface TmgtSheetsViewProps {
  activeSheetTab: TmgtSheetTabKey;
  onSelectSheetTab: (tab: TmgtSheetTabKey) => void;
  onBackToDashboard: () => void;
  initialData?: TmgtSheetsPayload | null;
  onDataUpdated?: (data: TmgtSheetsPayload) => void;
}

const TOAST_DURATION_MS = 4200;

export default function TmgtSheetsView({
  activeSheetTab,
  onSelectSheetTab,
  onBackToDashboard,
  initialData = null,
  onDataUpdated,
}: TmgtSheetsViewProps) {
  const [data, setData] = useState<TmgtSheetsPayload | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const pendingSearchRef = useRef<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab: Items
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [itemViewMode, setItemViewMode] = useState<ItemViewMode>('grid');
  const [itemSort, setItemSort] = useState<ItemSort>('default');
  const [itemPage, setItemPage] = useState(1);

  // Tab: Servers
  const [serverStage, setServerStage] = useState<ServerStageFilter>('all');
  const [serverSort, setServerSort] = useState<ServerSort>('newest');
  const [serverPage, setServerPage] = useState(1);

  // Tab: Recharges
  const [rechargeSort, setRechargeSort] = useState<RechargeSort>('topup_desc');
  const [rechargePage, setRechargePage] = useState(1);

  // Tab: Accounts
  const [accountFilter, setAccountFilter] = useState<AccountFilter>('all');
  const [accountSort, setAccountSort] = useState<AccountSort>('default');
  const [accountPage, setAccountPage] = useState(1);
  const [accountStatusFilter, setAccountStatusFilter] = useState('all');
  const [statusSavingKeys, setStatusSavingKeys] = useState<Set<string>>(() => new Set());
  const statusQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [showPasswords, setShowPasswords] = useState(false);

  // Modals
  const [crudOpen, setCrudOpen] = useState(false);
  const [crudMode, setCrudMode] = useState<'add' | 'edit'>('add');
  const [crudTarget, setCrudTarget] = useState<CrudTargetRecord | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [redemptionHistoryRowIndex, setRedemptionHistoryRowIndex] = useState<number | null>(null);
  const [addRedemptionUser, setAddRedemptionUser] = useState<TmgtRechargeUser | null>(null);
  const [featureModalOpen, setFeatureModalOpen] = useState(false);
  const [featureModalMode, setFeatureModalMode] = useState<'add' | 'edit'>('add');
  const [featureEditTarget, setFeatureEditTarget] = useState<TmgtFeatureMilestone | undefined>(undefined);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [toast, setToast] = useState<TmgtToastData | null>(null);

  const activeMeta = getSheetTabMeta(activeSheetTab);
  const activeSheetKey: TmgtSheetKey = activeMeta.sheetKey;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((prev) => (prev?.id === toast.id ? null : prev));
    }, TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showSuccessToast = useCallback(
    (variant: TmgtToastData['variant'], title: string, detail?: string) => {
      setToast({ id: Date.now(), title, detail, variant });
    },
    []
  );

  const openSetupGuide = useCallback(() => setSetupOpen(true), []);

  const fetchSheets = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      let lastErrMsg = 'Không thể tải dữ liệu từ Google Sheets';
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch(`/api/admin/tmgt-sheets?_t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const json: TmgtSheetsPayload = await res.json();
            setData(json);
            setError(null);
            return;
          }
          const errJson = await res.json().catch(() => ({}));
          lastErrMsg = errJson?.details
            ? `${errJson.error || lastErrMsg} (${errJson.details})`
            : errJson?.error || lastErrMsg;
        } catch (innerErr) {
          lastErrMsg = innerErr instanceof Error ? innerErr.message : lastErrMsg;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
        }
      }
      throw new Error(lastErrMsg);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối Google Sheets');
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, []);

  const refetchSheets = useCallback(() => fetchSheets(true), [fetchSheets]);

  const applyFreshData = useCallback(
    async (fresh?: TmgtSheetsPayload) => {
      if (fresh) {
        setData(fresh);
        setError(null);
      } else {
        await fetchSheets(true);
      }
    },
    [fetchSheets]
  );

  const mutations = useTmgtSheetMutations({
    setData,
    setError,
    applyFreshData,
    refetch: refetchSheets,
    setMutationError,
    openSetupGuide,
    showSuccessToast,
    activeSheetLabel: activeMeta.label,
  });

  useEffect(() => {
    if (initialData) {
      setData((prev) => prev || initialData);
      setLoading(false);
    }
  }, [initialData]);

  useEffect(() => {
    if (data) onDataUpdated?.(data);
  }, [data, onDataUpdated]);

  useEffect(() => {
    fetchSheets();
  }, [fetchSheets]);

  useEffect(() => {
    if (pendingSearchRef.current !== null) {
      setSearch(pendingSearchRef.current);
      pendingSearchRef.current = null;
    } else {
      setSearch('');
    }
    setItemPage(1);
    setServerPage(1);
    setRechargePage(1);
    setAccountPage(1);
  }, [activeSheetTab]);

  const handleOpenAccUser = useCallback(
    (userName: string) => {
      pendingSearchRef.current = userName;
      onSelectSheetTab('sheet_accounts');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [onSelectSheetTab]
  );

  useEffect(() => setItemPage(1), [search, selectedCategory, itemSort]);
  useEffect(() => setServerPage(1), [search, serverStage, serverSort]);
  useEffect(() => setRechargePage(1), [search, rechargeSort]);
  useEffect(() => setAccountPage(1), [search, accountFilter, accountSort, accountStatusFilter]);

  /**
   * Quick status change from the Acc User table. The UI updates instantly and the sheet write (column K only,
   * other cells are null = untouched) is queued, so many users can be changed back-to-back without waiting.
   */
  const handleChangeAccountStatus = useCallback(
    (acc: TmgtAccountUser, status: string) => {
      if (status === acc.status) return;
      const key = `${acc.rowIndex}-${acc.account}`;
      const previous = acc.status;
      const setRowStatus = (value: string) =>
        setData((prev) =>
          prev
            ? { ...prev, accounts: prev.accounts.map((a) => (a.rowIndex === acc.rowIndex ? { ...a, status: value } : a)) }
            : prev
        );
      const markSaving = (on: boolean) =>
        setStatusSavingKeys((prev) => {
          const next = new Set(prev);
          if (on) next.add(key);
          else next.delete(key);
          return next;
        });

      setMutationError(null);
      setRowStatus(status);
      markSaving(true);

      statusQueueRef.current = statusQueueRef.current.then(async () => {
        try {
          const res = await fetch('/api/admin/tmgt-sheets', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'update',
              sheet: 'accounts',
              lean: true,
              rowIndex: acc.rowIndex,
              match: rowMatchFor.accounts(acc),
              values: [...Array(10).fill(null), status],
            }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setRowStatus(previous);
            if (json?.code === 'READONLY_NO_CREDENTIALS') setSetupOpen(true);
            if (json?.code === ROW_MISMATCH_CODE) void fetchSheets(true);
            setMutationError(json?.error || 'Không thể cập nhật trạng thái lên Google Sheet.');
            return;
          }
          showSuccessToast('edit', 'Đã cập nhật trạng thái', `${acc.character || acc.account}: ${status}`);
        } catch (err: unknown) {
          setRowStatus(previous);
          setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi cập nhật trạng thái');
        } finally {
          markSaving(false);
        }
      });
    },
    [fetchSheets, showSuccessToast]
  );

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    try {
      await copyTextToClipboard(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {}
  };

  // ---- Derived lists -------------------------------------------------------
  const filteredItems = useMemo(
    () => filterItems(data?.items || [], { search, category: selectedCategory, sort: itemSort }),
    [data?.items, selectedCategory, search, itemSort]
  );
  const serverStats = useMemo(() => computeServerStats(data?.servers || []), [data?.servers]);
  const filteredServers = useMemo(
    () => filterServers(data?.servers || [], { search, stage: serverStage, sort: serverSort }),
    [data?.servers, serverStage, serverSort, search]
  );
  const filteredRecharges = useMemo(
    () => filterRecharges(data?.recharges || [], { search, sort: rechargeSort }),
    [data?.recharges, search, rechargeSort]
  );
  const accountStats = useMemo(() => computeAccountStats(data?.accounts || []), [data?.accounts]);
  const filteredAccounts = useMemo(
    () =>
      filterAccounts(data?.accounts || [], {
        search,
        filter: accountFilter,
        sort: accountSort,
        status: accountStatusFilter,
      }),
    [data?.accounts, accountFilter, accountSort, accountStatusFilter, search]
  );

  const itemsPage = useMemo(() => paginateList(filteredItems, itemPage, TMGT_PAGE_SIZE), [filteredItems, itemPage]);
  const serversPage = useMemo(
    () => paginateList(filteredServers, serverPage, TMGT_PAGE_SIZE),
    [filteredServers, serverPage]
  );
  const rechargesPage = useMemo(
    () => paginateList(filteredRecharges, rechargePage, TMGT_PAGE_SIZE),
    [filteredRecharges, rechargePage]
  );
  const accountsPage = useMemo(
    () => paginateList(filteredAccounts, accountPage, TMGT_PAGE_SIZE),
    [filteredAccounts, accountPage]
  );

  const vipUserNames = useMemo(() => buildVipUserNames(data?.recharges || []), [data?.recharges]);
  const featuresByDay = useMemo(() => groupFeaturesByDay(data?.features || []), [data?.features]);
  const featureCategories = useMemo(
    () => Array.from(new Set((data?.features || []).map((f) => f.category).filter(Boolean))),
    [data?.features]
  );

  const redemptionHistoryUser = useMemo(() => {
    if (redemptionHistoryRowIndex === null || !data?.recharges) return null;
    return data.recharges.find((u) => u.rowIndex === redemptionHistoryRowIndex) || null;
  }, [data?.recharges, redemptionHistoryRowIndex]);

  // ---- Actions -------------------------------------------------------------
  const handleExportCurrentCsv = () => {
    if (!data) return;
    downloadCsvTable(
      buildTmgtSheetCsvTable(activeSheetTab, data, {
        items: filteredItems,
        servers: filteredServers,
        recharges: filteredRecharges,
        accounts: filteredAccounts,
      })
    );
  };

  const openFeatureModal = (mode: 'add' | 'edit', feature?: TmgtFeatureMilestone) => {
    setMutationError(null);
    setFeatureModalMode(mode);
    setFeatureEditTarget(feature);
    setFeatureModalOpen(true);
  };

  const openAddModal = () => {
    if (activeSheetKey === 'features') {
      openFeatureModal('add');
      return;
    }
    setMutationError(null);
    setCrudMode('add');
    setCrudTarget({ sheet: activeSheetKey } as CrudTargetRecord);
    setCrudOpen(true);
  };

  const openEditModal = (target: EditTarget) => {
    setMutationError(null);
    setCrudMode('edit');
    setCrudTarget(target);
    setCrudOpen(true);
  };

  // ---- Render props for the tab components --------------------------------
  const renderRedemptionActions = (u: TmgtRechargeUser, centered = false) => (
    <TmgtRedemptionActions
      user={u}
      centered={centered}
      onViewHistory={() => setRedemptionHistoryRowIndex(u.rowIndex)}
      onAddRedemption={() => setAddRedemptionUser(u)}
    />
  );

  const renderCrudButtons = (
    sheet: TmgtSheetKey,
    rowIndex: number,
    label: string,
    onEdit: () => void,
    compact = false,
    characterId?: string
  ) => (
    <TmgtCrudButtons
      compact={compact}
      deleting={mutations.deletingKey === `${sheet}-${rowIndex}`}
      onEdit={onEdit}
      onDelete={() =>
        mutations.requestDelete({
          sheet,
          rowIndex,
          label,
          characterId,
          match: rowMatchFromPayload(data, sheet, rowIndex),
        })
      }
    />
  );

  const renderCopyBtn = (value: string, idKey: string, label?: string) => (
    <TmgtCopyButton
      value={value}
      label={label}
      copied={copiedKey === idKey}
      onCopy={() => handleCopy(value, idKey)}
    />
  );

  const { deleteTarget } = mutations;
  const isUserSheetDelete = deleteTarget?.sheet === 'recharges' || deleteTarget?.sheet === 'accounts';

  return (
    <div className="space-y-4">
      <TmgtConsoleHeader
        activeMeta={activeMeta}
        data={data}
        refreshing={refreshing}
        onAdd={openAddModal}
        onOpenSetupGuide={openSetupGuide}
        onRefresh={refetchSheets}
        onExportCsv={handleExportCurrentCsv}
        onBackToDashboard={onBackToDashboard}
      />

      <TmgtSheetTabsBar
        activeSheetTab={activeSheetTab}
        onSelectSheetTab={onSelectSheetTab}
        summary={data?.summary}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={activeMeta.searchPlaceholder}
      />

      {error && <TmgtLoadErrorBanner message={error} />}

      {mutationError && (
        <TmgtMutationErrorBanner
          message={mutationError}
          showSetupGuide={Boolean(data && !data.canWrite)}
          onOpenSetupGuide={openSetupGuide}
          onDismiss={() => setMutationError(null)}
        />
      )}

      {loading && !data ? (
        <div className="hud-panel hud-corners rounded-xl py-16 text-center text-xs sm:text-sm font-mono text-cyan-200">
          ĐANG ĐỒNG BỘ DỮ LIỆU TỪ GOOGLE SHEETS...
        </div>
      ) : data ? (
        <>
          {activeSheetTab === 'sheet_items' && (
            <TmgtItemsTab
              allItems={data.items}
              categories={data.categories}
              filteredCount={filteredItems.length}
              pagedItems={itemsPage.paged}
              page={itemsPage.currentPage}
              totalPages={itemsPage.totalPages}
              onPageChange={setItemPage}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              itemSort={itemSort}
              onChangeSort={setItemSort}
              itemViewMode={itemViewMode}
              onChangeViewMode={setItemViewMode}
              onEditItem={(it) => openEditModal({ sheet: 'items', data: it })}
              renderHudKpiCard={renderHudKpiCard}
              renderCopyBtn={renderCopyBtn}
              renderCrudButtons={renderCrudButtons}
            />
          )}

          {activeSheetTab === 'sheet_servers' && (
            <TmgtServersTab
              totalServers={data.summary.totalServers}
              newestServer={data.summary.newestServer}
              serverStats={serverStats}
              filteredServers={serversPage.paged}
              totalFilteredServers={filteredServers.length}
              page={serversPage.currentPage}
              totalPages={serversPage.totalPages}
              onPageChange={setServerPage}
              vipUserNames={vipUserNames}
              serverStage={serverStage}
              onChangeStage={setServerStage}
              serverSort={serverSort}
              onToggleSort={() => setServerSort((s) => (s === 'newest' ? 'oldest' : 'newest'))}
              copiedKey={copiedKey}
              onCopyText={handleCopy}
              renderHudKpiCard={renderHudKpiCard}
              renderCopyBtn={renderCopyBtn}
              renderCrudButtons={renderCrudButtons}
              onEditServer={(sv) => openEditModal({ sheet: 'servers', data: sv })}
              featuresByDay={featuresByDay}
              onOpenFeaturesTab={() => onSelectSheetTab('sheet_features')}
            />
          )}

          {activeSheetTab === 'sheet_features' && (
            <TmgtFeaturesTab
              features={data.features || []}
              servers={data.servers}
              recharges={data.recharges}
              accounts={data.accounts}
              supportLogs={data.supportLogs || []}
              search={search}
              copiedKey={copiedKey}
              onCopyText={handleCopy}
              onAddFeature={() => openFeatureModal('add')}
              onEditFeature={(f) => openFeatureModal('edit', f)}
              onDeleteFeature={(f) =>
                mutations.requestDelete({
                  sheet: 'features',
                  rowIndex: f.rowIndex,
                  label: `Ngày ${f.day} - ${f.name}`,
                  match: rowMatchFor.features(f),
                })
              }
              onSaveSupportLog={mutations.saveSupportLog}
              onDeleteSupportLog={mutations.deleteSupportLog}
              onOpenAccount={handleOpenAccUser}
              renderHudKpiCard={renderHudKpiCard}
            />
          )}

          {activeSheetTab === 'sheet_recharges' && (
            <TmgtRechargesTab
              totalRechargeUsers={data.summary.totalRechargeUsers}
              filteredCount={filteredRecharges.length}
              pagedRecharges={rechargesPage.paged}
              page={rechargesPage.currentPage}
              totalPages={rechargesPage.totalPages}
              onPageChange={setRechargePage}
              rechargeSort={rechargeSort}
              onChangeSort={setRechargeSort}
              onEditRecharge={(u) => openEditModal({ sheet: 'recharges', data: u })}
              renderRedemptionActions={renderRedemptionActions}
              renderCopyBtn={renderCopyBtn}
              renderCrudButtons={renderCrudButtons}
            />
          )}

          {activeSheetTab === 'sheet_accounts' && (
            <TmgtAccountsTab
              totalAccounts={data.accounts.length}
              accountStats={accountStats}
              filteredCount={filteredAccounts.length}
              pagedAccounts={accountsPage.paged}
              page={accountsPage.currentPage}
              totalPages={accountsPage.totalPages}
              onPageChange={setAccountPage}
              accountFilter={accountFilter}
              onChangeFilter={setAccountFilter}
              accountSort={accountSort}
              onChangeSort={setAccountSort}
              allAccounts={data.accounts}
              statusFilter={accountStatusFilter}
              onChangeStatusFilter={setAccountStatusFilter}
              onChangeStatus={handleChangeAccountStatus}
              statusSavingKeys={statusSavingKeys}
              showPasswords={showPasswords}
              onTogglePasswords={() => setShowPasswords((prev) => !prev)}
              cleaningSheet={mutations.cleaningSheet}
              onCleanupEmptyRows={() => mutations.cleanupEmptyRows('accounts')}
              onEditAccount={(a) => openEditModal({ sheet: 'accounts', data: a })}
              renderHudKpiCard={renderHudKpiCard}
              renderCopyBtn={renderCopyBtn}
              renderCrudButtons={renderCrudButtons}
            />
          )}
        </>
      ) : null}

      <TmgtCrudModal
        open={crudOpen}
        mode={crudMode}
        target={crudTarget}
        categories={data?.categories || []}
        redemptionHeaders={data?.rechargeRedemptionHeaders || []}
        existingCharacterIds={(data?.accounts || []).map((a) => a.characterId).filter(Boolean)}
        serverSuggestedUsers={Array.from(
          new Set([
            ...(data?.recharges || []).map((r) => r.character).filter(Boolean),
            ...(data?.accounts || []).map((a) => a.character).filter(Boolean),
          ])
        )}
        canWrite={data?.canWrite ?? false}
        onClose={() => setCrudOpen(false)}
        onSuccess={async (freshData, savedLabel, extra) => {
          await applyFreshData(freshData);
          const targetDesc = savedLabel ? `"${savedLabel}"` : 'bản ghi';
          if (crudMode === 'add') {
            const parts: string[] = [];
            if (extra?.syncedAccUser) parts.push('Acc User');
            if (extra?.syncedServer) parts.push(`Server ${extra.syncedServer}`);
            const syncMsg = parts.length ? ` (đã đồng bộ sang ${parts.join(' & ')})` : '';
            showSuccessToast('add', 'Thêm mới thành công', `Đã thêm ${targetDesc} vào ${activeMeta.label}${syncMsg}.`);
          } else {
            showSuccessToast('edit', 'Cập nhật thành công', `Đã lưu thay đổi cho ${targetDesc} trong ${activeMeta.label}.`);
          }
        }}
        onOpenSetupGuide={openSetupGuide}
        onRowMismatch={refetchSheets}
      />

      <TmgtFeatureModal
        open={featureModalOpen}
        mode={featureModalMode}
        feature={featureEditTarget}
        categories={featureCategories}
        canWrite={data?.canWrite ?? false}
        onClose={() => setFeatureModalOpen(false)}
        onSuccess={async (freshData, savedLabel) => {
          await applyFreshData(freshData);
          const desc = savedLabel ? `"${savedLabel}"` : 'mốc tính năng';
          const isAdd = featureModalMode === 'add';
          showSuccessToast(
            isAdd ? 'add' : 'edit',
            isAdd ? 'Đã thêm mốc tính năng' : 'Đã cập nhật mốc tính năng',
            `Đã lưu ${desc} vào Google Sheet.`
          );
        }}
        onOpenSetupGuide={openSetupGuide}
        onRowMismatch={refetchSheets}
      />

      <TmgtSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />

      <TmgtDeleteConfirmModal
        open={Boolean(deleteTarget)}
        sheetKey={deleteTarget?.sheet}
        sheetLabel={activeMeta.label}
        recordLabel={deleteTarget?.label || ''}
        rowIndex={deleteTarget?.rowIndex}
        characterId={deleteTarget?.characterId}
        matchedAccPreview={
          deleteTarget?.sheet === 'recharges'
            ? findMatchedAccPreview(data?.accounts || [], deleteTarget.characterId)
            : null
        }
        matchedServerNames={
          deleteTarget && isUserSheetDelete ? findServersContainingUser(data?.servers || [], deleteTarget.label) : []
        }
        deleting={Boolean(deleteTarget && mutations.deletingKey === `${deleteTarget.sheet}-${deleteTarget.rowIndex}`)}
        onCancel={mutations.cancelDelete}
        onConfirm={mutations.confirmDelete}
      />

      <TmgtRedemptionDetailModal
        user={redemptionHistoryUser}
        canWrite={data?.canWrite ?? false}
        onClose={() => setRedemptionHistoryRowIndex(null)}
        onEdit={(u) => openEditModal({ sheet: 'recharges', data: u })}
        onAddRedemption={(u) => setAddRedemptionUser(u)}
        onMutated={async (freshData, title, detail, variant) => {
          await applyFreshData(freshData);
          showSuccessToast(variant, title, detail);
        }}
        onOpenSetupGuide={openSetupGuide}
        onRowMismatch={refetchSheets}
      />

      <TmgtAddRedemptionModal
        user={addRedemptionUser}
        redemptionHeaders={data?.rechargeRedemptionHeaders || []}
        canWrite={data?.canWrite ?? false}
        onClose={() => setAddRedemptionUser(null)}
        onSuccess={async (freshData, slotLabel, pointsValue) => {
          const targetName = addRedemptionUser?.character || addRedemptionUser?.account || 'User';
          await applyFreshData(freshData);
          showSuccessToast(
            'add',
            'Thêm lịch sử đổi điểm thành công',
            `Đã thêm ${slotLabel} (${pointsValue} điểm) cho "${targetName}".`
          );
        }}
        onOpenSetupGuide={openSetupGuide}
        onRowMismatch={refetchSheets}
      />

      <TmgtToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
