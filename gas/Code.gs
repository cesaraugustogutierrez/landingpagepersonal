/**
 * Backend API - Landing Page Personal César Gutiérrez (cesargutierrez.app)
 * Captura de leads y solicitudes de proyecto desde el formulario web hacia Google Sheets.
 */

const SHEET_NAME = 'Contactos';
const ALLOWED_CLIENT_TYPES = ['Emprendedor', 'PyME', 'Gran Industria', 'Estudiante'];
const HEADERS = [
  'Fecha',
  'ID',
  'Nombre',
  'Tipo de Cliente',
  'Contacto',
  'Mensaje',
  'Origen',
  'Estado'
];

/**
 * Responde a peticiones GET:
 * - ?action=health -> JSON con estado del servicio
 * - Por defecto -> Página HTML liviana confirmando estado de la API
 */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action).trim() : '';

  if (action === 'health') {
    return jsonResponse_({
      ok: true,
      service: 'cesargutierrez.app-api',
      timestamp: new Date().toISOString()
    });
  }

  const html = [
    '<!DOCTYPE html>',
    '<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>API — César Gutiérrez</title>',
    '<style>body{font-family:Inter,system-ui,-apple-system,sans-serif;background:#0F172A;color:#F8FAFC;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;}',
    '.card{max-width:460px;background:#1E293B;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:32px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35);}',
    '.badge{display:inline-block;background:rgba(37,99,235,.2);color:#60A5FA;font-size:12px;font-weight:600;padding:4px 12px;border-radius:999px;margin-bottom:16px;}',
    'h1{font-size:20px;margin:0 0 8px;}p{color:#CBD5E1;font-size:14px;line-height:1.6;margin:0 0 20px;}',
    'a{display:inline-block;background:#2563EB;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 20px;border-radius:10px;}</style></head>',
    '<body><div class="card"><span class="badge">API Activa</span>',
    '<h1>César Gutiérrez — Contacto</h1>',
    '<p>El servicio de captura de mensajes para <strong>cesargutierrez.app</strong> está operativo.</p>',
    '<a href="https://cesargutierrez.app">Ir a cesargutierrez.app</a></div></body></html>'
  ].join('');

  return HtmlService.createHtmlOutput(html)
    .setTitle('API — César Gutiérrez')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Recibe mensajes del formulario de contacto (POST text/plain JSON para evitar preflight CORS).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonResponse_({ ok: false, error: 'El servidor está ocupado. Intenta de nuevo en unos segundos.' });
  }

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch (parseErr) {
      return jsonResponse_({ ok: false, error: 'Formato de solicitud inválido.' });
    }

    // Honeypot anti-spam
    if (payload.website && String(payload.website).trim() !== '') {
      return jsonResponse_({ ok: true, id: 'LEAD-OK', message: 'Mensaje recibido correctamente.' });
    }

    const nombre = sanitizeText_(payload.nombre, 120);
    const tipoCliente = sanitizeText_(payload.tipo_cliente, 60);
    const contacto = sanitizeText_(payload.contacto, 140);
    const mensaje = sanitizeText_(payload.mensaje, 2000);
    const origen = sanitizeText_(payload.origen || 'cesargutierrez.app', 120);

    if (!nombre || nombre.length < 2) {
      return jsonResponse_({ ok: false, error: 'Por favor ingresa tu nombre completo.' });
    }
    if (ALLOWED_CLIENT_TYPES.indexOf(tipoCliente) === -1) {
      return jsonResponse_({ ok: false, error: 'Por favor selecciona un tipo de cliente válido.' });
    }
    if (!mensaje || mensaje.length < 5) {
      return jsonResponse_({ ok: false, error: 'Cuéntanos brevemente sobre tu proyecto o necesidad.' });
    }

    const sheet = getOrCreateContactSheet_();
    const leadId = 'LEAD-' + String(Date.now()).slice(-6);
    const fecha = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm:ss');

    sheet.appendRow([
      fecha,
      leadId,
      nombre,
      tipoCliente,
      contacto || 'No especificado',
      mensaje,
      origen,
      'Nuevo'
    ]);

    notifyOwner_(leadId, fecha, nombre, tipoCliente, contacto, mensaje, origen);

    return jsonResponse_({
      ok: true,
      id: leadId,
      message: 'Mensaje recibido correctamente.'
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'No se pudo registrar el mensaje: ' + (err && err.message ? err.message : String(err))
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Función auxiliar para inicializar la hoja y autorizar permisos desde el editor de Apps Script.
 */
function setupSheet() {
  const sheet = getOrCreateContactSheet_();
  const ss = sheet.getParent();
  Logger.log('Hoja lista: ' + ss.getUrl());
  return ss.getUrl();
}

/**
 * Obtiene la hoja 'Contactos' desde el spreadsheet vinculado, o crea/recupera uno vía ScriptProperties.
 */
function getOrCreateContactSheet_() {
  let ss = null;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {
    ss = null;
  }

  const props = PropertiesService.getScriptProperties();
  if (!ss) {
    const savedId = props.getProperty('SPREADSHEET_ID');
    if (savedId) {
      try {
        ss = SpreadsheetApp.openById(savedId);
      } catch (e) {
        ss = null;
      }
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create('Leads - cesargutierrez.app');
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setBackground('#0F172A')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, HEADERS.length, 160);
    sheet.setColumnWidth(6, 360);
  }

  return sheet;
}

/**
 * Envía notificación por correo si está configurada/autorizada (no interrumpe el registro si falla).
 */
function notifyOwner_(leadId, fecha, nombre, tipoCliente, contacto, mensaje, origen) {
  try {
    const props = PropertiesService.getScriptProperties();
    const notifyEmail = props.getProperty('NOTIFY_EMAIL') || 'neocasar@gmail.com';
    if (!notifyEmail) return;

    const subject = '[cesargutierrez.app] Nuevo contacto (' + tipoCliente + ') - ' + nombre;
    const body = [
      'Nuevo mensaje recibido desde cesargutierrez.app',
      '',
      'ID: ' + leadId,
      'Fecha: ' + fecha,
      'Nombre: ' + nombre,
      'Tipo de cliente: ' + tipoCliente,
      'Contacto: ' + (contacto || 'No especificado'),
      'Origen: ' + origen,
      '',
      'Mensaje:',
      mensaje
    ].join('\n');

    MailApp.sendEmail(notifyEmail, subject, body);
  } catch (err) {
    // No fallar el guardado del lead si MailApp no tiene permisos aún.
  }
}

function sanitizeText_(value, maxLength) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
