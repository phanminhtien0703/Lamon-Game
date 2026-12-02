import { NextRequest, NextResponse } from 'next/server';
import {
  fetchTmgtSheetsData,
  mutateTmgtSheet,
  TmgtMutationPayload,
} from '@/lib/tmgtSheets';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const data = await fetchTmgtSheetsData();
    const redactPasswords = request.nextUrl.searchParams.get('redactPasswords') === '1';
    if (redactPasswords) {
      return NextResponse.json({
        ...data,
        accounts: data.accounts.map((a) => ({ ...a, password: '' })),
      });
    }
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('Fetch TMGT sheets error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Không thể đồng bộ dữ liệu Google Sheets TMGT', details: message },
      { status: 500 }
    );
  }
}

async function handleMutation(request: NextRequest, forcedAction?: TmgtMutationPayload['action']) {
  try {
    const body = (await request.json()) as Partial<TmgtMutationPayload>;
    const action = body.action === 'cleanup' ? 'cleanup' : (forcedAction || body.action);
    if (!action || !['add', 'update', 'delete', 'cleanup'].includes(action)) {
      return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 });
    }
    if (!body.sheet || !['items', 'servers', 'recharges', 'accounts', 'features'].includes(body.sheet)) {
      return NextResponse.json({ error: 'Sheet mục tiêu không hợp lệ' }, { status: 400 });
    }

    if (
      body.secondaryAdd &&
      !['items', 'servers', 'recharges', 'accounts', 'features'].includes(body.secondaryAdd.sheet)
    ) {
      return NextResponse.json({ error: 'Sheet đồng bộ phụ không hợp lệ' }, { status: 400 });
    }

    if (
      body.secondaryDelete &&
      !['items', 'servers', 'recharges', 'accounts', 'features'].includes(body.secondaryDelete.sheet)
    ) {
      return NextResponse.json({ error: 'Sheet xóa đồng bộ không hợp lệ' }, { status: 400 });
    }

    const result = await mutateTmgtSheet({
      action,
      sheet: body.sheet,
      rowIndex: body.rowIndex,
      values: body.values,
      notes: body.notes,
      secondaryAdd: body.secondaryAdd,
      secondaryDelete: body.secondaryDelete,
      serverUserSync: body.serverUserSync,
      serverUserDelete: body.serverUserDelete,
    });

    let freshData = result.data;
    if (!freshData) {
      try {
        freshData = await fetchTmgtSheetsData();
      } catch (refreshErr) {
        console.warn('Post-mutation refresh failed:', refreshErr);
      }
    }

    return NextResponse.json({
      ok: result.ok,
      mode: result.mode,
      deletedRows: result.deletedRows,
      syncedServer: result.syncedServer,
      removedFromServers: result.removedFromServers,
      data: freshData,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message === 'READONLY_NO_CREDENTIALS') {
      return NextResponse.json(
        {
          error:
            'Google Sheet đang ở chế độ Chỉ Đọc. Hãy cấu hình TMGT_APPS_SCRIPT_URL (hoặc Service Account Editor) trong .env.local để ghi trực tiếp lên Sheet.',
          code: 'READONLY_NO_CREDENTIALS',
        },
        { status: 403 }
      );
    }
    console.error('Mutate TMGT sheet error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return handleMutation(request, 'add');
}

export async function PATCH(request: NextRequest) {
  return handleMutation(request, 'update');
}

export async function DELETE(request: NextRequest) {
  return handleMutation(request, 'delete');
}
