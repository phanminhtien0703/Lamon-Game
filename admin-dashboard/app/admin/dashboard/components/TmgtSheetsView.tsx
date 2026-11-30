'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Package,
  Server,
  Coins,
  Users,
  Search,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Smartphone,
  Clock,
  Copy,
  Check,
  LayoutGrid,
  List,
  ArrowUpDown,
  FileSpreadsheet,
  Terminal,
  ShieldAlert,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  KeyRound,
  CheckCircle2,
  X,
  StickyNote,
} from 'lucide-react';
import type {
  TmgtSheetsPayload,
  TmgtSheetKey,
  TmgtExchangeItem,
  TmgtServerItem,
  TmgtRechargeUser,
  TmgtAccountUser,
} from '@/lib/tmgtSheets';
import {
  TmgtCrudModal,
  TmgtSetupModal,
  TmgtDeleteConfirmModal,
  TmgtRedemptionDetailModal,
  TmgtAddRedemptionModal,
  type CrudTargetRecord,
} from './TmgtSheetModals';

export type TmgtSheetTabKey = 'sheet_items' | 'sheet_servers' | 'sheet_recharges' | 'sheet_accounts';

interface TmgtSheetsViewProps {
  activeSheetTab: TmgtSheetTabKey;
  onSelectSheetTab: (tab: TmgtSheetTabKey) => void;
  onBackToDashboard: () => void;
}

const SHEET_TABS: {
  key: TmgtSheetTabKey;
  label: string;
  shortLabel: string;
  code: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'sheet_items', label: 'Vật Phẩm Quy Đổi', shortLabel: 'Vật Phẩm', code: 'ITEM_DB', icon: Package },
  { key: 'sheet_servers', label: 'Ngày Mở Server', shortLabel: 'Server', code: 'CLUSTER', icon: Server },
  { key: 'sheet_recharges', label: 'Điểm Nạp User', shortLabel: 'Điểm Nạp', code: 'LEDGER', icon: Coins },
  { key: 'sheet_accounts', label: 'Acc User', shortLabel: 'Acc User', code: 'PLAYERS', icon: Users },
];

function getItemRarity(points: number): {
  label: string;
  border: string;
  badge: string;
  glow: string;
} {
  if (points >= 500) {
    return {
      label: 'MYTHIC',
      border: 'border-rose-400/50 hover:border-rose-300',
      badge: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
      glow: 'shadow-[0_0_16px_rgba(244,63,94,0.16)]',
    };
  }
  if (points >= 100) {
    return {
      label: 'EPIC',
      border: 'border-amber-400/45 hover:border-amber-300',
      badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      glow: 'shadow-[0_0_14px_rgba(251,191,36,0.14)]',
    };
  }
  if (points >= 15) {
    return {
      label: 'RARE',
      border: 'border-cyan-400/40 hover:border-cyan-300',
      badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
      glow: 'shadow-[0_0_12px_rgba(34,211,238,0.12)]',
    };
  }
  return {
    label: 'COMMON',
    border: 'border-slate-600/50 hover:border-cyan-400/40',
    badge: 'bg-slate-700/50 text-slate-200 border-slate-500/40',
    glow: '',
  };
}

function extractServerTag(charName: string): { display: string; server: string | null } {
  const m = charName.match(/\b(S\d+)\b/i);
  return {
    display: charName,
    server: m ? m[1].toUpperCase() : null,
  };
}

