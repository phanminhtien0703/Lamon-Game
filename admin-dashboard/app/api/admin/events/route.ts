import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { ITEM_RENAMED_PREFIX, parseEventPost, collectEventItemNames, eventToPostText, normalizeItemName, getRewardErrors } from '@/lib/tmgtEventParser';
import {
  appendEventToSheet,
  deleteEventFromSheet,
  fetchAllEvents,
  fetchExistingEventIds,
  fetchItemImageState,
  normalizeDriveLink,
  setItemImageLink,
  uploadItemImageToDrive,
  updateEventInSheet,
} from '@/lib/tmgtEvents';

export const dynamic = 'force-dynamic';

const MAX_POST_LENGTH = 20000;
const MAX_IMAGE_BASE64 = 6 * 1024 * 1024;

/** GET -> danh sách sự kiện đang có trong sheet (để theo dõi) */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const events = await fetchAllEvents();
    let haveImages: string[] | null = null;
    try {
      haveImages = Array.from((await fetchItemImageState()).have);
    } catch {
      haveImages = null;
    }
    return NextResponse.json({
      events: (events || []).map((e) => ({ ...e, postText: eventToPostText(e) })),
      haveImages,
    });
  } catch (err) {
    console.warn('List events failed:', err);
    return NextResponse.json({ error: 'Không đọc được danh sách sự kiện từ sheet.' }, { status: 502 });
  }
}

