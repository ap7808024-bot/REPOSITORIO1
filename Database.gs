function pgGetSpreadsheet() {
  if (PG_CONFIG.MASTER_SPREADSHEET_ID) {
    return SpreadsheetApp.openById(PG_CONFIG.MASTER_SPREADSHEET_ID);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('Configure MASTER_SPREADSHEET_ID o vincule el proyecto a un Spreadsheet maestro.');
  return active;
}

function pgSetup() {
  return pgLock(() => {
    const ss = pgGetSpreadsheet();
    pgEnsureSheet(ss, PG_CONFIG.SHEETS.USERS, PG_HEADERS.USERS);
    pgEnsureSheet(ss, PG_CONFIG.SHEETS.SESSIONS, PG_HEADERS.SESSIONS);
    pgEnsureSheet(ss, PG_CONFIG.SHEETS.AUDIT, PG_HEADERS.AUDIT);
    pgEnsureSheet(ss, PG_CONFIG.SHEETS.SEQUENCES, PG_HEADERS.SEQUENCES);
    pgEnsureSheet(ss, PG_CONFIG.SHEETS.SYSTEM_STATS, PG_HEADERS.SYSTEM_STATS);
    pgEnsureDriveRootFolder();
    return pgSuccess({ spreadsheetId: ss.getId(), url: ss.getUrl() }, 'Base inicializada');
  });
}

function pgEnsureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  const current = sheet.getRange(1, 1, 1, Math.max(headers.length, sheet.getLastColumn() || 1)).getValues()[0];
  const needsHeaders = headers.some((header, index) => current[index] !== header);
  if (needsHeaders) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0f172a').setFontColor('#ffffff');
  }
  return sheet;
}

function pgAppendRow(sheetName, values) {
  const sheet = pgGetSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error(`No existe la hoja ${sheetName}`);
  sheet.appendRow(values);
  return sheet.getLastRow();
}

function pgGetRows(sheetName) {
  const sheet = pgGetSpreadsheet().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  return values.map((row, index) => ({ rowNumber: index + 2, raw: row, record: pgToObject(headers, row) }));
}

function pgFindRow(sheetName, predicate) {
  return pgGetRows(sheetName).find(item => predicate(item.record, item.rowNumber));
}

function pgUpdateRow(sheetName, rowNumber, patch) {
  const sheet = pgGetSpreadsheet().getSheetByName(sheetName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  Object.keys(patch).forEach(key => {
    const index = headers.indexOf(key);
    if (index >= 0) sheet.getRange(rowNumber, index + 1).setValue(patch[key]);
  });
}

function pgDeleteRow(sheetName, rowNumber) {
  pgGetSpreadsheet().getSheetByName(sheetName).deleteRow(rowNumber);
}

function pgCreateUserSheet(userId) {
  const ss = pgGetSpreadsheet();
  const sheetName = pgSanitizeSheetName(`${PG_CONFIG.USER_PREFIX}${String(userId).replace(/\D/g, '').padStart(3, '0')}`);
  const sheet = pgEnsureSheet(ss, sheetName, PG_HEADERS.USER_DATA);
  return sheet.getName();
}

function pgUserSheetName(userId) {
  const user = pgFindRow(PG_CONFIG.SHEETS.USERS, record => record.ID === userId);
  if (!user) throw new Error('Usuario no encontrado');
  return user.record.SheetName;
}

function pgAppendUserRecord(userId, record) {
  const sheetName = pgUserSheetName(userId);
  const row = PG_HEADERS.USER_DATA.map(header => record[header] !== undefined ? record[header] : '');
  pgAppendRow(sheetName, row);
  return record;
}

function pgListUserRecords(userId, type) {
  const sheetName = pgUserSheetName(userId);
  return pgGetRows(sheetName)
    .map(item => ({ ...item.record, rowNumber: item.rowNumber }))
    .filter(record => !type || record.TipoRegistro === type);
}

function pgAudit(userId, action, entity, detail) {
  pgAppendRow(PG_CONFIG.SHEETS.AUDIT, [pgNow(), userId || '', action, entity, detail ? JSON.stringify(detail) : '', '']);
}

function pgNextSequence(scope, type) {
  return pgLock(() => {
    const sheet = pgGetSpreadsheet().getSheetByName(PG_CONFIG.SHEETS.SEQUENCES);
    const rows = pgGetRows(PG_CONFIG.SHEETS.SEQUENCES);
    const found = rows.find(item => item.record.Scope === scope && item.record.Tipo === type);
    if (!found) {
      sheet.appendRow([scope, type, 1]);
      return 1;
    }
    const next = Number(found.record.UltimoNumero || 0) + 1;
    pgUpdateRow(PG_CONFIG.SHEETS.SEQUENCES, found.rowNumber, { UltimoNumero: next });
    return next;
  });
}
