/**
 * Tách bài đăng sự kiện fanpage (dạng ⏰ THỜI GIAN / 💢 PHẠM VI / 🌟 QUY TẮC / 💌 GÓI QUÀ / 💥 MỐC ...)
 * thành dữ liệu có cấu trúc, và chuyển qua lại với 1 dòng của tab "SỰ KIỆN FANPAGE".
 * Chỉ chứa hàm thuần (không phụ thuộc server) để dùng được cả ở client lẫn server.
 */

export interface EventItem {
  name: string;
  qty: string;
}

export interface EventTier {
  label: string;
  items: EventItem[];
}

export interface EventPackage {
  name: string;
  tiers: EventTier[];
}

export interface EventBonus {
  label: string;
  items: EventItem[];
}

export interface ParsedEvent {
  id: string;
  title: string;
  tag: string;
  /** "YYYY-MM-DD HH:mm" (giờ Việt Nam) hoặc '' nếu không tách được */
  start: string;
  end: string;
  scope: string;
  rules: string[];
  packages: EventPackage[];
  bonus: EventBonus | null;
  notes: string[];
  warnings: string[];
}

/** Thứ tự cột của tab "SỰ KIỆN FANPAGE" (chỉ ghi/đọc theo đúng thứ tự này). */
export const EVENT_SHEET_HEADERS = [
  'ID',
  'TÊN SỰ KIỆN',
  'NHÃN',
  'BẮT ĐẦU',
  'KẾT THÚC',
  'PHẠM VI',
  'QUY TẮC',
  'GÓI QUÀ',
  'QUÀ NHẬN THÊM',
  'GHI CHÚ',
] as const;

/** Cảnh báo bắt đầu bằng chuỗi này nghĩa là tên vật phẩm bị biến đổi -> KHÔNG cho lưu. */
export const ITEM_RENAMED_PREFIX = 'Tên vật phẩm bị thay đổi:';

const UNREAD_PREFIX = 'Dòng quà chưa đọc được:';

/** Lỗi làm mất quà nếu vẫn lưu: còn dòng quà chưa đọc được, hoặc có gói/mốc trống. */
export function getRewardErrors(ev: ParsedEvent): string[] {
  const errors: string[] = [];
  if (ev.warnings.some((w) => w.startsWith(UNREAD_PREFIX))) errors.push('Còn dòng quà chưa đọc được');
  if (ev.packages.some((p) => p.tiers.length === 0 || p.tiers.some((t) => t.items.length === 0))) errors.push('Có gói/mốc không có vật phẩm');
  // Trùng tên mốc trong 1 gói = đã sót dòng tên gói, các gói bị dính vào nhau
  if (ev.packages.some((p) => new Set(p.tiers.map((t) => t.label)).size < p.tiers.length)) errors.push('Có gói bị lặp tên mốc (kiểm tra các dòng tên gói)');
  return errors;
}

const EMOJI_RE = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;

function stripEmoji(s: string): string {
  return s.replace(EMOJI_RE, '').replace(/\s+/g, ' ').trim();
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function pad2(n: number | string): string {
  return String(n).padStart(2, '0');
}

/** "00H00 ngày 21/12/2026" -> "2026-12-21 00:00" */
function parseViDateTime(text: string): string {
  const m = text.match(/(\d{1,2})\s*[Hh:]\s*(\d{2})?\s*(?:ngày|ngay)?\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})/);
  if (!m) return '';
  return `${m[5]}-${pad2(m[4])}-${pad2(m[3])} ${pad2(m[1])}:${pad2(m[2] || '00')}`;
}

export function parseItems(text: string): EventItem[] {
  return text
    .split(/[,;]\s*|\s+\+\s+/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => {
      // Chỉ nhận dấu * hoặc × làm dấu số lượng. KHÔNG nhận chữ x/X: nhiều vật phẩm có tên kết thúc bằng "X2" (vd. "Đan Tăng ST X2").
      const m = raw.match(/^(.*?)\s*[*×]\s*([\d.,]+[KkMm]?)\s*$/);
      if (m && m[1].trim()) return { name: m[1].trim(), qty: m[2].trim() };
      return { name: raw, qty: '' };
    });
}

function formatItems(items: EventItem[]): string {
  return items.map((it) => (it.qty ? `${it.name}*${it.qty}` : it.name)).join(', ');
}

