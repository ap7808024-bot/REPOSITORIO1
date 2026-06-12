# PG Gestión Empresarial

Aplicación web empresarial construida para ejecutarse completamente dentro del ecosistema Google: Google Apps Script, Google Sheets, Google Drive y GmailApp. Está diseñada como una plataforma administrativa y financiera multiusuario para pequeñas empresas, profesionales independientes y personas naturales.

## 1. Estructura del proyecto

| Archivo | Responsabilidad |
| --- | --- |
| `appsscript.json` | Manifiesto, zona horaria, runtime V8, permisos y configuración de Web App. |
| `Code.gs` | Entrada `doGet`, bootstrap HTML y API inicial. |
| `Config.gs` | Constantes globales, nombres de hojas, encabezados y valores legales. |
| `Utilities.gs` | Hash SHA-256, normalización, respuestas estándar, locks y helpers. |
| `Database.gs` | Inicialización del Spreadsheet maestro, CRUD genérico, hojas por usuario y consecutivos. |
| `Auth.gs` | Registro, login, sesiones, recuperación y restablecimiento de contraseña. |
| `ClientService.gs` | Crear, editar, buscar y eliminar clientes por usuario. |
| `TransactionService.gs` | Transacciones, dashboard, flujo de caja y agregaciones para gráficos. |
| `DocumentService.gs` | Cuentas de cobro, facturas internas, cotizaciones, Drive y documentos adjuntos. |
| `PdfTemplates.gs` | Plantillas HTML profesionales convertidas a PDF. |
| `MessagingService.gs` | Envío de correos con GmailApp y estructura WhatsApp para UltraMsg, Evolution API y WhatsApp Business API. |
| `ReportService.gs` | Estado de resultados, flujo de caja, balance, agrupaciones y exportaciones PDF/Excel. |
| `AdminService.gs` | Panel del propietario: usuarios, activación, contraseñas y estadísticas. |
| `Automation.gs` | Triggers para recordatorios, respaldos diarios/semanales y estadísticas. |
| `Index.html` | Shell visual completo de autenticación y aplicación. |
| `Styles.html` | CSS responsive, modo oscuro, dashboard, tarjetas y tablas. |
| `App.html` | JavaScript del cliente, navegación, formularios, llamadas a `google.script.run` y gráficos canvas. |

## 2. Modelo de datos

El sistema usa un único Spreadsheet maestro. No crea archivos de hoja de cálculo por usuario; cada usuario obtiene automáticamente una hoja interna con prefijo `Cliente_`.

### Hoja `Usuarios`

Columnas principales solicitadas:

- `ID`
- `FechaRegistro`
- `TipoUsuario`
- `Nombre`
- `Documento`
- `Correo`
- `Telefono`
- `Ciudad`
- `Usuario`
- `PasswordHash`
- `Estado`

Columnas técnicas adicionales:

- `SheetName`: hoja interna asignada al usuario.
- `Rol`: `OWNER` o `USER`.
- `ResetTokenHash` y `ResetTokenExpira`: recuperación segura.
- `Direccion`: dirección capturada en el formulario.

### Hojas de sistema

- `Sesiones`: tokens hasheados, expiración y actividad.
- `Auditoria`: trazabilidad de eventos principales.
- `Consecutivos`: numeración por usuario y tipo documental.
- `EstadisticasSistema`: capturas diarias de uso.

### Hoja por usuario `Cliente_###`

Usa una tabla única tipificada para facilitar evolución sin crear nuevas hojas por módulo:

- `TipoRegistro`: `CLIENTE`, `TRANSACCION`, `CUENTA_COBRO`, `FACTURA_INTERNA`, `COTIZACION`, `DOCUMENTO`.
- `ID`, `FechaCreacion`, `Fecha`, `Estado`.
- Campos reutilizables: `Nombre`, `Documento`, `Telefono`, `Correo`, `Direccion`, `Ciudad`.
- Campos financieros: `Concepto`, `Categoria`, `Valor`, `ClienteId`, `MetodoPago`, `Vencimiento`, `Saldo`.
- Campos documentales: `DocumentoUrl`, `Observaciones`, `MetadataJson`.

## 3. Seguridad implementada

- Contraseñas con SHA-256 mediante `Utilities.computeDigest`.
- No se almacena contraseña en texto plano.
- Tokens de sesión aleatorios almacenados únicamente como hash SHA-256.
- Expiración de sesión configurable en `PG_CONFIG.SESSION_TTL_SECONDS`.
- `LockService` para operaciones críticas como setup y consecutivos.
- Separación por usuario mediante hoja propia dentro del Spreadsheet maestro.
- Panel administrador restringido al rol `OWNER` o correo propietario configurado.
- Auditoría básica de eventos sensibles.

