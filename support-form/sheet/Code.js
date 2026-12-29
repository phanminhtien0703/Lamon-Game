/**
 * Dán file này vào Apps Script của Google Sheet hỗ trợ (Tiện ích mở rộng → Apps Script).
 * Đặt Script property SHEET_SECRET trùng với secret SHEET_SECRET của Worker (dashboard dùng chung mã này).
 * Sheet chứa số Zalo của khách: KHÔNG "Publish to web", không chia sẻ công khai.
 */
var TAB = 'YÊU CẦU HỖ TRỢ';
var STATUSES = ['Mới', 'Đang xử lý', 'Đã xong'];
var HEADERS = ['Thời gian', 'Game', 'Server', 'Tên nhân vật', 'ID nhân vật', 'Zalo', 'Ghi chú', 'Trang', 'Trạng thái'];

function doPost(e) {
    var data;
    try {
        data = JSON.parse(e.postData.contents);
    } catch (err) {
        return output({ ok: false });
    }

    var secret = PropertiesService.getScriptProperties().getProperty('SHEET_SECRET');
    if (!secret || data.secret !== secret) return output({ ok: false });

    // Worker chỉ gửi yêu cầu mới (không có action); dashboard gửi 'list' hoặc 'status'
    if (data.action === 'list') return output({ ok: true, rows: listRows() });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
        if (data.action === 'status') return output(setStatus(data));

        var book = SpreadsheetApp.getActiveSpreadsheet();
        var sheet = book.getSheetByName(TAB) || book.insertSheet(TAB);
        if (sheet.getLastRow() === 0) {
            sheet.appendRow(HEADERS);
            sheet.setFrozenRows(1);
        }

        var time = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss');
        var row = [time, data.game, data.server, data.character, data.characterId, data.zalo, data.note, data.page, 'Mới']
            .map(function (value) { return String(value || ''); });

        // Định dạng văn bản trước khi ghi: giữ số 0 đầu và không cho chạy công thức
        var range = sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length);
        range.setNumberFormat('@');
        range.setValues([row.map(function (value) {
            return /^[=+\-@]/.test(value) ? "'" + value : value;
        })]);
    } finally {
        lock.releaseLock();
    }

    return output({ ok: true });
}

function listRows() {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    if (!sheet || sheet.getLastRow() < 2) return [];
    return sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getDisplayValues();
}

function setStatus(data) {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    var row = Number(data.row);
    if (!sheet || !(row >= 2 && row <= sheet.getLastRow()) || STATUSES.indexOf(data.status) === -1) {
        return { ok: false, changed: true };
    }
    // Đối chiếu lại dòng: có thể ai đó đã xoá hoặc sắp xếp dòng trong Sheet
    var current = sheet.getRange(row, 1, 1, 6).getDisplayValues()[0];
    if (current[0] !== data.time || current[5] !== data.zalo) return { ok: false, changed: true };
    sheet.getRange(row, HEADERS.length).setValue(data.status);
    return { ok: true };
}

function output(body) {
    return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
