/**
 * Shared TMGT Widgets (4 Support Tiles + Floating Right Dock)
 * Đồng bộ đồ họa và liên kết với Nạp Đơn Thiên Địa.
 */
(function (global) {
    'use strict';

    function escapeAttr(val) {
        return String(val || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function buildSupportHtml(prefix) {
        var cards = [
            {
                href: 'https://m.me/lamongame',
                banner: 'Messenger CSKH',
                label: 'Hỗ Trợ Khách Hàng',
                track: prefix + '-messenger',
                icon: '<path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />'
            },
            {
                href: 'https://zalo.me/0925187240',
                banner: '0925 187 240',
                label: 'Zalo CTV Trực Tiếp',
                track: prefix + '-zalo-ctv',
                icon: '<path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />'
            },
            {
                href: 'https://zalo.me/g/kbqnel556',
                banner: 'Cộng Đồng TMGT',
                label: 'Group Zalo Thảo Luận',
                track: prefix + '-zalo-group',
                icon: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />'
            },
            {
                href: 'https://m.me/lamongame?text=M%C3%ACnh%20mu%E1%BB%91n%20nh%E1%BA%ADn%20code%20game%20Th%E1%BA%A7n%20Ma%20Gi%C3%A1ng%20Th%E1%BA%BF',
                banner: 'Đổi Thưởng CODE',
                label: 'Trang Nhận CODE',
                track: prefix + '-giftcode',
                icon: '<path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.65-.5-.65C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1h-2V5c0-.55.45-1 1-1zM9 4c.55 0 1 .45 1 1v1H8c0-.55.45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76V14h2V8.76L15.38 12 17 10.83 14.92 8H20v6z" />'
            }
        ];

        return '<section id="support" class="td-support-section" aria-label="Hỗ trợ khách hàng"><div class="td-support-tiles">' +
            cards.map(function (c) {
                return '<a href="' + escapeAttr(c.href) + '" target="_blank" rel="noopener noreferrer" class="td-vng-card" data-track="' + escapeAttr(c.track) + '">' +
                    '<span class="td-vng-banner">' + c.banner + '</span>' +
                    '<div class="td-vng-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + c.icon + '</svg></div>' +
                    '<span class="td-vng-label">' + c.label + '</span></a>';
            }).join('') +
            '</div></section>';
    }

    function buildDockHtml(prefix, topHref, topLabel, topTitle) {
        return '<aside class="td-float-dock" id="tdFloatDock" aria-label="Menu nhanh">' +
            '<div class="td-dock-body" id="tdDockBody">' +
            '<a href="' + escapeAttr(topHref) + '" class="td-dock-top" title="' + escapeAttr(topTitle) + '">' +
            '<img src="/images/logo.webp?v=4" alt="Lamon Game" class="td-dock-avt" width="30" height="30">' +
            '<span>' + topLabel + '</span></a>' +
            '<div class="td-dock-links">' +
            '<a href="https://new.yxtgym.com/y92.0l110/EdIf1XkalZCqknYO0sCRwA/C0mv.html" target="_blank" rel="noopener noreferrer" class="td-dock-btn is-blue" data-track="' + escapeAttr(prefix) + '-dl-ios">iOS</a>' +
            '<a href="https://cos.lejunwl.com/youlong/lejunwl/784yx/THANMAGIANGTHEYL784Z4/THANMAGIANGTHEYL784Z4_EdIf1XkalZCqknYO0sCRwA.apk" class="td-dock-btn is-blue" data-track="' + escapeAttr(prefix) + '-dl-android">Android</a>' +
            '<a href="https://cos.lejunwl.com/youlong/lejunwl/784yx/THANMAGIANGTHEYL784Z4/THANMAGIANGTHEYL784Z4_EdIf1XkalZCqknYO0sCRwA.apk" class="td-dock-btn is-blue" data-track="' + escapeAttr(prefix) + '-dl-pc">APK / PC</a>' +
            '<a href="/" class="td-dock-btn is-tan">Trang chủ</a>' +
            '<a href="https://www.facebook.com/lamongame" target="_blank" rel="noopener noreferrer" class="td-dock-btn is-tan">Fanpage</a>' +
            '<a href="https://m.me/lamongame?text=M%C3%ACnh%20mu%E1%BB%91n%20nh%E1%BA%ADn%20code%20game%20Th%E1%BA%A7n%20Ma%20Gi%C3%A1ng%20Th%E1%BA%BF" target="_blank" rel="noopener noreferrer" class="td-dock-btn is-tan" data-track="' + escapeAttr(prefix) + '-nav-giftcode">Nhập Code</a>' +
            '</div></div>' +
            '<button type="button" id="tdDockToggle" class="td-dock-toggle" aria-label="Thu gọn menu nhanh" aria-expanded="true">✕</button>' +
            '</aside>';
    }

    function setToggleIcon(btn, isOpen) {
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        btn.setAttribute('aria-label', isOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng');
        btn.innerHTML = isOpen
            ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>'
            : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
    }

    function initTmgtMobileNav() {
        var header = document.querySelector('.tmgt-header, .td-header');
        var nav = header && header.querySelector('.tmgt-nav-menu, .td-nav-menu');
        if (!header || !nav || document.getElementById('tmgtMenuToggle')) return;

        var toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'tmgtMenuToggle';
        toggleBtn.className = 'tmgt-menu-toggle';
        setToggleIcon(toggleBtn, false);
        header.insertBefore(toggleBtn, header.firstChild);

        var backdrop = document.createElement('div');
        backdrop.id = 'tmgtMobileNavBackdrop';
        backdrop.className = 'tmgt-mobile-backdrop';

        var drawer = document.createElement('nav');
        drawer.id = 'tmgtMobileNav';
        drawer.className = 'tmgt-mobile-nav';
        drawer.setAttribute('aria-label', 'Menu điều hướng di động');

        Array.prototype.forEach.call(nav.querySelectorAll('a'), function (src) {
            var a = document.createElement('a');
            a.href = src.getAttribute('href') || '#';
            a.className = 'tmgt-mobile-nav-link' + (src.classList.contains('active') ? ' active' : '');
            if (src.target) a.target = src.target;
            if (src.rel) a.rel = src.rel;
            var track = src.getAttribute('data-track');
            if (track) a.setAttribute('data-track', 'mob-' + track);
            a.innerHTML = '<span>' + src.textContent.replace(/\s+/g, ' ').trim() + '</span><span class="tmgt-mobile-nav-arrow" aria-hidden="true">›</span>';
            a.addEventListener('click', closeDrawer);
            drawer.appendChild(a);
        });

        document.body.appendChild(backdrop);
        document.body.appendChild(drawer);

        function openDrawer() {
            drawer.classList.add('open');
            backdrop.classList.add('open');
            setToggleIcon(toggleBtn, true);
        }
        function closeDrawer() {
            drawer.classList.remove('open');
            backdrop.classList.remove('open');
            setToggleIcon(toggleBtn, false);
        }

        toggleBtn.addEventListener('click', function () {
            if (drawer.classList.contains('open')) closeDrawer();
            else openDrawer();
        });
        backdrop.addEventListener('click', closeDrawer);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
        });
        window.addEventListener('resize', function () {
            if (window.innerWidth > 1120 && drawer.classList.contains('open')) closeDrawer();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTmgtMobileNav);
    } else {
        initTmgtMobileNav();
    }

    global.renderTmgtWidgets = function (cfg) {
        cfg = cfg || {};
        var prefix = cfg.trackPrefix || 'tmgt';
        var supportRoot = document.getElementById(cfg.supportRootId || 'tmgt-support-root');
        if (supportRoot) {
            supportRoot.innerHTML = buildSupportHtml(prefix);
        }

        var dockRoot = document.getElementById(cfg.dockRootId || 'tmgt-dock-root');
        if (dockRoot) {
            dockRoot.innerHTML = buildDockHtml(
                prefix,
                cfg.topHref || '#',
                cfg.topLabel || 'XEM NHANH',
                cfg.topTitle || 'Xem nhanh nội dung chính'
            );
            var dockEl = document.getElementById('tdFloatDock');
            var dockBtn = document.getElementById('tdDockToggle');
            if (dockEl && dockBtn) {
                dockBtn.addEventListener('click', function () {
                    var collapsed = dockEl.classList.toggle('collapsed');
                    dockBtn.textContent = collapsed ? '☰' : '✕';
                    dockBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
                });
            }
        }
    };
})(window);
