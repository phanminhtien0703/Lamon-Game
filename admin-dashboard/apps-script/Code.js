var SPREADSHEET_ID = '16QEoVxN0rJ5SOIbn9GXI7O9n7Fsy1r_RGOornO-k0dE';

var TMGT_TAB_META = {
  items: { gid: '0', name: 'DANH SÁCH QUY ĐỔI VẬT PHẨM', cols: 5 },
  servers: { gid: '1188325378', name: 'NGÀY MỞ SERVER', cols: 0 },
  recharges: { gid: '938237423', name: 'ĐIỂM NẠP USER', cols: 0 },
  accounts: { gid: '393577222', name: 'ACC USER', cols: 10 },
};

function getSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  return ss;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function findTargetSheet_(ss, gid, sheetName) {
  var sheets = ss.getSheets();
  if (gid !== undefined && gid !== null && String(gid) !== '') {
    for (var i = 0; i < sheets.length; i++) {
      if (String(sheets[i].getSheetId()) === String(gid)) {
        return sheets[i];
      }
    }
  }
  if (sheetName) {
    return ss.getSheetByName(sheetName);
  }
  return null;
}

/**
 * Finds the true last row with data in columns A:D by scanning 500-row chunks from top
 * and stopping once >= 50 trailing rows are empty (avoids reading 50k+ formatted blank rows).
 */
function findLastDataRow_(sheet, maxCheckCols) {
  if (!sheet) return 0;
  var rawLast = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (rawLast < 1 || lastCol < 1) return 0;

  var checkCols = Math.min(maxCheckCols || 4, lastCol);
  var chunkSize = 500;
  var lastNonEmpty = 0;

  for (var start = 1; start <= rawLast; start += chunkSize) {
    var count = Math.min(chunkSize, rawLast - start + 1);
    var vals = sheet.getRange(start, 1, count, checkCols).getDisplayValues();
    var chunkLastNonEmpty = -1;

    for (var r = vals.length - 1; r >= 0; r--) {
      var row = vals[r];
      var hasVal = false;
      for (var c = 0; c < checkCols; c++) {
        if (String(row[c] || '').trim() !== '') {
          hasVal = true;
          break;
        }
      }
      if (hasVal) {
        chunkLastNonEmpty = r;
        break;
      }
    }

    if (chunkLastNonEmpty !== -1) {
      lastNonEmpty = start + chunkLastNonEmpty;
      // If >= 50 rows at the end of this chunk are blank, stop scanning trailing formatted rows
      if (vals.length - 1 - chunkLastNonEmpty >= 50) {
        break;
      }
    } else if (lastNonEmpty > 0 || count >= 50) {
      break;
    }
  }

  return lastNonEmpty;
}

function findLastHeaderCol_(sheet, rawLastCol) {
  var scanCols = Math.min(rawLastCol, 150);
  if (scanCols < 1) return 0;
  var headers = sheet.getRange(1, 1, 1, scanCols).getDisplayValues()[0];
  for (var c = headers.length - 1; c >= 0; c--) {
    if (String(headers[c] || '').trim() !== '') {
      return c + 1;
    }
  }
  return scanCols;
}

function readSheetRows_(sheet, expectedCols) {
  if (!sheet) return [];
  var lastRow = findLastDataRow_(sheet);
  var lastCol = sheet.getLastColumn();
  if (lastRow < 1 || lastCol < 1) return [];
  if (expectedCols > 0) {
    var fixedCols = Math.min(expectedCols, lastCol);
    return fixedCols < 1 ? [] : sheet.getRange(1, 1, lastRow, fixedCols).getDisplayValues();
  }
  // Read up to last populated header or non-empty cell so extra User/Redemption columns without row-1 headers are kept
  var headerCol = findLastHeaderCol_(sheet, lastCol);
  var scanCols = Math.min(Math.max(headerCol, lastCol), 150);
  var grid = sheet.getRange(1, 1, lastRow, scanCols).getDisplayValues();
  var maxUsedCol = headerCol;
  for (var c = scanCols - 1; c >= maxUsedCol; c--) {
    var colUsed = false;
    for (var r = 0; r < grid.length; r++) {
      if (String(grid[r][c] || '').trim() !== '') {
        colUsed = true;
        break;
      }
    }
    if (colUsed) {
      maxUsedCol = c + 1;
      break;
    }
  }
  if (maxUsedCol < 1) return [];
  if (maxUsedCol === scanCols) return grid;
  return grid.map(function (row) {
    return row.slice(0, maxUsedCol);
  });
}

