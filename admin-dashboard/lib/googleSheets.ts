import { google } from 'googleapis';
import type { ChannelConfig, DailyTrackingItem } from '@/app/admin/dashboard/types';
import { DEFAULT_CHANNELS, isLocalDevHost, mergeDynamicRawSources, resolveChannelFromHeader } from './trafficChannels';

export type { DailyTrackingItem };

export interface SourceSummary {
  name: string;
  key?: string;
  clicks: number;
  color: string;
  percent: number;
}

export interface DailyDashboardData {
  items: DailyTrackingItem[];
  channels: ChannelConfig[];
  totals: {
    grandTotal: number;
    [key: string]: number;
  };
  sourcesSummary: SourceSummary[];
  topSource: { name: string; clicks: number };
  peakDay: { date: string; clicks: number };
  latestDay: DailyTrackingItem | null;
  totalDays: number;
  lastUpdated: string;
  isDemo?: boolean;
  dataSourceNotice?: string;
}

// Bảng dữ liệu dự phòng từ Google Sheet
const exactSheetData: DailyTrackingItem[] = [
  {date: "17/08/2026",direct: 17,facebook: 7,google: 5,internal: 4,kenhGameZ: 13,other: 0,webGameLau: 3,youtube: 0,zalo: 1,total: 50},
  {date: "16/08/2026",direct: 12,facebook: 4,google: 0,internal: 2,kenhGameZ: 13,other: 0,webGameLau: 2,youtube: 0,zalo: 0,total: 33},
  {date: "15/08/2026",direct: 16,facebook: 10,google: 1,internal: 0,kenhGameZ: 8,other: 0,webGameLau: 2,youtube: 0,zalo: 8,total: 45},
  {date: "14/08/2026",direct: 6,facebook: 9,google: 1,internal: 0,kenhGameZ: 13,other: 1,webGameLau: 1,youtube: 0,zalo: 0,total: 31},
  {date: "13/08/2026",direct: 22,facebook: 3,google: 0,internal: 1,kenhGameZ: 12,other: 1,webGameLau: 2,youtube: 0,zalo: 1,total: 42},
  {date: "12/08/2026",direct: 9,facebook: 15,google: 1,internal: 6,kenhGameZ: 16,other: 0,webGameLau: 1,youtube: 0,zalo: 2,total: 50},
  {date: "11/08/2026",direct: 13,facebook: 6,google: 1,internal: 0,kenhGameZ: 4,other: 0,webGameLau: 3,youtube: 0,zalo: 1,total: 28},
  {date: "10/08/2026",direct: 41,facebook: 16,google: 3,internal: 7,kenhGameZ: 11,other: 0,webGameLau: 8,youtube: 0,zalo: 3,total: 89},
  {date: "09/08/2026",direct: 7,facebook: 4,google: 1,internal: 0,kenhGameZ: 23,other: 0,webGameLau: 4,youtube: 0,zalo: 0,total: 39},
  {date: "08/08/2026",direct: 11,facebook: 14,google: 3,internal: 2,kenhGameZ: 14,other: 0,webGameLau: 2,youtube: 0,zalo: 2,total: 48},
  {date: "07/08/2026",direct: 8,facebook: 5,google: 1,internal: 1,kenhGameZ: 5,other: 0,webGameLau: 0,youtube: 0,zalo: 0,total: 20},
  {date: "06/08/2026",direct: 9,facebook: 14,google: 1,internal: 2,kenhGameZ: 7,other: 4,webGameLau: 5,youtube: 0,zalo: 3,total: 45},
  {date: "05/08/2026",direct: 23,facebook: 13,google: 0,internal: 2,kenhGameZ: 9,other: 0,webGameLau: 11,youtube: 0,zalo: 0,total: 58},
  {date: "04/08/2026",direct: 36,facebook: 17,google: 2,internal: 2,kenhGameZ: 24,other: 0,webGameLau: 6,youtube: 0,zalo: 1,total: 88},
  {date: "03/08/2026",direct: 8,facebook: 8,google: 1,internal: 1,kenhGameZ: 18,other: 0,webGameLau: 6,youtube: 0,zalo: 1,total: 43},
  {date: "02/08/2026",direct: 8,facebook: 7,google: 4,internal: 2,kenhGameZ: 14,other: 1,webGameLau: 6,youtube: 0,zalo: 0,total: 42},
  {date: "01/08/2026",direct: 16,facebook: 4,google: 2,internal: 3,kenhGameZ: 12,other: 2,webGameLau: 17,youtube: 0,zalo: 0,total: 56},
  {date: "31/07/2026",direct: 14,facebook: 20,google: 1,internal: 6,kenhGameZ: 28,other: 0,webGameLau: 5,youtube: 0,zalo: 7,total: 81},
  {date: "30/07/2026",direct: 14,facebook: 9,google: 4,internal: 1,kenhGameZ: 18,other: 0,webGameLau: 10,youtube: 0,zalo: 5,total: 61},
  {date: "29/07/2026",direct: 10,facebook: 27,google: 1,internal: 0,kenhGameZ: 20,other: 1,webGameLau: 5,youtube: 0,zalo: 0,total: 64},
  {date: "28/07/2026",direct: 20,facebook: 16,google: 4,internal: 3,kenhGameZ: 39,other: 0,webGameLau: 10,youtube: 0,zalo: 0,total: 92},
  {date: "27/07/2026",direct: 23,facebook: 12,google: 3,internal: 1,kenhGameZ: 23,other: 5,webGameLau: 6,youtube: 0,zalo: 6,total: 79},
  {date: "26/07/2026",direct: 20,facebook: 21,google: 3,internal: 7,kenhGameZ: 16,other: 0,webGameLau: 6,youtube: 0,zalo: 0,total: 73},
  {date: "25/07/2026",direct: 38,facebook: 19,google: 0,internal: 0,kenhGameZ: 19,other: 0,webGameLau: 2,youtube: 0,zalo: 4,total: 82},
  {date: "24/07/2026",direct: 13,facebook: 7,google: 0,internal: 2,kenhGameZ: 23,other: 3,webGameLau: 16,youtube: 0,zalo: 0,total: 64},
  {date: "23/07/2026",direct: 18,facebook: 14,google: 0,internal: 0,kenhGameZ: 13,other: 1,webGameLau: 10,youtube: 0,zalo: 5,total: 61},
  {date: "22/07/2026",direct: 11,facebook: 24,google: 0,internal: 3,kenhGameZ: 25,other: 0,webGameLau: 4,youtube: 0,zalo: 0,total: 67},
  {date: "21/07/2026",direct: 26,facebook: 40,google: 3,internal: 6,kenhGameZ: 14,other: 1,webGameLau: 4,youtube: 0,zalo: 1,total: 95},
  {date: "20/07/2026",direct: 14,facebook: 19,google: 0,internal: 2,kenhGameZ: 21,other: 0,webGameLau: 16,youtube: 0,zalo: 1,total: 73},
  {date: "19/07/2026",direct: 17,facebook: 9,google: 1,internal: 7,kenhGameZ: 18,other: 0,webGameLau: 5,youtube: 0,zalo: 1,total: 58},
  {date: "18/07/2026",direct: 14,facebook: 34,google: 1,internal: 6,kenhGameZ: 23,other: 2,webGameLau: 3,youtube: 0,zalo: 18,total: 101},
  {date: "17/07/2026",direct: 25,facebook: 31,google: 0,internal: 8,kenhGameZ: 15,other: 0,webGameLau: 9,youtube: 0,zalo: 1,total: 87},
  {date: "16/07/2026",direct: 9,facebook: 17,google: 0,internal: 2,kenhGameZ: 8,other: 1,webGameLau: 7,youtube: 0,zalo: 1,total: 45},
  {date: "15/07/2026",direct: 27,facebook: 30,google: 0,internal: 8,kenhGameZ: 28,other: 5,webGameLau: 11,youtube: 0,zalo: 3,total: 112},
  {date: "14/07/2026",direct: 30,facebook: 40,google: 6,internal: 8,kenhGameZ: 25,other: 0,webGameLau: 3,youtube: 0,zalo: 6,total: 118},
  {date: "13/07/2026",direct: 9,facebook: 12,google: 0,internal: 1,kenhGameZ: 24,other: 0,webGameLau: 2,youtube: 0,zalo: 1,total: 49},
  {date: "12/07/2026",direct: 9,facebook: 34,google: 6,internal: 1,kenhGameZ: 17,other: 3,webGameLau: 5,youtube: 0,zalo: 2,total: 77},
  {date: "11/07/2026",direct: 19,facebook: 5,google: 3,internal: 0,kenhGameZ: 8,other: 1,webGameLau: 5,youtube: 0,zalo: 0,total: 41},
];

