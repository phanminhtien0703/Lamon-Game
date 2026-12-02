import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSession } from '@/lib/auth';

const MAX_FAILED_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;
const failedLoginMap = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || 'local';
}

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

export async function POST(request: Request) {
  try {
    const validUsername = process.env.ADMIN_USERNAME?.trim();
    const validPassword = process.env.ADMIN_PASSWORD;
    if (!validUsername || !validPassword) {
      return NextResponse.json(
        { error: 'Server chưa cấu hình ADMIN_USERNAME / ADMIN_PASSWORD.' },
        { status: 500 }
      );
    }

    const ip = getClientIp(request);
    const now = Date.now();
    const entry = failedLoginMap.get(ip);
    if (entry && entry.resetAt > now && entry.count >= MAX_FAILED_ATTEMPTS) {
      const waitMinutes = Math.max(1, Math.ceil((entry.resetAt - now) / 60000));
      return NextResponse.json(
        { error: `Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau ${waitMinutes} phút.` },
        { status: 429 }
      );
    }

    const body = (await request.json()) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!safeEqualText(username, validUsername) || !safeEqualText(password, validPassword)) {
      const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
      const nextResetAt = entry && entry.resetAt > now ? entry.resetAt : now + WINDOW_MS;
      failedLoginMap.set(ip, { count: nextCount, resetAt: nextResetAt });
      return NextResponse.json(
        { error: 'Tài khoản hoặc mật khẩu không chính xác.' },
        { status: 401 }
      );
    }

    failedLoginMap.delete(ip);
    await createSession(username);

    return NextResponse.json({ success: true, message: 'Đăng nhập thành công' });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Lỗi xử lý yêu cầu đăng nhập' }, { status: 500 });
  }
}
