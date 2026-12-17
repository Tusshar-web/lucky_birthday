/**
 * ============================================================================
 * GOOGLE APPS SCRIPT BACKEND — LUCKY BIRTHDAY REACTIONS & WISHES
 * ----------------------------------------------------------------------------
 * Receives individual gift reactions and the final birthday message from the
 * GitHub Pages frontend via POST, validates and deduplicates submissions,
 * appends rows to Google Sheets, and optionally sends an email notification.
 *
 * SETUP:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and save.
 * 3. Optional: Set NOTIFY_EMAIL below to your email address.
 * 4. Run `setupSheet` once from the editor to create headers (optional; doPost
 *    also creates them automatically).
 * 5. Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone.
 * 6. Copy the Web app URL and paste it into js/gifts.config.js ->
 *    REACTION_BACKEND_CONFIG.endpointUrl.
 * ============================================================================
 */

var CONFIG = {
  SHEET_NAME: 'Gift Reactions',
  // Leave empty ('') to disable email notifications, or set e.g. 'you@example.com'
  NOTIFY_EMAIL: '',
  EMAIL_SUBJECT_PREFIX: '[20th Birthday] New Message',
  MAX_MESSAGE_LENGTH: 1000,
  DEDUPE_LOOKBACK_ROWS: 50
};

/**
 * Optional helper you can run once in the Apps Script editor to pre-create
 * the sheet and formatted header row.
 */
function setupSheet() {
  var sheet = getOrCreateSheet_();
  return 'Ready: ' + sheet.getName();
}

/**
 * Health-check GET endpoint so you can verify deployment in a browser tab.
 */
function doGet() {
  return jsonResponse_({
    ok: true,
    status: 'Birthday reaction endpoint is live.'
  });
}

/**
 * POST endpoint receiving JSON payloads sent with Content-Type: text/plain.
 * Expected payload:
 * {
 *   "giftType": "Gift 1" | "Gift 2" | "Gift 3" | "Final Message",
 *   "giftName": "Nineteen Roses for Twenty",
 *   "message": "...",
 *   "submittedAt": "2026-12-17T...",
 *   "submissionId": "unique-id"
 * }
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (lockErr) {
    return jsonResponse_({
      ok: false,
      error: 'Server is busy, please try again in a moment.'
    });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({
        ok: false,
        error: 'Empty request body.'
      });
    }

    var payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse_({
        ok: false,
        error: 'Invalid JSON payload.'
      });
    }

    var giftType = sanitizeText_(payload.giftType, 80);
    var giftName = sanitizeText_(payload.giftName, 160);
    var message = sanitizeText_(payload.message, CONFIG.MAX_MESSAGE_LENGTH);
    var clientTimestamp = sanitizeText_(payload.submittedAt, 64) || new Date().toISOString();
    var submissionId = sanitizeText_(payload.submissionId, 80);

    if (!giftType) {
      return jsonResponse_({
        ok: false,
        error: 'Missing gift type.'
      });
    }

    if (!message) {
      return jsonResponse_({
        ok: false,
        error: 'Message cannot be empty.'
      });
    }

    var sheet = getOrCreateSheet_();

    // Prevent duplicate rows on accidental retries/double submissions
    if (submissionId && isDuplicateSubmission_(sheet, submissionId)) {
      return jsonResponse_({
        ok: true,
        duplicate: true,
        id: submissionId
      });
    }

    var serverTimestamp = new Date().toISOString();
    sheet.appendRow([
      serverTimestamp,
      clientTimestamp,
      giftType,
      giftName || giftType,
      message,
      submissionId || ''
    ]);

    sendNotificationEmail_({
      serverTimestamp: serverTimestamp,
      giftType: giftType,
      giftName: giftName || giftType,
      message: message
    });

    return jsonResponse_({
      ok: true,
      id: submissionId || serverTimestamp
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'Could not save message: ' + err.message
    });
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('This script must be bound to a Google Spreadsheet.');
  }

  var sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    var headers = [
      'Server Timestamp',
      'Client Timestamp',
      'Gift Number / Type',
      'Gift Name',
      'Message',
      'Submission ID'
    ];
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#FFF2D0');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 6, 180);
    sheet.setColumnWidth(5, 420);
  }

  return sheet;
}

function isDuplicateSubmission_(sheet, submissionId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return false;

  var startRow = Math.max(2, lastRow - CONFIG.DEDUPE_LOOKBACK_ROWS + 1);
  var numRows = lastRow - startRow + 1;
  var idValues = sheet.getRange(startRow, 6, numRows, 1).getValues();

  for (var i = 0; i < idValues.length; i += 1) {
    if (String(idValues[i][0]) === submissionId) {
      return true;
    }
  }
  return false;
}

function sendNotificationEmail_(entry) {
  var recipient = (CONFIG.NOTIFY_EMAIL || '').trim();
  if (!recipient) return;

  try {
    var subject = CONFIG.EMAIL_SUBJECT_PREFIX + ' — ' + entry.giftType;
    var body = [
      'She sent you a birthday reaction!',
      '',
      'Gift / Section: ' + entry.giftType,
      'Gift Name: ' + entry.giftName,
      'Received: ' + entry.serverTimestamp,
      '',
      'Message:',
      entry.message
    ].join('\n');

    MailApp.sendEmail({
      to: recipient,
      subject: subject,
      body: body
    });
  } catch (mailErr) {
    // Log email failure without breaking spreadsheet persistence
    Logger.log('Email notification error: ' + mailErr.message);
  }
}

function sanitizeText_(value, maxLength) {
  if (value === null || value === undefined) return '';
  var str = String(value).replace(/\r\n/g, '\n').trim();
  if (maxLength && str.length > maxLength) {
    str = str.slice(0, maxLength);
  }
  return str;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
