/* ==========================================================================
   LAMON GAME — MULTI-LAYER FANTASY GAME ITEM ICONS (SVG)
   File: assets/js/pages/nap-don-thien-dia-icons.js
   ========================================================================== */
(function () {
    'use strict';

    function rubySvg() {
        return '<svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs>' +
                '<linearGradient id="tdRubyA" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fda4af"/><stop offset="45%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#881337"/></linearGradient>' +
                '<linearGradient id="tdRubyB" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffe4e6"/><stop offset="100%" stop-color="#e11d48"/></linearGradient>' +
            '</defs>' +
            '<polygon points="18,16 46,16 56,28 32,56 8,28" fill="url(#tdRubyA)" stroke="#fda4af" stroke-width="1.5"/>' +
            '<polygon points="18,16 32,28 46,16" fill="#fecdd3" opacity="0.85"/>' +
            '<polygon points="8,28 20,28 32,56" fill="#9f1239" opacity="0.8"/>' +
            '<polygon points="44,28 56,28 32,56" fill="#be123c" opacity="0.85"/>' +
            '<polygon points="20,28 44,28 32,56" fill="url(#tdRubyB)"/>' +
            '<polygon points="20,28 32,16 44,28" fill="#fff1f2" opacity="0.55"/>' +
            '<circle cx="48" cy="14" r="2.2" fill="#fff"/>' +
        '</svg>';
    }

    function kcSvg() {
        return '<svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs>' +
                '<linearGradient id="tdKcA" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="45%" stop-color="#36C5F4"/><stop offset="100%" stop-color="#0369a1"/></linearGradient>' +
                '<linearGradient id="tdKcB" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>' +
            '</defs>' +
            '<polygon points="18,15 46,15 56,27 32,56 8,27" fill="url(#tdKcA)" stroke="#bae6fd" stroke-width="1.5"/>' +
            '<polygon points="18,15 32,27 46,15" fill="#f0f9ff" opacity="0.9"/>' +
            '<polygon points="8,27 21,27 32,56" fill="#075985" opacity="0.8"/>' +
            '<polygon points="43,27 56,27 32,56" fill="#0c4a6e" opacity="0.85"/>' +
            '<polygon points="21,27 43,27 32,56" fill="url(#tdKcB)"/>' +
            '<polygon points="21,27 32,15 43,27" fill="#ffffff" opacity="0.65"/>' +
            '<circle cx="15" cy="14" r="2" fill="#ffffff"/>' +
        '</svg>';
    }

    function wingsSvg() {
        return '<svg width="48" height="48" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs><linearGradient id="tdWingG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="45%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs>' +
            '<path d="M31 32 C22 14, 8 10, 6 20 C12 24, 15 26, 9 31 C16 34, 19 35, 13 40 C21 41, 26 39, 31 35 Z" fill="url(#tdWingG)" stroke="#bae6fd" stroke-width="1.2"/>' +
            '<path d="M33 32 C42 14, 56 10, 58 20 C52 24, 49 26, 55 31 C48 34, 45 35, 51 40 C43 41, 38 39, 33 35 Z" fill="url(#tdWingG)" stroke="#bae6fd" stroke-width="1.2"/>' +
            '<polygon points="32,18 37,31 32,46 27,31" fill="#E7BC69" stroke="#fef3c7" stroke-width="1.2"/>' +
            '<circle cx="32" cy="31" r="3.5" fill="#7dd3fc"/>' +
        '</svg>';
    }

    function chestSvg() {
        return '<svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs><linearGradient id="tdChestG" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#ef4444"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient></defs>' +
            '<path d="M12 26 C12 16, 52 16, 52 26 Z" fill="#b91c1c" stroke="#E7BC69" stroke-width="2"/>' +
            '<rect x="11" y="26" width="42" height="24" rx="4" fill="url(#tdChestG)" stroke="#E7BC69" stroke-width="2"/>' +
            '<rect x="19" y="18" width="5" height="32" fill="#E7BC69"/><rect x="40" y="18" width="5" height="32" fill="#E7BC69"/>' +
            '<rect x="27" y="24" width="10" height="9" rx="2" fill="#fef08a" stroke="#b45309" stroke-width="1.4"/>' +
            '<circle cx="32" cy="28.5" r="2" fill="#78350f"/>' +
        '</svg>';
    }

    function mountSvg() {
        return '<svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs><linearGradient id="tdMountG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde68a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>' +
            '<circle cx="32" cy="32" r="21" fill="rgba(231,188,105,0.14)" stroke="#E7BC69" stroke-width="1.6"/>' +
            '<path d="M16 42 L20 20 L29 29 L32 14 L35 29 L44 20 L48 42 Z" fill="url(#tdMountG)" stroke="#fef3c7" stroke-width="1.4"/>' +
            '<rect x="16" y="42" width="32" height="6" rx="2.5" fill="#d97706" stroke="#fde68a" stroke-width="1.2"/>' +
            '<circle cx="32" cy="34" r="4" fill="#36C5F4" stroke="#fff" stroke-width="1"/>' +
        '</svg>';
    }

    function artifactSvg() {
        return '<svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs><linearGradient id="tdArtG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#c084fc"/><stop offset="50%" stop-color="#7e22ce"/><stop offset="100%" stop-color="#3b0764"/></linearGradient></defs>' +
            '<path d="M32 10 L50 18 V33 C50 44, 41 51, 32 55 C23 51, 14 44, 14 33 V18 Z" fill="url(#tdArtG)" stroke="#E7BC69" stroke-width="2"/>' +
            '<polygon points="32,19 37,29 47,30 39,37 41,47 32,42 23,47 25,37 17,30 27,29" fill="#fde68a"/>' +
        '</svg>';
    }

    function matPillSvg() {
        return '<svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">' +
            '<defs><linearGradient id="tdPill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde68a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient></defs>' +
            '<circle cx="16" cy="16" r="10" fill="url(#tdPill)" stroke="#fef3c7" stroke-width="1.3"/>' +
            '<path d="M12 12 C14 10, 18 10, 20 12" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '</svg>';
    }

    function matGemSvg() {
        return '<svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">' +
            '<polygon points="16,4 26,12 22,27 10,27 6,12" fill="#36C5F4" stroke="#bae6fd" stroke-width="1.3"/>' +
            '<polygon points="16,4 22,13 16,27 10,13" fill="#7dd3fc" opacity="0.75"/>' +
        '</svg>';
    }

    function matScrollSvg() {
        return '<svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">' +
            '<rect x="7" y="6" width="18" height="20" rx="3" fill="#7c2d12" stroke="#E7BC69" stroke-width="1.4"/>' +
            '<path d="M11 12 H21 M11 16 H21 M11 20 H17" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/>' +
        '</svg>';
    }

    function matEssenceSvg() {
        return '<svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">' +
            '<circle cx="16" cy="16" r="9" fill="#581c87" stroke="#c084fc" stroke-width="1.3"/>' +
            '<polygon points="16,8 19,14 25,16 19,18 16,24 13,18 7,16 13,14" fill="#e9d5ff"/>' +
        '</svg>';
    }

    window.TMGT_GAME_ICONS = {
        getSlotSvg: function (label, extraCls) {
            var s = String(label || '').toLowerCase();
            if (extraCls === 'is-ruby' || /\bruby\b/.test(s)) return rubySvg();
            if (extraCls === 'is-kc' || /\bkc\b/.test(s)) return kcSvg();
            if (/rương|hộp|quà|trứng/.test(s)) return chestSvg();
            if (/cánh|phi vũ|biến dị|trang phục|ảo hóa/.test(s)) return wingsSvg();
            if (/tọa kỵ|thú cưỡi|rồng|long|kỳ lân|tàu lượn|chiến thần|lôi thần/.test(s)) return mountSvg();
            return artifactSvg();
        },
        getMatSvg: function (name) {
            var s = String(name || '').toLowerCase();
            if (/đan|rượu|quả|linh dược|tiên đan/.test(s)) return matPillSvg();
            if (/đá|ngọc|huyền tinh|thần tinh|tiên tinh|càn ngọc|châu/.test(s)) return matGemSvg();
            if (/lệnh|vé|thẻ|knb/.test(s)) return matScrollSvg();
            if (/rương|hộp|quà|trang bị|t\.bị|chiến|giáp/.test(s)) return chestSvg().replace(/width="46" height="46"/, 'width="24" height="24"');
            return matEssenceSvg();
        },
        groupMaterials: function (materials) {
            var groups = [
                { key: 'equip', title: 'Rương · Trang Bị · Chiến Hồn', items: [] },
                { key: 'pill', title: 'Đan Dược · Linh Thú · Tu Luyện', items: [] },
                { key: 'gem', title: 'Đá Khảm · Lệnh Bài · Tài Nguyên', items: [] }
            ];
            (materials || []).forEach(function (m) {
                var s = String(m || '').toLowerCase();
                if (/rương|hộp|t\.bị|trang bị|chiến hồn|giáp|thánh vật|nội sứ|ngoại sứ|tượng thần|danh hiệu|quà thẻ|ngũ giới|truyền thuyết|như hoa|thượng cổ/.test(s)) {
                    groups[0].items.push(m);
                } else if (/đan|rượu|linh dược|quả nhân sâm|thú hồn|mệnh hồn|linh thân|linh phách|tinh phách/.test(s)) {
                    groups[1].items.push(m);
                } else {
                    groups[2].items.push(m);
                }
            });
            return groups.filter(function (g) { return g.items.length > 0; });
        },
        splitItemQty: function (text) {
            var s = String(text || '').trim();
            var m = s.match(/^(.*?)\*\s*([\d.,]+)\s*$/);
            return (m && m[1]) ? { name: m[1].trim(), qty: '×' + m[2].trim() } : { name: s, qty: '' };
        },
        getRarityClass: function (label, extraCls) {
            if (extraCls === 'is-ruby') return 'rarity-ruby';
            if (extraCls === 'is-kc') return 'rarity-kc';
            var s = String(label || '').toLowerCase();
            if (/đá sssr|tứ thánh|thánh trang|chung yên|thương lan|long uy|thủ hộ linh hồng|vương giả|chiến thần|lôi thần|tinh thần/.test(s)) return 'rarity-mythic';
            if (/hắc ám|ảo hóa|biến dị|luân hồi|hồn linh|đồ giám đỏ|khắc văn đỏ|truyền kỳ|hồ kịch/.test(s)) return 'rarity-epic';
            return 'rarity-rare';
        },
        normalizeDriveUrl: function (raw) {
            if (!raw) return '';
            var url = String(raw).trim().replace(/^["'<(\[]+|["'>)\]]+$/g, '').trim();
            if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) return '';
            var m1 = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
            if (m1 && m1[1]) return 'https://lh3.googleusercontent.com/d/' + m1[1];
            var m2 = url.match(/drive\.google\.com\/(?:open|uc)\?(?:[^&]+&)*id=([a-zA-Z0-9_-]+)/);
            return (m2 && m2[1]) ? ('https://lh3.googleusercontent.com/d/' + m2[1]) : url;
        },
        parseSheetCsv: function (text) {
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
            var items = [], self = this;
            function addBlock(r, cIdx, nIdx, iIdx) {
                if (!r || r.length <= nIdx) return;
                var cat = (r[cIdx] || '').trim(), name = (r[nIdx] || '').trim(), rawImg = (r[iIdx] || '').trim();
                if (!name || !rawImg || /^(tên vật phẩm|vật phẩm)$/i.test(name)) return;
                var imgs = rawImg.split(/[\r\n;,|]+/).map(self.normalizeDriveUrl).filter(Boolean);
                if (imgs.length) items.push({ category: cat, name: name, images: imgs });
            }
            var hasCategoryCol = rows.length && /^lo[aạ]i$/i.test((rows[0][0] || '').trim());
            if (hasCategoryCol) {
                rows.forEach(function (r) { addBlock(r, 0, 1, 3); addBlock(r, 5, 6, 8); addBlock(r, 10, 11, 13); });
            } else {
                // Tab "ẢNH TOÀN BỘ VẬT PHẨM TMGT": chỉ có 2 cột TÊN VẬT PHẨM | LINK ẢNH (không có LOẠI)
                rows.forEach(function (r) { addBlock(r, -1, 0, 1); });
            }
            return items;
        }
    };
})();