function normalizeTierLabel(label: string): string {
  const m = label.match(/^m[ốo]c\s*(.+)$/i);
  return m ? `Mốc ${m[1].trim().toUpperCase()}` : label.trim();
}

function normalizePackageName(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim();
  if (!clean) return clean;
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/** Tên khung gom các mốc thưởng "Hoàn Thành X/Y tầng". */
const FLOOR_BONUS_NAME = 'Phần thưởng nhận thêm';
const FLOOR_RE = /^Tầng (\d+)$/;

export function parseEventPost(raw: string): ParsedEvent {
  const warnings: string[] = [];
  const lines = raw
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim());

  const ev: ParsedEvent = {
    id: '',
    title: '',
    tag: '',
    start: '',
    end: '',
    scope: '',
    rules: [],
    packages: [],
    bonus: null,
    notes: [],
    warnings,
  };

  // --- Tiêu đề: dòng đầu tiên có chữ, bỏ emoji, [HOT]_ ...
  const firstLine = lines.find((l) => stripEmoji(l).replace(/[-_=\s]/g, '') !== '') || '';
  let title = stripEmoji(firstLine).replace(/^[_\s]+|[_\s]+$/g, '');
  const tagMatch = title.match(/^\[([^\]]+)\]\s*[_\-:]*\s*/);
  if (tagMatch) {
    ev.tag = tagMatch[1].trim().toUpperCase();
    title = title.slice(tagMatch[0].length);
  }
  ev.title = title.replace(/^[_\-:\s]+/, '').trim();
  ev.id = slugify(ev.title);
  if (!ev.title) warnings.push('Không tách được tên sự kiện (dòng đầu tiên).');

  type Section = 'none' | 'rules' | 'rewards' | 'tail';
  let section: Section = 'none';
  let currentPkg: EventPackage | null = null;
  let seenSeparatorAfterRewards = false;
  // Sự kiện nhiều tầng: mỗi "TẦNG n" là 1 khung, mỗi "GÓI x - (giá)" là 1 dòng, vật phẩm ở các dòng ▪️ bên dưới
  let floor: EventPackage | null = null;
  let openTier: EventTier | null = null;

  const getPackage = (name: string): EventPackage => {
    let pkg = ev.packages.find((p) => p.name === name);
    if (!pkg) {
      pkg = { name, tiers: [] };
      ev.packages.push(pkg);
    }
    return pkg;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const text = stripEmoji(line);
    const upper = text.toUpperCase();

    if (/^["“”']?[-–—_=\s]{6,}["“”']?$/.test(line)) {
      openTier = null;
      // Đường kẻ: sau phần thưởng là sang phần ghi chú cuối
      if (section === 'rewards' || section === 'rules') seenSeparatorAfterRewards = true;
      if (seenSeparatorAfterRewards) section = 'tail';
      continue;
    }

    if (/^THỜI GIAN(\s+DIỄN RA(\s+SỰ KIỆN)?)?\s*:/.test(upper)) {
      const body = text.replace(/^[^:]*:/, '').trim();
      const parts = body.split(/\s+đến\s+|\s+den\s+|\s*[–—]\s*|\s+-\s+(?=\d)/i);
      ev.start = parseViDateTime(parts[0] || '');
      ev.end = parseViDateTime(parts[1] || '');
      if (!ev.start || !ev.end) warnings.push('Không tách được thời gian bắt đầu/kết thúc từ dòng THỜI GIAN.');
      section = 'none';
      continue;
    }
    if (/^PHẠM VI\s*:/.test(upper)) {
      ev.scope = text.replace(/^[^:]*:/, '').trim().replace(/^Áp dụng cho\s*/i, '');
      ev.scope = ev.scope.charAt(0).toUpperCase() + ev.scope.slice(1);
      section = 'none';
      continue;
    }
    const floorMatch = text.match(/^TẦNG\s*(\d+)\s*:?\s*(?:\(.*\))?$/i);
    if (floorMatch) {
      section = 'rewards';
      floor = getPackage(`Tầng ${floorMatch[1]}`);
      currentPkg = null;
      openTier = null;
      continue;
    }

    const floorPkgMatch = text.match(/^GÓI\s*([\p{L}\p{M}\p{N}_]+)\s*[-–—:]?\s*\(([^)]+)\)\s*:?$/iu);
    if (floorPkgMatch) {
      section = 'rewards';
      openTier = { label: `Gói ${floorPkgMatch[1]} (${floorPkgMatch[2].trim()})`, items: [] };
      (floor || getPackage('Gói quà')).tiers.push(openTier);
      continue;
    }

    // "HOÀN THÀNH FULL 5 GÓI NHẬN THÊM:" / "Đặc biệt ... nhận thêm quà:" rồi liệt kê mỗi quà 1 dòng "- ..."
    const extraMatch = text.match(/^((?:HOÀN THÀNH FULL|ĐẶC BIỆT)[^:]*?)\s+NHẬN THÊM(?:\s+QUÀ)?\s*:$/iu);
    if (extraMatch) {
      section = 'rewards';
      const head = extraMatch[1].trim();
      const label = head === head.toUpperCase() ? head.charAt(0) + head.slice(1).toLowerCase() : head;
      openTier = { label, items: [] };
      getPackage(FLOOR_BONUS_NAME).tiers.push(openTier);
      continue;
    }

    if (openTier && /^([▪▫■]|=>|[-•]\s)/.test(line)) {
      openTier.items.push(...parseItems(text.replace(/^([▪▫■]|=>|[-•])\s*/, '')));
      continue;
    }

    const floorDoneMatch = text.match(/^HOÀN THÀNH\s+(?:HẾT\s+)?TẦNG\s*(\d+)\s+NHẬN THÊM\s*:\s*(.+)$/i);
    if (floorDoneMatch) {
      section = 'rewards';
      openTier = null;
      getPackage(`Tầng ${floorDoneMatch[1]}`).tiers.push({ label: `Hoàn thành tầng ${floorDoneMatch[1]}`, items: parseItems(floorDoneMatch[2]) });
      continue;
    }

    const floorCountMatch = text.match(/^HOÀN THÀNH\s+(\d+)\s*\/\s*(\d+)\s+TẦNG[^=:→]*(?:=>|→|:|=)\s*(.+)$/i);
    if (floorCountMatch) {
      section = 'rewards';
      openTier = null;
      getPackage(FLOOR_BONUS_NAME).tiers.push({ label: `${floorCountMatch[1]}/${floorCountMatch[2]} tầng`, items: parseItems(floorCountMatch[3]) });
      continue;
    }

    if (/^(QUY TẮC|NỘI DUNG)\s*(:|$)/.test(upper)) {
      section = 'rules';
      const rest = text.replace(/^(QUY TẮC|NỘI DUNG)\s*:?/i, '').trim();
      if (rest) ev.rules.push(rest);
      continue;
    }
    if (/^PHẦN THƯỞNG\s*:?\s*$/.test(upper)) {
      section = 'rewards';
      continue;
    }

    const bonusMatch = text.match(/^PHẦN THƯỞNG NHẬN THÊM\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/i);
    if (bonusMatch) {
      section = 'rewards';
      openTier = null;
      const rest = (bonusMatch[2] || '').trim();
      // Sau dấu ":" chỉ có chú thích trong ngoặc (hoặc để trống) và đây là sự kiện nhiều tầng -> quà nằm ở các dòng "Hoàn Thành X/Y tầng"
      if (/^(\(.*\))?$/.test(rest) && ev.packages.some((p) => FLOOR_RE.test(p.name))) continue;
      const items = parseItems(rest);
      if (items.length === 0) warnings.push('Dòng PHẦN THƯỞNG NHẬN THÊM không có vật phẩm.');
      ev.bonus = { label: (bonusMatch[1] || '').trim() || 'Nhận thêm', items };
      continue;
    }

    const pkgMatch = text.match(/^(GÓI\s+QUÀ\s*[\p{L}\p{M}\p{N}_]*|GÓI\s*[\p{L}\p{M}\p{N}_]+)\s*:?\s*$/iu);
    if (pkgMatch && !/^m[ốo]c/i.test(text)) {
      section = 'rewards';
      openTier = null;
      currentPkg = { name: normalizePackageName(pkgMatch[1]), tiers: [] };
      ev.packages.push(currentPkg);
      continue;
    }

    const tierMatch = text.match(/^(M[ỐO]C\s*[^:]+?)\s*:\s*(.+)$/i);
    if (tierMatch) {
      section = 'rewards';
      if (!currentPkg) {
        currentPkg = { name: 'Gói quà', tiers: [] };
        ev.packages.push(currentPkg);
        warnings.push('Có mốc quà nhưng chưa thấy dòng "GÓI QUÀ" — đã gom vào "Gói quà".');
      }
      const items = parseItems(tierMatch[2]);
      if (items.length === 0) warnings.push(`${tierMatch[1]} không có vật phẩm.`);
      currentPkg.tiers.push({ label: normalizeTierLabel(tierMatch[1]), items });
      continue;
    }

    // Dòng có dạng "vật phẩm*số" trong phần quà mà không khớp mẫu nào -> báo để không mất quà âm thầm
    if (section === 'rewards' && /[*×]\s*\d/.test(text)) {
      warnings.push(`${UNREAD_PREFIX} "${text}"`);
      continue;
    }

    if (section === 'rules') {
      const bullet = line.replace(/^[-•*·]\s*/, '').trim();
      if (bullet) ev.rules.push(bullet);
      continue;
    }

    if (section === 'tail') {
      // Bỏ dòng link (🔹), dòng chữ ký thương hiệu và lời nhắc chung; giữ ghi chú còn lại
      if (/^\p{Extended_Pictographic}?\s*(link|https?:)/iu.test(line) || /https?:\/\//i.test(line)) continue;
      if (/^Thần Ma Giáng Thế\s*-\s*Lamon Game$/i.test(text)) continue;
      const note = line.replace(/^[•*·-]\s*/, '').replace(/^\p{Extended_Pictographic}+\s*/u, '').trim();
      if (note) ev.notes.push(note);
    }
  }

  ev.packages.forEach((p) => {
    if (p.tiers.length === 0) warnings.push(`${p.name} chưa có gói/mốc nào.`);
    p.tiers.filter((t) => t.items.length === 0).forEach((t) => warnings.push(`${p.name} - ${t.label} không có vật phẩm.`));
  });

  if (ev.packages.length === 0) warnings.push('Không thấy gói quà/mốc nào (dòng "GÓI QUÀ", "MỐC ...").');
  if (ev.rules.length === 0) warnings.push('Không thấy phần QUY TẮC.');
  if (!ev.scope) warnings.push('Không thấy dòng PHẠM VI.');
  if (ev.start && ev.end && ev.start > ev.end) warnings.push('Thời gian bắt đầu đang sau thời gian kết thúc.');

  // Chốt chặn: tên vật phẩm sau khi tách phải còn NGUYÊN VĂN trong bài đăng (không được bị đổi/cắt chữ).
  const rawNorm = stripEmoji(raw);
  const allItems = [...ev.packages.flatMap((p) => p.tiers.flatMap((t) => t.items)), ...(ev.bonus ? ev.bonus.items : [])];
  Array.from(new Set(allItems.map((i) => i.name)))
    .filter((n) => !rawNorm.includes(n))
    .forEach((n) => warnings.push(`${ITEM_RENAMED_PREFIX} "${n}" không còn đúng nguyên văn như bài đăng.`));

  return ev;
}

