import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { listSupportRequests, SupportRowChangedError, updateSupportStatus } from '@/lib/supportRequests';
import { SUPPORT_STATUSES, type SupportStatus } from '@/lib/supportTypes';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const requests = await listSupportRequests();
    return NextResponse.json({ configured: requests !== null, requests: requests || [] });
  } catch (error: unknown) {
    console.error('Đọc sheet hỗ trợ lỗi:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Không đọc được Google Sheet hỗ trợ' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const { row, time, zalo, status } = body || {};
  if (
    !Number.isInteger(row) || row < 2 ||
    typeof time !== 'string' || typeof zalo !== 'string' ||
    !SUPPORT_STATUSES.includes(status as SupportStatus)
  ) {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 });
  }

  try {
    await updateSupportStatus(row, time, zalo, status as SupportStatus);
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    if (error instanceof SupportRowChangedError) {
      return NextResponse.json({ error: 'Sheet đã thay đổi, đã tải lại danh sách. Hãy chọn lại.' }, { status: 409 });
    }
    console.error('Ghi sheet hỗ trợ lỗi:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Không lưu được trạng thái (kiểm tra Apps Script của Sheet hỗ trợ)' }, { status: 500 });
  }
}
