import { google } from 'googleapis';
import {
  TMGT_SHEET_ID,
  TMGT_SHEET_GIDS,
  TMGT_SHEET_NAMES,
  type TmgtSheetKey,
  type TmgtWriteMode,
  type TmgtExchangeItem,
  type TmgtServerItem,
  type TmgtRechargeUser,
  type TmgtAccountUser,
  type TmgtFeatureMilestone,
  type TmgtSupportLog,
  type TmgtSheetsPayload,
  type TmgtMutationPayload,
} from './tmgtTypes';
import {
  fetchTabCsv,
  httpsRequestText,
  parseSupportLogRows,
  parseVnNumber,
  toDriveThumbUrl,
} from './tmgtHttp';
import { ROW_MISMATCH_CODE, TmgtRowMismatchError, ROW_MISMATCH_MESSAGE, rowMatches } from './tmgtRowMatch';

export * from './tmgtTypes';

function getServiceAccountAuth(readonly = true) {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;

  if (
    !clientEmail ||
    !rawKey ||
    clientEmail.includes('your-project-id') ||
    rawKey.includes('MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC...')
  ) {
    return null;
  }

  return new google.auth.JWT({
    email: clientEmail,
    key: rawKey.replace(/\\n/g, '\n'),
    scopes: [
      readonly
        ? 'https://www.googleapis.com/auth/spreadsheets.readonly'
        : 'https://www.googleapis.com/auth/spreadsheets',
    ],
  });
}

export function detectTmgtWriteMode(): TmgtWriteMode {
  if (process.env.TMGT_APPS_SCRIPT_URL?.trim()) return 'apps_script';
  if (getServiceAccountAuth(false)) return 'service_account';
  return 'readonly';
}

interface AppsScriptTabsSnapshot {
  items?: string[][];
  servers?: string[][];
  recharges?: string[][];
  rechargeNotes?: string[][];
  accounts?: string[][];
  features?: string[][];
  featuresGid?: string;
  supportLogs?: string[][];
  supportLogsGid?: string;
}

