/** Minimal Apps Script web app shown in TmgtSetupModal for first-time Sheet write setup. */
export const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheets = ss.getSheets();
    var targetSheet = null;
    for (var i = 0; i < sheets.length; i++) {
      if (String(sheets[i].getSheetId()) === String(payload.gid)) {
        targetSheet = sheets[i];
        break;
      }
    }
    if (!targetSheet && payload.sheetName) {
      targetSheet = ss.getSheetByName(payload.sheetName);
    }
    if (!targetSheet) {
      return ContentService.createTextOutput(JSON.stringify({ error: 'Sheet not found' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var action = payload.action;
    var rowIndex = Number(payload.rowIndex || 0);
    var values = payload.values || [];

    if (action === 'add') {
      targetSheet.appendRow(values);
    } else if (action === 'update') {
      if (rowIndex < 2) throw new Error('Invalid rowIndex');
      targetSheet.getRange(rowIndex, 1, 1, values.length).setValues([values]);
    } else if (action === 'delete') {
      if (rowIndex < 2) throw new Error('Invalid rowIndex');
      targetSheet.deleteRow(rowIndex);
    } else {
      throw new Error('Unknown action: ' + action);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
