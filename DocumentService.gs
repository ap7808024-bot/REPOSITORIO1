function createChargeAccount(token, payload) {
  return pgCreateCommercialDocument(token, 'CUENTA_COBRO', payload);
}

function createInternalInvoice(token, payload) {
  return pgCreateCommercialDocument(token, 'FACTURA_INTERNA', payload);
}

function createQuote(token, payload) {
  return pgCreateCommercialDocument(token, 'COTIZACION', payload);
}

function convertQuoteToChargeAccount(token, quoteId) {
  try {
    const { user } = pgRequireSession(token);
    const quote = pgListUserRecords(user.ID, 'COTIZACION').find(item => item.ID === quoteId);
    if (!quote) throw new Error('Cotización no encontrada.');
    return createChargeAccount(token, {
      clienteId: quote.ClienteId,
      clienteNombre: quote.Nombre,
      concepto: quote.Concepto,
      valor: quote.Valor,
      vencimiento: quote.Vencimiento,
      observaciones: `Convertida desde cotización ${quoteId}`
    });
  } catch (error) {
    return pgFailure(error);
  }
}

function pgCreateCommercialDocument(token, type, payload) {
  try {
    const { user } = pgRequireSession(token);
    pgRequireFields(payload, ['clienteNombre', 'concepto', 'valor']);
    const sequence = pgNextSequence(user.ID, type);
    const id = `${type}-${String(sequence).padStart(6, '0')}`;
    const value = Number(payload.valor);
    const pdf = pgGeneratePdf(user, type, id, payload, sequence);
    const record = {
      TipoRegistro: type,
      ID: id,
      FechaCreacion: pgNow(),
      Fecha: pgNow(),
      Estado: 'PENDIENTE',
      Nombre: payload.clienteNombre,
      Concepto: payload.concepto,
      Valor: value,
      ClienteId: payload.clienteId || '',
      Observaciones: payload.observaciones || '',
      DocumentoUrl: pdf.url,
      Vencimiento: payload.vencimiento ? new Date(payload.vencimiento) : '',
      Saldo: value,
      MetadataJson: pgJson({ sequence, fileId: pdf.fileId, type })
    };
    pgAppendUserRecord(user.ID, record);
    pgAudit(user.ID, 'CREATE', type, record);
    return pgSuccess(record, 'Documento generado');
  } catch (error) {
    return pgFailure(error);
  }
}

function pgGeneratePdf(user, type, id, payload, sequence) {
  const html = pgDocumentHtml(user, type, id, payload, sequence);
  const blob = Utilities.newBlob(html, 'text/html', `${id}.html`).getAs('application/pdf').setName(`${id}.pdf`);
  const folder = pgEnsureUserFolder(user);
  const file = folder.createFile(blob);
  file.setDescription(`${PG_CONFIG.APP_NAME} - ${type} - ${id}`);
  return { fileId: file.getId(), url: file.getUrl() };
}

function pgEnsureDriveRootFolder() {
  const iterator = DriveApp.getFoldersByName(PG_CONFIG.DRIVE_ROOT_FOLDER_NAME);
  return iterator.hasNext() ? iterator.next() : DriveApp.createFolder(PG_CONFIG.DRIVE_ROOT_FOLDER_NAME);
}

function pgEnsureUserFolder(user) {
  const root = pgEnsureDriveRootFolder();
  const folderName = `${user.ID} - ${user.Nombre}`;
  const iterator = root.getFoldersByName(folderName);
  return iterator.hasNext() ? iterator.next() : root.createFolder(folderName);
}

function saveClientDocument(token, payload) {
  try {
    const { user } = pgRequireSession(token);
    pgRequireFields(payload, ['nombre', 'mimeType', 'base64']);
    const bytes = Utilities.base64Decode(payload.base64);
    const blob = Utilities.newBlob(bytes, payload.mimeType, payload.nombre);
    const file = pgEnsureUserFolder(user).createFile(blob);
    const record = {
      TipoRegistro: 'DOCUMENTO',
      ID: pgUuid('DOC'),
      FechaCreacion: pgNow(),
      Fecha: pgNow(),
      Estado: 'ACTIVO',
      Nombre: payload.nombre,
      ClienteId: payload.clienteId || '',
      Categoria: payload.categoria || 'GENERAL',
      DocumentoUrl: file.getUrl(),
      Observaciones: payload.observaciones || '',
      MetadataJson: pgJson({ fileId: file.getId(), mimeType: payload.mimeType })
    };
    pgAppendUserRecord(user.ID, record);
    return pgSuccess(record, 'Documento guardado');
  } catch (error) {
    return pgFailure(error);
  }
}

function listDocuments(token) {
  try {
    const { user } = pgRequireSession(token);
    return pgSuccess(pgListUserRecords(user.ID).filter(r => ['DOCUMENTO', 'CUENTA_COBRO', 'FACTURA_INTERNA', 'COTIZACION'].includes(r.TipoRegistro)), 'Documentos consultados');
  } catch (error) {
    return pgFailure(error);
  }
}
