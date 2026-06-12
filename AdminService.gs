function adminListUsers(token) {
  try {
    pgRequireOwner(token);
    const users = pgGetRows(PG_CONFIG.SHEETS.USERS).map(item => pgPublicUser(item.record));
    return pgSuccess(users, 'Usuarios consultados');
  } catch (error) {
    return pgFailure(error);
  }
}

function adminSetUserState(token, userId, state) {
  try {
    const { user } = pgRequireOwner(token);
    const found = pgFindRow(PG_CONFIG.SHEETS.USERS, record => record.ID === userId);
    if (!found) throw new Error('Usuario no encontrado.');
    pgUpdateRow(PG_CONFIG.SHEETS.USERS, found.rowNumber, { Estado: state });
    pgAudit(user.ID, 'ADMIN_SET_USER_STATE', 'Usuarios', { userId, state });
    return pgSuccess(null, 'Estado actualizado');
  } catch (error) {
    return pgFailure(error);
  }
}

function adminResetPassword(token, userId, newPassword) {
  try {
    const { user } = pgRequireOwner(token);
    const found = pgFindRow(PG_CONFIG.SHEETS.USERS, record => record.ID === userId);
    if (!found) throw new Error('Usuario no encontrado.');
    pgUpdateRow(PG_CONFIG.SHEETS.USERS, found.rowNumber, { PasswordHash: pgHash(newPassword), ResetTokenHash: '', ResetTokenExpira: '' });
    pgAudit(user.ID, 'ADMIN_RESET_PASSWORD', 'Usuarios', { userId });
    return pgSuccess(null, 'Contraseña restablecida');
  } catch (error) {
    return pgFailure(error);
  }
}

function adminStats(token) {
  try {
    pgRequireOwner(token);
    const users = pgGetRows(PG_CONFIG.SHEETS.USERS).map(item => item.record);
    const sheets = pgGetSpreadsheet().getSheets();
    const totalRecords = sheets.reduce((sum, sheet) => sum + Math.max(sheet.getLastRow() - 1, 0), 0);
    return pgSuccess({
      usuariosActivos: users.filter(u => u.Estado === PG_CONFIG.STATES.ACTIVE).length,
      usuariosInactivos: users.filter(u => u.Estado !== PG_CONFIG.STATES.ACTIVE).length,
      hojas: sheets.length,
      registros: totalRecords,
      sesionesActivas: pgGetRows(PG_CONFIG.SHEETS.SESSIONS).filter(s => String(s.record.Activa) !== 'false').length
    }, 'Estadísticas generales');
  } catch (error) {
    return pgFailure(error);
  }
}
