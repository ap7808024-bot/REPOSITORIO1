function pgDocumentHtml(user, type, id, payload, sequence) {
  const titleMap = {
    CUENTA_COBRO: 'Cuenta de cobro',
    FACTURA_INTERNA: 'Factura comercial interna',
    COTIZACION: 'Cotización'
  };
  const warning = type === 'CUENTA_COBRO'
    ? PG_CONFIG.DOCUMENT_WATERMARK
    : type === 'FACTURA_INTERNA'
      ? PG_CONFIG.INTERNAL_INVOICE_WARNING
      : 'Cotización válida según condiciones comerciales indicadas.';
  const issueDate = Utilities.formatDate(pgNow(), PG_CONFIG.DEFAULT_TIMEZONE, 'yyyy-MM-dd');
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
body{font-family:Arial,sans-serif;color:#111827;margin:48px}.watermark{position:fixed;top:45%;left:5%;right:5%;text-align:center;font-size:34px;color:rgba(220,38,38,.13);transform:rotate(-18deg);font-weight:800}.header{display:flex;justify-content:space-between;border-bottom:3px solid #2563eb;padding-bottom:18px}.brand{font-size:24px;font-weight:800;color:#0f172a}.badge{background:#dbeafe;color:#1d4ed8;padding:8px 14px;border-radius:999px;font-weight:700}.grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:28px 0}.box{border:1px solid #e5e7eb;border-radius:14px;padding:18px}.label{color:#64748b;font-size:12px;text-transform:uppercase}.value{font-size:16px;font-weight:700;margin-top:4px}table{width:100%;border-collapse:collapse;margin-top:24px}th{background:#0f172a;color:white;text-align:left;padding:12px}td{border-bottom:1px solid #e5e7eb;padding:14px}.total{text-align:right;font-size:24px;font-weight:800;margin-top:24px}.warning{margin-top:34px;padding:14px;border:1px solid #f59e0b;background:#fffbeb;color:#92400e;border-radius:12px;font-weight:700}.footer{margin-top:50px;color:#64748b;font-size:12px}
</style></head><body><div class="watermark">${warning}</div><div class="header"><div><div class="brand">${PG_CONFIG.APP_NAME}</div><div>${user.Nombre}</div><div>${user.Correo}</div></div><div><div class="badge">${titleMap[type]}</div><h2>${id}</h2><div>${issueDate}</div></div></div><div class="grid"><div class="box"><div class="label">Cliente</div><div class="value">${payload.clienteNombre}</div><div>${payload.clienteDocumento || ''}</div><div>${payload.clienteCorreo || ''}</div></div><div class="box"><div class="label">Consecutivo</div><div class="value">${sequence}</div><div class="label">Vencimiento</div><div>${payload.vencimiento || 'No especificado'}</div></div></div><table><thead><tr><th>Concepto</th><th>Valor</th></tr></thead><tbody><tr><td>${payload.concepto}</td><td>$ ${Number(payload.valor || 0).toLocaleString('es-CO')}</td></tr></tbody></table><div class="total">Total: $ ${Number(payload.valor || 0).toLocaleString('es-CO')}</div><div class="warning">${warning}</div><div class="footer">Documento generado automáticamente en Google Apps Script. No constituye facturación electrónica DIAN.</div></body></html>`;
}
