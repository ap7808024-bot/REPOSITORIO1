function generateReport(token, type, filters) {
  try {
    const { user } = pgRequireSession(token);
    const transactions = pgListUserRecords(user.ID, 'TRANSACCION');
    const docs = pgListUserRecords(user.ID).filter(r => ['CUENTA_COBRO', 'FACTURA_INTERNA', 'COTIZACION'].includes(r.TipoRegistro));
    const data = pgBuildReport(type, transactions, docs, filters || {});
    return pgSuccess(data, 'Reporte generado');
  } catch (error) {
    return pgFailure(error);
  }
}

function pgBuildReport(type, transactions, docs, filters) {
  const inRange = record => {
    const date = new Date(record.Fecha);
    if (filters.from && date < new Date(filters.from)) return false;
    if (filters.to && date > new Date(filters.to)) return false;
    return true;
  };
  const tx = transactions.filter(inRange);
  const incomeTypes = ['INGRESO', 'VENTA', 'ANTICIPO'];
  const expenseTypes = ['GASTO', 'COMPRA', 'PRESTAMO'];
  const income = tx.filter(t => incomeTypes.includes(t.Estado)).reduce((sum, t) => sum + Number(t.Valor || 0), 0);
  const expense = tx.filter(t => expenseTypes.includes(t.Estado)).reduce((sum, t) => sum + Number(t.Valor || 0), 0);
  if (type === 'ESTADO_RESULTADOS') return { ingresos: income, gastos: expense, utilidad: income - expense };
  if (type === 'FLUJO_CAJA') return { saldoInicial: 0, entradas: income, salidas: expense, saldoFinal: income - expense, series: buildChartSeries(tx) };
  if (type === 'BALANCE') return { activos: income, pasivos: expense, patrimonio: income - expense, cuentasPorCobrar: docs.reduce((s, d) => s + Number(d.Saldo || 0), 0) };
  if (type === 'INGRESOS_CLIENTE') return pgGroupBy(tx.filter(t => incomeTypes.includes(t.Estado)), 'ClienteId');
  if (type === 'GASTOS_CATEGORIA') return pgGroupBy(tx.filter(t => expenseTypes.includes(t.Estado)), 'Categoria');
  return { transactions: tx, documents: docs };
}

function pgGroupBy(records, field) {
  return records.reduce((acc, record) => {
    const key = record[field] || 'Sin clasificar';
    acc[key] = (acc[key] || 0) + Number(record.Valor || 0);
    return acc;
  }, {});
}

function exportReportToPdf(token, type, filters) {
  try {
    const { user } = pgRequireSession(token);
    const report = generateReport(token, type, filters);
    if (!report.ok) throw new Error(report.message);
    const html = `<html><body><h1>${PG_CONFIG.APP_NAME}</h1><h2>${type}</h2><pre>${JSON.stringify(report.data, null, 2)}</pre></body></html>`;
    const blob = Utilities.newBlob(html, 'text/html', `${type}.html`).getAs('application/pdf').setName(`${type}.pdf`);
    const file = pgEnsureUserFolder(user).createFile(blob);
    return pgSuccess({ url: file.getUrl(), fileId: file.getId() }, 'Reporte PDF exportado');
  } catch (error) {
    return pgFailure(error);
  }
}

function exportReportToExcel(token, type, filters) {
  try {
    const { user } = pgRequireSession(token);
    const report = generateReport(token, type, filters);
    if (!report.ok) throw new Error(report.message);
    const ss = SpreadsheetApp.create(`${PG_CONFIG.APP_NAME} - ${type}`);
    const sheet = ss.getSheets()[0];
    sheet.setName(type.substring(0, 90));
    sheet.getRange(1, 1).setValue(JSON.stringify(report.data));
    const file = DriveApp.getFileById(ss.getId());
    pgEnsureUserFolder(user).addFile(file);
    DriveApp.getRootFolder().removeFile(file);
    return pgSuccess({ url: ss.getUrl(), fileId: ss.getId() }, 'Reporte Excel exportado');
  } catch (error) {
    return pgFailure(error);
  }
}