function buildTmgtPayloadFromRows(
  itemRows: string[][],
  serverRows: string[][],
  rechargeRows: string[][],
  accountRows: string[][],
  rechargeNotes?: string[][],
  featureRows: string[][] = [],
  featuresGid?: string,
  supportLogRows: string[][] = [],
  supportLogsGid?: string
): TmgtSheetsPayload {

  // 1. DANH SÁCH QUY ĐỔI VẬT PHẨM (rowIndex is 1-based Sheet row: header=1, first data=2)
  const items: TmgtExchangeItem[] = [];
  const categorySet = new Set<string>();
  for (let i = 1; i < itemRows.length; i++) {
    const r = itemRows[i];
    const category = (r[0] || '').trim();
    const name = (r[1] || '').trim();
    const points = (r[2] || '').trim();
    const imageUrl = (r[3] || r[4] || '').trim();
    if (!name && !category) continue;
    if (category) categorySet.add(category);
    items.push({
      rowIndex: i + 1,
      category: category || 'Khác',
      name,
      points: points || '0',
      pointsNum: parseVnNumber(points),
      imageUrl,
      thumbUrl: toDriveThumbUrl(imageUrl),
    });
  }

  // 2. NGÀY MỞ SERVER
  const servers: TmgtServerItem[] = [];
  for (let i = 1; i < serverRows.length; i++) {
    const r = serverRows[i];
    const name = (r[0] || '').trim();
    const openDate = (r[1] || '').trim();
    const daysRunning = parseVnNumber(r[2] || '0');
    if (!name) continue;
    const users = r
      .slice(3)
      .map((u) => (u || '').trim())
      .filter(Boolean);
    servers.push({ rowIndex: i + 1, name, openDate, daysRunning, users });
  }
  servers.sort((a, b) => a.daysRunning - b.daysRunning || b.rowIndex - a.rowIndex);

  // 3. ĐIỂM NẠP USER (supports dynamic column expansion past column T)
  const rechargeHeader = rechargeRows[0] || [];
  let lastHeaderIdx = rechargeHeader.length - 1;
  while (lastHeaderIdx >= 6 && !(rechargeHeader[lastHeaderIdx] || '').trim()) {
    lastHeaderIdx--;
  }
  const headerColCount = Math.max(lastHeaderIdx + 1, 20);
  const rechargeRedemptionHeaders: string[] = [];
  for (let c = 6; c < headerColCount; c++) {
    rechargeRedemptionHeaders.push((rechargeHeader[c] || `ĐỔI ${c - 5}`).trim());
  }

  const recharges: TmgtRechargeUser[] = [];
  for (let i = 1; i < rechargeRows.length; i++) {
    const r = rechargeRows[i];
    const character = (r[0] || '').trim();
    const account = (r[1] || '').trim();
    const characterId = (r[2] || '').trim();
    if (!character && !account) continue;

    const totalTopup = (r[3] || '0 đ').trim();
    const totalPoints = (r[4] || '0').trim();
    const remainingPoints = (r[5] || '0').trim();

    const redemptions: { label: string; value: string; note?: string; colIndex?: number }[] = [];
    const noteRow = rechargeNotes?.[i] || [];
    const maxRedCols = Math.max(headerColCount, r.length, noteRow.length);
    for (let c = 6; c < maxRedCols; c++) {
      const val = (r[c] || '').trim();
      const note = (noteRow[c] || '').trim();
      if (val || note) {
        const label = (rechargeHeader[c] || `ĐỔI ${c - 5}`).trim();
        redemptions.push({
          label,
          value: val || '—',
          colIndex: c,
          ...(note ? { note } : {}),
        });
      }
    }

    recharges.push({
      rowIndex: i + 1,
      character,
      account,
      characterId,
      totalTopup,
      totalTopupNum: parseVnNumber(totalTopup),
      totalPoints,
      totalPointsNum: parseVnNumber(totalPoints),
      remainingPoints,
      remainingPointsNum: parseVnNumber(remainingPoints),
      redemptions,
    });
  }

  // 4. ACC USER
  const accounts: TmgtAccountUser[] = [];
  for (let i = 1; i < accountRows.length; i++) {
    const r = accountRows[i];
    const character = (r[0] || '').trim();
    const account = (r[1] || '').trim();
    if (!character && !account) continue;

    const daysInactive = (r[6] || '').trim();
    const parsedInactive = daysInactive !== '' && /\d/.test(daysInactive) ? parseVnNumber(daysInactive) : null;
    const totalTopup = (r[7] || '').trim();

    accounts.push({
      rowIndex: i + 1,
      character,
      account,
      characterId: (r[2] || '').trim(),
      password: (r[3] || '').trim(),
      device: (r[4] || '').trim(),
      lastLogin: (r[5] || '').trim(),
      daysInactive,
      daysInactiveNum: parsedInactive,
      totalTopup,
      totalTopupNum: parseVnNumber(totalTopup),
      facebook: (r[8] || '').trim(),
      zalo: (r[9] || '').trim(),
    });
  }

  const features: TmgtFeatureMilestone[] = [];
  for (let i = 1; i < featureRows.length; i++) {
    const r = featureRows[i];
    const day = parseVnNumber(r[0] || '0');
    const name = (r[1] || '').trim();
    if (!name || day <= 0) continue;
    const imageUrl = (r[4] || '').trim();
    const imageUrls = imageUrl
      .split(/[|\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean)
      .map((u) => toDriveThumbUrl(u));
    features.push({
      rowIndex: i + 1,
      day,
      name,
      category: (r[2] || '').trim() || 'Chung',
      packageInfo: (r[3] || '').trim(),
      imageUrl,
      imageUrls,
      thumbUrl: imageUrls[0] || '',
      note: (r[5] || '').trim(),
    });
  }
  features.sort((a, b) => a.day - b.day || a.rowIndex - b.rowIndex);
  const supportLogs: TmgtSupportLog[] = parseSupportLogRows(supportLogRows);

  const totalTopupVnd = recharges.reduce((s, u) => s + u.totalTopupNum, 0);
  const totalPointsSum = recharges.reduce((s, u) => s + u.totalPointsNum, 0);
  const totalRemainingPoints = recharges.reduce((s, u) => s + u.remainingPointsNum, 0);
  const inactive30dAccounts = accounts.filter(
    (a) => a.daysInactiveNum !== null && a.daysInactiveNum >= 30
  ).length;

  const writeMode = detectTmgtWriteMode();

  return {
    sheetId: TMGT_SHEET_ID,
    featuresGid: featuresGid || TMGT_SHEET_GIDS.features || undefined,
    supportLogsGid: supportLogsGid || TMGT_SHEET_GIDS.supportLogs || undefined,
    lastUpdated: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    canWrite: writeMode !== 'readonly',
    writeMode,
    items,
    categories: Array.from(categorySet),
    servers,
    recharges,
    rechargeRedemptionHeaders,
    accounts,
    features,
    supportLogs,
    summary: {
      totalItems: items.length,
      totalServers: servers.length,
      newestServer: servers[0]?.name || 'N/A',
      totalRechargeUsers: recharges.length,
      totalTopupVnd,
      totalPointsSum,
      totalRemainingPoints,
      totalAccounts: accounts.length,
      inactive30dAccounts,
      totalFeatures: features.length,
    },
  };
}

export async function fetchTmgtSheetsData(): Promise<TmgtSheetsPayload> {
  const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL?.trim();
  const secret = process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '';

  if (scriptUrl) {
    try {
      const res = await httpsRequestText(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'readAll', secret }),
        timeoutMs: 20000,
        retries: 1,
      });
      if (res.status >= 200 && res.status < 300) {
        const parsed = JSON.parse(res.text) as { ok?: boolean; snapshot?: AppsScriptTabsSnapshot };
        if (parsed.ok && parsed.snapshot?.items && parsed.snapshot?.servers && parsed.snapshot?.recharges && parsed.snapshot?.accounts) {
          return buildTmgtPayloadFromRows(
            parsed.snapshot.items,
            parsed.snapshot.servers,
            parsed.snapshot.recharges,
            parsed.snapshot.accounts,
            parsed.snapshot.rechargeNotes,
            parsed.snapshot.features || [],
            parsed.snapshot.featuresGid,
            parsed.snapshot.supportLogs || [],
            parsed.snapshot.supportLogsGid
          );
        }
      }
    } catch (err) {
      console.warn('Apps Script readAll fallback to CSV:', err);
    }
  }

  const [itemRows, serverRows, rechargeRows, accountRows, featureRows, supportLogRows] = await Promise.all([
    fetchTabCsv(TMGT_SHEET_GIDS.items),
    fetchTabCsv(TMGT_SHEET_GIDS.servers),
    fetchTabCsv(TMGT_SHEET_GIDS.recharges),
    fetchTabCsv(TMGT_SHEET_GIDS.accounts),
    TMGT_SHEET_GIDS.features ? fetchTabCsv(TMGT_SHEET_GIDS.features).catch(() => []) : Promise.resolve([]),
    TMGT_SHEET_GIDS.supportLogs ? fetchTabCsv(TMGT_SHEET_GIDS.supportLogs).catch(() => []) : Promise.resolve([]),
  ]);
  return buildTmgtPayloadFromRows(
    itemRows,
    serverRows,
    rechargeRows,
    accountRows,
    undefined,
    featureRows,
    undefined,
    supportLogRows
  );
}

