function createTransaction(token, payload) {
  try {
    const { user } = pgRequireSession(token);
    pgRequireFields(payload, ['tipo', 'fecha', 'concepto', 'categoria', 'valor']);
    const id = pgUuid('TRX');
    const value = Number(payload.valor);
    if (Number.isNaN(value) || value <= 0) throw new Error('El valor debe ser mayor a cero.');
    const record = {
      TipoRegistro: 'TRANSACCION',
      ID: id,
      FechaCreacion: pgNow(),
      Fecha: new Date(payload.fecha),
      Estado: payload.tipo,
      Concepto: payload.concepto,
      Categoria: payload.categoria,
      Valor: value,
      ClienteId: payload.clienteId || '',
      MetodoPago: payload.metodoPago || '',
      Observaciones: payload.observaciones || '',
      MetadataJson: pgJson({ tipo: payload.tipo })
    };
    pgAppendUserRecord(user.ID, record);
    pgAudit(user.ID, 'CREATE', 'Transaccion', record);
    return pgSuccess(record, 'Transacción registrada');
  } catch (error) {
    return pgFailure(error);
  }
}

function listTransactions(token, filters) {
  try {
    const { user } = pgRequireSession(token);
    const f = filters || {};
    const records = pgListUserRecords(user.ID, 'TRANSACCION').filter(record => {
      const date = new Date(record.Fecha);
      if (f.from && date < new Date(f.from)) return false;
      if (f.to && date > new Date(f.to)) return false;
      if (f.tipo && record.Estado !== f.tipo) return false;
      return true;
    });
    return pgSuccess(records, 'Transacciones consultadas');
  } catch (error) {
    return pgFailure(error);
  }
}

function getDashboardData(token) {
  try {
    const { user } = pgRequireSession(token);
    const records = pgListUserRecords(user.ID);
    const now = pgNow();
    const month = now.getMonth();
    const year = now.getFullYear();
    const clients = records.filter(r => r.TipoRegistro === 'CLIENTE' && r.Estado !== 'ELIMINADO');
    const transactions = records.filter(r => r.TipoRegistro === 'TRANSACCION');
    const documents = records.filter(r => ['CUENTA_COBRO', 'FACTURA_INTERNA', 'COTIZACION'].includes(r.TipoRegistro));
    const isIncome = type => ['INGRESO', 'VENTA', 'ANTICIPO'].includes(type);
    const isExpense = type => ['GASTO', 'COMPRA', 'PRESTAMO'].includes(type);
    const totals = transactions.reduce((acc, trx) => {
      const amount = Number(trx.Valor || 0);
      const type = trx.Estado;
      const date = new Date(trx.Fecha);
      if (isIncome(type)) acc.balance += amount;
      if (isExpense(type)) acc.balance -= amount;
      if (date.getMonth() === month && date.getFullYear() === year) {
        if (isIncome(type)) acc.monthIncome += amount;
        if (isExpense(type)) acc.monthExpense += amount;
      }
      acc.byCategory[trx.Categoria] = (acc.byCategory[trx.Categoria] || 0) + amount;
      return acc;
    }, { balance: 0, monthIncome: 0, monthExpense: 0, byCategory: {} });
    const receivable = documents.filter(d => ['CUENTA_COBRO', 'FACTURA_INTERNA'].includes(d.TipoRegistro) && d.Estado !== 'PAGADO').reduce((sum, doc) => sum + Number(doc.Saldo || doc.Valor || 0), 0);
    const payable = transactions.filter(t => ['GASTO', 'COMPRA', 'PRESTAMO'].includes(t.Estado) && t.MetadataJson && pgParseJson(t.MetadataJson).pendiente).reduce((sum, trx) => sum + Number(trx.Valor || 0), 0);
    const charts = buildChartSeries(transactions);
    return pgSuccess({
      saldoActual: totals.balance,
      ingresosMes: totals.monthIncome,
      gastosMes: totals.monthExpense,
      facturasGeneradas: documents.filter(d => d.TipoRegistro === 'FACTURA_INTERNA').length,
      cuentasCobroGeneradas: documents.filter(d => d.TipoRegistro === 'CUENTA_COBRO').length,
      clientesRegistrados: clients.length,
      cuentasPorCobrar: receivable,
      cuentasPorPagar: payable,
      categorias: totals.byCategory,
      charts
    }, 'Dashboard actualizado');
  } catch (error) {
    return pgFailure(error);
  }
}

function buildChartSeries(transactions) {
  const monthly = {};
  transactions.forEach(trx => {
    const date = new Date(trx.Fecha);
    const key = Utilities.formatDate(date, PG_CONFIG.DEFAULT_TIMEZONE, 'yyyy-MM');
    if (!monthly[key]) monthly[key] = { periodo: key, ingresos: 0, gastos: 0 };
    if (['INGRESO', 'VENTA', 'ANTICIPO'].includes(trx.Estado)) monthly[key].ingresos += Number(trx.Valor || 0);
    if (['GASTO', 'COMPRA', 'PRESTAMO'].includes(trx.Estado)) monthly[key].gastos += Number(trx.Valor || 0);
  });
  return Object.keys(monthly).sort().map(key => monthly[key]);
}
