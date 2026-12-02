import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TmgtSupportLog } from '@/lib/tmgtSheets';
import {
  buildSupportCheckKey,
  buildSupportLogMap,
  formatSupportTimestamp,
  type EnrichedServerUser,
} from './featureSchedule';

export type SaveSupportLogFn = (opts: {
  existingLog?: TmgtSupportLog;
  values: (string | number)[];
  label: string;
  silent?: boolean;
}) => Promise<TmgtSupportLog[] | null>;

export type DeleteSupportLogFn = (
  log: TmgtSupportLog,
  silent?: boolean
) => Promise<TmgtSupportLog[] | null>;

interface UseOptimisticSupportParams {
  supportLogs: TmgtSupportLog[];
  todayKey: string;
  onSaveSupportLog: SaveSupportLogFn;
  onDeleteSupportLog: DeleteSupportLogFn;
}

export function useOptimisticSupport({
  supportLogs,
  todayKey,
  onSaveSupportLog,
  onDeleteSupportLog,
}: UseOptimisticSupportParams) {
  const [overrides, setOverrides] = useState<Record<string, TmgtSupportLog | null>>({});
  const [pendingCounts, setPendingCounts] = useState<Record<string, number>>({});

  const syncedLogsRef = useRef<TmgtSupportLog[]>(supportLogs);
  const opSeqRef = useRef<Record<string, number>>({});
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    syncedLogsRef.current = supportLogs;
  }, [supportLogs]);

  const effectiveLogMap = useMemo(() => {
    const base = buildSupportLogMap(supportLogs);
    for (const [k, val] of Object.entries(overrides)) {
      if (val === null) delete base[k];
      else if (val !== undefined) base[k] = val;
    }
    return base;
  }, [supportLogs, overrides]);

  const enqueueSync = useCallback(
    (
      key: string,
      optimisticValue: TmgtSupportLog | null,
      task: (latestMap: Record<string, TmgtSupportLog>) => Promise<TmgtSupportLog[] | null>
    ) => {
      const nextSeq = (opSeqRef.current[key] || 0) + 1;
      opSeqRef.current[key] = nextSeq;

      setOverrides((prev) => ({ ...prev, [key]: optimisticValue }));
      setPendingCounts((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));

      queueRef.current = queueRef.current
        .then(async () => {
          const latestMap = buildSupportLogMap(syncedLogsRef.current);
          const fresh = await task(latestMap);
          if (fresh) {
            syncedLogsRef.current = fresh;
          }
          // Only drop override if this is still the latest local action for key, or if sync failed
          if (opSeqRef.current[key] === nextSeq || !fresh) {
            setOverrides((prev) => {
              if (!(key in prev)) return prev;
              const copy = { ...prev };
              delete copy[key];
              return copy;
            });
          }
        })
        .catch(() => {
          setOverrides((prev) => {
            const copy = { ...prev };
            delete copy[key];
            return copy;
          });
        })
        .finally(() => {
          setPendingCounts((prev) => {
            const count = (prev[key] || 1) - 1;
            const copy = { ...prev };
            if (count <= 0) delete copy[key];
            else copy[key] = count;
            return copy;
          });
        });
    },
    []
  );

  const toggleSupport = useCallback(
    (serverName: string, user: EnrichedServerUser, dayNumber: number) => {
      const key = buildSupportCheckKey(todayKey, serverName, user.name, dayNumber);
      const current = effectiveLogMap[key];
      const nextVal: TmgtSupportLog | null = current
        ? null
        : {
            rowIndex: -1,
            dateKey: todayKey,
            serverName,
            day: dayNumber,
            character: user.name,
            account: user.account,
            note: '',
            updatedAt: formatSupportTimestamp(),
          };

      enqueueSync(key, nextVal, async (latestMap) => {
        const existing = latestMap[key];
        if (nextVal === null) {
          return existing ? onDeleteSupportLog(existing, true) : syncedLogsRef.current;
        }
        if (existing) return syncedLogsRef.current;
        return onSaveSupportLog({
          values: [
            todayKey,
            serverName,
            dayNumber,
            user.name,
            user.account,
            '',
            formatSupportTimestamp(),
          ],
          label: `${user.name} (${serverName} · Ngày ${dayNumber})`,
          silent: true,
        });
      });
    },
    [effectiveLogMap, enqueueSync, onDeleteSupportLog, onSaveSupportLog, todayKey]
  );

  const saveSupportNote = useCallback(
    (serverName: string, user: EnrichedServerUser, dayNumber: number, noteText: string) => {
      const key = buildSupportCheckKey(todayKey, serverName, user.name, dayNumber);
      const updatedAt = formatSupportTimestamp();
      const current = effectiveLogMap[key];
      const optimisticLog: TmgtSupportLog = {
        rowIndex: current?.rowIndex ?? -1,
        dateKey: todayKey,
        serverName,
        day: dayNumber,
        character: user.name,
        account: user.account,
        note: noteText,
        updatedAt,
      };

      enqueueSync(key, optimisticLog, async (latestMap) =>
        onSaveSupportLog({
          existingLog: latestMap[key],
          values: [todayKey, serverName, dayNumber, user.name, user.account, noteText, updatedAt],
          label: `${user.name} (${serverName} · Ngày ${dayNumber})`,
          silent: false,
        })
      );
    },
    [effectiveLogMap, enqueueSync, onSaveSupportLog, todayKey]
  );

  return {
    effectiveLogMap,
    pendingCounts,
    toggleSupport,
    saveSupportNote,
  };
}
