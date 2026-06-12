function createClient(token, payload) {
  try {
    const { user } = pgRequireSession(token);
    pgRequireFields(payload, ['nombre', 'documento']);
    const id = pgUuid('CLI');
    const record = {
      TipoRegistro: 'CLIENTE',
      ID: id,
      FechaCreacion: pgNow(),
      Fecha: pgNow(),
      Estado: 'ACTIVO',
      Nombre: payload.nombre,
      Documento: payload.documento,
      Telefono: payload.telefono || '',
      Correo: pgNormalizeEmail(payload.correo),
      Direccion: payload.direccion || '',
      Ciudad: payload.ciudad || '',
      Observaciones: payload.observaciones || ''
    };
    pgAppendUserRecord(user.ID, record);
    pgAudit(user.ID, 'CREATE', 'Cliente', record);
    return pgSuccess(record, 'Cliente creado');
  } catch (error) {
    return pgFailure(error);
  }
}

function listClients(token, query) {
  try {
    const { user } = pgRequireSession(token);
    const term = String(query || '').toLowerCase();
    const records = pgListUserRecords(user.ID, 'CLIENTE')
      .filter(record => record.Estado !== 'ELIMINADO')
      .filter(record => !term || [record.Nombre, record.Documento, record.Correo, record.Ciudad].join(' ').toLowerCase().includes(term));
    return pgSuccess(records, 'Clientes consultados');
  } catch (error) {
    return pgFailure(error);
  }
}

function updateClient(token, clientId, payload) {
  try {
    const { user } = pgRequireSession(token);
    const sheetName = pgUserSheetName(user.ID);
    const found = pgGetRows(sheetName).find(item => item.record.TipoRegistro === 'CLIENTE' && item.record.ID === clientId);
    if (!found) throw new Error('Cliente no encontrado.');
    pgUpdateRow(sheetName, found.rowNumber, {
      Nombre: payload.nombre || found.record.Nombre,
      Documento: payload.documento || found.record.Documento,
      Telefono: payload.telefono || found.record.Telefono,
      Correo: payload.correo !== undefined ? pgNormalizeEmail(payload.correo) : found.record.Correo,
      Direccion: payload.direccion || found.record.Direccion,
      Ciudad: payload.ciudad || found.record.Ciudad,
      Observaciones: payload.observaciones || found.record.Observaciones
    });
    pgAudit(user.ID, 'UPDATE', 'Cliente', { clientId });
    return pgSuccess({ id: clientId }, 'Cliente actualizado');
  } catch (error) {
    return pgFailure(error);
  }
}

function deleteClient(token, clientId) {
  try {
    const { user } = pgRequireSession(token);
    const sheetName = pgUserSheetName(user.ID);
    const found = pgGetRows(sheetName).find(item => item.record.TipoRegistro === 'CLIENTE' && item.record.ID === clientId);
    if (!found) throw new Error('Cliente no encontrado.');
    pgUpdateRow(sheetName, found.rowNumber, { Estado: 'ELIMINADO' });
    pgAudit(user.ID, 'DELETE', 'Cliente', { clientId });
    return pgSuccess({ id: clientId }, 'Cliente eliminado');
  } catch (error) {
    return pgFailure(error);
  }
}
