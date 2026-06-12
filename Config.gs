/**
 * PG Gestión Empresarial - configuración global.
 * Ajuste MASTER_SPREADSHEET_ID después de crear o vincular el Spreadsheet maestro.
 */
const PG_CONFIG = Object.freeze({
  APP_NAME: 'PG Gestión Empresarial',
  MASTER_SPREADSHEET_ID: '',
  DRIVE_ROOT_FOLDER_NAME: 'PG Gestion Empresarial Documentos',
  DEFAULT_TIMEZONE: 'America/Bogota',
  SESSION_TTL_SECONDS: 60 * 60 * 8,
  DOCUMENT_WATERMARK: 'DOCUMENTO NO EQUIVALENTE A FACTURA ELECTRÓNICA',
  INTERNAL_INVOICE_WARNING: 'No corresponde a documento fiscal autorizado por la DIAN.',
  OWNER_EMAIL: Session.getEffectiveUser().getEmail(),
  SHEETS: Object.freeze({
    USERS: 'Usuarios',
    SESSIONS: 'Sesiones',
    AUDIT: 'Auditoria',
    SEQUENCES: 'Consecutivos',
    SYSTEM_STATS: 'EstadisticasSistema'
  }),
  USER_PREFIX: 'Cliente_',
  ROLES: Object.freeze({
    OWNER: 'OWNER',
    USER: 'USER'
  }),
  STATES: Object.freeze({
    ACTIVE: 'ACTIVO',
    INACTIVE: 'INACTIVO'
  }),
  WHATSAPP_PROVIDERS: Object.freeze({
    ULTRAMSG: 'ULTRAMSG',
    EVOLUTION: 'EVOLUTION',
    META: 'WHATSAPP_BUSINESS_API'
  })
});

const PG_HEADERS = Object.freeze({
  USERS: ['ID', 'FechaRegistro', 'TipoUsuario', 'Nombre', 'Documento', 'Correo', 'Telefono', 'Ciudad', 'Usuario', 'PasswordHash', 'Estado', 'SheetName', 'Rol', 'ResetTokenHash', 'ResetTokenExpira', 'Direccion'],
  SESSIONS: ['TokenHash', 'UserId', 'Usuario', 'Correo', 'Rol', 'Creada', 'Expira', 'Activa', 'UltimaActividad'],
  AUDIT: ['Fecha', 'UserId', 'Accion', 'Entidad', 'Detalle', 'IP'],
  SEQUENCES: ['Scope', 'Tipo', 'UltimoNumero'],
  USER_DATA: ['TipoRegistro', 'ID', 'FechaCreacion', 'Fecha', 'Estado', 'Nombre', 'Documento', 'Telefono', 'Correo', 'Direccion', 'Ciudad', 'Concepto', 'Categoria', 'Valor', 'ClienteId', 'MetodoPago', 'Observaciones', 'DocumentoUrl', 'Vencimiento', 'Saldo', 'MetadataJson'],
  SYSTEM_STATS: ['Fecha', 'UsuariosActivos', 'UsuariosInactivos', 'Transacciones', 'Documentos', 'UsoDriveEstimadoMB']
});
