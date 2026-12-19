import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { fetchTrackingData } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const data = await fetchTrackingData();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('Fetch tracking stats error:', error);
    return NextResponse.json(
      { error: 'Không thể truy xuất dữ liệu' },
      { status: 500 }
    );
  }
}