/** Biến sự kiện đã tách thành 1 dòng cho tab "SỰ KIỆN FANPAGE" (theo EVENT_SHEET_HEADERS). */
export function eventToSheetRow(ev: ParsedEvent): string[] {
  const packages = ev.packages
    .flatMap((p) => p.tiers.map((t) => `${p.name} | ${t.label} | ${formatItems(t.items)}`))
    .join('\n');
  const bonus = ev.bonus ? `${ev.bonus.label} | ${formatItems(ev.bonus.items)}` : '';
  return [
    ev.id,
    ev.title,
    ev.tag,
    ev.start,
    ev.end,
    ev.scope,
    ev.rules.join('\n'),
    packages,
    bonus,
    ev.notes.join('\n'),
  ];
}

/** Đọc ngược 1 dòng sheet (CSV) thành sự kiện — dùng để kiểm tra vòng khứ hồi. */
export function sheetRowToEvent(row: string[]): ParsedEvent {
  const [id, title, tag, start, end, scope, rules, packages, bonus, notes] = row.map((c) => (c || '').trim());
  const pkgMap = new Map<string, EventPackage>();
  (packages || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const [pName, tLabel, ...rest] = line.split('|').map((s) => s.trim());
      if (!pName || !tLabel) return;
      let pkg = pkgMap.get(pName);
      if (!pkg) {
        pkg = { name: pName, tiers: [] };
        pkgMap.set(pName, pkg);
      }
      pkg.tiers.push({ label: tLabel, items: parseItems(rest.join('|')) });
    });
  let bonusObj: EventBonus | null = null;
  if (bonus) {
    const [label, ...rest] = bonus.split('|').map((s) => s.trim());
    bonusObj = { label, items: parseItems(rest.join('|')) };
  }
  return {
    id,
    title,
    tag,
    start,
    end,
    scope,
    rules: (rules || '').split('\n').map((l) => l.trim()).filter(Boolean),
    packages: Array.from(pkgMap.values()),
    bonus: bonusObj,
    notes: (notes || '').split('\n').map((l) => l.trim()).filter(Boolean),
    warnings: [],
  };
}