export async function mutateTmgtSheet(
  payload: TmgtMutationPayload
): Promise<{
  ok: true;
  mode: TmgtWriteMode;
  data?: TmgtSheetsPayload;
  supportLogs?: TmgtSupportLog[];
  supportLogsGid?: string;
  deletedRows?: number;
  syncedServer?: string;
  removedFromServers?: string[];
}> {
  const writeMode = detectTmgtWriteMode();
  if (writeMode === 'readonly') {
    throw new Error('READONLY_NO_CREDENTIALS');
  }

  const gid = TMGT_SHEET_GIDS[payload.sheet];
  const sheetName = TMGT_SHEET_NAMES[payload.sheet];
  if (!sheetName) {
    throw new Error('Tab Google Sheet không hợp lệ');
  }

  if ((payload.action === 'update' || payload.action === 'delete') && (!payload.rowIndex || payload.rowIndex < 2)) {
    throw new Error('Thiếu rowIndex hợp lệ để sửa/xóa');
  }

  // Option A: Google Apps Script Webhook
  if (writeMode === 'apps_script') {
    const scriptUrl = process.env.TMGT_APPS_SCRIPT_URL!.trim();
    const secret = process.env.TMGT_APPS_SCRIPT_SECRET?.trim() || '';
    const secondaryPayload =
      payload.action === 'add' && payload.secondaryAdd
        ? {
            gid: TMGT_SHEET_GIDS[payload.secondaryAdd.sheet],
            sheetName: TMGT_SHEET_NAMES[payload.secondaryAdd.sheet],
            values: payload.secondaryAdd.values || [],
            notes: payload.secondaryAdd.notes,
          }
        : undefined;

    const secondaryDeletePayload =
      payload.action === 'delete' && payload.secondaryDelete && payload.secondaryDelete.matchValue.trim()
        ? {
            gid: TMGT_SHEET_GIDS[payload.secondaryDelete.sheet],
            sheetName: TMGT_SHEET_NAMES[payload.secondaryDelete.sheet],
            matchColIndex: payload.secondaryDelete.matchColIndex,
            matchValue: payload.secondaryDelete.matchValue.trim(),
          }
        : undefined;

    const serverUserSyncPayload =
      payload.action === 'add' &&
      payload.serverUserSync?.serverName?.trim() &&
      payload.serverUserSync?.userName?.trim()
        ? {
            serverName: payload.serverUserSync.serverName.trim(),
            userName: payload.serverUserSync.userName.trim(),
          }
        : undefined;

    const serverUserDeletePayload =
      payload.action === 'delete' && payload.serverUserDelete?.userName?.trim()
        ? {
            serverName: payload.serverUserDelete.serverName?.trim() || undefined,
            userName: payload.serverUserDelete.userName.trim(),
          }
        : undefined;

    const res = await httpsRequestText(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: payload.action,
        gid,
        sheetName,
        rowIndex: payload.rowIndex,
        match: payload.match,
        values: payload.values || [],
        notes: payload.notes,
        secondaryAdd: secondaryPayload,
        secondaryDelete: secondaryDeletePayload,
        serverUserSync: serverUserSyncPayload,
        serverUserDelete: serverUserDeletePayload,
        secret,
      }),
      timeoutMs: 25000,
      retries: 1,
    });

    const text = res.text;
    let parsed: {
      ok?: boolean;
      error?: string;
      code?: string;
      deletedRows?: number;
      syncedServer?: string | null;
      removedFromServers?: string[];
      snapshot?: AppsScriptTabsSnapshot;
      supportLogs?: string[][];
      supportLogsGid?: string;
    } = {};
    try {
      parsed = JSON.parse(text);
    } catch {}

    if (res.status === 401 || res.status === 403 || (!parsed.ok && text.includes('accounts.google.com'))) {
      throw new Error(
        `Apps Script chưa được cấp quyền Web App (HTTP ${res.status}). Hãy mở Apps Script Editor → Triển khai → Quản lý bản triển khai → Cấp quyền truy cập 1 lần.`
      );
    }

    if (parsed.code === ROW_MISMATCH_CODE) {
      throw new TmgtRowMismatchError(parsed.error || ROW_MISMATCH_MESSAGE);
    }

    if (res.status < 200 || res.status >= 300 || parsed.error) {
      throw new Error(parsed.error || `Apps Script lỗi HTTP ${res.status}`);
    }

    let data: TmgtSheetsPayload | undefined;
    if (parsed.snapshot?.items && parsed.snapshot?.servers && parsed.snapshot?.recharges && parsed.snapshot?.accounts) {
      data = buildTmgtPayloadFromRows(
        parsed.snapshot.items,
        parsed.snapshot.servers,
        parsed.snapshot.recharges,
        parsed.snapshot.accounts,
        parsed.snapshot.rechargeNotes,
        parsed.snapshot.features || [],
        parsed.snapshot.featuresGid,
        parsed.snapshot.supportLogs || [],
        parsed.snapshot.supportLogsGid
      );
    }

    const supportLogs = Array.isArray(parsed.supportLogs)
      ? parseSupportLogRows(parsed.supportLogs)
      : undefined;

    return {
      ok: true,
      mode: 'apps_script',
      data,
      supportLogs,
      supportLogsGid: parsed.supportLogsGid || undefined,
      deletedRows: parsed.deletedRows,
      syncedServer: parsed.syncedServer || undefined,
      removedFromServers: Array.isArray(parsed.removedFromServers) ? parsed.removedFromServers : undefined,
    };
  }

  if (payload.action === 'cleanup') {
    throw new Error('Tính năng dọn dòng trống chỉ hỗ trợ qua Google Apps Script.');
  }

  // Option B: Google Service Account API v4
  const auth = getServiceAccountAuth(false);
  if (!auth) throw new Error('Service Account không hợp lệ');
  const sheets = google.sheets({ version: 'v4', auth });
  const quotedName = `'${sheetName.replace(/'/g, "''")}'`;

  // Service Account path only verifies the row (no relocation like Apps Script does).
  if ((payload.action === 'update' || payload.action === 'delete') && payload.match) {
    const rIdx = payload.rowIndex!;
    const rowRes = await sheets.spreadsheets.values.get({
      spreadsheetId: TMGT_SHEET_ID,
      range: `${quotedName}!${rIdx}:${rIdx}`,
      valueRenderOption: 'FORMATTED_VALUE',
    });
    const rowValues = ((rowRes.data.values || [])[0] || []).map((v) => String(v ?? ''));
    if (!rowMatches(rowValues, payload.match)) {
      throw new TmgtRowMismatchError(ROW_MISMATCH_MESSAGE);
    }
  }

  if (payload.action === 'add') {
    const rawVals = payload.values || [];
    await sheets.spreadsheets.values.append({
      spreadsheetId: TMGT_SHEET_ID,
      range: `${quotedName}!A1`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [rawVals.map((v) => (v === null || v === undefined ? '' : v))] },
    });

    if (payload.secondaryAdd && TMGT_SHEET_NAMES[payload.secondaryAdd.sheet]) {
      const secName = `'${TMGT_SHEET_NAMES[payload.secondaryAdd.sheet].replace(/'/g, "''")}'`;
      await sheets.spreadsheets.values.append({
        spreadsheetId: TMGT_SHEET_ID,
        range: `${secName}!A1`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [payload.secondaryAdd.values.map((v) => (v === null || v === undefined ? '' : v))],
        },
      });
    }
    return { ok: true, mode: 'service_account' };
  }

  if (payload.action === 'update') {
    const rIdx = payload.rowIndex!;
    const rawVals = payload.values || [];
    const colToA1 = (colNum: number) => {
      let n = colNum;
      let s = '';
      while (n > 0) {
        const mod = (n - 1) % 26;
        s = String.fromCharCode(65 + mod) + s;
        n = Math.floor((n - 1) / 26);
      }
      return s;
    };
    const dataUpdates: { range: string; values: string[][] }[] = [];
    let segStart = -1;
    let segVals: string[] = [];
    const flush = (endIdx: number) => {
      if (segStart !== -1 && segVals.length > 0) {
        const startCol = colToA1(segStart + 1);
        const endCol = colToA1(endIdx);
        dataUpdates.push({
          range: `${quotedName}!${startCol}${rIdx}:${endCol}${rIdx}`,
          values: [segVals],
        });
      }
      segStart = -1;
      segVals = [];
    };
    rawVals.forEach((v, idx) => {
      if (v === null || v === undefined) {
        flush(idx);
      } else {
        if (segStart === -1) segStart = idx;
        segVals.push(v);
      }
    });
    flush(rawVals.length);

    if (dataUpdates.length > 0) {
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: TMGT_SHEET_ID,
        requestBody: { valueInputOption: 'USER_ENTERED', data: dataUpdates },
      });
    }
    return { ok: true, mode: 'service_account' };
  }

  // delete
  let targetSheetId = gid ? Number(gid) : NaN;
  if (Number.isNaN(targetSheetId)) {
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: TMGT_SHEET_ID,
      fields: 'sheets.properties(sheetId,title)',
    });
    const matched = meta.data.sheets?.find((s) => s.properties?.title === sheetName);
    if (matched?.properties?.sheetId == null) {
      throw new Error(`Không tìm thấy tab "${sheetName}" để xóa dòng.`);
    }
    targetSheetId = matched.properties.sheetId;
  }
  const rIdx = payload.rowIndex!;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: TMGT_SHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: targetSheetId,
              dimension: 'ROWS',
              startIndex: rIdx - 1,
              endIndex: rIdx,
            },
          },
        },
      ],
    },
  });

  if (payload.secondaryDelete && payload.secondaryDelete.matchValue.trim()) {
    const secSheet = payload.secondaryDelete.sheet;
    const secName = `'${TMGT_SHEET_NAMES[secSheet].replace(/'/g, "''")}'`;
    const secGid = Number(TMGT_SHEET_GIDS[secSheet]);
    const targetNorm = payload.secondaryDelete.matchValue.trim().toLowerCase();
    const colLetter = String.fromCharCode(65 + payload.secondaryDelete.matchColIndex);
    const colRes = await sheets.spreadsheets.values.get({
      spreadsheetId: TMGT_SHEET_ID,
      range: `${secName}!${colLetter}:${colLetter}`,
    });
    const rows = colRes.data.values || [];
    const deleteRequests = [];
    for (let r = rows.length - 1; r >= 1; r--) {
      if (String(rows[r]?.[0] || '').trim().toLowerCase() === targetNorm) {
        deleteRequests.push({
          deleteDimension: {
            range: {
              sheetId: secGid,
              dimension: 'ROWS',
              startIndex: r,
              endIndex: r + 1,
            },
          },
        });
      }
    }
    if (deleteRequests.length > 0) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: TMGT_SHEET_ID,
        requestBody: { requests: deleteRequests },
      });
    }
  }

  return { ok: true, mode: 'service_account' };
}