function readAllTabs_(ss) {
  var out = {};
  var keys = Object.keys(TMGT_TAB_META);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var meta = TMGT_TAB_META[key];
    var sheet = findTargetSheet_(ss, meta.gid, meta.name);
    var rows = readSheetRows_(sheet, meta.cols);
    out[key] = rows;
    if (key === 'recharges' && sheet && rows.length > 0 && rows[0].length > 0) {
      out.rechargeNotes = sheet.getRange(1, 1, rows.length, rows[0].length).getNotes();
    }
  }
  return out;
}

function applyRowNotes_(sheet, rowIndex, notes) {
  if (!notes || typeof notes !== 'object') return;
  var colKeys = Object.keys(notes);
  for (var i = 0; i < colKeys.length; i++) {
    var colIdx = Number(colKeys[i]);
    if (isNaN(colIdx) || colIdx < 0) continue;
    var noteText = String(notes[colKeys[i]] || '').trim();
    var cell = sheet.getRange(rowIndex, colIdx + 1);
    if (noteText) {
      cell.setNote(noteText);
    } else {
      cell.clearNote();
    }
  }
}

function parseSheetNumeric_(val) {
  if (typeof val === 'number') return val;
  var s = String(val || '').trim();
  if (!s || s.charAt(0) === '=') return val;
  var m = s.match(/^(-?[\d.,]+)\s*(?:đ|vnd|d)?$/i);
  if (!m) return val;
  var numPart = m[1];
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(numPart) || /^-?\d+$/.test(numPart)) {
    var cleaned = numPart.replace(/[.,]/g, '');
    var n = Number(cleaned);
    return isNaN(n) ? val : n;
  }
  var nStd = Number(numPart.replace(/,/g, ''));
  return isNaN(nStd) ? val : nStd;
}

function coerceSheetCellValue_(sheetIdStr, colIdxZero, val) {
  if (sheetIdStr === TMGT_TAB_META.recharges.gid && (colIdxZero === 3 || colIdxZero >= 6)) {
    return parseSheetNumeric_(val);
  }
  if (sheetIdStr === TMGT_TAB_META.items.gid && colIdxZero === 2) {
    return parseSheetNumeric_(val);
  }
  return val;
}

