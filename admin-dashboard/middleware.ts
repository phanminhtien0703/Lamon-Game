import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

function getMiddlewareSecret(): Uint8Array | null {
  const raw = process.env.JWT_SECRET?.trim();
  if (!raw || raw.length < 16) return null;
  return new TextEncoder().encode(raw);
}

async function verifySessionCookie(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = getMiddlewareSecret();
  if (!secret) return false;
  try {
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Nếu vào root '/' -> Chuyển hướng vào dashboard (nếu đã đăng nhập) hoặc login
  if (pathname === '/') {
    const ok = await verifySessionCookie(request.cookies.get('admin_session')?.value);
    return NextResponse.redirect(new URL(ok ? '/admin/dashboard' : '/admin/login', request.url));
  }

  // 2. Bỏ qua static assets, favicon, _next
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 3. Xử lý Route Đăng Nhập
  if (pathname === '/admin/login') {
    const ok = await verifySessionCookie(request.cookies.get('admin_session')?.value);
    if (ok) {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // 4. Bỏ qua API login
  if (pathname === '/api/admin/login') {
    return NextResponse.next();
  }

  // 5. Bảo vệ tất cả các route /admin/* và /api/admin/*
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const sessionToken = request.cookies.get('admin_session')?.value;

    if (!sessionToken) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    const ok = await verifySessionCookie(sessionToken);
    if (ok) {
      return NextResponse.next();
    }

    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Token expired or invalid' }, { status: 401 });
    }
    const response = NextResponse.redirect(new URL('/admin/login', request.url));
    response.cookies.delete('admin_session');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/admin/:path*', '/api/admin/:path*'],
};