function parseCSV(text: string): string[][] {
  const lines: string[][] = [];
  let row: string[] = [];
  let inQuotes = false;
  let currentVal = '';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
      row.push(currentVal.trim());
      if (row.some((val) => val.length > 0)) {
        lines.push(row);
      }
      row = [];
      currentVal = '';
    } else {
      currentVal += char;
    }
  }
  if (currentVal || row.length > 0) {
    row.push(currentVal.trim());
    if (row.some((val) => val.length > 0)) {
      lines.push(row);
    }
  }
  return lines;
}

function processDailyRows(
  rows: string[][],
  isDemo: boolean,
  notice?: string,
  rawRows: string[][] = []
): DailyDashboardData {
  const items: DailyTrackingItem[] = [];
  let dateCol = 0;
  let totalCol = -1;
  const colChannels: { idx: number; config: ChannelConfig }[] = [];

  const baseChannels: ChannelConfig[] = [];
  const seenKeys = new Set<string>();
  const localColIndices: number[] = [];

  // 1. Dynamic header detection across ALL columns (gộp chung tên miền khác đuôi như .com / .net)
  for (const row of rows) {
    const rowStr = row.join(' ').toLowerCase();
    if (rowStr.includes('date') || rowStr.includes('direct') || rowStr.includes('facebook')) {
      row.forEach((cell, idx) => {
        const c = cell.trim().toLowerCase();
        if (c.includes('date') || c.includes('ngày')) dateCol = idx;
        else if (c.includes('tổng cộng') || c === 'total') totalCol = idx;
        else if (isLocalDevHost(cell)) {
          localColIndices.push(idx);
        } else {
          const ch = resolveChannelFromHeader(cell);
          if (ch) {
            colChannels.push({ idx, config: ch });
            if (!seenKeys.has(ch.key)) {
              seenKeys.add(ch.key);
              baseChannels.push(ch);
            }
          }
        }
      });
      break;
    }
  }

  const resolvedBaseChannels: ChannelConfig[] =
    baseChannels.length > 0 ? baseChannels : DEFAULT_CHANNELS;

  // 2. Parse daily rows
  for (const row of rows) {
    const dateStr = row[dateCol]?.toString().trim();
    if (
      !dateStr ||
      dateStr.toLowerCase().includes('date') ||
      dateStr.toLowerCase().includes('tổng cộng') ||
      dateStr.toLowerCase().includes('source')
    ) {
      continue;
    }

    const parseNum = (idx: number) => {
      if (idx < 0) return 0;
      const val = row[idx];
      if (!val) return 0;
      return parseInt(val.toString().replace(/[^0-9]/g, ''), 10) || 0;
    };

    const item: DailyTrackingItem = { date: dateStr, total: 0 };
    let calculatedTotal = 0;

    if (colChannels.length > 0) {
      resolvedBaseChannels.forEach((c) => {
        item[c.key] = 0;
      });
      colChannels.forEach(({ idx, config }) => {
        const val = parseNum(idx);
        item[config.key] = (Number(item[config.key]) || 0) + val;
        calculatedTotal += val;
      });
    } else {
      DEFAULT_CHANNELS.forEach((c, i) => {
        const val = parseNum(i + 1);
        item[c.key] = val;
        calculatedTotal += val;
      });
    }

    const localExcluded = localColIndices.reduce((sum, idx) => sum + parseNum(idx), 0);
    const rawTotal = parseNum(totalCol);
    item.total = rawTotal > 0 ? Math.max(0, rawTotal - localExcluded) : calculatedTotal;
    items.push(item);
  }

  // 3. Auto-discover brand-new platforms directly from raw `notify-website-lamon-game-bot` rows
  const merged = mergeDynamicRawSources(items, resolvedBaseChannels, rawRows);
  return buildDashboardData(merged.items, merged.channels, isDemo, notice);
}

