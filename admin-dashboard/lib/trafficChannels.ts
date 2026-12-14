import type { ChannelConfig, DailyTrackingItem } from '@/app/admin/dashboard/types';

const PALETTE = [
  '#22d3ee', // cyan
  '#f472b6', // pink
  '#a3e635', // lime
  '#fb923c', // orange
  '#c084fc', // violet
  '#2dd4bf', // teal
  '#facc15', // yellow
  '#60a5fa', // sky
];

export const DEFAULT_CHANNELS: ChannelConfig[] = [
  { key: 'direct', label: 'Direct', color: '#38bdf8', textColor: 'text-sky-500', bgColor: 'bg-sky-50', borderColor: 'border-sky-200' },
  { key: 'facebook', label: 'Facebook', color: '#3b82f6', textColor: 'text-blue-500', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' },
  { key: 'google', label: 'Google', color: '#ea4335', textColor: 'text-red-500', bgColor: 'bg-red-50', borderColor: 'border-red-200' },
  { key: 'internal', label: 'Internal', color: '#6366f1', textColor: 'text-indigo-500', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200' },
  { key: 'kenhGameZ', label: 'KenhGameZ', color: '#f59e0b', textColor: 'text-amber-500', bgColor: 'bg-amber-50', borderColor: 'border-amber-200' },
  { key: 'webGameLau', label: 'WebGameLau', color: '#10b981', textColor: 'text-emerald-500', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200' },
  { key: 'youtube', label: 'YouTube', color: '#e11d48', textColor: 'text-rose-600', bgColor: 'bg-rose-50', borderColor: 'border-rose-200' },
  { key: 'zalo', label: 'Zalo', color: '#06b6d4', textColor: 'text-cyan-500', bgColor: 'bg-cyan-50', borderColor: 'border-cyan-200' },
  { key: 'other', label: 'Other', color: '#a855f7', textColor: 'text-purple-500', bgColor: 'bg-purple-50', borderColor: 'border-purple-200' },
];

const DEFAULT_BY_KEY = new Map(DEFAULT_CHANNELS.map((c) => [c.key, c]));

const CANONICAL_BRAND_MAP: Record<string, string> = {
  direct: 'Direct',
  tructiep: 'Direct',
  facebook: 'Facebook',
  fb: 'Facebook',
  google: 'Google',
  gg: 'Google',
  internal: 'Internal',
  noibo: 'Internal',
  lamongame: 'Internal',
  kenhgamez: 'KenhGameZ',
  webgamelau: 'WebGameLau',
  youtube: 'YouTube',
  yt: 'YouTube',
  youtu: 'YouTube',
  tiktok: 'TikTok',
  zalo: 'Zalo',
  chatgpt: 'ChatGPT',
  messenger: 'Messenger',
  other: 'Other',
  khac: 'Other',
};

const DEFAULT_CHANNEL_KEYS = new Set(DEFAULT_CHANNELS.map((c) => c.key));
const MIN_DYNAMIC_CHANNEL_CLICKS = 3;

// Trình duyệt & công cụ tìm kiếm nhỏ gộp chung vào Other
const NOISE_BROWSER_SEARCH_SLUGS = new Set([
  'coccoc', 'brave', 'bing', 'duckduckgo', 'yahoo', 'yandex', 'baidu',
  'ecosia', 'ask', 'aol', 'msn', 'sogou', 'naver', 'daum', 'qwant', 'startpage',
  'perplexity', 'claude', 'copilot', 'gemini',
  'opera', 'firefox', 'safari', 'edge', 'chrome', 'chromium',
]);

const RESERVED_KEYS = new Set([
  'date', 'key', 'label', 'subLabel', 'startDate', 'endDate',
  'total', 'comparison', 'grandTotal', 'channels', 'period',
]);

function pickColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

export function normalizeSlug(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * Kiểm tra host nội bộ / máy dev (`localhost`, `127.0.0.1`, LAN IP...) để loại khỏi thống kê.
 */
export function isLocalDevHost(rawInput: string): boolean {
  let s = String(rawInput || '').trim().replace(/^source\s+/i, '').toLowerCase();
  if (!s) return false;
  try {
    if (s.includes('://')) s = new URL(s).hostname.toLowerCase();
  } catch {
    // Ignore invalid URL wrapper
  }
  s = s.replace(/^\[([^\]]+)\](?::\d+)?$/, '$1');
  if ((s.match(/:/g) || []).length === 1) {
    s = s.replace(/:\d+$/, '');
  }
  return (
    s === 'localhost' ||
    s.endsWith('.localhost') ||
    s === '::1' ||
    s === '0.0.0.0' ||
    /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(s) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(s) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(s) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(s)
  );
}

/**
 * Rút gọn tên miền bỏ phần đuôi TLD (.com, .net, .online, .co.kr, ...)
 * Ví dụ: `kenhgamez.net`, `kenhgamez.com`, `kenhgamez.cc` -> `KenhGameZ`;
 * `gamemoira.online`, `gamemoira.com` -> `Gamemoira`; trình duyệt/search nhỏ -> `Other`.
 */
export function extractBrandName(rawInput: string): string {
  const s = rawInput.trim();
  if (!s) return 'Other';
  const low = s.toLowerCase();

  let stem = low.replace(/^(www|m|l|lm|mobile|en|vi|vn|search|mail|app|news|web)\./, '');
  if (stem.includes('.')) {
    stem = stem.replace(/(?:\.(?:co|com|net|org|edu|gov)\.[a-z]{2}|\.[a-z0-9-]{2,15})$/, '');
    if (stem.includes('.')) {
      const parts = stem.split('.').filter(Boolean);
      stem = parts[parts.length - 1] || stem;
    }
  }

  const slug = normalizeSlug(stem);
  if (NOISE_BROWSER_SEARCH_SLUGS.has(slug)) {
    return 'Other';
  }
  if (CANONICAL_BRAND_MAP[slug]) {
    return CANONICAL_BRAND_MAP[slug];
  }
  if (!stem) return 'Other';
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

export function makeSafeChannelKey(label: string): string {
  const cleaned = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  if (!cleaned || RESERVED_KEYS.has(cleaned)) return `src_${cleaned || 'unknown'}`;
  return `src_${cleaned}`;
}

export function toChannelConfig(rawLabel: string): ChannelConfig {
  const brand = extractBrandName(rawLabel);
  const slug = normalizeSlug(brand);
  if (slug === 'direct') return DEFAULT_BY_KEY.get('direct')!;
  if (slug === 'facebook') return DEFAULT_BY_KEY.get('facebook')!;
  if (slug === 'google') return DEFAULT_BY_KEY.get('google')!;
  if (slug === 'internal') return DEFAULT_BY_KEY.get('internal')!;
  if (slug === 'kenhgamez') return DEFAULT_BY_KEY.get('kenhGameZ')!;
  if (slug === 'webgamelau') return DEFAULT_BY_KEY.get('webGameLau')!;
  if (slug === 'youtube') return DEFAULT_BY_KEY.get('youtube')!;
  if (slug === 'zalo') return DEFAULT_BY_KEY.get('zalo')!;
  if (slug === 'other') return DEFAULT_BY_KEY.get('other')!;

  return {
    key: makeSafeChannelKey(brand),
    label: brand,
    color: pickColor(brand.toLowerCase()),
    textColor: 'text-cyan-400',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
  };
}

export function resolveChannelFromHeader(headerCell: string): ChannelConfig | null {
  const cleanedRaw = headerCell.trim().replace(/^source\s+/i, '');
  const c = cleanedRaw.toLowerCase();
  if (
    !cleanedRaw ||
    c.includes('date') ||
    c.includes('ngày') ||
    c.includes('tổng cộng') ||
    c === 'total' ||
    c === 'source' ||
    isLocalDevHost(cleanedRaw)
  ) {
    return null;
  }
  return toChannelConfig(cleanedRaw);
}

export function detectSourceFromRawRow(pageUrl: string, referrer: string): string | null {
  try {
    const m = String(pageUrl || '').match(/[?&]utm_source=([^&#]+)/i);
    if (m && m[1]) {
      const utmVal = decodeURIComponent(m[1]).trim();
      if (isLocalDevHost(utmVal)) return null;
      return extractBrandName(utmVal);
    }
  } catch {
    // Ignore malformed query encoding
  }

  const refText = String(referrer || '').trim();
  if (!refText || refText.toLowerCase() === 'không có') return 'Direct';

  const hostMatch = refText.match(/^https?:\/\/([^/:?#]+)/i);
  if (!hostMatch || !hostMatch[1]) return 'Other';
  if (isLocalDevHost(hostMatch[1])) return null;

  return extractBrandName(hostMatch[1]);
}

export function parseRawTimeDdMmYyyy(rawTime: string): string | null {
  const s = String(rawTime || '').trim();
  if (!s) return null;
  const dmY = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dmY) {
    return `${dmY[1].padStart(2, '0')}/${dmY[2].padStart(2, '0')}/${dmY[3]}`;
  }
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return `${iso[3]}/${iso[2]}/${iso[1]}`;
  }
  return null;
}

function findMatchingExistingChannel(sourceLabel: string, channels: ChannelConfig[]): ChannelConfig | null {
  const targetSlug = normalizeSlug(extractBrandName(sourceLabel));
  for (const ch of channels) {
    const chSlug = normalizeSlug(extractBrandName(ch.label));
    if (chSlug === targetSlug) return ch;
  }
  return null;
}

function collapseSmallDynamicChannels(
  items: DailyTrackingItem[],
  channels: ChannelConfig[],
  minClicks = MIN_DYNAMIC_CHANNEL_CLICKS
): { items: DailyTrackingItem[]; channels: ChannelConfig[] } {
  const totalsByKey = new Map<string, number>();
  items.forEach((it) => {
    channels.forEach((c) => {
      totalsByKey.set(c.key, (totalsByKey.get(c.key) || 0) + (Number(it[c.key]) || 0));
    });
  });

  const droppedKeys = new Set<string>();
  const keptChannels: ChannelConfig[] = [];
  channels.forEach((c) => {
    const total = totalsByKey.get(c.key) || 0;
    if (!DEFAULT_CHANNEL_KEYS.has(c.key) && total < minClicks) {
      droppedKeys.add(c.key);
    } else {
      keptChannels.push(c);
    }
  });

  const putOtherLast = (list: ChannelConfig[]) => [
    ...list.filter((c) => c.key !== 'other'),
    ...list.filter((c) => c.key === 'other'),
  ];

  if (droppedKeys.size === 0) {
    return { items, channels: putOtherLast(channels) };
  }

  if (!keptChannels.some((c) => c.key === 'other')) {
    keptChannels.push(DEFAULT_BY_KEY.get('other')!);
  }

  const updatedItems = items.map((it) => {
    const copy: DailyTrackingItem = { ...it };
    let extraOther = 0;
    droppedKeys.forEach((k) => {
      extraOther += Number(copy[k]) || 0;
      delete copy[k];
    });
    copy.other = (Number(copy.other) || 0) + extraOther;
    return copy;
  });

  return { items: updatedItems, channels: putOtherLast(keptChannels) };
}

/**
 * Tự động phát hiện các nền tảng/website mới từ sheet raw `notify-website-lamon-game-bot`
 * khi chúng chưa có cột riêng trên tab `dashboard`.
 */
export function mergeDynamicRawSources(
  dashboardItems: DailyTrackingItem[],
  baseChannels: ChannelConfig[],
  rawRows: string[][]
): { items: DailyTrackingItem[]; channels: ChannelConfig[] } {
  if (!rawRows || rawRows.length < 2) {
    return collapseSmallDynamicChannels(dashboardItems, baseChannels);
  }

  const header = rawRows[0].map((h) => h.trim().toLowerCase());
  const timeIdx = Math.max(0, header.findIndex((h) => h.includes('time') || h.includes('thời gian')));
  const urlIdx = header.findIndex((h) => h === 'url' || h.includes('trang')) !== -1
    ? header.findIndex((h) => h === 'url' || h.includes('trang'))
    : 1;
  const refIdx = header.findIndex((h) => h.includes('referrer') || h.includes('nguồn')) !== -1
    ? header.findIndex((h) => h.includes('referrer') || h.includes('nguồn'))
    : 8;

  const existingDashboardKeys = new Set(baseChannels.map((c) => c.key));
  const channels = [...baseChannels];
  const itemByDate = new Map<string, DailyTrackingItem>();
  dashboardItems.forEach((it) => {
    itemByDate.set(it.date, { ...it });
  });

  const addedCounts = new Map<string, Record<string, number>>();
  const dateRowExists = new Set(dashboardItems.map((it) => it.date));

  for (let r = 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    const dateKey = parseRawTimeDdMmYyyy(row[timeIdx] || '');
    if (!dateKey) continue;

    const sourceLabel = detectSourceFromRawRow(row[urlIdx] || '', row[refIdx] || '');
    if (!sourceLabel) continue;
    const isDashboardDate = dateRowExists.has(dateKey);

    let ch = findMatchingExistingChannel(sourceLabel, channels);
    if (!ch) {
      ch = toChannelConfig(sourceLabel);
      const otherIdx = channels.findIndex((c) => c.key === 'other');
      if (otherIdx >= 0) channels.splice(otherIdx, 0, ch);
      else channels.push(ch);
    } else if (isDashboardDate && existingDashboardKeys.has(ch.key)) {
      continue;
    }

    if (!addedCounts.has(dateKey)) addedCounts.set(dateKey, {});
    const map = addedCounts.get(dateKey)!;
    map[ch.key] = (map[ch.key] || 0) + 1;
  }

  addedCounts.forEach((countsByKey, dateKey) => {
    let item = itemByDate.get(dateKey);
    const existed = Boolean(item);
    if (!item) {
      item = { date: dateKey, total: 0 };
      channels.forEach((c) => {
        item![c.key] = 0;
      });
      itemByDate.set(dateKey, item);
    }

    let dayAddedSum = 0;
    Object.entries(countsByKey).forEach(([k, cnt]) => {
      item![k] = (Number(item![k]) || 0) + cnt;
      dayAddedSum += cnt;
    });

    if (existed) {
      const curOther = Number(item.other) || 0;
      const deducted = Math.min(curOther, dayAddedSum);
      item.other = curOther - deducted;
      if (dayAddedSum > deducted) {
        item.total = (Number(item.total) || 0) + (dayAddedSum - deducted);
      }
    } else {
      item.total = (Number(item.total) || 0) + dayAddedSum;
    }
  });

  const mergedItems = Array.from(itemByDate.values()).map((it) => {
    const normalized: DailyTrackingItem = { ...it };
    channels.forEach((c) => {
      if (typeof normalized[c.key] !== 'number') {
        normalized[c.key] = 0;
      }
    });
    return normalized;
  });

  mergedItems.sort((a, b) => {
    const [da, ma, ya] = a.date.split('/').map(Number);
    const [db, mb, yb] = b.date.split('/').map(Number);
    return new Date(yb, mb - 1, db).getTime() - new Date(ya, ma - 1, da).getTime();
  });

  return collapseSmallDynamicChannels(mergedItems, channels);
}
