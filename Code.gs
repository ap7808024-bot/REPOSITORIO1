function doGet() {
  pgSetup();
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle(PG_CONFIG.APP_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function apiBootstrap() {
  try {
    return pgSuccess({ appName: PG_CONFIG.APP_NAME, ownerEmail: PG_CONFIG.OWNER_EMAIL }, 'Aplicación lista');
  } catch (error) {
    return pgFailure(error);
  }
}
