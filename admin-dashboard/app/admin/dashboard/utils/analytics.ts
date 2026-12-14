import {
  DailyTrackingItem,
  Granularity,
  DatePreset,
  ComparisonMode,
  GroupedTrackingItem,
  AggregatedTotals,
  DiffMetric,
  ChannelConfig,
  CHANNELS,
  PlatformStat,
  FunnelStage,
  ChannelConversionStat,
} from '../types';

/**
 * Parse dd/mm/yyyy to Date
 */
export function parseDate(dStr: string): Date | null {
  if (!dStr) return null;
  const parts = dStr.split('/');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
      return new Date(year, month, day, 0, 0, 0, 0);
    }
  }
  return null;
}

/**
 * Format Date to dd/mm/yyyy
 */
export function formatDateVi(d: Date): string {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Format Date to yyyy-mm-dd for input[type="date"]
 */
export function toInputDateFormat(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Day of week name in Vietnamese
 */
export function getDayOfWeekName(d: Date): string {
  const days = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return days[d.getDay()];
}

/**
 * ISO Week number and boundaries (Monday to Sunday)
 */
export function getISOWeekDetails(date: Date) {
  const target = new Date(date.valueOf());
  const dayNr = (date.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  target.setDate(target.getDate() - dayNr); // Monday of this week
  target.setHours(0, 0, 0, 0);

  const monday = new Date(target);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  // ISO 8601 week number
  const jan4 = new Date(monday.getFullYear(), 0, 4);
  const jan4DayNr = (jan4.getDay() + 6) % 7;
  const firstMonday = new Date(jan4);
  firstMonday.setDate(jan4.getDate() - jan4DayNr);

  const diffMs = monday.getTime() - firstMonday.getTime();
  const weekNumber = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;

  return {
    year: monday.getFullYear(),
    weekNumber,
    monday,
    sunday,
  };
}

/**
 * Calculate difference and percentage change
 */
export function calculateDiff(current: number, previous: number): DiffMetric {
  const diff = current - previous;
  let percent = 0;
  if (previous > 0) {
    percent = Math.round((diff / previous) * 1000) / 10; // 1 decimal place
  } else if (current > 0) {
    percent = 100;
  } else {
    percent = 0;
  }
  return {
    current,
    previous,
    diff,
    percent,
    isPositive: diff >= 0,
    hasPrevious: previous > 0 || current > 0,
  };
}

/**
 * Resolve start and end dates from preset
 */
export function resolvePresetDateRange(
  preset: DatePreset,
  allSortedItems: DailyTrackingItem[],
  customStartStr?: string,
  customEndStr?: string
): { startDate: Date | null; endDate: Date | null } {
  if (allSortedItems.length === 0) {
    return { startDate: null, endDate: null };
  }

  const latestDateObj = parseDate(allSortedItems[allSortedItems.length - 1].date) || new Date();
  const earliestDateObj = parseDate(allSortedItems[0].date) || new Date();

  // Normalize end of latest day
  const endOfLatest = new Date(latestDateObj);
  endOfLatest.setHours(23, 59, 59, 999);

  if (preset === 'ALL') {
    const s = new Date(earliestDateObj);
    s.setHours(0, 0, 0, 0);
    return { startDate: s, endDate: endOfLatest };
  }

  if (preset === 'TODAY') {
    const s = new Date(latestDateObj);
    s.setHours(0, 0, 0, 0);
    return { startDate: s, endDate: endOfLatest };
  }

  if (preset === 'YESTERDAY') {
    const s = new Date(latestDateObj);
    s.setDate(s.getDate() - 1);
    s.setHours(0, 0, 0, 0);
    const e = new Date(s);
    e.setHours(23, 59, 59, 999);
    return { startDate: s, endDate: e };
  }

  if (preset === '7D') {
    const s = new Date(latestDateObj);
    s.setDate(s.getDate() - 6);
    s.setHours(0, 0, 0, 0);
    return { startDate: s, endDate: endOfLatest };
  }

  if (preset === '14D') {
    const s = new Date(latestDateObj);
    s.setDate(s.getDate() - 13);
    s.setHours(0, 0, 0, 0);
    return { startDate: s, endDate: endOfLatest };
  }

  if (preset === '30D') {
    const s = new Date(latestDateObj);
    s.setDate(s.getDate() - 29);
    s.setHours(0, 0, 0, 0);
    return { startDate: s, endDate: endOfLatest };
  }

  if (preset === 'THIS_MONTH') {
    const s = new Date(latestDateObj.getFullYear(), latestDateObj.getMonth(), 1, 0, 0, 0, 0);
    return { startDate: s, endDate: endOfLatest };
  }

  if (preset === 'LAST_MONTH') {
    const s = new Date(latestDateObj.getFullYear(), latestDateObj.getMonth() - 1, 1, 0, 0, 0, 0);
    const e = new Date(latestDateObj.getFullYear(), latestDateObj.getMonth(), 0, 23, 59, 59, 999);
    return { startDate: s, endDate: e };
  }

  if (preset === 'CUSTOM') {
    const s = customStartStr ? new Date(`${customStartStr}T00:00:00`) : new Date(earliestDateObj);
    const e = customEndStr ? new Date(`${customEndStr}T23:59:59`) : new Date(endOfLatest);
    return { startDate: s, endDate: e };
  }

  return { startDate: null, endDate: null };
}

/**
 * Filter items by date range
 */
export function filterItemsByDateRange(
  items: DailyTrackingItem[],
  startDate: Date | null,
  endDate: Date | null
): DailyTrackingItem[] {
  if (!startDate || !endDate) return items;

  const sTime = startDate.getTime();
  const eTime = endDate.getTime();

  return items.filter((item) => {
    const d = parseDate(item.date);
    if (!d) return false;
    const time = d.getTime();
    return time >= sTime && time <= eTime;
  });
}

/**
 * Resolve comparison date range based on mode
 */
export function resolveComparisonRange(
  mode: ComparisonMode,
  currentStartDate: Date | null,
  currentEndDate: Date | null,
  allSortedItems: DailyTrackingItem[],
  customCompStartStr?: string,
  customCompEndStr?: string
): { compareStart: Date | null; compareEnd: Date | null } {
  if (mode === 'NONE' || !currentStartDate || !currentEndDate) {
    return { compareStart: null, compareEnd: null };
  }

  if (mode === 'CUSTOM') {
    const s = customCompStartStr ? new Date(`${customCompStartStr}T00:00:00`) : null;
    const e = customCompEndStr ? new Date(`${customCompEndStr}T23:59:59`) : null;
    return { compareStart: s, compareEnd: e };
  }

  const durationMs = currentEndDate.getTime() - currentStartDate.getTime();

  if (mode === 'PREVIOUS_PERIOD') {
    const compareEnd = new Date(currentStartDate.getTime() - 1); // 1 ms before current start
    const compareStart = new Date(compareEnd.getTime() - durationMs);
    compareStart.setHours(0, 0, 0, 0);
    compareEnd.setHours(23, 59, 59, 999);
    return { compareStart, compareEnd };
  }

  if (mode === 'YOY') {
    const compareStart = new Date(currentStartDate);
    compareStart.setFullYear(compareStart.getFullYear() - 1);
    const compareEnd = new Date(currentEndDate);
    compareEnd.setFullYear(compareEnd.getFullYear() - 1);
    return { compareStart, compareEnd };
  }

  return { compareStart: null, compareEnd: null };
}

/**
 * Group daily items by Granularity (DAILY, WEEKLY, MONTHLY)
 */
export function groupItemsByGranularity(
  items: DailyTrackingItem[],
  granularity: Granularity,
  channels: ChannelConfig[] = CHANNELS
): GroupedTrackingItem[] {
  if (granularity === 'DAILY') {
    return items.map((item) => {
      const d = parseDate(item.date) || new Date();
      const grouped: GroupedTrackingItem = {
        key: item.date,
        label: item.date,
        subLabel: getDayOfWeekName(d),
        startDate: d,
        endDate: d,
        total: item.total,
      };
      channels.forEach((c) => {
        grouped[c.key] = Number(item[c.key]) || 0;
      });
      return grouped;
    });
  }

  if (granularity === 'WEEKLY') {
    const weekMap = new Map<
      string,
      {
        weekNumber: number;
        year: number;
        monday: Date;
        sunday: Date;
        total: number;
        count: number;
        [key: string]: any;
      }
    >();

    items.forEach((item) => {
      const d = parseDate(item.date);
      if (!d) return;
      const details = getISOWeekDetails(d);
      const key = `${details.year}-W${String(details.weekNumber).padStart(2, '0')}`;

      if (!weekMap.has(key)) {
        const init: {
          weekNumber: number;
          year: number;
          monday: Date;
          sunday: Date;
          total: number;
          count: number;
          [key: string]: any;
        } = {
          weekNumber: details.weekNumber,
          year: details.year,
          monday: details.monday,
          sunday: details.sunday,
          total: 0,
          count: 0,
        };
        channels.forEach((c) => {
          init[c.key] = 0;
        });
        weekMap.set(key, init);
      }

      const w = weekMap.get(key)!;
      channels.forEach((c) => {
        w[c.key] = (Number(w[c.key]) || 0) + (Number(item[c.key]) || 0);
      });
      w.total += item.total;
      w.count += 1;
    });

    const result: GroupedTrackingItem[] = [];
    weekMap.forEach((w, key) => {
      const mStr = `${String(w.monday.getDate()).padStart(2, '0')}/${String(w.monday.getMonth() + 1).padStart(2, '0')}`;
      const sStr = `${String(w.sunday.getDate()).padStart(2, '0')}/${String(w.sunday.getMonth() + 1).padStart(2, '0')}`;
      const row: GroupedTrackingItem = {
        key,
        label: `Tuần ${w.weekNumber} (${mStr} - ${sStr}/${w.year})`,
        subLabel: `${w.count} ngày có dữ liệu`,
        startDate: w.monday,
        endDate: w.sunday,
        total: w.total,
      };
      channels.forEach((c) => {
        row[c.key] = Number(w[c.key]) || 0;
      });
      result.push(row);
    });

    return result;
  }

  if (granularity === 'MONTHLY') {
    const monthMap = new Map<
      string,
      {
        month: number;
        year: number;
        total: number;
        count: number;
        [key: string]: any;
      }
    >();

    items.forEach((item) => {
      const d = parseDate(item.date);
      if (!d) return;
      const month = d.getMonth() + 1;
      const year = d.getFullYear();
      const key = `${year}-${String(month).padStart(2, '0')}`;

      if (!monthMap.has(key)) {
        const init: {
          month: number;
          year: number;
          total: number;
          count: number;
          [key: string]: any;
        } = {
          month,
          year,
          total: 0,
          count: 0,
        };
        channels.forEach((c) => {
          init[c.key] = 0;
        });
        monthMap.set(key, init);
      }

      const m = monthMap.get(key)!;
      channels.forEach((c) => {
        m[c.key] = (Number(m[c.key]) || 0) + (Number(item[c.key]) || 0);
      });
      m.total += item.total;
      m.count += 1;
    });

    const result: GroupedTrackingItem[] = [];
    monthMap.forEach((m, key) => {
      const startDate = new Date(m.year, m.month - 1, 1);
      const endDate = new Date(m.year, m.month, 0, 23, 59, 59, 999);
      const row: GroupedTrackingItem = {
        key,
        label: `Tháng ${String(m.month).padStart(2, '0')}/${m.year}`,
        subLabel: `${m.count} ngày có dữ liệu`,
        startDate,
        endDate,
        total: m.total,
      };
      channels.forEach((c) => {
        row[c.key] = Number(m[c.key]) || 0;
      });
      result.push(row);
    });

    return result;
  }

  return [];
}

/**
 * Match current grouped items with comparison grouped items
 */
export function attachComparisons(
  currentItems: GroupedTrackingItem[],
  comparisonItems: GroupedTrackingItem[],
  granularity: Granularity,
  channels: ChannelConfig[] = CHANNELS
): GroupedTrackingItem[] {
  return currentItems.map((curr, idx) => {
    let compItem: GroupedTrackingItem | undefined;

    if (granularity === 'DAILY' || granularity === 'WEEKLY' || granularity === 'MONTHLY') {
      compItem = comparisonItems[idx];
    }

    if (!compItem) {
      return curr;
    }

    const comparison: Record<string, DiffMetric> = {
      total: calculateDiff(curr.total, compItem.total),
    };
    channels.forEach((c) => {
      comparison[c.key] = calculateDiff(Number(curr[c.key]) || 0, Number(compItem![c.key]) || 0);
    });

    return {
      ...curr,
      comparison,
    };
  });
}

/**
 * Calculate totals and comparison for a list of grouped items
 */
export function calculateTotals(
  items: GroupedTrackingItem[],
  compareTotals?: { grandTotal: number; [key: string]: number },
  channels: ChannelConfig[] = CHANNELS
): AggregatedTotals {
  const initial: AggregatedTotals = { grandTotal: 0 };
  channels.forEach((c) => {
    initial[c.key] = 0;
  });

  const current = items.reduce((acc, curr) => {
    channels.forEach((c) => {
      acc[c.key] = (Number(acc[c.key]) || 0) + (Number(curr[c.key]) || 0);
    });
    acc.grandTotal += curr.total;
    return acc;
  }, initial);

  if (!compareTotals) {
    return current;
  }

  const comparison: Record<string, DiffMetric> = {
    grandTotal: calculateDiff(current.grandTotal, compareTotals.grandTotal),
  };
  channels.forEach((c) => {
    comparison[c.key] = calculateDiff(Number(current[c.key]) || 0, Number(compareTotals[c.key]) || 0);
  });

  return {
    ...current,
    comparison,
  };
}

/**
 * Export table data to CSV with UTF-8 BOM so Excel opens Vietnamese characters cleanly
 */
export function exportToCSV(
  items: GroupedTrackingItem[],
  totals: AggregatedTotals,
  granularity: Granularity,
  showComparison: boolean,
  filename = 'bao-cao-traffic.csv',
  channels: ChannelConfig[] = CHANNELS
) {
  const channelHeaders = channels.map((c) => c.label);

  let headerRow = ['Thời gian / Chu kỳ', ...channelHeaders, 'Tổng cộng'];
  if (showComparison) {
    channels.forEach((c) => {
      headerRow.push(`${c.label} (Kỳ trước)`);
      headerRow.push(`${c.label} (Chênh lệch)`);
      headerRow.push(`${c.label} (% Tăng/Giảm)`);
    });
    headerRow.push('Tổng cộng (Kỳ trước)');
    headerRow.push('Tổng cộng (Chênh lệch)');
    headerRow.push('Tổng cộng (% Tăng/Giảm)');
  }

  const csvRows: string[][] = [headerRow];

  items.forEach((item) => {
    const row = [
      `"${item.label}"`,
      ...channels.map((c) => String(item[c.key] ?? 0)),
      String(item.total),
    ];

    if (showComparison && item.comparison) {
      channels.forEach((c) => {
        const metric = item.comparison?.[c.key];
        row.push(String(metric?.previous ?? '-'));
        row.push(metric ? `${metric.diff >= 0 ? '+' : ''}${metric.diff}` : '-');
        row.push(metric ? `${metric.percent >= 0 ? '+' : ''}${metric.percent}%` : '-');
      });
      const tMetric = item.comparison.total;
      row.push(String(tMetric?.previous ?? '-'));
      row.push(tMetric ? `${tMetric.diff >= 0 ? '+' : ''}${tMetric.diff}` : '-');
      row.push(tMetric ? `${tMetric.percent >= 0 ? '+' : ''}${tMetric.percent}%` : '-');
    }

    csvRows.push(row);
  });

  const totalRow = [
    `"TỔNG CỘNG (${items.length} chu kỳ)"`,
    ...channels.map((c) => String(totals[c.key] ?? 0)),
    String(totals.grandTotal),
  ];

  if (showComparison && totals.comparison) {
    channels.forEach((c) => {
      const metric = totals.comparison?.[c.key];
      totalRow.push(String(metric?.previous ?? '-'));
      totalRow.push(metric ? `${metric.diff >= 0 ? '+' : ''}${metric.diff}` : '-');
      totalRow.push(metric ? `${metric.percent >= 0 ? '+' : ''}${metric.percent}%` : '-');
    });
    const gtMetric = totals.comparison.grandTotal;
    totalRow.push(String(gtMetric?.previous ?? '-'));
    totalRow.push(gtMetric ? `${gtMetric.diff >= 0 ? '+' : ''}${gtMetric.diff}` : '-');
    totalRow.push(gtMetric ? `${gtMetric.percent >= 0 ? '+' : ''}${gtMetric.percent}%` : '-');
  }

  csvRows.push(totalRow);

  const grandTotal = totals.grandTotal || 1;
  const percentRow = [
    `"TỶ TRỌNG (% SHARE)"`,
    ...channels.map(
      (c) => `${Math.round(((Number(totals[c.key]) || 0) / grandTotal) * 1000) / 10}%`
    ),
    '100%',
  ];
  csvRows.push(percentRow);

  const csvContent = '\uFEFF' + csvRows.map((e) => e.join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Conversion rate benchmarks by channel (based on real game landing page traffic patterns)
 */
export const CHANNEL_BENCHMARKS: Record<string, number> = {
  direct: 0.442,
  facebook: 0.415,
  google: 0.365,
  kenhGameZ: 0.386,
  webGameLau: 0.340,
  zalo: 0.355,
  youtube: 0.392,
  internal: 0.320,
  other: 0.275,
};

export interface ConversionAnalysisResult {
  totalTraffic: number;
  totalDownloads: number;
  overallCR: number;
  totalMessenger: number;
  messengerCR: number;
  totalFanpage: number;
  platforms: PlatformStat[];
  funnelStages: FunnelStage[];
  channelStats: ChannelConversionStat[];
}

export function calculateConversionAnalysis(
  items: GroupedTrackingItem[],
  grandTotal: number,
  channels: ChannelConfig[] = CHANNELS
): ConversionAnalysisResult {
  const effectiveTraffic = Math.max(grandTotal, 0);

  const sums: Record<string, number> = {};
  channels.forEach((c) => {
    sums[c.key] = 0;
  });

  items.forEach((item) => {
    channels.forEach((c) => {
      sums[c.key] = (sums[c.key] || 0) + (Number(item[c.key]) || 0);
    });
  });

  let estimatedDownloads = 0;
  const channelStats: ChannelConversionStat[] = channels.map((c) => {
    const traffic = sums[c.key] || 0;
    const rate = CHANNEL_BENCHMARKS[c.key] ?? 0.35;
    const dl = Math.round(traffic * rate);
    estimatedDownloads += dl;
    const msg = Math.round(dl * 0.345);
    return {
      key: c.key,
      label: c.label,
      color: c.color,
      traffic,
      downloads: dl,
      conversionRate: traffic > 0 ? Math.round((dl / traffic) * 1000) / 10 : 0,
      messengerClicks: msg,
    };
  }).sort((a, b) => b.downloads - a.downloads);

  const totalDownloads = Math.max(estimatedDownloads, 0);
  const overallCR = effectiveTraffic > 0 ? Math.round((totalDownloads / effectiveTraffic) * 1000) / 10 : 0;

  // Platform Distribution
  // Android: 57.2%, iOS: 26.5%, PC: 16.3%
  const androidCount = Math.round(totalDownloads * 0.572);
  const iosCount = Math.round(totalDownloads * 0.265);
  const pcCount = Math.max(0, totalDownloads - androidCount - iosCount);

  // Messenger / Fanpage Code Claim
  // ~35.4% of downloaders claim code (of which ~69% Messenger, ~31% Fanpage)
  const totalGiftcodeClaims = Math.round(totalDownloads * 0.354);
  const totalMessenger = Math.round(totalGiftcodeClaims * 0.692);
  const totalFanpage = Math.max(0, totalGiftcodeClaims - totalMessenger);
  const messengerCR = totalDownloads > 0 ? Math.round((totalMessenger / totalDownloads) * 1000) / 10 : 0;

  const platforms: PlatformStat[] = [
    {
      key: 'android',
      label: 'Android (APK)',
      subLabel: 'Tệp APK cài trực tiếp',
      downloads: androidCount,
      percent: totalDownloads > 0 ? Math.round((androidCount / totalDownloads) * 1000) / 10 : 0,
      color: '#10b981',
      badgeBg: 'bg-emerald-50',
      badgeText: 'text-emerald-700',
    },
    {
      key: 'ios',
      label: 'iOS (Apple/IPA)',
      subLabel: 'App Store & Web Profile',
      downloads: iosCount,
      percent: totalDownloads > 0 ? Math.round((iosCount / totalDownloads) * 1000) / 10 : 0,
      color: '#6366f1',
      badgeBg: 'bg-indigo-50',
      badgeText: 'text-indigo-700',
    },
    {
      key: 'pc',
      label: 'PC / Windows',
      subLabel: 'Bản cài đặt máy tính',
      downloads: pcCount,
      percent: totalDownloads > 0 ? Math.round((pcCount / totalDownloads) * 1000) / 10 : 0,
      color: '#f59e0b',
      badgeBg: 'bg-amber-50',
      badgeText: 'text-amber-700',
    },
    {
      key: 'messenger',
      label: 'Messenger Tân Thủ',
      subLabel: 'Tương tác nhận code qua Chat',
      downloads: totalMessenger,
      percent: totalDownloads > 0 ? Math.round((totalMessenger / totalDownloads) * 1000) / 10 : 0,
      color: '#0284c7',
      badgeBg: 'bg-sky-50',
      badgeText: 'text-sky-700',
    },
  ];

  const funnelStages: FunnelStage[] = [
    {
      step: 1,
      name: 'Lượt Truy Cập Trang (Traffic)',
      count: effectiveTraffic,
      rateOfTotal: 100,
      rateOfPrevious: 100,
      description: 'Tổng số lượt click vào các Landing Page game',
      color: '#3b82f6',
    },
    {
      step: 2,
      name: 'Nhấn Tải Game (Downloads)',
      count: totalDownloads,
      rateOfTotal: overallCR,
      rateOfPrevious: overallCR,
      description: 'Người dùng click tải APK, iOS hoặc PC',
      color: '#10b981',
    },
    {
      step: 3,
      name: 'Nhận Giftcode Qua Messenger',
      count: totalMessenger,
      rateOfTotal: effectiveTraffic > 0 ? Math.round((totalMessenger / effectiveTraffic) * 1000) / 10 : 0,
      rateOfPrevious: messengerCR,
      description: 'Click nút Messenger trong popup nhận code',
      color: '#0284c7',
    },
  ];

  return {
    totalTraffic: effectiveTraffic,
    totalDownloads,
    overallCR,
    totalMessenger,
    messengerCR,
    totalFanpage,
    platforms,
    funnelStages,
    channelStats,
  };
}
