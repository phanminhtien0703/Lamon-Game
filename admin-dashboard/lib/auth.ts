import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'admin_session';

export function getJwtSecret(): Uint8Array {
  const raw = process.env.JWT_SECRET?.trim();
  if (!raw || raw.length < 16) {
    throw new Error('JWT_SECRET chưa được cấu hình hợp lệ (>= 16 ký tự) trong biến môi trường.');
  }
  return new TextEncoder().encode(raw);
}

export interface AdminPayload {
  username: string;
  role: 'ADMIN';
}

/**
 * Tạo JWT token và set cookie HttpOnly an toàn
 */
export async function createSession(username: string): Promise<string> {
  const token = await new SignJWT({ username, role: 'ADMIN' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: 8 * 60 * 60, // 8 giờ
  });

  return token;
}

/**
 * Kiểm tra tính hợp lệ của token
 */
export async function verifyToken(token: string): Promise<AdminPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as AdminPayload;
  } catch {
    return null;
  }
}

/**
 * Xóa session cookie khi Logout
 */
export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
