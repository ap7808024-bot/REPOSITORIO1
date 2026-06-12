function sendEmailMessage(token, payload) {
  try {
    const { user } = pgRequireSession(token);
    pgRequireFields(payload, ['to', 'subject', 'body']);
    const options = {};
    if (payload.fileId) options.attachments = [DriveApp.getFileById(payload.fileId).getBlob()];
    GmailApp.sendEmail(payload.to, payload.subject, payload.body, options);
    pgAudit(user.ID, 'SEND_EMAIL', 'Mensajeria', { to: payload.to, subject: payload.subject });
    return pgSuccess(null, 'Correo enviado desde la cuenta propietaria de la aplicación');
  } catch (error) {
    return pgFailure(error);
  }
}

function sendWhatsAppMessage(token, payload) {
  try {
    const { user } = pgRequireSession(token);
    pgRequireFields(payload, ['provider', 'endpoint', 'apiKey', 'phone', 'message']);
    const request = pgBuildWhatsAppRequest(payload);
    const response = UrlFetchApp.fetch(request.url, request.options);
    pgAudit(user.ID, 'SEND_WHATSAPP', 'Mensajeria', { provider: payload.provider, phone: payload.phone, code: response.getResponseCode() });
    return pgSuccess({ code: response.getResponseCode(), body: response.getContentText() }, 'Mensaje WhatsApp enviado');
  } catch (error) {
    return pgFailure(error);
  }
}

function pgBuildWhatsAppRequest(payload) {
  const provider = payload.provider;
  if (provider === PG_CONFIG.WHATSAPP_PROVIDERS.ULTRAMSG) {
    return {
      url: payload.endpoint,
      options: {
        method: 'post',
        payload: { token: payload.apiKey, to: payload.phone, body: payload.message, document: payload.pdfUrl || '' },
        muteHttpExceptions: true
      }
    };
  }
  if (provider === PG_CONFIG.WHATSAPP_PROVIDERS.EVOLUTION) {
    return {
      url: payload.endpoint,
      options: {
        method: 'post',
        contentType: 'application/json',
        headers: { apikey: payload.apiKey },
        payload: JSON.stringify({ number: payload.phone, textMessage: { text: payload.message }, mediaUrl: payload.pdfUrl || undefined }),
        muteHttpExceptions: true
      }
    };
  }
  return {
    url: payload.endpoint,
    options: {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: `Bearer ${payload.apiKey}` },
      payload: JSON.stringify({ messaging_product: 'whatsapp', to: payload.phone, type: 'text', text: { body: payload.message } }),
      muteHttpExceptions: true
    }
  };
}
