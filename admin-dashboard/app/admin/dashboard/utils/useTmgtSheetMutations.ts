import { useCallback, useState } from 'react';
import type { TmgtSheetKey, TmgtSheetsPayload, TmgtSupportLog } from '@/lib/tmgtSheets';
import type { TmgtToastData } from '../components/TmgtToast';
import { ROW_MISMATCH_CODE, rowMatchFor, type TmgtRowMatch } from '@/lib/tmgtRowMatch';

const TMGT_SHEETS_API = '/api/admin/tmgt-sheets';

type ToastVariant = TmgtToastData['variant'];

interface TmgtMutationResponse {
  error?: string;
  code?: string;
  data?: TmgtSheetsPayload;
  deletedRows?: number;
  removedFromServers?: string[];
  supportLogs?: TmgtSupportLog[];
  supportLogsGid?: string;
}

async function callTmgtSheetsApi(
  method: 'POST' | 'PATCH' | 'DELETE',
  body: Record<string, unknown>
): Promise<{ ok: boolean; json: TmgtMutationResponse }> {
  const res = await fetch(TMGT_SHEETS_API, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as TmgtMutationResponse;
  return { ok: res.ok, json };
}

const isReadonlyError = (json: TmgtMutationResponse) => json?.code === 'READONLY_NO_CREDENTIALS';
const isRowMismatch = (json: TmgtMutationResponse) => json?.code === ROW_MISMATCH_CODE;

export interface TmgtDeleteTarget {
  sheet: TmgtSheetKey;
  rowIndex: number;
  label: string;
  characterId?: string;
  /** Identity of the row, checked server-side so a shifted row is never deleted. */
  match?: TmgtRowMatch;
}

interface UseTmgtSheetMutationsParams {
  setData: React.Dispatch<React.SetStateAction<TmgtSheetsPayload | null>>;
  setError: (error: string | null) => void;
  /** Applies a fresh payload from a mutation response, or re-fetches when the server sent none. */
  applyFreshData: (fresh?: TmgtSheetsPayload) => Promise<void>;
  refetch: () => Promise<void>;
  setMutationError: (error: string | null) => void;
  openSetupGuide: () => void;
  showSuccessToast: (variant: ToastVariant, title: string, detail?: string) => void;
  activeSheetLabel: string;
}

/**
 * Row delete, empty-row cleanup and HỖ TRỢ TÍNH NĂNG log writes for the TMGT console.
 * Add/edit forms post on their own (TmgtCrudModal, TmgtFeatureModal, redemption modals).
 */
export function useTmgtSheetMutations({
  setData,
  setError,
  applyFreshData,
  refetch,
  setMutationError,
  openSetupGuide,
  showSuccessToast,
  activeSheetLabel,
}: UseTmgtSheetMutationsParams) {
  const [deleteTarget, setDeleteTarget] = useState<TmgtDeleteTarget | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [cleaningSheet, setCleaningSheet] = useState(false);

  const requestDelete = useCallback(
    (target: TmgtDeleteTarget) => {
      setMutationError(null);
      setDeleteTarget(target);
    },
    [setMutationError]
  );

  const cancelDelete = useCallback(() => setDeleteTarget(null), []);

  const confirmDelete = async ({
    syncDeleteAccUser,
    syncDeleteServerUser,
  }: {
    syncDeleteAccUser: boolean;
    syncDeleteServerUser: boolean;
  }) => {
    if (!deleteTarget) return;
    const { sheet, rowIndex, label, characterId, match } = deleteTarget;
    setDeletingKey(`${sheet}-${rowIndex}`);
    setMutationError(null);
    try {
      const secondaryDelete =
        syncDeleteAccUser && sheet === 'recharges' && characterId?.trim()
          ? { sheet: 'accounts' as TmgtSheetKey, matchColIndex: 2, matchValue: characterId.trim() }
          : undefined;
      const serverUserDelete =
        syncDeleteServerUser && (sheet === 'recharges' || sheet === 'accounts') && label.trim()
          ? { userName: label.trim() }
          : undefined;

      const { ok, json } = await callTmgtSheetsApi('DELETE', {
        action: 'delete',
        sheet,
        rowIndex,
        match,
        secondaryDelete,
        serverUserDelete,
      });
      if (!ok) {
        setDeleteTarget(null);
        if (isReadonlyError(json)) openSetupGuide();
        if (isRowMismatch(json)) void refetch();
        setMutationError(json?.error || 'Không thể xóa dòng trên Google Sheet.');
        return;
      }
      await applyFreshData(json?.data);
      setDeleteTarget(null);

      const syncParts: string[] = [];
      if (secondaryDelete) syncParts.push('Acc User');
      if (Array.isArray(json?.removedFromServers) && json.removedFromServers.length > 0) {
        syncParts.push(`Server ${json.removedFromServers.join(', ')}`);
      }
      const syncMsg = syncParts.length ? ` (đã gỡ khỏi ${syncParts.join(' & ')})` : '';
      showSuccessToast('delete', 'Đã xóa khỏi Google Sheet', `Đã xóa "${label}" khỏi ${activeSheetLabel}${syncMsg}.`);
    } catch (err: unknown) {
      setDeleteTarget(null);
      setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi xóa dòng');
    } finally {
      setDeletingKey(null);
    }
  };

  const cleanupEmptyRows = async (sheet: TmgtSheetKey) => {
    setCleaningSheet(true);
    setMutationError(null);
    try {
      const { ok, json } = await callTmgtSheetsApi('POST', { action: 'cleanup', sheet });
      if (!ok) {
        if (isReadonlyError(json)) openSetupGuide();
        setMutationError(json?.error || 'Không thể dọn dòng trống thừa.');
        return;
      }
      await applyFreshData(json.data);
      const deletedCount = json.deletedRows || 0;
      showSuccessToast(
        'edit',
        'Đã tối ưu Google Sheet',
        deletedCount > 0
          ? `Đã dọn ${deletedCount.toLocaleString()} dòng trống thừa trong ${activeSheetLabel}.`
          : `Sheet ${activeSheetLabel} đã gọn sẵn (không có dòng trống thừa).`
      );
    } catch (err: unknown) {
      setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi dọn sheet');
    } finally {
      setCleaningSheet(false);
    }
  };

  /** Support-log writes return only that tab's rows; merge them instead of replacing the whole payload. */
  const applySupportLogsResponse = useCallback(
    async (json: TmgtMutationResponse): Promise<TmgtSupportLog[]> => {
      if (Array.isArray(json?.supportLogs)) {
        const nextLogs = json.supportLogs;
        setData((prev) =>
          prev
            ? {
                ...prev,
                supportLogs: nextLogs,
                ...(json.supportLogsGid ? { supportLogsGid: json.supportLogsGid } : {}),
              }
            : prev
        );
        setError(null);
        return nextLogs;
      }
      if (json?.data) {
        setData(json.data);
        setError(null);
        return json.data.supportLogs || [];
      }
      await refetch();
      return [];
    },
    [refetch, setData, setError]
  );

  const saveSupportLog = useCallback(
    async ({
      existingLog,
      values,
      label,
      silent = false,
    }: {
      existingLog?: TmgtSupportLog;
      values: (string | number)[];
      label: string;
      silent?: boolean;
    }): Promise<TmgtSupportLog[] | null> => {
      setMutationError(null);
      const isUpdate = Boolean(existingLog && existingLog.rowIndex >= 2);
      try {
        const { ok, json } = await callTmgtSheetsApi(isUpdate ? 'PATCH' : 'POST', {
          action: isUpdate ? 'update' : 'add',
          sheet: 'supportLogs',
          rowIndex: isUpdate ? existingLog!.rowIndex : undefined,
          match: isUpdate ? rowMatchFor.supportLogs(existingLog!) : undefined,
          values: values.map((v) => String(v)),
        });
        if (!ok) {
          if (isReadonlyError(json)) openSetupGuide();
          if (isRowMismatch(json)) void refetch();
          setMutationError(json?.error || 'Không thể lưu trạng thái hỗ trợ lên Google Sheet.');
          return null;
        }
        const nextLogs = await applySupportLogsResponse(json);
        if (!silent) {
          showSuccessToast(
            isUpdate ? 'edit' : 'add',
            isUpdate ? 'Đã cập nhật ghi chú hỗ trợ' : 'Đã đánh dấu hỗ trợ lên Sheet',
            `${label} đã được ghi vào tab HỖ TRỢ TÍNH NĂNG.`
          );
        }
        return nextLogs;
      } catch (err: unknown) {
        setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi lưu hỗ trợ');
        return null;
      }
    },
    [applySupportLogsResponse, openSetupGuide, refetch, setMutationError, showSuccessToast]
  );

  const deleteSupportLog = useCallback(
    async (log: TmgtSupportLog, silent = false): Promise<TmgtSupportLog[] | null> => {
      setMutationError(null);
      try {
        const { ok, json } = await callTmgtSheetsApi('DELETE', {
          action: 'delete',
          sheet: 'supportLogs',
          rowIndex: log.rowIndex,
          match: rowMatchFor.supportLogs(log),
        });
        if (!ok) {
          if (isReadonlyError(json)) openSetupGuide();
          if (isRowMismatch(json)) void refetch();
          setMutationError(json?.error || 'Không thể bỏ đánh dấu hỗ trợ trên Google Sheet.');
          return null;
        }
        const nextLogs = await applySupportLogsResponse(json);
        if (!silent) {
          showSuccessToast(
            'delete',
            'Đã bỏ đánh dấu hỗ trợ',
            `Đã gỡ log hỗ trợ của ${log.character} (${log.serverName}) khỏi Sheet.`
          );
        }
        return nextLogs;
      } catch (err: unknown) {
        setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi gỡ hỗ trợ');
        return null;
      }
    },
    [applySupportLogsResponse, openSetupGuide, refetch, setMutationError, showSuccessToast]
  );

  return {
    deleteTarget,
    deletingKey,
    cleaningSheet,
    requestDelete,
    cancelDelete,
    confirmDelete,
    cleanupEmptyRows,
    saveSupportLog,
    deleteSupportLog,
  };
}