/** Tên vật phẩm → khoá so khớp ảnh (bỏ khác biệt gạch ngang/khoảng trắng, không phân biệt hoa thường). */
export function normalizeItemName(name: string): string {
  return String(name || '').toLowerCase().replace(/[\s-]+/g, ' ').trim();
}

export function collectEventItemNames(ev: ParsedEvent): string[] {
  const names = new Set<string>();
  ev.packages.forEach((p) => p.tiers.forEach((t) => t.items.forEach((it) => names.add(it.name))));
  ev.bonus?.items.forEach((it) => names.add(it.name));
  return Array.from(names);
}

function viDateTime(dt: string): string {
  const m = dt.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  return m ? `${m[4]}H${m[5]} ngày ${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Dựng lại "bài đăng" từ sự kiện đã lưu để sửa; parseEventPost đọc lại được đúng dữ liệu. */
export function eventToPostText(ev: ParsedEvent): string {
  const out: string[] = [];
  out.push(`${ev.tag ? `🔥[${ev.tag}]_ ` : ''}${ev.title}`);
  out.push('------------------------------------------------------------------');
  out.push(`⏰THỜI GIAN: Áp dụng từ ${viDateTime(ev.start)} đến ${viDateTime(ev.end)}`);
  if (ev.scope) out.push(`💢PHẠM VI: ${ev.scope}`);
  if (ev.rules.length) {
    out.push('🌟QUY TẮC:');
    ev.rules.forEach((r) => out.push(`- ${r}`));
  }
  out.push('', '🎁PHẦN THƯỞNG:');
  ev.packages.forEach((p, i) => {
    if (i) out.push('');
    const floorNo = p.name.match(FLOOR_RE)?.[1];
    if (floorNo) {
      out.push(`🎁TẦNG ${floorNo}:`);
      p.tiers.forEach((t) => {
        const g = t.label.match(/^Gói ([\p{L}\p{M}\p{N}_]+) \((.+)\)$/u);
        if (g) out.push(`💌 GÓI ${g[1]} - (${g[2]})`, `▪️ ${formatItems(t.items)}`);
        else out.push(`💌HOÀN THÀNH HẾT TẦNG ${floorNo} NHẬN THÊM: ${formatItems(t.items)}`);
      });
    } else if (p.name === FLOOR_BONUS_NAME) {
      if (p.tiers.some((t) => /^\d+\/\d+ tầng$/.test(t.label))) out.push('🎁PHẦN THƯỞNG NHẬN THÊM:');
      p.tiers.forEach((t) => {
        if (/^\d+\/\d+ tầng$/.test(t.label)) out.push(`💢 Hoàn Thành ${t.label} nhận => ${formatItems(t.items)}`);
        else out.push(`🎁${t.label} NHẬN THÊM:`, ...t.items.map((it) => `- ${formatItems([it])}`));
      });
    } else {
      out.push(`💌 ${p.name.toUpperCase()}:`);
      p.tiers.forEach((t) => {
        // "Gói 300K (giá ưu đãi)": parser đọc tên gói và vật phẩm ở 2 dòng riêng
        if (/^Gói [\p{L}\p{M}\p{N}_]+ \(.+\)$/u.test(t.label)) out.push(`💥${t.label}`, `▪️ ${formatItems(t.items)}`);
        else out.push(`💥${t.label}: ${formatItems(t.items)}`);
      });
    }
  });
  if (ev.bonus) {
    const label = ev.bonus.label && ev.bonus.label !== 'Nhận thêm' ? ` (${ev.bonus.label})` : '';
    out.push('', `🎁PHẦN THƯỞNG NHẬN THÊM${label}: ${formatItems(ev.bonus.items)}`);
  }
  if (ev.notes.length) {
    out.push('', '----------------------------');
    ev.notes.forEach((n) => out.push(n));
  }
  return out.join('\n');
}
