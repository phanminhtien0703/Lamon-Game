/* ==========================================================================
   LAMON GAME — SỰ KIỆN FANPAGE (Thần Ma Giáng Thế)
   File: assets/js/pages/su-kien.js
   Đọc tab "SỰ KIỆN FANPAGE" (CSV đã publish) + tab ảnh vật phẩm, dựng danh sách sự kiện
   theo trạng thái (đang diễn ra / sắp diễn ra / đã kết thúc). Cần: nap-don-thien-dia-icons.js.
   ========================================================================== */
(function () {
    'use strict';

    // Link CSV đã publish của 2 tab (cùng tài liệu "LAMON GAME - DATA").
    var PUB = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRrY1AK4tcg5If5_3SDXSPtmRh5enVqcGSDLsZMXSTxRrmn59G4I51iVvK9R6Z9LnHGz0__LBaTU-y0/pub?single=true&output=csv&gid=';
    var EVENTS_CSV_URL = PUB + '1842281593';
    var IMAGES_CSV_URL = PUB + '318962728';
    var CACHE_KEY = 'TMGT_SU_KIEN_V1';
    var CACHE_TTL = 3 * 60 * 1000;
    var ICONS = function () { return window.TMGT_GAME_ICONS || {}; };

    var state = { events: [], images: [], modalImages: [], modalIndex: 0 };

    function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function normName(s) {
        return String(s || '').toLowerCase().replace(/[\s-]+/g, ' ').trim();
    }

    /* ---------- CSV ---------- */
    function parseCsv(text) {
        var rows = [], row = [], val = '', inQ = false;
        for (var i = 0; i < text.length; i++) {
            var ch = text[i], next = text[i + 1];
            if (ch === '"') { if (inQ && next === '"') { val += '"'; i++; } else { inQ = !inQ; } }
            else if (ch === ',' && !inQ) { row.push(val); val = ''; }
            else if ((ch === '\r' || ch === '\n') && !inQ) {
                if (ch === '\r' && next === '\n') i++;
                row.push(val);
                if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
                row = []; val = '';
            } else { val += ch; }
        }
        if (val || row.length) { row.push(val); if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row); }
        return rows;
    }

    /* ---------- Dữ liệu sự kiện ---------- */
    function parseItems(text) {
        return String(text || '').split(/[,;]\s*/).map(function (r) { return r.trim(); }).filter(Boolean).map(function (raw) {
            var m = raw.match(/^(.*?)\s*[*×]\s*([\d.,]+[KkMm]?)\s*$/); // không nhận chữ x: tên như "Đan Tăng ST X2" phải giữ nguyên
            return (m && m[1].trim()) ? { name: m[1].trim(), qty: m[2].trim() } : { name: raw, qty: '' };
        });
    }

    function toTime(str) {
        var m = String(str || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/);
        if (!m) return NaN;
        return Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00+07:00'); // giờ Việt Nam
    }

    function lines(s) { return String(s || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); }

    function rowToEvent(r) {
        var c = function (i) { return (r[i] || '').trim(); };
        var pkgMap = {}, pkgs = [];
        lines(r[7]).forEach(function (line) {
            var p = line.split('|').map(function (x) { return x.trim(); });
            if (p.length < 3 || !p[0] || !p[1]) return;
            if (!pkgMap[p[0]]) { pkgMap[p[0]] = { name: p[0], tiers: [] }; pkgs.push(pkgMap[p[0]]); }
            pkgMap[p[0]].tiers.push({ label: p[1], items: parseItems(p.slice(2).join('|')) });
        });
        var bonus = null;
        if (c(8)) {
            var b = c(8).split('|').map(function (x) { return x.trim(); });
            bonus = { label: b[0], items: parseItems(b.slice(1).join('|')) };
        }
        return {
            id: c(0), title: c(1), tag: c(2), startText: c(3), endText: c(4),
            start: toTime(c(3)), end: toTime(c(4)), scope: c(5),
            rules: lines(r[6]), packages: pkgs, bonus: bonus, notes: lines(r[9])
        };
    }

    function statusOf(ev, now) {
        if (isNaN(ev.start) || isNaN(ev.end)) return 'ended';
        if (now < ev.start) return 'upcoming';
        if (now <= ev.end) return 'running';
        return 'ended';
    }

    /* ---------- Ảnh vật phẩm ---------- */
    function buildImageMap(rows) {
        var map = {};
        rows.slice(1).forEach(function (r) {
            var name = (r[0] || '').trim(), raw = (r[1] || '').trim();
            if (!name || !raw) return;
            var urls = raw.split(/[\r\n;,|]+/).map(ICONS().normalizeDriveUrl || function (u) { return u; }).filter(Boolean);
            if (urls.length) map[normName(name)] = { name: name, urls: urls };
        });
        return map;
    }

    var imageMap = {};

    function imagesFor(name) {
        var hit = imageMap[normName(name)];
        if (!hit) return [];
        return hit.urls.map(function (u) { return { url: u, label: hit.name }; });
    }

    /* ---------- Hiển thị ---------- */
    function fmtDate(text) {
        var m = String(text || '').match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
        return m ? (m[4] + ':' + m[5] + ' ' + m[3] + '/' + m[2] + '/' + m[1]) : (text || '—');
    }

    // Bảng 3 cột: Mốc | Phần thưởng | Ảnh (mỗi vật phẩm 1 dòng, nút ảnh thẳng hàng 1 cột)
    var IMG_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 9"/></svg>';

    function itemCells(it) {
        var imgs = imagesFor(it.name);
        var btn = imgs.length
            ? '<button type="button" class="preview-img-btn sk-img-btn" aria-label="Xem ảnh ' + esc(it.name) + '" title="Xem ảnh" data-preview-title="' + esc(it.name) +
              '" data-preview-json="' + esc(JSON.stringify(imgs)) + '">' + IMG_ICON + '</button>'
            : '<span class="sk-noimg" aria-hidden="true">–</span>';
        return '<td class="sk-col-item"><span class="mat-name">• ' + esc(it.name) +
            (it.qty ? ' <span class="mat-qty">×' + esc(it.qty) + '</span>' : '') + '</span></td><td class="sk-col-img">' + btn + '</td>';
    }

    function tableHtml(rows, caption) {
        return '<div class="sk-table-wrap"><table class="sk-table"><caption class="sk-sr">' + esc(caption) + '</caption>' +
            '<thead><tr><th scope="col" class="sk-col-tier">Mốc sự kiện</th><th scope="col">Phần thưởng</th><th scope="col" class="sk-col-img">Ảnh</th></tr></thead><tbody>' +
            rows.map(function (r, ri) {
                var n = r.items.length || 1;
                return r.items.map(function (it, k) {
                    return '<tr class="' + (k === 0 ? 'sk-first' : '') + (ri % 2 ? ' sk-alt' : '') + '">' +
                        (k === 0 ? '<th scope="row" class="sk-col-tier" rowspan="' + n + '"><span class="sk-ico" aria-hidden="true">💥</span> ' + esc(r.label) + '</th>' : '') +
                        itemCells(it) + '</tr>';
                }).join('');
            }).join('') + '</tbody></table></div>';
    }

    /* ---------- Khung quà nhận thêm (quà hiếm: hiện ảnh trực tiếp dạng thẻ) ---------- */
    var EXTRA_PKG = 'Phần thưởng nhận thêm';
    var GIFT_ICON = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg>';

    function lootHtml(it) {
        var imgs = imagesFor(it.name);
        var pic = GIFT_ICON;
        if (imgs.length) {
            pic += '<img src="' + esc(candidates(imgs[0].url).list[0].replace('sz=w1000', 'sz=w240')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" width="72" height="72">';
        }
        var inner = '<span class="sk-loot-pic">' + pic + '</span><span class="sk-loot-name">' + esc(it.name) + '</span>' +
            (it.qty ? '<span class="sk-loot-qty">×' + esc(it.qty) + '</span>' : '');
        return '<li>' + (imgs.length
            ? '<button type="button" class="sk-loot-card" title="Xem ảnh" data-preview-title="' + esc(it.name) + '" data-preview-json="' + esc(JSON.stringify(imgs)) + '">' + inner + '</button>'
            : '<div class="sk-loot-card">' + inner + '</div>') + '</li>';
    }

    function extraHtml(pkg) {
        return '<section class="sk-extra" aria-label="' + EXTRA_PKG + '">' +
            '<h3 class="sk-extra-title">🎁 ' + EXTRA_PKG + ' 🎁</h3>' +
            pkg.tiers.map(function (t) {
                var top = /đặc biệt|nhanh nhất/i.test(t.label);
                var label = /^\d+\/\d+ tầng$/.test(t.label) ? 'Hoàn thành ' + t.label : t.label;
                return '<div class="sk-extra-tier' + (top ? ' is-top' : '') + '"><h4 class="sk-extra-label"><span aria-hidden="true">' +
                    (top ? '🏆' : '👑') + '</span> ' + esc(label) + '</h4><ul class="sk-loot">' + t.items.map(lootHtml).join('') + '</ul></div>';
            }).join('') + '</section>';
    }

    // Mỗi gói 1 khung (xanh = gói 1, đỏ = gói 2), xếp nối nhau; bảng 2 cột: mốc | phần thưởng
    function packagesHtml(ev) {
        if (!ev.packages.length) return '';
        var extra = ev.packages.filter(function (p) { return p.name === EXTRA_PKG; })[0];
        var boxes = ev.packages.filter(function (p) { return p !== extra; }).map(function (p, i) {
            return '<article class="pkg-table-box ' + (i % 2 ? 'is-dia' : 'is-thien') + '"><div class="pkg-table-head">' +
                '<span class="pkg-head-title">' + '💌 ' + esc(p.name) + '</span>' +
                '</div>' +
                tableHtml(p.tiers, 'Phần thưởng ' + p.name) + '</article>';
        }).join('');
        var bonus = '';
        if (ev.bonus && ev.bonus.items.length) {
            bonus = '<article class="pkg-table-box is-bonus"><div class="pkg-table-head"><span class="pkg-head-title">🎁 Phần thưởng nhận thêm</span></div>' +
                tableHtml([{ label: ev.bonus.label || 'Nhận thêm', items: ev.bonus.items }], 'Phần thưởng nhận thêm') + '</article>';
        }
        return '<div class="sk-pkgs">' + boxes + bonus + (extra ? extraHtml(extra) : '') + '</div>';
    }

    function eventHtml(ev, status, open) {
        var chip = { running: 'Đang diễn ra', upcoming: 'Sắp diễn ra', ended: 'Đã kết thúc' }[status];
        var target = status === 'upcoming' ? ev.start : ev.end;
        var countdown = status === 'ended' ? '' :
            '<span class="sk-countdown" role="timer" aria-live="off" data-countdown="' + target + '" data-mode="' + status + '"></span>';
        return '<details class="sk-card is-' + status + '" id="' + esc(ev.id) + '" data-event-id="' + esc(ev.id) + '"' + (open ? ' open' : '') + '>' +
            '<summary class="sk-card-head">' +
            '<span class="sk-head-main">' + (ev.tag ? '<span class="sk-tag">' + esc(ev.tag) + '</span>' : '') +
            '<h2 class="sk-title">' + esc(ev.title) + '</h2></span>' +
            '<span class="sk-head-meta"><span class="sk-chip is-' + status + '">' + chip + '</span>' + countdown +
            '<span class="sk-time">' + esc(fmtDate(ev.startText)) + ' → ' + esc(fmtDate(ev.endText)) + '</span></span>' +
            '</summary>' +
            '<div class="sk-card-body">' +
            '<ul class="td-editorial-list">' +
            (ev.scope ? '<li><strong>Phạm vi:</strong> ' + esc(ev.scope) + '</li>' : '') +
            ev.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
            packagesHtml(ev) +
            (ev.notes.length ? '<ul class="sk-notes">' + ev.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
            '<div class="sk-actions"><button type="button" class="pkg-btn-copy" data-copy-event="' + esc(ev.id) + '">Sao chép nội dung</button>' +
            '<button type="button" class="pkg-btn-copy" data-copy-link="' + esc(ev.id) + '">Sao chép link</button></div>' +
            '</div></details>';
    }

    function render() {
        var root = document.getElementById('eventsRoot');
        if (!root) return;
        var now = Date.now();
        var groups = { running: [], upcoming: [], ended: [] };
        state.events.forEach(function (ev) { groups[statusOf(ev, now)].push(ev); });
        groups.running.sort(function (a, b) { return a.end - b.end; });
        groups.upcoming.sort(function (a, b) { return a.start - b.start; });
        groups.ended.sort(function (a, b) { return b.end - a.end; });

        if (!state.events.length) {
            root.innerHTML = '<p class="sk-empty">Hiện chưa có sự kiện nào. Tiên Hữu theo dõi Fanpage để cập nhật sớm nhất nhé!</p>';
            return;
        }
        var hash = decodeURIComponent((location.hash || '').replace(/^#/, ''));
        var html = '';
        function section(title, list, status, forceOpen) {
            if (!list.length) return;
            html += '<section class="sk-group"><h2 class="sk-group-title is-' + status + '">' + title + ' <span>' + list.length + '</span></h2>' +
                list.map(function (ev) { return eventHtml(ev, status, forceOpen || ev.id === hash); }).join('') + '</section>';
        }
        section('Đang diễn ra', groups.running, 'running', true);
        section('Sắp diễn ra', groups.upcoming, 'upcoming', false);
        section('Đã kết thúc', groups.ended, 'ended', false);
        root.innerHTML = html;
        tickCountdowns();
        if (hash) {
            var el = document.getElementById(hash);
            if (el) { el.open = true; setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 60); }
        }
    }

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function tickCountdowns() {
        var nodes = document.querySelectorAll('[data-countdown]');
        var needRender = false;
        for (var i = 0; i < nodes.length; i++) {
            var target = parseInt(nodes[i].getAttribute('data-countdown'), 10);
            var mode = nodes[i].getAttribute('data-mode');
            var diff = target - Date.now();
            if (diff <= 0) { needRender = true; continue; }
            var s = Math.floor(diff / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
            var txt = (d > 0 ? d + ' ngày ' : '') + pad(h) + ':' + pad(m) + ':' + pad(s % 60);
            nodes[i].textContent = (mode === 'upcoming' ? 'Bắt đầu sau ' : 'Còn ') + txt;
        }
        if (needRender) render();
    }

    /* ---------- Sao chép ---------- */
    function eventText(ev) {
        var out = [(ev.tag ? '\uD83D\uDD25[' + ev.tag + ']_ ' : '') + ev.title.toUpperCase(), '------------------------------------------------------------------',
            '\u23F0THỜI GIAN: Áp dụng từ ' + fmtDate(ev.startText) + ' đến ' + fmtDate(ev.endText)];
        if (ev.scope) out.push('\uD83D\uDCA2PHẠM VI: ' + ev.scope);
        if (ev.rules.length) { out.push('\uD83C\uDF1FQUY TẮC:'); ev.rules.forEach(function (r) { out.push('- ' + r); }); }
        var fmt = function (items) { return items.map(function (i) { return i.name + (i.qty ? '*' + i.qty : ''); }).join(', '); };
        if (ev.packages.length || ev.bonus) out.push('', '\uD83C\uDF81PHẦN THƯỞNG:');
        ev.packages.forEach(function (p, i) {
            if (i) out.push('');
            out.push('\uD83D\uDC8C ' + p.name.toUpperCase() + ':');
            p.tiers.forEach(function (t) { out.push('\uD83D\uDCA5' + t.label + ': ' + fmt(t.items)); });
        });
        if (ev.bonus) out.push('', '\uD83C\uDF81PHẦN THƯỞNG NHẬN THÊM' + (ev.bonus.label ? ' (' + ev.bonus.label + ')' : '') + ': ' + fmt(ev.bonus.items));
        if (ev.notes && ev.notes.length) { out.push(''); ev.notes.forEach(function (n) { out.push(n); }); }
        out.push('', 'Chi tiết: ' + location.origin + location.pathname + '#' + ev.id);
        return out.join('\n');
    }

    function copyText(text, okMsg) {
        var done = function () { toast(okMsg); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
        } else { fallbackCopy(text); done(); }
    }
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { }
        document.body.removeChild(ta);
    }
    function toast(msg) {
        var el = document.getElementById('tdToast');
        if (!el) return;
        el.textContent = msg; el.classList.add('show');
        clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
    }

    /* ---------- Modal ảnh (cùng cấu trúc với Nạp Đơn Thiên Địa) ---------- */
    var lastTrigger = null;
    function driveId(url) {
        var m = String(url || '').match(/(?:lh3\.googleusercontent\.com\/d\/|drive\.google\.com\/file\/d\/|id=)([a-zA-Z0-9_-]+)/);
        return m ? m[1] : '';
    }
    function candidates(url) {
        var id = driveId(url);
        if (!id) return { list: [url], ext: url };
        return { list: ['https://drive.google.com/thumbnail?id=' + id + '&sz=w1000', 'https://lh3.googleusercontent.com/d/' + id], ext: 'https://drive.google.com/file/d/' + id + '/view' };
    }
    function renderSlide() {
        var cur = state.modalImages[state.modalIndex];
        var img = document.getElementById('tdModalImg'), fb = document.getElementById('tdModalFallback');
        var ext = document.getElementById('tdModalExtLink'), cap = document.getElementById('tdModalCaption'), th = document.getElementById('tdModalThumbs');
        if (!cur || !img) return;
        var info = candidates(cur.url), attempt = 0;
        img.referrerPolicy = 'no-referrer'; img.style.display = '';
        if (fb) fb.style.display = 'none';
        if (ext) ext.href = info.ext;
        img.onerror = function () {
            attempt++;
            if (attempt < info.list.length) { img.src = info.list[attempt]; }
            else { img.onerror = null; img.style.display = 'none'; if (fb) fb.style.display = 'flex'; }
        };
        img.onload = function () { img.style.display = ''; if (fb) fb.style.display = 'none'; };
        img.src = info.list[0]; img.alt = cur.label || 'Ảnh vật phẩm';
        if (cap) cap.textContent = (cur.label || '') + (state.modalImages.length > 1 ? ' (' + (state.modalIndex + 1) + '/' + state.modalImages.length + ')' : '');
        if (th) {
            if (state.modalImages.length <= 1) { th.innerHTML = ''; th.style.display = 'none'; }
            else {
                th.style.display = 'flex';
                th.innerHTML = state.modalImages.map(function (im, idx) {
                    return '<button type="button" class="td-modal-thumb ' + (idx === state.modalIndex ? 'active' : '') + '" data-thumb-idx="' + idx + '" title="' + esc(im.label) + '">' +
                        '<img src="' + esc(candidates(im.url).list[0]) + '" alt="' + esc(im.label) + '" referrerpolicy="no-referrer"></button>';
                }).join('');
            }
        }
    }
    function openModal(title, images, trigger) {
        if (!images || !images.length) return;
        lastTrigger = trigger || document.activeElement;
        state.modalImages = images; state.modalIndex = 0;
        var t = document.getElementById('tdModalTitle'); if (t) t.textContent = title;
        renderSlide();
        var b = document.getElementById('tdModalBackdrop'); if (b) b.classList.add('open');
        var c = document.getElementById('tdModalClose'); if (c) c.focus();
    }
    function closeModal() {
        var b = document.getElementById('tdModalBackdrop'); if (b) b.classList.remove('open');
        if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
    }

    /* ---------- Tải dữ liệu ---------- */
    function fetchCsv(url) {
        return fetch(url).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
            return (t && t.charAt(0) !== '<') ? parseCsv(t) : null;
        });
    }

    function applyData(eventRows, imageRows) {
        state.events = (eventRows || []).slice(1).map(rowToEvent).filter(function (e) { return e.id && e.title; });
        imageMap = buildImageMap(imageRows || []);
        render();
    }

    function load() {
        var shown = '';
        try {
            var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
            if (cached && cached.ev) { shown = JSON.stringify(cached.ev); applyData(cached.ev, cached.im); }
        } catch (e) { }
        // Luôn tải bản mới ngầm; nếu nội dung đã đổi (vừa sửa/xoá sự kiện) thì vẽ lại ngay
        Promise.all([fetchCsv(EVENTS_CSV_URL), fetchCsv(IMAGES_CSV_URL)]).then(function (res) {
            if (!res[0]) {
                if (shown) return;
                var root = document.getElementById('eventsRoot');
                if (root) root.innerHTML = '<p class="sk-empty">Không tải được danh sách sự kiện. Tiên Hữu vui lòng thử lại sau hoặc xem trên Fanpage.</p>';
                return;
            }
            try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), ev: res[0], im: res[1] || [] })); } catch (e) { }
            if (JSON.stringify(res[0]) !== shown) applyData(res[0], res[1]);
        }).catch(function () {
            if (shown) return;
            var root = document.getElementById('eventsRoot');
            if (root) root.innerHTML = '<p class="sk-empty">Không tải được danh sách sự kiện. Tiên Hữu vui lòng thử lại sau.</p>';
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.addEventListener('click', function (e) {
            var preview = e.target.closest('[data-preview-json]');
            if (preview) {
                try { openModal(preview.getAttribute('data-preview-title') || 'Ảnh minh họa vật phẩm', JSON.parse(preview.getAttribute('data-preview-json') || '[]'), preview); } catch (err) { }
                return;
            }
            var copyBtn = e.target.closest('[data-copy-event]');
            if (copyBtn) {
                var ev2 = state.events.filter(function (x) { return x.id === copyBtn.getAttribute('data-copy-event'); })[0];
                if (ev2) copyText(eventText(ev2), 'Đã sao chép nội dung sự kiện');
                return;
            }
            var linkBtn = e.target.closest('[data-copy-link]');
            if (linkBtn) { copyText(location.origin + location.pathname + '#' + linkBtn.getAttribute('data-copy-link'), 'Đã sao chép link sự kiện'); return; }
            var thumb = e.target.closest('[data-thumb-idx]');
            if (thumb) { state.modalIndex = parseInt(thumb.getAttribute('data-thumb-idx'), 10) || 0; renderSlide(); }
        });
        var c = document.getElementById('tdModalClose'), b = document.getElementById('tdModalBackdrop');
        if (c) c.addEventListener('click', closeModal);
        if (b) b.addEventListener('click', function (e) { if (e.target === b) closeModal(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
        window.addEventListener('hashchange', function () {
            var el = document.getElementById(decodeURIComponent((location.hash || '').replace(/^#/, '')));
            if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView({ block: 'start' }); }
        });
        setInterval(tickCountdowns, 1000);
        // Ảnh quà lỗi thì bỏ đi, còn lại icon hộp quà bên dưới
        document.addEventListener('error', function (e) {
            if (e.target.closest && e.target.closest('.sk-loot-pic')) e.target.remove();
        }, true);
        load();
    });
})();