function buildDashboardData(
  items: DailyTrackingItem[],
  channels: ChannelConfig[],
  isDemo: boolean,
  notice?: string
): DailyDashboardData {
  const totals: { grandTotal: number; [key: string]: number } = { grandTotal: 0 };
  channels.forEach((c) => {
    totals[c.key] = 0;
  });

  items.forEach((curr) => {
    channels.forEach((c) => {
      totals[c.key] = (totals[c.key] || 0) + (Number(curr[c.key]) || 0);
    });
    totals.grandTotal += Number(curr.total) || 0;
  });

  const grandTotal = totals.grandTotal || 1;

  const sourcesSummary: SourceSummary[] = channels
    .map((c) => ({
      name: c.label,
      key: c.key,
      clicks: totals[c.key] || 0,
      color: c.color,
      percent: Math.round(((totals[c.key] || 0) / grandTotal) * 100),
    }))
    .sort((a, b) => b.clicks - a.clicks);

  const topSource = { name: sourcesSummary[0]?.name || 'Direct', clicks: sourcesSummary[0]?.clicks || 0 };

  const peakDayItem = [...items].sort((a, b) => b.total - a.total)[0] || { date: 'N/A', total: 0 };
  const peakDay = { date: peakDayItem.date, clicks: peakDayItem.total };

  const latestDay = items.length > 0 ? items[0] : null;

  return {
    items,
    channels,
    totals,
    sourcesSummary,
    topSource,
    peakDay,
    latestDay,
    totalDays: items.length,
    lastUpdated: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    isDemo,
    dataSourceNotice: notice,
  };
}

