function registerUser(payload) {
  try {
    pgSetup();
    pgRequireFields(payload, ['tipoUsuario', 'nombre', 'documento', 'correo', 'telefono', 'ciudad', 'usuario', 'password']);
    const email = pgNormalizeEmail(payload.correo);
    const username = String(payload.usuario).trim().toLowerCase();
    const existing = pgFindRow(PG_CONFIG.SHEETS.USERS, record => pgNormalizeEmail(record.Correo) === email || String(record.Usuario).toLowerCase() === username || String(record.Documento) === String(payload.documento));
    if (existing) throw new Error('Ya existe un usuario con ese correo, usuario o documento.');
    const id = `USR-${Utilities.formatDate(pgNow(), PG_CONFIG.DEFAULT_TIMEZONE, 'yyyyMMddHHmmss')}-${Math.floor(Math.random() * 1000)}`;
    const sheetName = pgCreateUserSheet(id);
    const role = email === pgNormalizeEmail(PG_CONFIG.OWNER_EMAIL) ? PG_CONFIG.ROLES.OWNER : PG_CONFIG.ROLES.USER;
    const row = [
      id,
      pgNow(),
      payload.tipoUsuario,
      payload.nombre,
      payload.documento,
      email,
      payload.telefono,
      payload.ciudad,
      username,
      pgHash(payload.password),
      PG_CONFIG.STATES.ACTIVE,
      sheetName,
      role,
      '',
      '',
      payload.direccion || ''
    ];
    pgAppendRow(PG_CONFIG.SHEETS.USERS, row);
    pgAudit(id, 'REGISTER', 'Usuarios', { email, username });
    return pgSuccess({ id, sheetName, role }, 'Usuario registrado correctamente');
  } catch (error) {
    return pgFailure(error);
  }
}

function loginUser(payload) {
  try {
    pgSetup();
    pgRequireFields(payload, ['usuario', 'password']);
    const username = String(payload.usuario).trim().toLowerCase();
    const passwordHash = pgHash(payload.password);
    const found = pgFindRow(PG_CONFIG.SHEETS.USERS, record => String(record.Usuario).toLowerCase() === username || pgNormalizeEmail(record.Correo) === username);
    if (!found || found.record.PasswordHash !== passwordHash) throw new Error('Credenciales inválidas.');
    if (found.record.Estado !== PG_CONFIG.STATES.ACTIVE) throw new Error('La cuenta está inactiva. Contacte al administrador.');
    const token = Utilities.getUuid() + Utilities.getUuid();
    const tokenHash = pgHash(token);
    const expires = new Date(pgNow().getTime() + PG_CONFIG.SESSION_TTL_SECONDS * 1000);
    pgAppendRow(PG_CONFIG.SHEETS.SESSIONS, [tokenHash, found.record.ID, found.record.Usuario, found.record.Correo, found.record.Rol, pgNow(), expires, true, pgNow()]);
    pgAudit(found.record.ID, 'LOGIN', 'Sesiones', { username });
    return pgSuccess({ token, user: pgPublicUser(found.record), dashboard: getDashboardData(token).data }, 'Inicio de sesión exitoso');
  } catch (error) {
    return pgFailure(error);
  }
}


function getCurrentUser(token) {
  try {
    const { user } = pgRequireSession(token);
    return pgSuccess(pgPublicUser(user), 'Usuario activo');
  } catch (error) {
    return pgFailure(error);
  }
}

function logoutUser(token) {
  try {
    const session = pgSessionFromToken(token);
    pgUpdateRow(PG_CONFIG.SHEETS.SESSIONS, session.rowNumber, { Activa: false, UltimaActividad: pgNow() });
    pgAudit(session.record.UserId, 'LOGOUT', 'Sesiones', {});
    return pgSuccess(null, 'Sesión cerrada');
  } catch (error) {
    return pgFailure(error);
  }
}