> Nota: SHA-256 cumple el requerimiento solicitado. Para endurecimiento futuro puede agregarse salt/pepper por usuario, rotación de sesión y validación de fuerza de contraseña.

## 4. Funcionalidades incluidas

### Registro y acceso

- Registro como Persona Natural o Persona Jurídica.
- Login seguro contra Google Sheets.
- Recuperación de contraseña por correo con token temporal.
- Cierre de sesión y control de sesiones.

### Dashboard

- Saldo actual.
- Ingresos y gastos del mes.
- Facturas internas y cuentas de cobro generadas.
- Clientes registrados.
- Cuentas por cobrar y por pagar.
- Gráfico dinámico de flujo mensual en canvas.

### Clientes

- Crear, listar, buscar, editar vía servicio y eliminar lógicamente.

### Transacciones

- Ingresos, gastos, anticipos, préstamos, compras y ventas.
- Impacto automático en dashboard, flujo de caja, balance simplificado y estado de resultados.

### Documentos comerciales

- Cuentas de cobro con marca de agua: `DOCUMENTO NO EQUIVALENTE A FACTURA ELECTRÓNICA`.
- Facturas internas con advertencia: `No corresponde a documento fiscal autorizado por la DIAN.`
- Cotizaciones y conversión a cuenta de cobro.
- PDFs generados en Google Drive.
- URLs para descargar, imprimir o adjuntar por correo.

### Mensajería

- GmailApp para cotizaciones, facturas, cuentas de cobro y recordatorios.
- Estructura de integración WhatsApp compatible con UltraMsg, Evolution API y WhatsApp Business API.

### Reportes

- Estado de resultados.
- Flujo de caja.
- Balance simplificado.
- Ingresos por cliente.
- Gastos por categoría.
- Exportación PDF y hoja Excel/Google Sheets.

### Documentos

- Carga de soportes codificados en base64 a Google Drive.
- Relación opcional con cliente.

### Administrador

- Listado de usuarios.
- Activación/desactivación.
- Restablecimiento de contraseña.
- Estadísticas generales y conteo de registros.

### Automatizaciones

- Recordatorios de cuentas por cobrar.
- Backup diario.
- Backup semanal.
- Estadísticas diarias de uso.

## 5. Instrucciones de despliegue

1. Cree un Google Spreadsheet maestro.
2. Abra **Extensiones > Apps Script**.
3. Copie todos los archivos `.gs`, `.html` y `appsscript.json` al proyecto Apps Script.
4. Si el proyecto no está vinculado al Spreadsheet, pegue el ID del Spreadsheet en `PG_CONFIG.MASTER_SPREADSHEET_ID` dentro de `Config.gs`.
5. Ejecute manualmente `pgSetup()` desde el editor Apps Script y autorice permisos.
6. Ejecute `installAutomationTriggers()` si desea activar recordatorios y respaldos.
7. Vaya a **Implementar > Nueva implementación > Aplicación web**.
8. Configure:
   - Ejecutar como: usuario propietario/desplegador.
   - Quién tiene acceso: según su política (`Cualquiera`, `Cualquiera con cuenta Google` o dominio Workspace).
9. Publique y comparta la URL de la Web App.

## 6. Arquitectura escalable

La solución está organizada por servicios para permitir crecimiento sin reescribir el núcleo:

- **DIAN futura**: crear `DianService.gs` para autorización, CUFE/CUDE, numeración fiscal, firma y envío. Las facturas internas actuales están separadas por `TipoRegistro` y advertencias legales, por lo que no se confunden con facturación electrónica.
- **Pasarelas de pago**: crear `PaymentService.gs` con webhooks simulados o integraciones vía `UrlFetchApp`. Los documentos ya tienen `Saldo`, `Estado` y `MetadataJson` para conciliación.
- **CRM**: crear tipos `LEAD`, `OPORTUNIDAD`, `ACTIVIDAD` en la hoja por usuario o migrar gradualmente a hojas tipificadas por módulo si el volumen lo requiere.
- **Auditoría avanzada**: ampliar `Auditoria` con user agent, IP proxy, cambios antes/después y retención.
- **Seguridad avanzada**: incorporar salts por usuario, política de contraseña, bloqueo por intentos, reCAPTCHA externo compatible y caducidad rotativa.

## 7. Consideraciones legales

- El módulo de cuentas de cobro no genera facturación electrónica DIAN.
- Las facturas internas incluyen la advertencia legal de que no corresponden a documento fiscal autorizado por la DIAN.
- Para operar con obligaciones fiscales reales se debe desarrollar e integrar un módulo DIAN certificado y parametrizado según normatividad vigente.