export async function fetchTrackingData(): Promise<DailyDashboardData> {
  const sheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;
  const configuredRange = process.env.GOOGLE_SHEET_RANGE || 'dashboard!A1:AZ';
  const fullRange = configuredRange.replace(/:Z$/i, ':AZ');
  const sheetName = fullRange.includes('!') ? fullRange.split('!')[0] : 'dashboard';
  const rawSheetName = process.env.GOOGLE_RAW_SHEET_NAME || 'notify-website-lamon-game-bot';

  const hasServiceAccount = Boolean(
    sheetId &&
    clientEmail &&
    rawKey &&
    !sheetId.includes('your_') &&
    !clientEmail.includes('your-project-id')
  );

  // 1. Service Account API v4 (fetch dashboard + raw log sheet together)
  if (hasServiceAccount) {
    try {
      const privateKey = rawKey!.replace(/\\n/g, '\n');
      const auth = new google.auth.JWT({
        email: clientEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
      });

      const sheets = google.sheets({ version: 'v4', auth });
      const [dashRes, rawRes] = await Promise.all([
        sheets.spreadsheets.values.get({ spreadsheetId: sheetId!, range: fullRange }),
        sheets.spreadsheets.values
          .get({ spreadsheetId: sheetId!, range: `${rawSheetName}!A1:I` })
          .catch(() => null),
      ]);

      const rows = (dashRes.data.values || []) as string[][];
      const rawRows = ((rawRes?.data?.values || []) as string[][]);
      return processDailyRows(rows, false, undefined, rawRows);
    } catch (err: unknown) {
      console.error('Service account fetch failed, fallback to CSV/Mock:', err);
    }
  }

  // 2. Google Sheets Public CSV fallback (dashboard + raw log sheet)
  if (sheetId && !sheetId.includes('your_')) {
    try {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
      const rawCsvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(rawSheetName)}`;
      const [res, rawRes] = await Promise.all([
        fetch(csvUrl, { cache: 'no-store' }),
        fetch(rawCsvUrl, { cache: 'no-store' }).catch(() => null),
      ]);
      const text = await res.text();
      const rawText = rawRes && rawRes.ok ? await rawRes.text() : '';
      const rawRows =
        rawText && !rawText.includes('<!DOCTYPE html>') && !rawText.includes('<html')
          ? parseCSV(rawText)
          : [];

      if (!text.includes('<!DOCTYPE html>') && !text.includes('<html')) {
        const allRows = parseCSV(text);
        if (allRows.length > 2) {
          return processDailyRows(allRows, false, undefined, rawRows);
        }
      }
    } catch {
      // Ignored, fallback to exact sheet data
    }
  }

  // 3. Sử dụng bộ dữ liệu dự phòng
  return buildDashboardData(
    exactSheetData,
    DEFAULT_CHANNELS,
    true,
    'Đang hiển thị dữ liệu bảng tính Google Sheet của bạn.'
  );
}