export default function TmgtSheetsView({
  activeSheetTab,
  onSelectSheetTab,
  onBackToDashboard,
}: TmgtSheetsViewProps) {
  const [data, setData] = useState<TmgtSheetsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: Items state
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [itemViewMode, setItemViewMode] = useState<'grid' | 'table'>('grid');
  const [itemSort, setItemSort] = useState<'default' | 'pts_desc' | 'pts_asc'>('default');
  const [itemPage, setItemPage] = useState(1);
  const itemPageSize = 16;

  // Tab 2: Servers state
  const [serverStage, setServerStage] = useState<'all' | 'launch' | 'growth' | 'mature'>('all');
  const [serverSort, setServerSort] = useState<'newest' | 'oldest'>('newest');

  // Tab 3: Recharges state
  const [rechargeSort, setRechargeSort] = useState<'default' | 'topup_desc' | 'remain_desc'>('topup_desc');

  // Tab 4: Accounts state
  const [accountFilter, setAccountFilter] = useState<'all' | 'lt10' | 'gte10' | 'gte15'>('all');
  const [accountSort, setAccountSort] = useState<'default' | 'topup_desc' | 'inactive_desc' | 'inactive_asc'>('default');
  const [showPasswords, setShowPasswords] = useState(false);

  // CRUD Modal & Write State
  const [crudOpen, setCrudOpen] = useState(false);
  const [crudMode, setCrudMode] = useState<'add' | 'edit'>('add');
  const [crudTarget, setCrudTarget] = useState<CrudTargetRecord | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    sheet: TmgtSheetKey;
    rowIndex: number;
    label: string;
    characterId?: string;
  } | null>(null);
  const [redemptionHistoryRowIndex, setRedemptionHistoryRowIndex] = useState<number | null>(null);
  const [addRedemptionUser, setAddRedemptionUser] = useState<TmgtRechargeUser | null>(null);
  const [cleaningSheet, setCleaningSheet] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    title: string;
    detail?: string;
    variant: 'add' | 'edit' | 'delete';
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((prev) => (prev?.id === toast.id ? null : prev));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showSuccessToast = useCallback(
    (variant: 'add' | 'edit' | 'delete', title: string, detail?: string) => {
      setToast({ id: Date.now(), title, detail, variant });
    },
    []
  );

  const activeSheetKey: TmgtSheetKey =
    activeSheetTab === 'sheet_items'
      ? 'items'
      : activeSheetTab === 'sheet_servers'
      ? 'servers'
      : activeSheetTab === 'sheet_recharges'
      ? 'recharges'
      : 'accounts';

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
          lastErrMsg = errJson?.details ? `${errJson.error || lastErrMsg} (${errJson.details})` : (errJson?.error || lastErrMsg);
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

  useEffect(() => {
    fetchSheets();
  }, [fetchSheets]);

  useEffect(() => {
    setSearch('');
    setItemPage(1);
  }, [activeSheetTab]);

  useEffect(() => {
    setItemPage(1);
  }, [search, selectedCategory, itemSort]);

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    try {
      if (navigator?.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {}
  };

  // Filtered & sorted items
  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    const q = search.toLowerCase().trim();
    const list = data.items.filter((it) => {
      if (selectedCategory !== 'ALL' && it.category !== selectedCategory) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (itemSort === 'pts_desc') return [...list].sort((a, b) => b.pointsNum - a.pointsNum);
    if (itemSort === 'pts_asc') return [...list].sort((a, b) => a.pointsNum - b.pointsNum);
    return list;
  }, [data?.items, selectedCategory, search, itemSort]);

  const totalItemPages = Math.max(1, Math.ceil(filteredItems.length / itemPageSize));
  const pagedItems = useMemo(() => {
    const start = (itemPage - 1) * itemPageSize;
    return filteredItems.slice(start, start + itemPageSize);
  }, [filteredItems, itemPage]);

  // Filtered & sorted servers
  const serverStats = useMemo(() => {
    const list = data?.servers || [];
    const launch = list.filter((s) => s.daysRunning <= 7).length;
    const growth = list.filter((s) => s.daysRunning > 7 && s.daysRunning <= 30).length;
    const mature = list.filter((s) => s.daysRunning > 30).length;
    const maxDays = Math.max(...list.map((s) => s.daysRunning), 1);
    return { launch, growth, mature, maxDays };
  }, [data?.servers]);

  const filteredServers = useMemo(() => {
    if (!data?.servers) return [];
    const q = search.toLowerCase().trim();
    const list = data.servers.filter((sv) => {
      if (serverStage === 'launch' && sv.daysRunning > 7) return false;
      if (serverStage === 'growth' && (sv.daysRunning <= 7 || sv.daysRunning > 30)) return false;
      if (serverStage === 'mature' && sv.daysRunning <= 30) return false;
      if (q && !sv.name.toLowerCase().includes(q) && !sv.openDate.toLowerCase().includes(q)) return false;
      return true;
    });
    return serverSort === 'oldest'
      ? [...list].sort((a, b) => b.daysRunning - a.daysRunning)
      : [...list].sort((a, b) => a.daysRunning - b.daysRunning);
  }, [data?.servers, serverStage, serverSort, search]);

  // Filtered & sorted recharges
  const filteredRecharges = useMemo(() => {
    if (!data?.recharges) return [];
    const q = search.toLowerCase().trim();
    const list = data.recharges.filter((u) => {
      if (!q) return true;
      return (
        u.character.toLowerCase().includes(q) ||
        u.account.toLowerCase().includes(q) ||
        u.characterId.toLowerCase().includes(q) ||
        u.redemptions.some((r) => (r.note || '').toLowerCase().includes(q))
      );
    });
    if (rechargeSort === 'topup_desc') return [...list].sort((a, b) => b.totalTopupNum - a.totalTopupNum);
    if (rechargeSort === 'remain_desc') return [...list].sort((a, b) => b.remainingPointsNum - a.remainingPointsNum);
    return list;
  }, [data?.recharges, search, rechargeSort]);

  // Retention stats & filtered accounts (<10d, >=10d, >=15d)
  const accountStats = useMemo(() => {
    const list = data?.accounts || [];
    const lt10 = list.filter((a) => a.daysInactiveNum !== null && a.daysInactiveNum < 10).length;
    const gte10 = list.filter((a) => a.daysInactiveNum !== null && a.daysInactiveNum >= 10).length;
    const gte15 = list.filter((a) => a.daysInactiveNum !== null && a.daysInactiveNum >= 15).length;
    const between10And14 = list.filter(
      (a) => a.daysInactiveNum !== null && a.daysInactiveNum >= 10 && a.daysInactiveNum < 15
    ).length;
    return { lt10, gte10, gte15, between10And14, total: list.length || 1 };
  }, [data?.accounts]);

  const filteredAccounts = useMemo(() => {
    if (!data?.accounts) return [];
    const q = search.toLowerCase().trim();
    const list = data.accounts.filter((a) => {
      if (accountFilter === 'lt10' && (a.daysInactiveNum === null || a.daysInactiveNum >= 10)) return false;
      if (accountFilter === 'gte10' && (a.daysInactiveNum === null || a.daysInactiveNum < 10)) return false;
      if (accountFilter === 'gte15' && (a.daysInactiveNum === null || a.daysInactiveNum < 15)) return false;
      if (q) {
        return (
          a.character.toLowerCase().includes(q) ||
          a.account.toLowerCase().includes(q) ||
          a.characterId.toLowerCase().includes(q) ||
          a.zalo.toLowerCase().includes(q)
        );
      }
      return true;
    });
    if (accountSort === 'topup_desc') return [...list].sort((a, b) => b.totalTopupNum - a.totalTopupNum);
    if (accountSort === 'inactive_desc') {
      return [...list].sort((a, b) => (b.daysInactiveNum ?? -1) - (a.daysInactiveNum ?? -1));
    }
    if (accountSort === 'inactive_asc') {
      return [...list].sort((a, b) => (a.daysInactiveNum ?? 9999) - (b.daysInactiveNum ?? 9999));
    }
    return list;
  }, [data?.accounts, accountFilter, accountSort, search]);

  // Export current filtered sheet view to CSV
  const handleExportCurrentCsv = () => {
    if (!data) return;
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let name = 'tmgt-export';

    if (activeSheetTab === 'sheet_items') {
      name = 'tmgt-vat-pham';
      headers = ['Loại', 'Tên Vật Phẩm', 'Điểm Quy Đổi', 'Link Ảnh'];
      rows = filteredItems.map((i) => [i.category, i.name, i.points, i.imageUrl]);
    } else if (activeSheetTab === 'sheet_servers') {
      name = 'tmgt-servers';
      headers = ['Tên Server', 'Ngày Mở', 'Số Ngày Hoạt Động'];
      rows = filteredServers.map((s) => [s.name, s.openDate, s.daysRunning]);
    } else if (activeSheetTab === 'sheet_recharges') {
      name = 'tmgt-diem-nap';
      const dynHeaders = data.rechargeRedemptionHeaders || [];
      headers = [
        'Nhân Vật',
        'Tài Khoản',
        'ID',
        'Tổng Nạp',
        'Tổng Điểm',
        'Còn Lại',
        ...dynHeaders,
        'Ghi Chú Quy Đổi (Notes)',
      ];
      rows = filteredRecharges.map((u) => {
        const byCol = new Map<number, { value: string; note?: string }>();
        u.redemptions.forEach((r, idx) => {
          const cIdx = typeof r.colIndex === 'number' ? r.colIndex : 6 + idx;
          byCol.set(cIdx, { value: r.value, note: r.note });
        });
        const dynCols = dynHeaders.map((_, idx) => byCol.get(6 + idx)?.value || '');
        const notesSummary = u.redemptions
          .filter((r) => Boolean(r.note))
          .map((r) => `[${r.label}] ${r.note}`)
          .join('\n---\n');
        return [
          u.character,
          u.account,
          u.characterId,
          u.totalTopup,
          u.totalPoints,
          u.remainingPoints,
          ...dynCols,
          notesSummary,
        ];
      });
    } else {
      name = 'tmgt-acc-user';
      headers = ['Nhân Vật', 'Tài Khoản', 'ID', 'Thiết Bị', 'Đăng Nhập Cuối', 'Ngày Chưa Vào', 'Tổng Nạp', 'Facebook', 'Zalo'];
      rows = filteredAccounts.map((a) => [
        a.character,
        a.account,
        a.characterId,
        a.device,
        a.lastLogin,
        a.daysInactive,
        a.totalTopup,
        a.facebook,
        a.zalo,
      ]);
    }

    const escape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const activeMeta = SHEET_TABS.find((t) => t.key === activeSheetTab) || SHEET_TABS[0];

  const openAddModal = () => {
    setMutationError(null);
    setCrudMode('add');
    setCrudTarget({ sheet: activeSheetKey } as CrudTargetRecord);
    setCrudOpen(true);
  };

  const openEditModal = (
    target:
      | { sheet: 'items'; data: TmgtExchangeItem }
      | { sheet: 'servers'; data: TmgtServerItem }
      | { sheet: 'recharges'; data: TmgtRechargeUser }
      | { sheet: 'accounts'; data: TmgtAccountUser }
  ) => {
    setMutationError(null);
    setCrudMode('edit');
    setCrudTarget(target);
    setCrudOpen(true);
  };

  const handleDelete = (sheet: TmgtSheetKey, rowIndex: number, label: string, characterId?: string) => {
    setMutationError(null);
    setDeleteTarget({ sheet, rowIndex, label, characterId });
  };

  const confirmDelete = async (syncDeleteAccUser: boolean) => {
    if (!deleteTarget) return;
    const { sheet, rowIndex, label, characterId } = deleteTarget;
    const dKey = `${sheet}-${rowIndex}`;
    setDeletingKey(dKey);
    setMutationError(null);
    try {
      const secondaryDelete =
        syncDeleteAccUser && sheet === 'recharges' && characterId?.trim()
          ? { sheet: 'accounts' as TmgtSheetKey, matchColIndex: 2, matchValue: characterId.trim() }
          : undefined;

      const res = await fetch('/api/admin/tmgt-sheets', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', sheet, rowIndex, secondaryDelete }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.code === 'READONLY_NO_CREDENTIALS') {
          setDeleteTarget(null);
          setSetupOpen(true);
        } else {
          setDeleteTarget(null);
        }
        setMutationError(json?.error || 'Không thể xóa dòng trên Google Sheet.');
        return;
      }
      if (json?.data) {
        setData(json.data);
        setError(null);
      } else {
        await fetchSheets(true);
      }
      setDeleteTarget(null);
      const syncMsg = secondaryDelete ? ' và Acc User' : '';
      showSuccessToast(
        'delete',
        'Đã xóa khỏi Google Sheet',
        `Đã xóa "${label}" khỏi ${activeMeta.label}${syncMsg}.`
      );
    } catch (err: unknown) {
      setDeleteTarget(null);
      setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi xóa dòng');
    } finally {
      setDeletingKey(null);
    }
  };

  const redemptionHistoryUser = useMemo(() => {
    if (redemptionHistoryRowIndex === null || !data?.recharges) return null;
    return data.recharges.find((u) => u.rowIndex === redemptionHistoryRowIndex) || null;
  }, [data?.recharges, redemptionHistoryRowIndex]);

  const handleCleanupEmptyRows = async (sheet: TmgtSheetKey) => {
    setCleaningSheet(true);
    setMutationError(null);
    try {
      const res = await fetch('/api/admin/tmgt-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cleanup', sheet }),
      });
      const json = (await res.json()) as {
        error?: string;
        code?: string;
        deletedRows?: number;
        data?: TmgtSheetsPayload;
      };
      if (!res.ok) {
        if (json?.code === 'READONLY_NO_CREDENTIALS') {
          setSetupOpen(true);
        }
        setMutationError(json?.error || 'Không thể dọn dòng trống thừa.');
        return;
      }
      if (json.data) {
        setData(json.data);
        setError(null);
      } else {
        await fetchSheets(true);
      }
      const deletedCount = json.deletedRows || 0;
      showSuccessToast(
        'edit',
        'Đã tối ưu Google Sheet',
        deletedCount > 0
          ? `Đã dọn ${deletedCount.toLocaleString()} dòng trống thừa trong ${activeMeta.label}.`
          : `Sheet ${activeMeta.label} đã gọn sẵn (không có dòng trống thừa).`
      );
    } catch (err: unknown) {
      setMutationError(err instanceof Error ? err.message : 'Lỗi kết nối khi dọn sheet');
    } finally {
      setCleaningSheet(false);
    }
  };

  const renderRedemptionActions = (u: TmgtRechargeUser, centered = false) => {
    const count = u.redemptions.length;
    const hasNotes = u.redemptions.some((r) => Boolean(r.note));
    return (
      <div className={`flex flex-wrap items-center gap-1.5 ${centered ? 'justify-center' : ''}`}>
        <button
          type="button"
          onClick={() => setRedemptionHistoryRowIndex(u.rowIndex)}
          title={`Xem chi tiết ${count} lần đổi điểm`}
          className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
            count > 0
              ? hasNotes
                ? 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-400/40 text-amber-200'
                : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/35 text-cyan-200'
              : 'bg-[#040c1f] hover:bg-slate-800 border-slate-600/40 text-slate-400'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Xem chi tiết</span>
          {count > 0 && (
            <span className="px-1.5 py-0.2 rounded bg-white/10 text-white text-[10px]">
              {count}
            </span>
          )}
          {hasNotes && <StickyNote className="w-3 h-3 text-amber-300" />}
        </button>

        <button
          type="button"
          onClick={() => setAddRedemptionUser(u)}
          title="Thêm lần đổi điểm mới cho user này"
          className="inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border border-dashed border-emerald-400/50 bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-300 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Đổi điểm</span>
        </button>
      </div>
    );
  };

  const renderCrudButtons = (
    sheet: TmgtSheetKey,
    rowIndex: number,
    label: string,
    onEdit: () => void,
    compact = false,
    characterId?: string
  ) => {
    const isDeleting = deletingKey === `${sheet}-${rowIndex}`;
    const btnPad = compact ? 'p-1' : 'p-1.5';
    return (
      <>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          title="Sửa dòng này"
          className={`${btnPad} rounded bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 hover:text-white transition cursor-pointer`}
        >
          <Pencil className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleDelete(sheet, rowIndex, label, characterId);
          }}
          disabled={isDeleting}
          title="Xóa dòng này"
          className={`${btnPad} rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 hover:text-white transition cursor-pointer disabled:opacity-50`}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </>
    );
  };

  const renderCopyBtn = (value: string, idKey: string, label?: string) => {
    if (!value) return null;
    const isCopied = copiedKey === idKey;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleCopy(value, idKey);
        }}
        title={`Copy ${value}`}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[11px] transition cursor-pointer ${
          isCopied
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
            : 'bg-[#040c1f] text-cyan-200 border border-cyan-500/25 hover:border-cyan-400/60 hover:text-white'
        }`}
      >
        {label && <span>{label}</span>}
        {isCopied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3 opacity-75" />}
      </button>
    );
  };

  const renderHudKpiCard = ({
    title,
    value,
    badge,
    subtext,
    accent = 'cyan',
    icon,
  }: {
    title: string;
    value: string | number;
    badge: string;
    subtext: string;
    accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
    icon?: React.ReactNode;
  }) => {
    const palette = {
      cyan: {
        title: 'text-cyan-200',
        val: 'text-white',
        badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
        line: 'from-cyan-400/70 via-sky-400/30 to-transparent',
      },
      emerald: {
        title: 'text-emerald-200',
        val: 'text-emerald-300',
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
        line: 'from-emerald-400/70 via-teal-400/30 to-transparent',
      },
      amber: {
        title: 'text-amber-200',
        val: 'text-amber-300',
        badge: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
        line: 'from-amber-400/70 via-orange-400/30 to-transparent',
      },
      rose: {
        title: 'text-rose-200',
        val: 'text-rose-300',
        badge: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
        line: 'from-rose-400/70 via-pink-400/30 to-transparent',
      },
      indigo: {
        title: 'text-indigo-200',
        val: 'text-indigo-300',
        badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35',
        line: 'from-indigo-400/70 via-blue-400/30 to-transparent',
      },
    }[accent];

    return (
      <div className="hud-panel hud-corners rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200">
        <div className="p-3 sm:p-4 text-left">
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <span className={`text-[11px] sm:text-xs font-mono font-bold uppercase tracking-wider truncate flex items-center gap-1 ${palette.title}`}>
              {icon}
              <span className="truncate">{title}</span>
            </span>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${palette.badge}`}>
              {badge}
            </span>
          </div>
          <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight tabular-nums ${palette.val}`}>
            {value}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-300 mt-1 truncate">{subtext}</div>
        </div>
        <div className={`h-0.5 w-full bg-gradient-to-r ${palette.line}`} />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* LiveOps Console Header (Aligned with Main Dashboard HUD) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 shadow-[0_0_18px_rgba(34,211,238,0.22)] flex items-center justify-center flex-shrink-0">
            <Terminal className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-2xl font-black text-white tracking-wide uppercase font-sans">
                TMGT // LiveOps Console
              </h1>
              <span className="text-[10px] sm:text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
                {activeMeta.code}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {activeMeta.label} • Đồng bộ trực tiếp Google Sheets lúc <span className="font-mono text-cyan-200">{data?.lastUpdated || '--:--:--'}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-[0_0_16px_rgba(34,211,238,0.35)] transition cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm Mới</span>
          </button>

          {data && !data.canWrite && (
            <button
              type="button"
              onClick={() => setSetupOpen(true)}
              title="Cấu hình Apps Script hoặc Service Account để lưu Thêm/Sửa/Xóa vào Google Sheet"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-xs font-bold text-amber-200 transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              <span>Kết nối Ghi Sheet</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fetchSheets(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#040c1f]/90 hover:bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Đồng bộ</span>
          </button>

          <button
            type="button"
            onClick={handleExportCurrentCsv}
            disabled={!data}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-bold text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.14)] transition cursor-pointer disabled:opacity-40"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
            <span>Xuất CSV</span>
          </button>

          <a
            href={`https://docs.google.com/spreadsheets/d/${data?.sheetId || '16QEoVxN0rJ5SOIbn9GXI7O9n7Fsy1r_RGOornO-k0dE'}/edit`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#040c1f]/90 hover:bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 text-xs font-semibold text-cyan-200 hover:text-white transition"
          >
            <span>Google Sheet</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3 py-2 rounded-lg bg-[#040c1f]/90 hover:bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer"
          >
            ← Dashboard
          </button>
        </div>
      </div>

      {/* Navigation Tabs + Global Search */}
      <section className="hud-panel hud-corners rounded-xl p-3 sm:p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center p-1 bg-[#040c1f] rounded-lg border border-cyan-500/25 gap-1 overflow-x-auto no-scrollbar">
            {SHEET_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSheetTab === tab.key;
              const count =
                tab.key === 'sheet_items'
                  ? data?.summary.totalItems
                  : tab.key === 'sheet_servers'
                  ? data?.summary.totalServers
                  : tab.key === 'sheet_recharges'
                  ? data?.summary.totalRechargeUsers
                  : data?.summary.totalAccounts;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelectSheetTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition cursor-pointer flex-shrink-0 ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                      : 'text-slate-200 hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  {count !== undefined && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                        isActive ? 'bg-slate-950/20 text-slate-950 font-black' : 'bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-cyan-400/80 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeSheetTab === 'sheet_items'
                  ? 'Tìm tên vật phẩm, loại...'
                  : activeSheetTab === 'sheet_servers'
                  ? 'Tìm mã server (S202) hoặc ngày...'
                  : 'Tìm nhân vật, tài khoản, ID, ghi chú...'
              }
              className="w-full pl-8 pr-3 py-2 bg-[#040c1f]/95 border border-cyan-500/30 focus:border-cyan-400 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none font-mono"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/40 text-rose-200 text-xs sm:text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {mutationError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{mutationError}</span>
          </div>
          <div className="flex items-center gap-2">
            {data && !data.canWrite && (
              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Mở hướng dẫn 2 phút
              </button>
            )}
            <button
              type="button"
              onClick={() => setMutationError(null)}
              className="px-2 py-1 rounded bg-[#040c1f] border border-amber-400/30 text-xs font-bold text-amber-200 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className="hud-panel hud-corners rounded-xl py-16 text-center text-xs sm:text-sm font-mono text-cyan-200">
          LOADING TELEMETRY FROM GOOGLE SHEETS...
        </div>
      ) : data ? (
        <>
          {/* ============================================================ */}
          {/* TAB 1: ITEM_DB (VẬT PHẨM QUY ĐỔI)                            */}
          {/* ============================================================ */}
          {activeSheetTab === 'sheet_items' && (
            <div className="space-y-4">
              {/* Economy Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                {renderHudKpiCard({
                  title: 'Tổng Vật Phẩm',
                  value: data.items.length,
                  badge: 'ITEM_DB',
                  subtext: 'Tổng số vật phẩm quy đổi',
                  accent: 'cyan',
                })}
                {renderHudKpiCard({
                  title: 'Số Nhóm Loại',
                  value: data.categories.length,
                  badge: 'CATEGORIES',
                  subtext: 'Phân loại danh mục game',
                  accent: 'indigo',
                })}
                {renderHudKpiCard({
                  title: 'Điểm Cao Nhất',
                  value: Math.max(...data.items.map((i) => i.pointsNum), 0).toLocaleString(),
                  badge: 'MYTHIC',
                  subtext: 'Mốc quy đổi tối đa',
                  accent: 'amber',
                })}
                {renderHudKpiCard({
                  title: 'Có Asset Ảnh',
                  value: `${data.items.filter((i) => i.imageUrl).length} / ${data.items.length}`,
                  badge: 'ASSETS',
                  subtext: 'Vật phẩm đã gắn hình ảnh',
                  accent: 'emerald',
                })}
              </div>

              {/* Filter + Sort + Grid/Table Toggle */}
              <div className="hud-panel hud-corners rounded-xl overflow-hidden">
                <div className="p-3.5 sm:p-4 border-b border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 lg:flex-wrap no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('ALL')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer flex-shrink-0 ${
                        selectedCategory === 'ALL'
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-[#040c1f] text-slate-200 border border-cyan-500/25 hover:text-white'
                      }`}
                    >
                      Tất cả ({data.items.length})
                    </button>
                    {data.categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer flex-shrink-0 ${
                          selectedCategory === cat
                            ? 'bg-cyan-500 text-slate-950 font-bold'
                            : 'bg-[#040c1f] text-slate-300 border border-cyan-500/20 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="inline-flex items-center gap-1 bg-[#040c1f] border border-cyan-500/25 rounded-lg px-2 py-1 text-xs">
                      <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
                      <select
                        value={itemSort}
                        onChange={(e) => setItemSort(e.target.value as 'default' | 'pts_desc' | 'pts_asc')}
                        className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="default" className="bg-[#06132b]">Thứ tự Sheet</option>
                        <option value="pts_desc" className="bg-[#06132b]">Điểm: Cao → Thấp</option>
                        <option value="pts_asc" className="bg-[#06132b]">Điểm: Thấp → Cao</option>
                      </select>
                    </div>

                    <div className="flex items-center p-0.5 bg-[#040c1f] border border-cyan-500/25 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setItemViewMode('grid')}
                        title="Dạng thẻ Inventory Game"
                        className={`p-1.5 rounded-md transition cursor-pointer ${
                          itemViewMode === 'grid' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemViewMode('table')}
                        title="Dạng bảng Spec"
                        className={`p-1.5 rounded-md transition cursor-pointer ${
                          itemViewMode === 'table' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Grid Mode (RPG Inventory Cards) */}
                {itemViewMode === 'grid' ? (
                  <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {pagedItems.map((it, idx) => {
                      const rarity = getItemRarity(it.pointsNum);
                      return (
                        <div
                          key={`${it.name}-${idx}`}
                          className={`p-3 rounded-xl bg-[#040d21]/90 border ${rarity.border} ${rarity.glow} transition flex flex-col justify-between gap-2.5`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-xl bg-[#07152e] border border-cyan-500/30 flex items-center justify-center overflow-hidden flex-shrink-0">
                              {it.thumbUrl ? (
                                <img
                                  src={it.thumbUrl}
                                  alt={it.name}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <ImageIcon className="w-5 h-5 text-slate-500" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className={`text-[9.5px] font-mono font-black px-1.5 py-0.2 rounded border ${rarity.badge}`}>
                                  {rarity.label}
                                </span>
                                <span className="text-[10px] font-mono text-cyan-300/80 truncate">{it.category}</span>
                              </div>
                              <div className="font-bold text-white text-xs sm:text-[13px] mt-1 line-clamp-2 leading-snug">
                                {it.name}
                              </div>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-cyan-500/15 flex items-center justify-between gap-2">
                            <div className="font-mono">
                              <span className="text-base font-black text-amber-300">{it.points}</span>
                              <span className="text-[10px] text-slate-400 ml-1">điểm</span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {renderCopyBtn(it.name, `item-${idx}`)}
                              {it.imageUrl && (
                                <a
                                  href={it.imageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Mở ảnh Drive gốc"
                                  className="p-1 rounded bg-cyan-500/10 hover:bg-cyan-500/25 border border-cyan-500/25 text-cyan-200"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {renderCrudButtons('items', it.rowIndex, it.name, () =>
                                openEditModal({ sheet: 'items', data: it }),
                                true
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Table Mode */
                  <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse">
                      <thead>
                        <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase">
                          <th className="py-3 px-4 w-16 text-center">Asset</th>
                          <th className="py-3 px-4 w-28 text-center">Tier</th>
                          <th className="py-3 px-4 w-40 text-center">Loại</th>
                          <th className="py-3 px-4 text-center">Tên Vật Phẩm</th>
                          <th className="py-3 px-4 text-center w-36">Điểm / VP</th>
                          <th className="py-3 px-4 text-center w-28">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cyan-500/10 text-sm">
                        {pagedItems.map((it, idx) => {
                          const rarity = getItemRarity(it.pointsNum);
                          return (
                            <tr key={`${it.name}-${idx}`} className="hover:bg-cyan-500/10 transition">
                              <td className="py-2.5 px-4 text-center">
                                <div className="w-9 h-9 mx-auto rounded-lg bg-[#040c1f] border border-cyan-500/25 flex items-center justify-center overflow-hidden">
                                  {it.thumbUrl ? (
                                    <img
                                      src={it.thumbUrl}
                                      alt={it.name}
                                      loading="lazy"
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <ImageIcon className="w-4 h-4 text-slate-500" />
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded border ${rarity.badge}`}>
                                  {rarity.label}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-xs text-cyan-200 font-mono text-center">{it.category}</td>
                              <td className="py-2.5 px-4 font-bold text-white text-center">{it.name}</td>
                              <td className="py-2.5 px-4 text-center font-mono font-black text-amber-300 text-base">
                                {it.points}
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <div className="inline-flex items-center justify-center gap-1.5">
                                  {renderCopyBtn(it.name, `tbl-item-${idx}`)}
                                  {it.imageUrl && (
                                    <a
                                      href={it.imageUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-1 rounded bg-cyan-500/10 border border-cyan-400/30 text-cyan-200"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                  {renderCrudButtons('items', it.rowIndex, it.name, () =>
                                    openEditModal({ sheet: 'items', data: it }),
                                    true
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                <div className="px-4 py-3 border-t border-cyan-500/20 bg-[#040c1f]/80 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-300">
                    Hiển thị <strong className="text-white">{pagedItems.length}</strong> /{' '}
                    <strong className="text-cyan-300">{filteredItems.length}</strong> • Trang{' '}
                    <strong className="text-white">{itemPage}</strong>/{totalItemPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                      disabled={itemPage === 1}
                      className="p-1.5 rounded-lg border border-cyan-500/25 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemPage((p) => Math.min(totalItemPages, p + 1))}
                      disabled={itemPage === totalItemPages}
                      className="p-1.5 rounded-lg border border-cyan-500/25 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: SERVER CLUSTER (NGÀY MỞ SERVER)                       */}
          {/* ============================================================ */}
          {activeSheetTab === 'sheet_servers' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                {renderHudKpiCard({
                  title: 'Tổng Cluster',
                  value: data.summary.totalServers,
                  badge: 'ONLINE',
                  subtext: `Mới nhất: ${data.summary.newestServer}`,
                  accent: 'cyan',
                })}
                {renderHudKpiCard({
                  title: 'Mới Mở (≤ 7d)',
                  value: serverStats.launch,
                  badge: 'LAUNCH',
                  subtext: 'Máy chủ mới ra mắt',
                  accent: 'emerald',
                })}
                {renderHudKpiCard({
                  title: 'Tăng Trưởng (8–30d)',
                  value: serverStats.growth,
                  badge: 'GROWTH',
                  subtext: 'Giai đoạn mở rộng',
                  accent: 'indigo',
                })}
                {renderHudKpiCard({
                  title: 'Ổn Định (> 30d)',
                  value: serverStats.mature,
                  badge: 'MATURE',
                  subtext: 'Vận hành dài hạn',
                  accent: 'amber',
                })}
              </div>

              <div className="hud-panel hud-corners rounded-xl overflow-hidden">
                <div className="p-3.5 sm:p-4 border-b border-cyan-500/20 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { key: 'all', label: `Tất cả (${data.servers.length})` },
                      { key: 'launch', label: `Mới mở ≤ 7d (${serverStats.launch})` },
                      { key: 'growth', label: `8–30 ngày (${serverStats.growth})` },
                      { key: 'mature', label: `> 30 ngày (${serverStats.mature})` },
                    ].map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setServerStage(st.key as 'all' | 'launch' | 'growth' | 'mature')}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                          serverStage === st.key
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-[#040c1f] text-slate-300 border border-cyan-500/25 hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setServerSort((s) => (s === 'newest' ? 'oldest' : 'newest'))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#040c1f] border border-cyan-500/25 text-xs font-bold text-cyan-200 cursor-pointer"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>{serverSort === 'newest' ? 'Mới nhất trước' : 'Lâu đời nhất trước'}</span>
                  </button>
                </div>

                <div className="p-3.5 sm:p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
                  {filteredServers.map((sv) => {
                    const isNew = sv.daysRunning <= 7;
                    const agePct = Math.min(100, Math.max(4, Math.round((sv.daysRunning / serverStats.maxDays) * 100)));
                    return (
                      <div
                        key={sv.name}
                        className={`p-3 rounded-xl border transition space-y-2 ${
                          isNew
                            ? 'bg-emerald-500/10 border-emerald-400/45 shadow-[0_0_14px_rgba(16,185,129,0.16)]'
                            : 'bg-[#040c1f]/85 border-cyan-500/20 hover:border-cyan-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isNew ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]' : 'bg-cyan-400/70'
                              }`}
                            />
                            <span className="text-sm sm:text-base font-black font-mono text-white">{sv.name}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {renderCopyBtn(sv.name, `sv-${sv.name}`)}
                            {renderCrudButtons('servers', sv.rowIndex, sv.name, () =>
                              openEditModal({ sheet: 'servers', data: sv }),
                              true
                            )}
                          </div>
                        </div>

                        <div className="text-xs text-slate-300 font-mono">Open: {sv.openDate}</div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-cyan-300 font-bold flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Day {sv.daysRunning}
                            </span>
                            {isNew && (
                              <span className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950">
                                LAUNCH
                              </span>
                            )}
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#030816] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isNew ? 'bg-emerald-400' : 'bg-cyan-400/70'}`}
                              style={{ width: `${agePct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: VIP LEDGER (ĐIỂM NẠP USER)                            */}
          {/* ============================================================ */}
          {activeSheetTab === 'sheet_recharges' && (
            <div className="space-y-4">
              <div className="hud-panel hud-corners rounded-xl overflow-hidden">
                <div className="p-3.5 sm:p-5 border-b border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
                      <span>Bảng Điểm Nạp &amp; Quy Đổi VIP</span>
                      <span className="text-[11px] sm:text-xs font-mono font-bold text-cyan-200 bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-400/35">
                        {filteredRecharges.length} / {data.summary.totalRechargeUsers} VIP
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
                      onChange={(e) => setRechargeSort(e.target.value as 'default' | 'topup_desc' | 'remain_desc')}
                      className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                    >
                      <option value="topup_desc" className="bg-[#06132b]">Nạp nhiều nhất</option>
                      <option value="remain_desc" className="bg-[#06132b]">Điểm tồn nhiều nhất</option>
                      <option value="default" className="bg-[#06132b]">Thứ tự Sheet</option>
                    </select>
                  </div>
                </div>

                {/* Mobile Cards */}
                <div className="block md:hidden divide-y divide-cyan-500/15">
                  {filteredRecharges.map((u, idx) => {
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
                                () => openEditModal({ sheet: 'recharges', data: u }),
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
                        <th className="py-3 px-4 text-center">Player / Identity</th>
                        <th className="py-3 px-4 text-center">Tổng Nạp</th>
                        <th className="py-3 px-4 text-center w-56">Mức Tiêu Điểm (Burn)</th>
                        <th className="py-3 px-4 text-center">Còn Lại</th>
                        <th className="py-3 px-4 text-center">Lịch Sử Quy Đổi</th>
                        <th className="py-3 px-4 text-center w-24">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cyan-500/10 text-sm">
                      {filteredRecharges.map((u, idx) => {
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
                                  () => openEditModal({ sheet: 'recharges', data: u }),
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
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: PLAYER RETENTION & ACCOUNT INSPECTOR (ACC USER)       */}
          {/* ============================================================ */}
          {activeSheetTab === 'sheet_accounts' && (
            <div className="space-y-4">
              {/* Retention Health KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                {renderHudKpiCard({
                  title: 'Tổng Tài Khoản',
                  value: data.accounts.length,
                  badge: 'PLAYERS',
                  subtext: 'Hồ sơ người chơi VIP',
                  accent: 'cyan',
                })}
                {renderHudKpiCard({
                  title: 'User < 10 ngày',
                  value: accountStats.lt10,
                  badge: `${Math.round((accountStats.lt10 / accountStats.total) * 100)}%`,
                  subtext: 'Hoạt động ổn định gần đây',
                  accent: 'emerald',
                  icon: <Sparkles className="w-3.5 h-3.5" />,
                })}
                {renderHudKpiCard({
                  title: 'User ≥ 10 ngày',
                  value: accountStats.gte10,
                  badge: `10–14d: ${accountStats.between10And14}`,
                  subtext: 'Cần chú ý nhắc đăng nhập',
                  accent: 'amber',
                })}
                {renderHudKpiCard({
                  title: 'User ≥ 15 ngày',
                  value: accountStats.gte15,
                  badge: `${Math.round((accountStats.gte15 / accountStats.total) * 100)}%`,
                  subtext: 'Nguy cơ nghỉ game cao',
                  accent: 'rose',
                  icon: <ShieldAlert className="w-3.5 h-3.5" />,
                })}
              </div>

              {/* Filter + Sort + Password Toggle */}
              <div className="hud-panel hud-corners rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: 'all', label: `Tất cả (${data.accounts.length})` },
                    { key: 'lt10', label: `User < 10 ngày (${accountStats.lt10})` },
                    { key: 'gte10', label: `User ≥ 10 ngày (${accountStats.gte10})` },
                    { key: 'gte15', label: `User ≥ 15 ngày (${accountStats.gte15})` },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setAccountFilter(f.key as 'all' | 'lt10' | 'gte10' | 'gte15')}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        accountFilter === f.key
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-[#040c1f] text-slate-200 border border-cyan-500/25 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 bg-[#040c1f] border border-cyan-500/25 rounded-lg px-2.5 py-1.5 text-xs">
                    <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
                    <select
                      value={accountSort}
                      onChange={(e) =>
                        setAccountSort(e.target.value as 'default' | 'topup_desc' | 'inactive_desc' | 'inactive_asc')
                      }
                      className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                    >
                      <option value="default" className="bg-[#06132b]">Thứ tự Sheet</option>
                      <option value="topup_desc" className="bg-[#06132b]">Nạp cao nhất</option>
                      <option value="inactive_asc" className="bg-[#06132b]">Mới đăng nhập gần đây</option>
                      <option value="inactive_desc" className="bg-[#06132b]">Lâu chưa vào nhất</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#040c1f] border border-cyan-500/30 text-xs font-bold text-cyan-200 hover:bg-cyan-500/15 transition cursor-pointer"
                  >
                    {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPasswords ? 'Ẩn MK' : 'Hiện MK'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={cleaningSheet}
                    onClick={() => handleCleanupEmptyRows('accounts')}
                    title="Xóa các dòng trống định dạng thừa ở cuối sheet Acc User (chừa sẵn 30 dòng đệm an toàn)"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/35 text-xs font-bold text-emerald-200 transition cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${cleaningSheet ? 'animate-spin' : ''}`} />
                    <span>{cleaningSheet ? 'Đang dọn...' : 'Dọn dòng trống'}</span>
                  </button>
                </div>
              </div>

              <div className="hud-panel hud-corners rounded-xl overflow-hidden">
                {/* Mobile Cards */}
                <div className="block md:hidden divide-y divide-cyan-500/15">
                  {filteredAccounts.map((a, idx) => {
                    const { server } = extractServerTag(a.character);
                    return (
                      <div key={`${a.account}-${idx}`} className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {server && (
                                <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35">
                                  {server}
                                </span>
                              )}
                              <span className="font-bold text-white text-sm truncate">{a.character}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {renderCopyBtn(a.account, `m-acc-${idx}`, `TK: ${a.account}`)}
                              {a.characterId && renderCopyBtn(a.characterId, `m-id-${idx}`, `ID: ${a.characterId}`)}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 flex-shrink-0">
                            {a.totalTopup && (
                              <span className="text-xs font-mono font-black text-emerald-300">
                                {a.totalTopup}
                              </span>
                            )}
                            <div className="flex items-center gap-1">
                              {renderCrudButtons('accounts', a.rowIndex, a.character || a.account, () =>
                                openEditModal({ sheet: 'accounts', data: a }),
                                true
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                          {a.device && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#040c1f] border border-cyan-500/20 text-slate-200">
                              <Smartphone className="w-3 h-3 text-cyan-400" />
                              {a.device}
                            </span>
                          )}
                          {a.daysInactive !== '' && (
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                a.daysInactiveNum !== null && a.daysInactiveNum >= 15
                                  ? 'bg-rose-500/15 text-rose-300 border border-rose-400/30'
                                  : a.daysInactiveNum !== null && a.daysInactiveNum < 10
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                                  : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                              }`}
                            >
                              {a.daysInactive}d chưa vào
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

                        {(a.facebook || a.zalo) && (
                          <div className="flex flex-wrap items-center gap-2 text-xs pt-0.5">
                            {a.facebook && (
                              <a
                                href={a.facebook}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-cyan-300 font-bold"
                              >
                                <span>Facebook</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {a.zalo && renderCopyBtn(a.zalo, `m-zalo-${idx}`, `Zalo: ${a.zalo}`)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center border-collapse">
                    <thead>
                      <tr className="bg-[#040c1f]/90 border-b border-cyan-500/25 text-xs font-mono font-bold text-cyan-200 uppercase">
                        <th className="py-3 px-4 text-center">Player / Identity</th>
                        <th className="py-3 px-4 text-center">Credentials</th>
                        <th className="py-3 px-4 text-center">Device</th>
                        <th className="py-3 px-4 text-center">Last Login &amp; Retention</th>
                        <th className="py-3 px-4 text-center">Tổng Nạp</th>
                        <th className="py-3 px-4 text-center">Contact</th>
                        <th className="py-3 px-4 text-center w-24">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cyan-500/10 text-sm">
                      {filteredAccounts.map((a, idx) => {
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
                              <div className="flex items-center justify-center gap-1.5 mt-1.5">
                                {renderCopyBtn(a.account, `d-acc-${idx}`, a.account)}
                                {a.characterId && renderCopyBtn(a.characterId, `d-id-${idx}`, `ID: ${a.characterId}`)}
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
                              {a.daysInactive !== '' && (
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
                                    ? `< 10 NGÀY • ${a.daysInactive}d`
                                    : a.daysInactiveNum !== null && a.daysInactiveNum >= 15
                                    ? `≥ 15 NGÀY • ${a.daysInactive}d`
                                    : `≥ 10 NGÀY • ${a.daysInactive}d`}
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
                              <div className="inline-flex items-center justify-center gap-1.5">
                                {renderCrudButtons('accounts', a.rowIndex, a.character || a.account, () =>
                                  openEditModal({ sheet: 'accounts', data: a })
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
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
        canWrite={data?.canWrite ?? false}
        onClose={() => setCrudOpen(false)}
        onSuccess={async (freshData, savedLabel, extra) => {
          if (freshData) {
            setData(freshData);
            setError(null);
          } else {
            await fetchSheets(true);
          }
          const targetDesc = savedLabel ? `"${savedLabel}"` : 'bản ghi';
          if (crudMode === 'add') {
            const syncMsg = extra?.syncedAccUser ? ' và đồng bộ sang Acc User' : '';
            showSuccessToast('add', 'Thêm mới thành công', `Đã thêm ${targetDesc} vào ${activeMeta.label}${syncMsg}.`);
          } else {
            showSuccessToast('edit', 'Cập nhật thành công', `Đã lưu thay đổi cho ${targetDesc} trong ${activeMeta.label}.`);
          }
        }}
        onOpenSetupGuide={() => setSetupOpen(true)}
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
          deleteTarget?.sheet === 'recharges' && deleteTarget.characterId?.trim()
            ? (() => {
                const targetNorm = deleteTarget.characterId.trim().toLowerCase();
                const matches = (data?.accounts || []).filter(
                  (a) => a.characterId.trim().toLowerCase() === targetNorm
                );
                if (matches.length === 0) return null;
                return {
                  character: matches[0].character || matches[0].account,
                  account: matches[0].account,
                  count: matches.length,
                };
              })()
            : null
        }
        deleting={Boolean(deleteTarget && deletingKey === `${deleteTarget.sheet}-${deleteTarget.rowIndex}`)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <TmgtRedemptionDetailModal
        user={redemptionHistoryUser}
        canWrite={data?.canWrite ?? false}
        onClose={() => setRedemptionHistoryRowIndex(null)}
        onEdit={(u) => openEditModal({ sheet: 'recharges', data: u })}
        onAddRedemption={(u) => setAddRedemptionUser(u)}
        onMutated={async (freshData, title, detail, variant) => {
          if (freshData) {
            setData(freshData);
            setError(null);
          } else {
            await fetchSheets(true);
          }
          showSuccessToast(variant, title, detail);
        }}
        onOpenSetupGuide={() => setSetupOpen(true)}
      />

      <TmgtAddRedemptionModal
        user={addRedemptionUser}
        redemptionHeaders={data?.rechargeRedemptionHeaders || []}
        canWrite={data?.canWrite ?? false}
        onClose={() => setAddRedemptionUser(null)}
        onSuccess={async (freshData, slotLabel, pointsValue) => {
          const targetName = addRedemptionUser?.character || addRedemptionUser?.account || 'User';
          if (freshData) {
            setData(freshData);
            setError(null);
          } else {
            await fetchSheets(true);
          }
          showSuccessToast(
            'add',
            'Thêm lịch sử đổi điểm thành công',
            `Đã thêm ${slotLabel} (${pointsValue} điểm) cho "${targetName}".`
          );
        }}
        onOpenSetupGuide={() => setSetupOpen(true)}
      />

      {/* Top-right Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 z-[60] max-w-sm w-[calc(100vw-2rem)] pointer-events-auto"
        >
          <div
            className={`hud-panel rounded-xl px-4 py-3 border backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.65)] flex items-start gap-3 ${
              toast.variant === 'delete'
                ? 'border-amber-400/60 bg-[#061128]/95'
                : toast.variant === 'edit'
                ? 'border-cyan-400/60 bg-[#061128]/95'
                : 'border-emerald-400/65 bg-[#061128]/95'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${
                toast.variant === 'delete'
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  : toast.variant === 'edit'
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                  : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-black text-white tracking-wide">
                {toast.title}
              </div>
              {toast.detail && (
                <p className="text-xs text-slate-300 mt-0.5 leading-snug break-words">
                  {toast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Đóng thông báo"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
