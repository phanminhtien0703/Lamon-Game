import { CHANNELS, type ChannelConfig, type ChannelKey, type DailyTrackingItem } from '../types';

export interface ChannelDayCompare {
  key: ChannelKey;
  label: string;
  color: string;
  today: number;
  yesterday: number;
  diff: number;
  percent: number | null;
}

export interface TodayVsYesterdaySummary {
  hasData: boolean;
  isActualToday: boolean;
  todayDate: string;
  yesterdayDate: string;
  todayTotal: number;
  yesterdayTotal: number;
  diffTotal: number;
  diffPercent: number | null;
  targetToBeatYesterday: number;
  clicksNeeded: number;
  progressPercent: number;
  channels: ChannelDayCompare[];
  topGainer: ChannelDayCompare | null;
  topDropper: ChannelDayCompare | null;
}

function formatTodayDdMmYyyy(now = new Date()): string {
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
}

export function buildTodayVsYesterday(
  chronologicalItems: DailyTrackingItem[],
  channelsList: ChannelConfig[] = CHANNELS,
  now = new Date()
): TodayVsYesterdaySummary {
  if (chronologicalItems.length === 0) {
    return {
      hasData: false,
      isActualToday: false,
      todayDate: '--/--/----',
      yesterdayDate: '--/--/----',
      todayTotal: 0,
      yesterdayTotal: 0,
      diffTotal: 0,
      diffPercent: null,
      targetToBeatYesterday: 1,
      clicksNeeded: 1,
      progressPercent: 0,
      channels: [],
      topGainer: null,
      topDropper: null,
    };
  }

  const todayItem = chronologicalItems[chronologicalItems.length - 1];
  const yesterdayItem =
    chronologicalItems.length >= 2 ? chronologicalItems[chronologicalItems.length - 2] : null;

  const todayTotal = todayItem.total;
  const yesterdayTotal = yesterdayItem?.total ?? 0;
  const diffTotal = todayTotal - yesterdayTotal;
  const diffPercent =
    yesterdayTotal > 0 ? Math.round((diffTotal / yesterdayTotal) * 1000) / 10 : null;

  const targetToBeatYesterday = yesterdayTotal > 0 ? yesterdayTotal + 1 : 1;
  const clicksNeeded = Math.max(0, targetToBeatYesterday - todayTotal);
  const progressPercent = Math.min(
    100,
    Math.round((todayTotal / targetToBeatYesterday) * 100)
  );

  const channels: ChannelDayCompare[] = channelsList.map((ch) => {
    const t = Number(todayItem[ch.key]) || 0;
    const y = yesterdayItem ? (Number(yesterdayItem[ch.key]) || 0) : 0;
    const diff = t - y;
    const percent = y > 0 ? Math.round((diff / y) * 1000) / 10 : null;
    return {
      key: ch.key,
      label: ch.label,
      color: ch.color,
      today: t,
      yesterday: y,
      diff,
      percent,
    };
  }).sort((a, b) => b.today - a.today || b.diff - a.diff);

  const gainers = [...channels].filter((c) => c.diff > 0).sort((a, b) => b.diff - a.diff);
  const droppers = [...channels].filter((c) => c.diff < 0).sort((a, b) => a.diff - b.diff);

  return {
    hasData: true,
    isActualToday: todayItem.date === formatTodayDdMmYyyy(now),
    todayDate: todayItem.date,
    yesterdayDate: yesterdayItem?.date || 'Chưa có',
    todayTotal,
    yesterdayTotal,
    diffTotal,
    diffPercent,
    targetToBeatYesterday,
    clicksNeeded,
    progressPercent,
    channels,
    topGainer: gainers[0] || null,
    topDropper: droppers[0] || null,
  };
}
