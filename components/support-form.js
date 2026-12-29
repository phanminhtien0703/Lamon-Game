/**
 * Nút + form hỗ trợ. Gửi về Cloudflare Worker (support-form/worker.js).
 * ENDPOINT để trống thì không hiện gì trên trang.
 */
(function () {
    'use strict';

    var ENDPOINT = window.LG_SUPPORT_ENDPOINT || 'https://lamongame-support.phanminhtien070302.workers.dev/'; // Worker trong support-form/
    var ZALO_CTV = 'https://zalo.me/0925187240';
    var GAMES = ['Thần Ma Giáng Thế', 'Nhất Kiếm Phù Sinh', 'Chiến Binh Thức Tỉnh', 'Khác'];

    if (!ENDPOINT) return;

    function defaultGame() {
        var path = location.pathname;
        if (path.indexOf('than-ma-giang-the') !== -1) return GAMES[0];
        if (path.indexOf('nhat-kiem-phu-sinh') !== -1) return GAMES[1];
        if (path.indexOf('chien-binh-thuc-tinh') !== -1) return GAMES[2];
        return '';
    }

    var css = [
        '#lg-support, #lg-support * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: normal; text-transform: none; }',
        '#lg-support .lg-fab { position: fixed; right: 16px; bottom: 20px; z-index: 940; width: 56px; height: 56px; margin: 0; padding: 0; border: 0; border-radius: 50%; background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%); color: #fff; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: 0 8px 24px rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; }',
        '#lg-support .lg-overlay { position: fixed; inset: 0; z-index: 10000; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 12px; }',
        '#lg-support [hidden] { display: none !important; }',
        '#lg-support .lg-box { width: 100%; max-width: 420px; max-height: 100%; overflow-y: auto; background: #fff; color: #111827; border-radius: 14px; text-align: left; }',
        '#lg-support .lg-head { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%); color: #fff; }',
        '#lg-support .lg-head strong { font-size: 16px; color: #fff; }',
        '#lg-support .lg-close { width: 32px; height: 32px; margin: 0; padding: 0; border: 0; background: none; color: #fff; font-size: 24px; line-height: 1; cursor: pointer; }',
        '#lg-support .lg-body { padding: 16px 18px 18px; }',
        '#lg-support label { display: block; margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #374151; }',
        '#lg-support input, #lg-support select, #lg-support textarea { display: block; width: 100%; margin: 4px 0 0; padding: 9px 11px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; color: #111827; font-size: 16px; font-weight: 400; }',
        '#lg-support textarea { resize: vertical; min-height: 68px; }',
        '#lg-support .lg-trap { position: absolute; left: -9999px; }',
        '#lg-support .lg-submit, #lg-support .lg-zalo { display: block; width: 100%; margin: 4px 0 0; padding: 12px; border: 0; border-radius: 8px; background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%); color: #fff; font-size: 15px; font-weight: 700; text-align: center; text-decoration: none; cursor: pointer; }',
        '#lg-support .lg-zalo { background: #fff; color: #0369a1; border: 1px solid #0284c7; margin-top: 10px; }',
        '#lg-support .lg-submit:disabled { opacity: .6; cursor: default; }',
        '#lg-support .lg-error { margin: 0 0 10px; font-size: 13px; color: #b91c1c; }',
        '#lg-support .lg-done p { margin: 0 0 8px; font-size: 14px; color: #374151; }',
        '@media (max-width: 991px) { #lg-support .lg-fab { bottom: calc(92px + env(safe-area-inset-bottom)); right: 12px; width: 50px; height: 50px; } }'
    ].join('\n');

    var options = '<option value="">-- Chọn game --</option>' + GAMES.map(function (g) {
        return '<option>' + g + '</option>';
    }).join('');

    var html = [
        '<button type="button" class="lg-fab" aria-label="Gửi yêu cầu hỗ trợ" data-track="support-open">',
        '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.4 1.200 4.600 3.100 6.100L4 21.500l4.600-2c1.100.3 2.200.5 3.400.5 5.500 0 10-3.800 10-8.500S17.500 3 12 3z"/></svg>',
        '</button>',
        '<div class="lg-overlay" hidden>',
        '<div class="lg-box" role="dialog" aria-modal="true" aria-labelledby="lg-title">',
        '<div class="lg-head"><strong id="lg-title">Hỗ trợ Lamon Game</strong><button type="button" class="lg-close" aria-label="Đóng">×</button></div>',
        '<div class="lg-body">',
        '<form novalidate>',
        '<label>Game *<select name="game">' + options + '</select></label>',
        '<label>Số Zalo *<input name="zalo" type="tel" inputmode="tel" maxlength="15" autocomplete="tel" placeholder="VD: 0912345678"></label>',
        '<label>Server<input name="server" maxlength="30" placeholder="VD: S1"></label>',
        '<label>Tên nhân vật<input name="character" maxlength="60"></label>',
        '<label>ID nhân vật<input name="characterId" maxlength="40"></label>',
        '<label>Ghi chú<textarea name="note" maxlength="500" placeholder="Bạn cần hỗ trợ gì?"></textarea></label>',
        '<input class="lg-trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">',
        '<div class="lg-error" role="alert" hidden></div>',
        '<button type="submit" class="lg-submit" data-track="support-submit">GỬI YÊU CẦU</button>',
        '</form>',
        '<div class="lg-done" hidden><p><strong>Đã nhận yêu cầu của bạn!</strong></p><p>Lamon Game sẽ liên hệ qua Zalo. Cần gấp, bạn nhắn CTV ngay nhé.</p></div>',
        '<a class="lg-zalo" href="' + ZALO_CTV + '" target="_blank" rel="noopener noreferrer" data-track="support-zalo" hidden>Nhắn Zalo CTV</a>',
        '</div></div></div>'
    ].join('');

    // Kéo nút: thả ra thì hít vào mép trái/phải, nhớ vị trí giữa các trang
    function makeDraggable(fab) {
        var KEY = 'lg_support_pos';
        var start = null, dragged = false, saved = null;

        try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}

        function limits() {
            var mobile = window.matchMedia('(max-width: 991px)').matches;
            var gap = mobile ? 12 : 16;
            var viewW = document.documentElement.clientWidth;
            return {
                minX: gap,
                maxX: viewW - fab.offsetWidth - gap,
                minY: gap,
                // Trên mobile chừa thanh điều hướng dưới đáy
                maxY: window.innerHeight - fab.offsetHeight - (mobile ? 92 : 20)
            };
        }

        function clamp(value, min, max) {
            return Math.max(min, Math.min(value, max));
        }

        function place(x, y) {
            var l = limits();
            fab.style.left = clamp(x, l.minX, l.maxX) + 'px';
            fab.style.top = clamp(y, l.minY, l.maxY) + 'px';
            fab.style.right = 'auto';
            fab.style.bottom = 'auto';
        }

        // y lưu theo tỉ lệ để đổi cỡ màn hình vẫn đúng chỗ
        function restore() {
            if (!saved) return;
            var l = limits();
            place(saved.left ? l.minX : l.maxX, l.minY + saved.y * (l.maxY - l.minY));
        }

        fab.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            var r = fab.getBoundingClientRect();
            start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top };
            dragged = false;
            fab.setPointerCapture(e.pointerId);
        });

        fab.addEventListener('pointermove', function (e) {
            if (!start) return;
            var dx = e.clientX - start.px, dy = e.clientY - start.py;
            // Nhích dưới 6px vẫn tính là bấm
            if (!dragged && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            dragged = true;
            place(start.x + dx, start.y + dy);
        });

        function drop() {
            if (!start) return;
            start = null;
            if (!dragged) return;
            var r = fab.getBoundingClientRect(), l = limits();
            saved = {
                left: r.left + r.width / 2 < document.documentElement.clientWidth / 2,
                y: l.maxY > l.minY ? clamp((r.top - l.minY) / (l.maxY - l.minY), 0, 1) : 1
            };
            restore();
            try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
        }

        fab.addEventListener('pointerup', drop);
        fab.addEventListener('pointercancel', drop);
        window.addEventListener('resize', restore);
        restore();

        // Click sinh ra sau khi kéo: không mở form, không ghi nhận lượt bấm
        return function (e) {
            var wasDrag = dragged && e.detail !== 0;
            dragged = false;
            if (wasDrag) e.stopPropagation();
            return wasDrag;
        };
    }

    function init() {
        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

        var root = document.createElement('div');
        root.id = 'lg-support';
        root.innerHTML = html;
        document.body.appendChild(root);

        var $ = function (selector) { return root.querySelector(selector); };
        var fab = $('.lg-fab'), overlay = $('.lg-overlay'), form = $('form'), done = $('.lg-done');
        var errorBox = $('.lg-error'), zalo = $('.lg-zalo'), submit = $('.lg-submit');

        function showError(message) {
            errorBox.textContent = message;
            errorBox.hidden = !message;
        }

        function open() {
            if (!done.hidden) {
                done.hidden = true;
                form.hidden = false;
                form.reset();
            }
            if (!form.game.value) form.game.value = defaultGame();
            zalo.hidden = true;
            showError('');
            overlay.hidden = false;
            form.game.focus();
        }

        function close() {
            overlay.hidden = true;
            fab.focus();
        }

        var isDragClick = makeDraggable(fab);
        fab.addEventListener('click', function (e) {
            if (!isDragClick(e)) open();
        });
        $('.lg-close').addEventListener('click', close);
        overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !overlay.hidden) close();
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var data = {};
            new FormData(form).forEach(function (value, key) { data[key] = value.trim(); });
            data.page = location.pathname;

            var phone = data.zalo.replace(/[\s.\-]/g, '').replace(/^\+?84/, '0');
            if (!data.game) return showError('Vui lòng chọn game.');
            if (!/^0\d{9}$/.test(phone)) return showError('Số Zalo chưa đúng (10 số, bắt đầu bằng 0).');

            showError('');
            submit.disabled = true;
            submit.textContent = 'ĐANG GỬI...';

            fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
                .then(function (res) {
                    return res.json().then(function (body) {
                        if (!res.ok || !body.ok) throw new Error(body.error || '');
                    });
                })
                .then(function () {
                    form.hidden = true;
                    done.hidden = false;
                    zalo.hidden = false;
                })
                .catch(function (err) {
                    // Lỗi mạng có thông báo tiếng Anh của trình duyệt: thay bằng câu tiếng Việt
                    showError(err instanceof TypeError || !err.message ? 'Chưa gửi được, bạn nhắn Zalo giúp mình nhé.' : err.message);
                    zalo.hidden = false;
                })
                .then(function () {
                    submit.disabled = false;
                    submit.textContent = 'GỬI YÊU CẦU';
                });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
