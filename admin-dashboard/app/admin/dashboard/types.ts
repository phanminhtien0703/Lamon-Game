export type ChannelKey = string;

export interface DailyTrackingItem {
  date: string;
  total: number;
  [key: string]: string | number | undefined;
}

export interface ChannelConfig {
  key: ChannelKey;
  label: string;
  color: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

export const CHANNELS: ChannelConfig[] = [
  { key: 'direct', label: 'Trực tiếp', color: '#38bdf8', textColor: 'text-sky-500', bgColor: 'bg-sky-50', borderColor: 'border-sky-200' },
  { key: 'facebook', label: 'Facebook', color: '#3b82f6', textColor: 'text-blue-500', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' },
  { key: 'google', label: 'Google', color: '#ea4335', textColor: 'text-red-500', bgColor: 'bg-red-50', borderColor: 'border-red-200' },
  { key: 'internal', label: 'Nội bộ', color: '#6366f1', textColor: 'text-indigo-500', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200' },
  { key: 'kenhGameZ', label: 'KenhGameZ', color: '#f59e0b', textColor: 'text-amber-500', bgColor: 'bg-amber-50', borderColor: 'border-amber-200' },
  { key: 'other', label: 'Khác', color: '#a855f7', textColor: 'text-purple-500', bgColor: 'bg-purple-50', borderColor: 'border-purple-200' },
  { key: 'webGameLau', label: 'WebGameLau', color: '#10b981', textColor: 'text-emerald-500', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200' },
  { key: 'youtube', label: 'YouTube', color: '#e11d48', textColor: 'text-rose-600', bgColor: 'bg-rose-50', borderColor: 'border-rose-200' },
  { key: 'zalo', label: 'Zalo', color: '#06b6d4', textColor: 'text-cyan-500', bgColor: 'bg-cyan-50', borderColor: 'border-cyan-200' },
];

export type Granularity = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type DatePreset = 'ALL' | 'TODAY' | 'YESTERDAY' | '7D' | '14D' | '30D' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM';

export type ComparisonMode = 'NONE' | 'PREVIOUS_PERIOD' | 'YOY' | 'CUSTOM';

export interface DiffMetric {
  current: number;
  previous: number;
  diff: number;
  percent: number;
  isPositive: boolean;
  hasPrevious: boolean;
}

export interface GroupedTrackingItem {
  key: string;
  label: string;
  subLabel?: string;
  startDate: Date;
  endDate: Date;
  total: number;
  comparison?: Record<string, DiffMetric>;
  [key: string]: any;
}

export interface AggregatedTotals {
  grandTotal: number;
  comparison?: Record<string, DiffMetric>;
  [key: string]: any;
}

export type SortField = 'period' | 'total' | string;
export type SortDirection = 'asc' | 'desc';

export interface PlatformStat {
  key: 'android' | 'ios' | 'pc' | 'messenger';
  label: string;
  subLabel: string;
  downloads: number;
  percent: number;
  color: string;
  badgeBg: string;
  badgeText: string;
}

export interface FunnelStage {
  step: number;
  name: string;
  count: number;
  rateOfTotal: number;
  rateOfPrevious: number;
  description: string;
  color: string;
}

export interface ChannelConversionStat {
  key: ChannelKey;
  label: string;
  color: string;
  traffic: number;
  downloads: number;
  conversionRate: number;
  messengerClicks: number;
}

