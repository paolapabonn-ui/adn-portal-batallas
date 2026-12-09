/**
 * ADN Agencia · API del portal de batallas (Google Apps Script)
 *
 * Hoja "Batallas"      → columnas: id | fecha | hora | creador1 | creador2 | estado | link | ganador
 * Hoja "Inscripciones" → columnas: fecha_registro | batalla_id | usuario | whatsapp | acepto_normativas
 *
 * estado: abierta | por_confirmar | confirmada | en_vivo | terminada | cancelada
 * Una batalla "abierta" con creador2 vacío aparece con cupo en el portal.
 *
 * El portal SOLO lee la hoja Batallas. Los WhatsApp quedan privados en Inscripciones.
 */

var ZONA = 'America/Caracas';
var COLS = ['id', 'fecha', 'hora', 'creador1', 'creador2', 'estado', 'link', 'ganador'];

function setup() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(ZONA);
  var b = ss.getSheetByName('Batallas') || ss.insertSheet('Batallas');
  if (b.getLastRow() === 0) {
    b.getRange('B:C').setNumberFormat('@'); // fecha y hora como texto (antes de escribir)
    b.appendRow(COLS);
    b.appendRow(['B1', '2026-12-10', '19:30', '@dani.beats', '', 'abierta', '', '']);
    b.setFrozenRows(1);
  }
  var hoja1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (hoja1 && ss.getSheets().length > 1 && hoja1.getLastRow() === 0) ss.deleteSheet(hoja1);
  var i = ss.getSheetByName('Inscripciones') || ss.insertSheet('Inscripciones');
  if (i.getLastRow() === 0) {
    i.appendRow(['fecha_registro', 'batalla_id', 'usuario', 'whatsapp', 'acepto_normativas']);
    i.setFrozenRows(1);
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function cell_(v, kind) {
  if (v instanceof Date) return Utilities.formatDate(v, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), kind === 'hora' ? 'HH:mm' : 'yyyy-MM-dd');
  return String(v == null ? '' : v).trim();
}

function rows_() {
  var sh = SpreadsheetApp.getActive().getSheetByName('Batallas');
  var data = sh.getDataRange().getValues();
  var head = data.shift().map(function (h) { return String(h).trim().toLowerCase(); });
  return data.map(function (r, n) {
    var o = { _row: n + 2 };
    COLS.forEach(function (c) { var k = head.indexOf(c); o[c] = k < 0 ? '' : cell_(r[k], c); });
    return o;
  }).filter(function (o) { return o.id && o.fecha; });
}

function doGet(e) {
  var list = rows_().map(function (o) {
    return { id: o.id, fecha: o.fecha, hora: o.hora, creador1: o.creador1, creador2: o.creador2, estado: o.estado, link: o.link, ganador: o.ganador };
  });
  return json_({ ok: true, batallas: list });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var p = JSON.parse(e.postData.contents || '{}');
    if (p.action !== 'inscribir') return json_({ ok: false, error: 'Acción no válida.' });
    var usuario = String(p.usuario || '').trim();
    var wa = String(p.whatsapp || '').trim();
    if (!/^@[A-Za-z0-9._]{2,30}$/.test(usuario)) return json_({ ok: false, error: 'Usuario de TikTok no válido.' });
    if (wa.replace(/\D/g, '').length < 8) return json_({ ok: false, error: 'WhatsApp no válido.' });

    var b = rows_().filter(function (o) { return o.id === String(p.id); })[0];
    if (!b) return json_({ ok: false, error: 'Esa batalla ya no existe.' });
    if (b.estado.toLowerCase() !== 'abierta' || b.creador2) return json_({ ok: false, error: 'Esta batalla ya no tiene cupo. Elige otra.' });
    if (b.creador1.toLowerCase() === usuario.toLowerCase()) return json_({ ok: false, error: 'No puedes batallar contra ti mismo.' });

    var sh = SpreadsheetApp.getActive().getSheetByName('Batallas');
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
    sh.getRange(b._row, head.indexOf('creador2') + 1).setValue(usuario);
    sh.getRange(b._row, head.indexOf('estado') + 1).setValue('por_confirmar');

    // El apóstrofo guarda el número como texto (evita que Sheets lo convierta)
    SpreadsheetApp.getActive().getSheetByName('Inscripciones')
      .appendRow([new Date(), b.id, usuario, "'" + wa, 'sí']);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'Error del servidor. Intenta de nuevo.' });
  } finally {
    lock.releaseLock();
  }
}