function requestPasswordReset(emailOrUser) {
  try {
    const value = String(emailOrUser || '').trim().toLowerCase();
    const found = pgFindRow(PG_CONFIG.SHEETS.USERS, record => pgNormalizeEmail(record.Correo) === value || String(record.Usuario).toLowerCase() === value);
    if (!found) return pgSuccess(null, 'Si la cuenta existe, recibirá instrucciones de recuperación.');
    const token = Utilities.getUuid();
    const expires = new Date(pgNow().getTime() + 60 * 60 * 1000);
    pgUpdateRow(PG_CONFIG.SHEETS.USERS, found.rowNumber, { ResetTokenHash: pgHash(token), ResetTokenExpira: expires });
    GmailApp.sendEmail(found.record.Correo, 'Recuperación de contraseña - PG Gestión Empresarial', `Use este código temporal para restablecer su contraseña: ${token}\nExpira en 60 minutos.`);
    pgAudit(found.record.ID, 'REQUEST_PASSWORD_RESET', 'Usuarios', {});
    return pgSuccess(null, 'Si la cuenta existe, recibirá instrucciones de recuperación.');
  } catch (error) {
    return pgFailure(error);
  }
}

function resetPassword(payload) {
  try {
    pgRequireFields(payload, ['usuario', 'token', 'newPassword']);
    const username = String(payload.usuario).trim().toLowerCase();
    const found = pgFindRow(PG_CONFIG.SHEETS.USERS, record => String(record.Usuario).toLowerCase() === username || pgNormalizeEmail(record.Correo) === username);
    if (!found) throw new Error('Solicitud inválida.');
    if (found.record.ResetTokenHash !== pgHash(payload.token)) throw new Error('Código inválido.');
    if (new Date(found.record.ResetTokenExpira).getTime() < pgNow().getTime()) throw new Error('Código expirado.');
    pgUpdateRow(PG_CONFIG.SHEETS.USERS, found.rowNumber, { PasswordHash: pgHash(payload.newPassword), ResetTokenHash: '', ResetTokenExpira: '' });
    pgAudit(found.record.ID, 'RESET_PASSWORD', 'Usuarios', {});
    return pgSuccess(null, 'Contraseña actualizada');
  } catch (error) {
    return pgFailure(error);
  }
}

function pgSessionFromToken(token) {
  if (!token) throw new Error('Sesión requerida.');
  const tokenHash = pgHash(token);
  const session = pgFindRow(PG_CONFIG.SHEETS.SESSIONS, record => record.TokenHash === tokenHash && String(record.Activa) !== 'false' && String(record.Activa) !== 'FALSE');
  if (!session) throw new Error('Sesión inválida.');
  if (new Date(session.record.Expira).getTime() < pgNow().getTime()) {
    pgUpdateRow(PG_CONFIG.SHEETS.SESSIONS, session.rowNumber, { Activa: false });
    throw new Error('Sesión expirada.');
  }
  pgUpdateRow(PG_CONFIG.SHEETS.SESSIONS, session.rowNumber, { UltimaActividad: pgNow() });
  return session;
}

function pgRequireSession(token) {
  const session = pgSessionFromToken(token);
  const user = pgFindRow(PG_CONFIG.SHEETS.USERS, record => record.ID === session.record.UserId);
  if (!user) throw new Error('Usuario no encontrado.');
  return { session: session.record, user: user.record, userRow: user.rowNumber };
}

function pgRequireOwner(token) {
  const context = pgRequireSession(token);
  if (context.user.Rol !== PG_CONFIG.ROLES.OWNER && pgNormalizeEmail(context.user.Correo) !== pgNormalizeEmail(PG_CONFIG.OWNER_EMAIL)) throw new Error('Acceso restringido al administrador.');
  return context;
}

function pgPublicUser(user) {
  return {
    id: user.ID,
    tipoUsuario: user.TipoUsuario,
    nombre: user.Nombre,
    documento: user.Documento,
    correo: user.Correo,
    telefono: user.Telefono,
    ciudad: user.Ciudad,
    usuario: user.Usuario,
    estado: user.Estado,
    rol: user.Rol,
    sheetName: user.SheetName
  };
}
