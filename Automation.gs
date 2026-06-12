function installAutomationTriggers() {
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (['sendReceivableReminders', 'dailyBackup', 'weeklyBackup', 'captureSystemStats'].includes(trigger.getHandlerFunction())) ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('sendReceivableReminders').timeBased().everyDays(1).atHour(8).create();
  ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(2).create();
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  ScriptApp.newTrigger('captureSystemStats').timeBased().everyDays(1).atHour(23).create();
  return pgSuccess(null, 'Automatizaciones instaladas');
}

function sendReceivableReminders() {
  const users = pgGetRows(PG_CONFIG.SHEETS.USERS).map(item => item.record).filter(user => user.Estado === PG_CONFIG.STATES.ACTIVE);
  users.forEach(user => {
    const pending = pgListUserRecords(user.ID).filter(r => ['CUENTA_COBRO', 'FACTURA_INTERNA'].includes(r.TipoRegistro) && r.Estado === 'PENDIENTE');
    pending.forEach(doc => {
      if (doc.Correo) GmailApp.sendEmail(doc.Correo, `Recordatorio de pago ${doc.ID}`, `Tiene un saldo pendiente por $${Number(doc.Saldo || doc.Valor || 0).toLocaleString('es-CO')} asociado a ${doc.Concepto}.`);
    });
  });
}

function dailyBackup() {
  const file = DriveApp.getFileById(pgGetSpreadsheet().getId());
  const folder = pgEnsureDriveRootFolder();
  file.makeCopy(`Backup diario - ${Utilities.formatDate(pgNow(), PG_CONFIG.DEFAULT_TIMEZONE, 'yyyy-MM-dd HH:mm')}`, folder);
}

function weeklyBackup() {
  const file = DriveApp.getFileById(pgGetSpreadsheet().getId());
  const folder = pgEnsureDriveRootFolder();
  file.makeCopy(`Backup semanal - ${Utilities.formatDate(pgNow(), PG_CONFIG.DEFAULT_TIMEZONE, 'yyyy-MM-dd')}`, folder);
}

function captureSystemStats() {
  const users = pgGetRows(PG_CONFIG.SHEETS.USERS).map(item => item.record);
  const active = users.filter(user => user.Estado === PG_CONFIG.STATES.ACTIVE).length;
  const inactive = users.length - active;
  const allUserRows = users.flatMap(user => pgListUserRecords(user.ID));
  pgAppendRow(PG_CONFIG.SHEETS.SYSTEM_STATS, [
    pgNow(),
    active,
    inactive,
    allUserRows.filter(r => r.TipoRegistro === 'TRANSACCION').length,
    allUserRows.filter(r => ['DOCUMENTO', 'CUENTA_COBRO', 'FACTURA_INTERNA', 'COTIZACION'].includes(r.TipoRegistro)).length,
    ''
  ]);
}
