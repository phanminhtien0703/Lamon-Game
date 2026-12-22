/* ==========================================================================
   LAMON GAME — NẠP ĐƠN THIÊN ĐỊA UI & GOOGLE SHEET IMAGE MATCHER
   File: assets/js/pages/nap-don-thien-dia.js
   ========================================================================== */
(function () {
    'use strict';

    var SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRrY1AK4tcg5If5_3SDXSPtmRh5enVqcGSDLsZMXSTxRrmn59G4I51iVvK9R6Z9LnHGz0__LBaTU-y0/pub?gid=318962728&single=true&output=csv';
    var CACHE_KEY = 'TMGT_THIEN_DIA_SHEET_IMAGES_V3';
    var CACHE_TTL = 10 * 60 * 1000;
    var MESSENGER_BASE = 'https://m.me/lamongame?text=';

    var state = { activeId: '360k', query: '', sheetItems: [], modalImages: [], modalIndex: 0 };

    function escapeHtml(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function foldVi(str) {
        return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    }

    function hasDiacritic(str) {
        return /[^\u0000-\u007f]/.test(String(str || ''));
    }

    function findImagesForRule(rule) {
        if (!rule || !state.sheetItems.length) return [];
        var found = [];
        state.sheetItems.forEach(function (item) {
            var catOk = !rule.category || !item.category || item.category.toLowerCase() === rule.category.toLowerCase();
            var nameLower = item.name.toLowerCase();
            var match = rule.exactName
                ? nameLower === rule.exactName.toLowerCase()
                : (rule.keyword ? (catOk && nameLower.indexOf(rule.keyword.toLowerCase()) !== -1) : (rule.category && catOk));
            if (match) item.images.forEach(function (url) { found.push({ url: url, label: item.name }); });
        });
        return found;
    }

    function splitItemQty(text) {
        return (window.TMGT_GAME_ICONS && window.TMGT_GAME_ICONS.splitItemQty) ? window.TMGT_GAME_ICONS.splitItemQty(text) : { name: String(text || '').trim(), qty: '' };
    }

    // Bỏ khác biệt dấu gạch ngang/khoảng trắng: "Đan Long Hồn - Cực" == "Đan Long Hồn Cực"
    function normalizeItemName(name) {
        return String(name || '').toLowerCase().replace(/[\s-]+/g, ' ').trim();
    }

    function findExactMaterialImages(matText) {
        var clean = normalizeItemName(splitItemQty(matText).name);
        if (!clean || !state.sheetItems.length) return [];
        var found = [];
        state.sheetItems.forEach(function (item) {
            if (normalizeItemName(item.name) === clean) {
                item.images.forEach(function (url) { found.push({ url: url, label: item.name }); });
            }
        });
        return found;
    }

    function getRarityClass(label, extraCls) {
        return (window.TMGT_GAME_ICONS && window.TMGT_GAME_ICONS.getRarityClass) ? window.TMGT_GAME_ICONS.getRarityClass(label, extraCls) : 'rarity-rare';
    }

    function getSlotSvg(label, extraCls) {
        if (window.TMGT_GAME_ICONS && typeof window.TMGT_GAME_ICONS.getSlotSvg === 'function') {
            return window.TMGT_GAME_ICONS.getSlotSvg(label, extraCls);
        }
        return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/></svg>';
    }

    function showToast(msg) {
        var el = document.getElementById('tdToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._timer);
        el._timer = setTimeout(function () { el.classList.remove('show'); }, 2600);
    }

    var lastModalTrigger = null;
    function openImageModal(title, images, triggerEl) {
        if (!images || !images.length) return;
        lastModalTrigger = triggerEl || document.activeElement;
        state.modalImages = images;
        state.modalIndex = 0;
        var backdrop = document.getElementById('tdModalBackdrop');
        var titleEl = document.getElementById('tdModalTitle');
        if (titleEl) titleEl.textContent = title;
        renderModalSlide();
        if (backdrop) backdrop.classList.add('open');
        var closeBtn = document.getElementById('tdModalClose');
        if (closeBtn) closeBtn.focus();
    }

    function extractDriveId(url) {
        var m = String(url || '').match(/(?:lh3\.googleusercontent\.com\/d\/|drive\.google\.com\/file\/d\/|drive\.(?:google|usercontent\.google)\.com\/(?:open|uc|thumbnail|download)\?(?:[^&]+&)*id=)([a-zA-Z0-9_-]+)/);
        return (m && m[1]) ? m[1] : '';
    }

    function buildImageCandidates(url) {
        var id = extractDriveId(url);
        if (!id) return { list: [url], extUrl: url };
        return {
            list: [
                'https://drive.google.com/thumbnail?id=' + id + '&sz=w1000',
                'https://lh3.googleusercontent.com/d/' + id
            ],
            extUrl: 'https://drive.google.com/file/d/' + id + '/view'
        };
    }

    function renderModalSlide() {
        var current = state.modalImages[state.modalIndex];
        var imgEl = document.getElementById('tdModalImg');
        var fbEl = document.getElementById('tdModalFallback');
        var extEl = document.getElementById('tdModalExtLink');
        var capEl = document.getElementById('tdModalCaption');
        var thumbsEl = document.getElementById('tdModalThumbs');
        if (!current || !imgEl) return;

        var info = buildImageCandidates(current.url);
        var attempt = 0;
        imgEl.referrerPolicy = 'no-referrer';
        imgEl.style.display = '';
        if (fbEl) fbEl.style.display = 'none';
        if (extEl) extEl.href = info.extUrl;
        imgEl.onerror = function () {
            attempt += 1;
            if (attempt < info.list.length) {
                imgEl.src = info.list[attempt];
            } else {
                imgEl.onerror = null;
                imgEl.style.display = 'none';
                if (fbEl) fbEl.style.display = 'flex';
            }
        };
        imgEl.onload = function () {
            imgEl.style.display = '';
            if (fbEl) fbEl.style.display = 'none';
        };
        imgEl.src = info.list[0];
        imgEl.alt = current.label || 'Ảnh vật phẩm';
        if (capEl) {
            capEl.textContent = (current.label || '') +
                (state.modalImages.length > 1 ? ' (' + (state.modalIndex + 1) + '/' + state.modalImages.length + ')' : '');
        }
        if (thumbsEl) {
            if (state.modalImages.length <= 1) {
                thumbsEl.innerHTML = ''; thumbsEl.style.display = 'none';
            } else {
                thumbsEl.style.display = 'flex';
                thumbsEl.innerHTML = state.modalImages.map(function (im, idx) {
                    var tUrl = buildImageCandidates(im.url).list[0];
                    return '<button type="button" class="td-modal-thumb ' + (idx === state.modalIndex ? 'active' : '') +
                        '" data-thumb-idx="' + idx + '" title="' + escapeHtml(im.label) + '">' +
                        '<img src="' + escapeHtml(tUrl) + '" alt="' + escapeHtml(im.label) + '" referrerpolicy="no-referrer"></button>';
                }).join('');
            }
        }
    }

    function closeModal() {
        var backdrop = document.getElementById('tdModalBackdrop');
        if (backdrop) backdrop.classList.remove('open');
        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') lastModalTrigger.focus();
    }

    function itemMatchesQuery(text, rawQuery) {
        var q = String(rawQuery || '').trim();
        if (!q) return false;
        var hay = String(text || '').toLowerCase();
        if (hasDiacritic(q)) return hay.indexOf(q.toLowerCase()) !== -1;
        return foldVi(hay).indexOf(foldVi(q)) !== -1;
    }

    function milestoneMatchesQuery(tier, q) {
        if (!q || itemMatchesQuery(tier.label + ' ' + tier.tag, q)) return true;
        var checkPkg = function (pkg) {
            if (itemMatchesQuery(pkg.ruby, q) || itemMatchesQuery(pkg.kcCard, q)) return true;
            if (pkg.highlights.some(function (h) {
                return itemMatchesQuery(h.text, q) || (h.subItems && h.subItems.some(function (s) { return itemMatchesQuery(s, q); }));
            })) return true;
            return pkg.materials.some(function (m) { return itemMatchesQuery(m, q); });
        };
        return checkPkg(tier.thien) || checkPkg(tier.dia);
    }

    function renderBonusRow(label, imgs, subItems) {
        var q = state.query.trim();
        var subJoined = (subItems && subItems.length) ? subItems.join(' ') : '';
        var hit = q && itemMatchesQuery(label + ' ' + subJoined, q);
        var parts = splitItemQty(label);
        var hasImgs = Boolean(imgs && imgs.length);
        var qtyHtml = parts.qty ? '<span class="mat-qty">' + escapeHtml(parts.qty) + '</span>' : '';
        var imgBtn = hasImgs
            ? '<button type="button" class="preview-img-btn" data-preview-title="' + escapeHtml(parts.name) +
            '" data-preview-json="' + escapeHtml(JSON.stringify(imgs)) + '">Xem (' + imgs.length + ' ảnh)</button>'
            : '';
        var subListHtml = (subItems && subItems.length)
            ? '<ul class="bonus-sub-lines">' + subItems.map(function (s) {
                var sp = splitItemQty(s);
                return '<li><span>↳ ' + escapeHtml(sp.name) + (sp.qty ? ' <span class="mat-qty">' + escapeHtml(sp.qty) + '</span>' : '') + '</span></li>';
            }).join('') + '</ul>'
            : '';
        return '<li class="mat-line bonus-row' + (hit ? ' search-hit' : '') + '">' +
            '<div class="mat-row-main"><span class="mat-name">• ' + escapeHtml(parts.name) + ' ' + qtyHtml + '</span>' +
            (imgBtn ? '<span class="mat-right">' + imgBtn + '</span>' : '') + '</div>' +
            subListHtml +
            '</li>';
    }

    function renderPackageTable(tier, sideKey, pkg) {
        var isThien = sideKey === 'thien';
        var pkgTitle = isThien ? 'GÓI NẠP ĐƠN THIÊN' : 'GÓI NẠP ĐƠN ĐỊA';
        var q = state.query.trim();
        var regText = 'Mình muốn đăng ký ' + pkgTitle + ' - ' + tier.label + ' (Sự kiện Nạp Đơn Thiên Địa)';
        var msgUrl = MESSENGER_BASE + encodeURIComponent(regText);

        var bonusListHtml = renderBonusRow(pkg.ruby, null, null) + renderBonusRow(pkg.kcCard, null, null) +
            pkg.highlights.map(function (h) {
                var imgs = h.sheetMatch ? findImagesForRule(h.sheetMatch) : [];
                return renderBonusRow(h.text, imgs, h.subItems);
            }).join('');
        var rInfo = splitItemQty(pkg.ruby), kInfo = splitItemQty(pkg.kcCard);

        var renderMatRow = function (m) {
            var imgs = findExactMaterialImages(m);
            var parts = splitItemQty(m);
            var hitCls = itemMatchesQuery(m, q) ? ' search-hit' : '';
            var qtyHtml = parts.qty ? '<span class="mat-qty">' + escapeHtml(parts.qty) + '</span>' : '';
            var imgBtn = imgs.length
                ? '<button type="button" class="preview-img-btn" data-preview-title="' + escapeHtml(parts.name) + '" data-preview-json="' + escapeHtml(JSON.stringify(imgs)) + '">Xem</button>'
                : '';
            return '<li class="mat-line' + hitCls + '"><div class="mat-row-main"><span class="mat-name">• ' + escapeHtml(parts.name) + ' ' + qtyHtml + '</span>' +
                (imgBtn ? '<span class="mat-right">' + imgBtn + '</span>' : '') + '</div></li>';
        };
        var matsHtml = '<ul class="materials-lines">' + pkg.materials.map(renderMatRow).join('') + '</ul>';

        var coverTitle = pkgTitle + ' - ' + tier.label;
        var coverImgs = pkg.coverImg ? [{ url: pkg.coverImg, label: coverTitle }] : [];
        var coverHtml = pkg.coverImg
            ? '<div class="pkg-cover-wrap"><button type="button" class="pkg-cover-btn" data-preview-title="' + escapeHtml(coverTitle) +
            '" data-preview-json="' + escapeHtml(JSON.stringify(coverImgs)) + '" title="Bấm phóng to ảnh ' + escapeHtml(coverTitle) + '">' +
            '<img src="' + escapeHtml(pkg.coverImg) + '" alt="' + escapeHtml(coverTitle) + '" loading="eager">' +
            '<span class="pkg-cover-zoom">🔍 Bấm phóng to</span></button></div>'
            : '';

        return '<article id="pkg-' + tier.id + '-' + sideKey + '" class="pkg-table-box ' + (isThien ? 'is-thien' : 'is-dia') + '">' +
            '<div class="pkg-table-head">' +
            '<span class="pkg-head-title">' + (isThien ? '✦ ' : '❖ ') + pkgTitle + '</span>' +
            '<span class="pkg-head-tier">' + escapeHtml(tier.shortLabel) + '</span>' +
            '</div>' +
            '<div class="pkg-summary-bar">' +
            '<span>◆ ' + escapeHtml(rInfo.name) + ' ' + escapeHtml(rInfo.qty) + '</span>' +
            '<span>◆ ' + escapeHtml(kInfo.name) + ' ' + escapeHtml(kInfo.qty) + '</span>' +
            '<span>★ ' + (pkg.highlights.length + pkg.materials.length + 2) + ' vật phẩm</span>' +
            '</div>' +
            coverHtml +
            '<div class="pkg-section-bar">👉Vật Phẩm</div>' +
            matsHtml +
            '<div class="pkg-section-bar">👉Nhận kèm quà tặng Ảo Hóa siêu hấp dẫn:</div>' +
            '<ul class="materials-lines bonus-list">' + bonusListHtml + '</ul>' +
            '<div class="pkg-actions">' +
            '<a href="' + msgUrl + '" target="_blank" rel="noopener noreferrer" class="pkg-btn-primary" data-track="thien-dia-register-' + tier.id + '-' + sideKey + '">' +
            '<span>Đăng ký gói này</span>' +
            '</a>' +
            '<button type="button" class="pkg-btn-copy" data-copy-pkg="' + escapeHtml(regText) + '" title="Copy tên gói gửi Zalo CTV">Copy</button>' +
            '</div>' +
            '</article>';
    }

    function renderTabs() {
        var tabsEl = document.getElementById('tierTabs');
        if (!tabsEl) return;
        var list = window.TMGT_THIEN_DIA_DATA || [];
        tabsEl.style.display = state.query.trim() ? 'none' : 'flex';
        tabsEl.innerHTML = list.map(function (t) {
            var activeCls = t.id === state.activeId ? ' active' : '';
            var supremeCls = t.id === '10m8' ? ' is-supreme' : '';
            return '<div class="tier-tab-frame' + activeCls + supremeCls + '">' +
                '<button type="button" role="tab" aria-selected="' + (t.id === state.activeId ? 'true' : 'false') + '" class="tier-tab-btn' + activeCls + supremeCls + '" data-tier-id="' + t.id + '">' +
                '<span class="tier-tab-crest" aria-hidden="true">💢</span>' +
                '<span class="tier-tab-val">' + escapeHtml(t.shortLabel) + '</span>' +
                (t.tag ? '<span class="tier-tab-sub">' + escapeHtml(t.tag) + '</span>' : '') +
                '</button>' +
                '</div>';
        }).join('');
    }

    function renderMilestones() {
        var container = document.getElementById('milestonesContainer');
        var metaEl = document.getElementById('tdSearchMeta');
        if (!container) return;
        var list = window.TMGT_THIEN_DIA_DATA || [];
        var q = state.query.trim();
        var visible = q
            ? list.filter(function (tier) { return milestoneMatchesQuery(tier, q); })
            : list.filter(function (tier) { return tier.id === state.activeId; });

        if (metaEl) {
            if (q && visible.length) {
                metaEl.classList.add('visible');
                metaEl.innerHTML = '<span>Tìm thấy vật phẩm khớp "<strong>' + escapeHtml(q) + '</strong>" tại <strong>' + visible.length + ' mốc</strong>: ' +
                    visible.map(function (t) { return escapeHtml(t.shortLabel); }).join(', ') + '</span>' +
                    '<button type="button" class="preview-img-btn" data-reset-search="1">Xóa lọc</button>';
            } else {
                metaEl.classList.remove('visible');
                metaEl.innerHTML = '';
            }
        }

        if (!visible.length) {
            container.innerHTML = '<div class="td-empty-state"><p>Không tìm thấy vật phẩm nào khớp với từ khóa "<strong>' +
                escapeHtml(q) + '</strong>". Thử từ khóa khác như <em>Hắc Ám</em>, <em>Tứ Thánh</em>, <em>Thanh Long</em>...</p>' +
                '<button type="button" class="td-reset-btn" data-reset-search="1">Quay lại mốc đang chọn</button></div>';
            return;
        }

        container.innerHTML = visible.map(function (tier) {
            return '<section class="milestone-section" id="tier-' + tier.id + '">' +
                '<div class="pkg-jump-links">' +
                '<a href="#pkg-' + tier.id + '-thien" class="pkg-jump-pill is-thien">✦ Gói Thiên</a>' +
                '<a href="#pkg-' + tier.id + '-dia" class="pkg-jump-pill is-dia">❖ Gói Địa</a>' +
                '</div>' +
                '<div class="pkg-grid">' +
                renderPackageTable(tier, 'thien', tier.thien) +
                renderPackageTable(tier, 'dia', tier.dia) +
                '</div>' +
                '</section>';
        }).join('');
    }

    function clearSearch() {
        var searchInput = document.getElementById('tdSearchInput');
        var searchClear = document.getElementById('tdSearchClear');
        if (searchInput) searchInput.value = '';
        state.query = '';
        if (searchClear) searchClear.classList.remove('visible');
        renderTabs();
        renderMilestones();
    }

    function loadSheetImages() {
        try {
            var cached = localStorage.getItem(CACHE_KEY);
            if (cached) {
                var parsed = JSON.parse(cached);
                if (parsed && Array.isArray(parsed.items) && (Date.now() - parsed.ts) < CACHE_TTL) {
                    state.sheetItems = parsed.items; renderMilestones(); return;
                }
            }
        } catch (e) { }

        fetch(SHEET_CSV_URL)
            .then(function (r) { return r.ok ? r.text() : ''; })
            .then(function (txt) {
                if (!txt) return;
                var items = (window.TMGT_GAME_ICONS && window.TMGT_GAME_ICONS.parseSheetCsv) ? window.TMGT_GAME_ICONS.parseSheetCsv(txt) : [];
                if (items.length) {
                    state.sheetItems = items;
                    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items: items })); } catch (e) { }
                    renderMilestones();
                }
            }).catch(function () { });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var header = document.getElementById('tdHeader');
        var rulesEl = document.getElementById('rules');
        var pkgEl = document.getElementById('packages');
        var navLinks = document.querySelectorAll('.td-nav-link');
        if (header) {
            var onScroll = function () {
                header.classList.toggle('scrolled', window.scrollY > 30);
                if (rulesEl && pkgEl && Math.abs(pkgEl.offsetTop - rulesEl.offsetTop) > 120) {
                    var isPkg = window.scrollY + 180 >= pkgEl.offsetTop;
                    navLinks.forEach(function (a) {
                        var h = a.getAttribute('href');
                        if (h === '#rules') a.classList.toggle('active', !isPkg && window.scrollY > 180);
                        if (h === '#packages') a.classList.toggle('active', isPkg || window.scrollY <= 180);
                    });
                }
            };
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        renderTabs();
        renderMilestones();
        loadSheetImages();

        var searchInput = document.getElementById('tdSearchInput');
        var searchClear = document.getElementById('tdSearchClear');
        if (searchInput) {
            searchInput.addEventListener('input', function () {
                state.query = searchInput.value;
                if (searchClear) searchClear.classList.toggle('visible', Boolean(state.query));
                renderTabs();
                renderMilestones();
            });
        }
        if (searchClear) searchClear.addEventListener('click', clearSearch);

        document.addEventListener('click', function (e) {
            if (e.target.closest('[data-reset-search]')) { clearSearch(); return; }
            var previewBtn = e.target.closest('[data-preview-json]');
            if (previewBtn && !previewBtn.closest('#milestonesContainer')) {
                try {
                    var imgs = JSON.parse(previewBtn.getAttribute('data-preview-json') || '[]');
                    var title = previewBtn.getAttribute('data-preview-title') || 'Ảnh minh họa vật phẩm';
                    openImageModal(title, imgs, previewBtn);
                } catch (err) { }
            }
        });

        document.getElementById('tierTabs').addEventListener('click', function (e) {
            var btn = e.target.closest('[data-tier-id]');
            if (!btn) return;
            state.activeId = btn.getAttribute('data-tier-id');
            renderTabs();
            renderMilestones();
        });

        var pkgBox = document.getElementById('milestonesContainer');
        pkgBox.addEventListener('error', function (e) {
            if (!e.target || e.target.tagName !== 'IMG' || !e.target.parentNode) return;
            var box = e.target.parentNode;
            if (box.classList.contains('bonus-icon-box')) {
                var badge = box.querySelector('.qty-badge');
                box.innerHTML = getSlotSvg(e.target.alt, '') + (badge ? badge.outerHTML : '');
            } else if (box.classList.contains('mat-icon-slot')) {
                box.innerHTML = (window.TMGT_GAME_ICONS && window.TMGT_GAME_ICONS.getMatSvg) ? window.TMGT_GAME_ICONS.getMatSvg(e.target.alt) : '✦';
            }
        }, true);

        pkgBox.addEventListener('click', function (e) {
            var copyBtn = e.target.closest('[data-copy-pkg]');
            if (copyBtn) {
                var text = copyBtn.getAttribute('data-copy-pkg');
                var okMsg = 'Đã copy gói đăng ký! Bạn có thể dán gửi qua Zalo CTV / Messenger.';
                var fallbackCopy = function () {
                    var ta = document.createElement('textarea');
                    ta.value = text; ta.setAttribute('readonly', '');
                    ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
                    document.body.appendChild(ta); ta.select();
                    try { document.execCommand('copy'); showToast(okMsg); } catch (err) { }
                    document.body.removeChild(ta);
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(function () { showToast(okMsg); }).catch(fallbackCopy);
                } else {
                    fallbackCopy();
                }
                return;
            }
            var previewBtn = e.target.closest('[data-preview-json]');
            if (previewBtn) {
                try {
                    var imgs = JSON.parse(previewBtn.getAttribute('data-preview-json') || '[]');
                    var title = previewBtn.getAttribute('data-preview-title') || 'Ảnh minh họa vật phẩm';
                    openImageModal(title, imgs, previewBtn);
                } catch (err) { }
            }
        });

        var thumbsEl = document.getElementById('tdModalThumbs');
        if (thumbsEl) {
            thumbsEl.addEventListener('click', function (e) {
                var thumb = e.target.closest('[data-thumb-idx]');
                if (!thumb) return;
                state.modalIndex = parseInt(thumb.getAttribute('data-thumb-idx'), 10) || 0;
                renderModalSlide();
            });
        }

        var closeBtn = document.getElementById('tdModalClose');
        var backdrop = document.getElementById('tdModalBackdrop');
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        if (backdrop) backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

        var dockEl = document.getElementById('tdFloatDock');
        var dockBtn = document.getElementById('tdDockToggle');
        if (dockEl && dockBtn) {
            dockBtn.addEventListener('click', function () {
                var collapsed = dockEl.classList.toggle('collapsed');
                dockBtn.textContent = collapsed ? '☰' : '✕';
                dockBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
            });
        }
    });
})();
