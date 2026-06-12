function pgNow() {
  return new Date();
}

function pgUuid(prefix) {
  return `${prefix || 'PG'}-${Utilities.getUuid()}`;
}

function pgHash(value) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value || ''), Utilities.Charset.UTF_8);
  return raw.map(byte => (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, '0')).join('');
}

function pgNormalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function pgRequireFields(payload, fields) {
  const missing = fields.filter(field => payload[field] === undefined || payload[field] === null || String(payload[field]).trim() === '');
  if (missing.length) throw new Error(`Campos obligatorios faltantes: ${missing.join(', ')}`);
}

function pgSuccess(data, message) {
  return { ok: true, message: message || 'Operación exitosa', data: data || null };
}

function pgFailure(error) {
  return { ok: false, message: error && error.message ? error.message : String(error), data: null };
}

function pgInclude(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function pgSanitizeSheetName(name) {
  return String(name || '')
    .replace(/[\\/?*\[\]:]/g, '_')
    .substring(0, 90);
}

function pgToObject(headers, row) {
  return headers.reduce((acc, header, index) => {
    acc[header] = row[index];
    return acc;
  }, {});
}

function pgJson(value) {
  return JSON.stringify(value || {});
}

function pgParseJson(value) {
  if (!value) return {};
  try {
    return JSON.parse(value);
  } catch (error) {
    return {};
  }
}

function pgLock(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}
