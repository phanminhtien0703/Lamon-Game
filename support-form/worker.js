// Nhận form hỗ trợ từ web → báo vào group Telegram → ghi Google Sheet riêng.
// Secret (đặt bằng `wrangler secret put`): TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, SHEET_URL, SHEET_SECRET.
// Không log dữ liệu khách.

const ALLOWED_ORIGINS = ['https://lamongame.com', 'https://www.lamongame.com'];
const GAMES = ['Thần Ma Giáng Thế', 'Nhất Kiếm Phù Sinh', 'Chiến Binh Thức Tỉnh', 'Khác'];
const LIMITS = { server: 30, character: 60, characterId: 40, note: 500, page: 200 };
const MAX_BODY = 4000;

function reply(body, status, origin) {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            Vary: 'Origin',
        },
    });
}

function clean(value, max) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

export function parseForm(input) {
    const data = input && typeof input === 'object' ? input : {};
    const game = clean(data.game, 60);
    if (!GAMES.includes(game)) return { error: 'Vui lòng chọn game.' };

    const zalo = clean(data.zalo, 20).replace(/[\s.\-]/g, '').replace(/^\+?84/, '0');
    if (!/^0\d{9}$/.test(zalo)) return { error: 'Số Zalo chưa đúng (10 số, bắt đầu bằng 0).' };

    const form = { game, zalo };
    for (const key of Object.keys(LIMITS)) form[key] = clean(data[key], LIMITS[key]);
    // Chỉ ghi chú được xuống dòng; các ô còn lại không được chèn thêm dòng vào tin Telegram
    for (const key of ['server', 'character', 'characterId', 'page']) form[key] = form[key].replace(/\n/g, ' ');
    return { form };
}

export function formatMessage(form) {
    return [
        '🆘 YÊU CẦU HỖ TRỢ MỚI',
        `Game: ${form.game}`,
        `Server: ${form.server || '—'}`,
        `Tên nhân vật: ${form.character || '—'}`,
        `ID nhân vật: ${form.characterId || '—'}`,
        `Zalo: ${form.zalo}`,
        `Ghi chú: ${form.note || '—'}`,
        `Trang: ${form.page || '—'}`,
    ].join('\n');
}

// Không đặt parse_mode: nội dung khách nhập được gửi dạng chữ thuần
async function sendTelegram(env, text) {
    try {
        const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
        });
        return res.ok;
    } catch {
        return false;
    }
}

async function saveToSheet(env, form) {
    let ok = false;
    try {
        const res = await fetch(env.SHEET_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ secret: env.SHEET_SECRET, ...form }),
        });
        ok = res.ok && (await res.json()).ok === true;
    } catch {
        ok = false;
    }
    if (!ok) {
        console.error('Ghi Google Sheet thất bại');
        await sendTelegram(env, `⚠️ Yêu cầu của Zalo ${form.zalo} chưa ghi được vào Google Sheet.`);
    }
}

export default {
    async fetch(request, env, ctx) {
        const origin = request.headers.get('Origin') || '';
        const allowed = [...ALLOWED_ORIGINS, ...(env.EXTRA_ORIGIN ? [env.EXTRA_ORIGIN] : [])];
        if (!allowed.includes(origin)) return new Response('Forbidden', { status: 403 });
        if (request.method === 'OPTIONS') return reply({ ok: true }, 200, origin);
        if (request.method !== 'POST') return reply({ ok: false }, 405, origin);

        const raw = await request.text();
        if (raw.length > MAX_BODY) return reply({ ok: false, error: 'Nội dung quá dài.' }, 413, origin);

        let input;
        try {
            input = JSON.parse(raw);
        } catch {
            return reply({ ok: false, error: 'Dữ liệu không hợp lệ.' }, 400, origin);
        }

        // Ô bẫy: người thật không nhìn thấy, bot thường tự điền
        if (input && input.website) return reply({ ok: true }, 200, origin);

        const { form, error } = parseForm(input);
        if (error) return reply({ ok: false, error }, 400, origin);

        if (env.LIMITER) {
            const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
            for (const key of [`ip:${ip}`, `zalo:${form.zalo}`]) {
                const { success } = await env.LIMITER.limit({ key });
                if (!success) return reply({ ok: false, error: 'Bạn gửi hơi nhanh, thử lại sau 1 phút.' }, 429, origin);
            }
        }

        if (!(await sendTelegram(env, formatMessage(form)))) {
            console.error('Gửi Telegram thất bại');
            return reply({ ok: false, error: 'Chưa gửi được, bạn nhắn Zalo giúp mình nhé.' }, 502, origin);
        }

        ctx.waitUntil(saveToSheet(env, form));
        return reply({ ok: true }, 200, origin);
    },
};