/**
 * POST { action: 'check', post }  -> tách bài đăng + báo vật phẩm chưa có ảnh + trùng ID
 * POST { action: 'save',  post }  -> tách lại (không tin dữ liệu client) rồi ghi 1 dòng vào tab sự kiện
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: { action?: string; post?: unknown; originalId?: unknown; name?: unknown; link?: unknown; existingName?: unknown; mimeType?: unknown; data?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400 });
  }

  if (body.action === 'add_image') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const rawLink = typeof body.link === 'string' ? body.link : '';
    const existingName = typeof body.existingName === 'string' && body.existingName.trim() ? body.existingName.trim() : undefined;
    if (!name || name.length > 200) return NextResponse.json({ error: 'Tên vật phẩm không hợp lệ.' }, { status: 400 });
    const link = normalizeDriveLink(rawLink);
    if (!link) {
      return NextResponse.json(
        { error: 'Link chưa đúng dạng Google Drive (https://drive.google.com/file/d/...).' },
        { status: 422 }
      );
    }
    try {
      await setItemImageLink(name, link, existingName);
      return NextResponse.json({ ok: true, name, link });
    } catch (err) {
      return eventErrorResponse(err, 'Không thể thêm ảnh vào sheet. Vui lòng thử lại.');
    }
  }

  if (body.action === 'upload_image') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase() : '';
    const data = typeof body.data === 'string' ? body.data.replace(/^data:[^,]*,/, '') : '';
    const existingName = typeof body.existingName === 'string' && body.existingName.trim() ? body.existingName.trim() : undefined;
    if (!name || name.length > 200) return NextResponse.json({ error: 'Tên vật phẩm không hợp lệ.' }, { status: 400 });
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) {
      return NextResponse.json({ error: 'Chỉ nhận ảnh PNG, JPG hoặc WEBP.' }, { status: 422 });
    }
    if (!data || data.length > MAX_IMAGE_BASE64 || !/^[A-Za-z0-9+/=\r\n]+$/.test(data)) {
      return NextResponse.json({ error: 'Ảnh trống hoặc quá lớn.' }, { status: 422 });
    }
    let link: string;
    try {
      link = await uploadItemImageToDrive(name, mimeType, data);
    } catch (err) {
      if (err instanceof Error && err.message === 'APPS_SCRIPT_OUTDATED') {
        return NextResponse.json(
          { error: 'Apps Script chưa được cập nhật để tải ảnh lên Drive. Hãy dán code mới và deploy lại (xem hướng dẫn).' },
          { status: 501 }
        );
      }
      return eventErrorResponse(err, 'Không thể tải ảnh lên Drive. Vui lòng thử lại.');
    }
    try {
      await setItemImageLink(name, link, existingName);
      return NextResponse.json({ ok: true, name, link });
    } catch (err) {
      // Ảnh đã lên Drive nhưng chưa ghi được sheet: trả link để anh dán tay
      return NextResponse.json(
        { error: 'Ảnh đã lên Drive nhưng chưa ghi được vào sheet. Dán link này vào ô link rồi bấm Thêm: ' + link },
        { status: 502 }
      );
    }
  }

  const post = typeof body.post === 'string' ? body.post : '';
  if (!post.trim()) return NextResponse.json({ error: 'Chưa có nội dung bài đăng' }, { status: 400 });
  if (post.length > MAX_POST_LENGTH) {
    return NextResponse.json({ error: 'Bài đăng quá dài' }, { status: 400 });
  }
  if (body.action !== 'check' && body.action !== 'save' && body.action !== 'update') {
    return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 });
  }

  const event = parseEventPost(post);

  let missingImages: string[] | null = null;
  let missingItems: { name: string; existingName?: string }[] | null = null;
  try {
    const { have, noLink } = await fetchItemImageState();
    missingImages = collectEventItemNames(event).filter((n) => !have.has(normalizeItemName(n)));
    missingItems = missingImages.map((n) => ({ name: n, existingName: noLink.get(normalizeItemName(n)) }));
  } catch (err) {
    console.warn('Event image check failed:', err);
  }

  let existingIds: string[] | null = null;
  try {
    existingIds = await fetchExistingEventIds();
  } catch (err) {
    console.warn('Event id check failed:', err);
  }
  const originalId = typeof body.originalId === 'string' ? body.originalId.trim() : '';
  // Khi sửa: giữ nguyên ID cũ thì không tính là trùng
  const duplicate = Boolean(existingIds && event.id && existingIds.includes(event.id) && event.id !== originalId);

  if (body.action === 'check') {
    return NextResponse.json({ event, missingImages, missingItems, duplicate, duplicateCheckAvailable: existingIds !== null });
  }

  const renamed = event.warnings.find((w) => w.startsWith(ITEM_RENAMED_PREFIX));
  if (renamed) {
    return NextResponse.json({ error: `${renamed} Chưa thể lưu để tránh sai tên vật phẩm.` }, { status: 422 });
  }
  if (!event.id || !event.title) {
    return NextResponse.json({ error: 'Không tách được tên sự kiện, chưa thể lưu.' }, { status: 422 });
  }
  if (event.packages.length === 0) {
    return NextResponse.json({ error: 'Không thấy gói quà nào, chưa thể lưu.' }, { status: 422 });
  }
  const rewardErrors = getRewardErrors(event);
  if (rewardErrors.length) {
    return NextResponse.json({ error: `${rewardErrors.join(' · ')}, chưa thể lưu.` }, { status: 422 });
  }
  if (!event.start || !event.end) {
    return NextResponse.json({ error: 'Không tách được thời gian sự kiện, chưa thể lưu.' }, { status: 422 });
  }
  if (duplicate) {
    return NextResponse.json(
      { error: `Đã có sự kiện "${event.id}" trong sheet. Hãy đổi tên hoặc xoá dòng cũ trước khi lưu.` },
      { status: 409 }
    );
  }

  if (body.action === 'update') {
    if (!originalId) return NextResponse.json({ error: 'Thiếu ID sự kiện cần sửa.' }, { status: 400 });
    try {
      await updateEventInSheet(originalId, event);
      return NextResponse.json({ ok: true, id: event.id });
    } catch (err) {
      return eventErrorResponse(err, 'Không thể cập nhật sự kiện. Vui lòng thử lại.');
    }
  }

  try {
    const result = await appendEventToSheet(event);
    return NextResponse.json({ ok: true, mode: result.mode, id: event.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'READONLY_NO_CREDENTIALS') {
      return NextResponse.json({ error: 'Đang ở chế độ Chỉ Đọc, chưa thể lưu.' }, { status: 403 });
    }
    console.error('Save event error:', err);
    return NextResponse.json({ error: 'Không thể lưu sự kiện. Vui lòng thử lại.' }, { status: 500 });
  }
}

function eventErrorResponse(err: unknown, fallback: string) {
  const message = err instanceof Error ? err.message : '';
  if (message === 'READONLY_NO_CREDENTIALS') {
    return NextResponse.json({ error: 'Đang ở chế độ Chỉ Đọc, chưa thể thực hiện.' }, { status: 403 });
  }
  if (message === 'EVENT_ROW_NOT_FOUND') {
    return NextResponse.json({ error: 'Không tìm thấy sự kiện này trong sheet (có thể đã bị sửa/xoá). Hãy tải lại danh sách.' }, { status: 404 });
  }
  console.error('Event action error:', err);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

/** DELETE { id } -> xoá dòng sự kiện có ID đó khỏi tab */
export async function DELETE(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { id?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400 });
  }
  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!id) return NextResponse.json({ error: 'Thiếu ID sự kiện cần xoá.' }, { status: 400 });
  try {
    await deleteEventFromSheet(id);
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return eventErrorResponse(err, 'Không thể xoá sự kiện. Vui lòng thử lại.');
  }
}