function writeRowPreservingFormulas_(sheet, rowIndex, values, isNewRow) {
  var len = values.length;
  if (!len) return;

  var sheetIdStr = String(sheet.getSheetId());
  var existingFormulas = sheet.getRange(rowIndex, 1, 1, len).getFormulas()[0];
  var templateFormulasR1C1 = [];
  var row2FormulasR1C1 = [];
  if (isNewRow && rowIndex > 2) {
    templateFormulasR1C1 = sheet.getRange(rowIndex - 1, 1, 1, len).getFormulasR1C1()[0];
    if (rowIndex > 3) {
      row2FormulasR1C1 = sheet.getRange(2, 1, 1, len).getFormulasR1C1()[0];
    }
  }

  var segStart = -1;
  var segValues = [];

  function flushSegment() {
    if (segStart !== -1 && segValues.length > 0) {
      sheet.getRange(rowIndex, segStart + 1, 1, segValues.length).setValues([segValues]);
    }
    segStart = -1;
    segValues = [];
  }

  for (var i = 0; i < len; i++) {
    var val = values[i];
    var hasExistingFormula = Boolean(existingFormulas[i]);
    if (val === null || val === undefined || hasExistingFormula) {
      flushSegment();
      if (isNewRow) {
        var r1c1 = templateFormulasR1C1[i] || row2FormulasR1C1[i] || '';
        if (r1c1 && !/ARRAYFORMULA/i.test(r1c1)) {
          sheet.getRange(rowIndex, i + 1).setFormulaR1C1(r1c1);
        }
      }
      continue;
    }

    if (segStart === -1) segStart = i;
    segValues.push(coerceSheetCellValue_(sheetIdStr, i, val));
  }
  flushSegment();
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var expectedSecret = PropertiesService.getScriptProperties().getProperty('APP_SECRET') || '';
    if (expectedSecret && params.secret !== expectedSecret) {
      return jsonResponse_({ error: 'Unauthorized: invalid secret' });
    }
    if (params.action === 'readAll') {
      var ss = getSpreadsheet_();
      return jsonResponse_({
        ok: true,
        snapshot: readAllTabs_(ss),
      });
    }
    return jsonResponse_({
      ok: true,
      service: 'TMGT LiveOps Connector',
      spreadsheetId: SPREADSHEET_ID,
    });
  } catch (err) {
    return jsonResponse_({ error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ error: 'Missing JSON payload' });
    }

    var payload = JSON.parse(e.postData.contents);
    var expectedSecret = PropertiesService.getScriptProperties().getProperty('APP_SECRET') || '';
    if (expectedSecret && payload.secret !== expectedSecret) {
      return jsonResponse_({ error: 'Unauthorized: invalid secret' });
    }

    var ss = getSpreadsheet_();
    var action = payload.action;

    if (action === 'readAll') {
      return jsonResponse_({
        ok: true,
        action: 'readAll',
        snapshot: readAllTabs_(ss),
      });
    }

    var targetSheet = findTargetSheet_(ss, payload.gid, payload.sheetName);
    if (!targetSheet) {
      return jsonResponse_({ error: 'Sheet not found' });
    }

    if (action === 'cleanup') {
      var maxCols = Math.min(Math.max(targetSheet.getLastColumn(), 1), 40);
      var realLastAny = findLastDataRow_(targetSheet, maxCols);
      var keepRows = Math.max(realLastAny + 30, 120);
      var currentMax = targetSheet.getMaxRows();
      var deletedRows = 0;
      if (currentMax > keepRows) {
        deletedRows = currentMax - keepRows;
        targetSheet.deleteRows(keepRows + 1, deletedRows);
        SpreadsheetApp.flush();
      }
      return jsonResponse_({
        ok: true,
        action: 'cleanup',
        deletedRows: deletedRows,
        keptRows: Math.min(currentMax, keepRows),
        snapshot: readAllTabs_(ss),
      });
    }

    var rowIndex = Number(payload.rowIndex || 0);
    var values = Array.isArray(payload.values) ? payload.values : [];

    if (action === 'add') {
      if (!values.length) {
        return jsonResponse_({ error: 'Empty row values' });
      }
      var newRow = Math.max(2, findLastDataRow_(targetSheet) + 1);
      writeRowPreservingFormulas_(targetSheet, newRow, values, true);
      applyRowNotes_(targetSheet, newRow, payload.notes);
      rowIndex = newRow;

      if (
        payload.secondaryAdd &&
        payload.secondaryAdd.gid &&
        Array.isArray(payload.secondaryAdd.values) &&
        payload.secondaryAdd.values.length > 0
      ) {
        var secSheet = findTargetSheet_(
          ss,
          payload.secondaryAdd.gid,
          payload.secondaryAdd.sheetName
        );
        if (secSheet) {
          var secNewRow = Math.max(2, findLastDataRow_(secSheet) + 1);
          writeRowPreservingFormulas_(secSheet, secNewRow, payload.secondaryAdd.values, true);
          applyRowNotes_(secSheet, secNewRow, payload.secondaryAdd.notes);
        }
      }

      var syncedServer = syncUserToServerSheet_(ss, payload.serverUserSync);
    } else if (action === 'update') {
      if (rowIndex < 2) {
        return jsonResponse_({ error: 'Invalid rowIndex for update' });
      }
      if (!values.length) {
        return jsonResponse_({ error: 'Empty row values' });
      }
      writeRowPreservingFormulas_(targetSheet, rowIndex, values, false);
      applyRowNotes_(targetSheet, rowIndex, payload.notes);
    } else if (action === 'delete') {
      if (rowIndex < 2) {
        return jsonResponse_({ error: 'Invalid rowIndex for delete' });
      }
      targetSheet.deleteRow(rowIndex);

      if (
        payload.secondaryDelete &&
        payload.secondaryDelete.gid &&
        String(payload.secondaryDelete.matchValue || '').trim() !== ''
      ) {
        var secDelSheet = findTargetSheet_(
          ss,
          payload.secondaryDelete.gid,
          payload.secondaryDelete.sheetName
        );
        if (secDelSheet) {
          var secLastRow = findLastDataRow_(secDelSheet);
          var matchColIdx = Number(payload.secondaryDelete.matchColIndex || 0);
          var targetNorm = String(payload.secondaryDelete.matchValue).trim().toLowerCase();
          if (secLastRow >= 2 && matchColIdx >= 0) {
            var colVals = secDelSheet.getRange(1, matchColIdx + 1, secLastRow, 1).getDisplayValues();
            for (var r = colVals.length - 1; r >= 1; r--) {
              if (String(colVals[r][0] || '').trim().toLowerCase() === targetNorm) {
                secDelSheet.deleteRow(r + 1);
              }
            }
          }
        }
      }

      var removedFromServers = removeUserFromServerSheet_(ss, payload.serverUserDelete);
    } else {
      return jsonResponse_({ error: 'Unknown action: ' + action });
    }

    SpreadsheetApp.flush();
    return jsonResponse_({
      ok: true,
      action: action,
      rowIndex: rowIndex || null,
      syncedServer: typeof syncedServer === 'string' ? syncedServer : null,
      removedFromServers: Array.isArray(removedFromServers) ? removedFromServers : [],
      snapshot: readAllTabs_(ss),
    });
  } catch (err) {
    return jsonResponse_({ error: err && err.message ? err.message : String(err) });
  } finally {
    lock.releaseLock();
  }
}

function syncUserToServerSheet_(ss, serverUserSync) {
  if (!serverUserSync || !serverUserSync.userName || !serverUserSync.serverName) {
    return null;
  }
  var targetServerNorm = String(serverUserSync.serverName).trim().toLowerCase();
  var userName = String(serverUserSync.userName).trim();
  if (!targetServerNorm || !userName) return null;

  var svMeta = TMGT_TAB_META.servers;
  var svSheet = findTargetSheet_(ss, svMeta.gid, svMeta.name);
  if (!svSheet) return null;

  var lastRow = findLastDataRow_(svSheet);
  if (lastRow < 2) return null;

  var colA = svSheet.getRange(1, 1, lastRow, 1).getDisplayValues();
  var matchedRow = -1;
  var matchedName = '';
  for (var r = 1; r < colA.length; r++) {
    var cellName = String(colA[r][0] || '').trim();
    if (cellName.toLowerCase() === targetServerNorm) {
      matchedRow = r + 1;
      matchedName = cellName;
      break;
    }
  }
  if (matchedRow === -1) return null;

  var scanCols = Math.max(svSheet.getLastColumn(), 12);
  var rowDisplay = svSheet.getRange(matchedRow, 4, 1, scanCols - 3).getDisplayValues()[0];
  var rowFormulas = svSheet.getRange(matchedRow, 4, 1, scanCols - 3).getFormulas()[0];
  var userNorm = userName.toLowerCase();
  var firstEmptyCol = -1;

  for (var c = 0; c < rowDisplay.length; c++) {
    var val = String(rowDisplay[c] || '').trim();
    var hasFormula = Boolean(rowFormulas[c]);
    if (val.toLowerCase() === userNorm) {
      return matchedName;
    }
    if (firstEmptyCol === -1 && val === '' && !hasFormula) {
      firstEmptyCol = 4 + c;
    }
  }

  if (firstEmptyCol === -1) {
    firstEmptyCol = scanCols + 1;
  }
  if (!String(svSheet.getRange(1, firstEmptyCol).getDisplayValue() || '').trim()) {
    svSheet.getRange(1, firstEmptyCol).setValue('User');
  }
  svSheet.getRange(matchedRow, firstEmptyCol).setValue(userName);
  return matchedName;
}

function removeUserFromServerSheet_(ss, serverUserDelete) {
  if (!serverUserDelete || !serverUserDelete.userName) return [];
  var targetUserNorm = String(serverUserDelete.userName).trim().toLowerCase();
  if (!targetUserNorm) return [];
  var targetServerNorm = serverUserDelete.serverName
    ? String(serverUserDelete.serverName).trim().toLowerCase()
    : '';

  var svMeta = TMGT_TAB_META.servers;
  var svSheet = findTargetSheet_(ss, svMeta.gid, svMeta.name);
  if (!svSheet) return [];

  var lastRow = findLastDataRow_(svSheet);
  var lastCol = svSheet.getLastColumn();
  if (lastRow < 2 || lastCol < 4) return [];

  var grid = svSheet.getRange(1, 1, lastRow, lastCol).getDisplayValues();
  var formulas = svSheet.getRange(1, 1, lastRow, lastCol).getFormulas();
  var removedServers = [];

  for (var r = 1; r < grid.length; r++) {
    var svName = String(grid[r][0] || '').trim();
    if (!svName) continue;
    if (targetServerNorm && svName.toLowerCase() !== targetServerNorm) continue;

    var rowUsers = [];
    var hit = false;
    for (var c = 3; c < grid[r].length; c++) {
      if (formulas[r][c]) continue;
      var val = String(grid[r][c] || '').trim();
      if (!val) continue;
      if (val.toLowerCase() === targetUserNorm) {
        hit = true;
      } else {
        rowUsers.push(val);
      }
    }
    if (hit) {
      var writeIdx = 0;
      for (var c2 = 3; c2 < grid[r].length; c2++) {
        if (formulas[r][c2]) continue;
        svSheet.getRange(r + 1, c2 + 1).setValue(writeIdx < rowUsers.length ? rowUsers[writeIdx] : '');
        writeIdx++;
      }
      removedServers.push(svName);
    }
  }
  return removedServers;
}
