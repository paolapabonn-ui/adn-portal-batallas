/**
 * ADN Agencia · API del portal de batallas (Google Apps Script)
 *
 * Hoja "Batallas"      → id | fecha | hora | nivel | creador1 | creador2 | estado | link | ganador | potenciadores
 * Hoja "Creadores"     → usuario | nombre | nivel        (lista de creadores de ADN y su nivel)
 * Hoja "Niveles"       → nivel | nombre                 (nombres que se muestran en el portal)
 * Hoja "Inscripciones" → fecha_registro | tipo | batalla_id | fecha_batalla | hora_batalla | usuario | nivel | link_tiktok | potenciadores | whatsapp | acepto_normativas
 *
 * estado: solicitada | abierta | por_confirmar | confirmada | en_vivo | terminada | cancelada
 *  - "solicitada": un creador la propuso desde el portal. No se muestra hasta que
 *    ADN la cambia a "abierta" (con cupo) o "confirmada".
 * Una batalla "abierta" con creador2 vacío aparece con cupo en el portal.
 *
 * Reglas de nivel:
 *  - El creador elige su nivel en el formulario. Si está en la hoja "Creadores",
 *    el nivel que elija debe coincidir con el de la hoja.
 *  - Con VERIFICAR_CREADORES = true, solo se inscriben los que están en "Creadores".
 *  - El nivel del creador debe estar a una distancia máxima de TOLERANCIA_NIVEL
 *    del nivel de la batalla (0 = exactamente el mismo nivel).
 *
 * El portal SOLO lee Batallas y Niveles. Los WhatsApp quedan privados en Inscripciones.
 *
 * Seguridad:
 *  - El portal solo recibe las columnas de COLS_PUBLICAS (nunca WhatsApp ni otras columnas nuevas).
 *  - Las batallas "solicitada" no salen del servidor.
 *  - Límites de envíos (por usuario y en total) para frenar bots y spam.
 *  - Campo trampa y tiempo mínimo en el formulario contra robots.
 *  - Los textos se guardan como texto (no como fórmulas).
 *  - La lectura se guarda en caché unos segundos para aguantar muchas visitas.
 */

var ZONA = 'America/El_Salvador';
var TOLERANCIA_NIVEL = 0;          // 0 = mismo nivel; 1 = se permite un nivel arriba o abajo
var VERIFICAR_CREADORES = false;   // true = solo creadores de la hoja "Creadores" pueden inscribirse
// Columnas que el portal puede ver. Si agregas una columna privada a "Batallas", NO la pongas aquí.
var COLS_PUBLICAS = ['id', 'fecha', 'hora', 'nivel', 'creador1', 'creador2', 'nombre1', 'nombre2', 'estado', 'link', 'ganador', 'potenciadores', 'foto1', 'foto2', 'destacada'];
var LIMITE_ENVIOS_MINUTO = 20;     // envíos del formulario por minuto, sumando a todos
var LIMITE_PROPUESTAS_DIA = 3;     // propuestas de fecha por usuario cada 24 h
var ESPERA_USUARIO_SEG = 60;       // segundos entre dos envíos del mismo usuario
var LIMITE_CONSULTAS_MINUTO = 120; // consultas de nivel por minuto, sumando a todos
var COLS = ['id', 'fecha', 'hora', 'nivel', 'creador1', 'creador2', 'estado', 'link', 'ganador', 'potenciadores', 'foto1', 'foto2', 'destacada'];

// ---------- configuración inicial ----------
function setup() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(ZONA);
  hoja_('Batallas', COLS, 'B:C');
  hoja_('Creadores', ['usuario', 'nombre', 'nivel']);
  var n = hoja_('Niveles', ['nivel', 'nombre']);
  if (n.getLastRow() === 1) {
    n.getRange(2, 1, 6, 2).setValues([[1, 'Nivel 1'], [2, 'Nivel 2'], [3, 'Nivel 3'], [4, 'Nivel 4'], [5, 'Nivel 5'], [6, 'Nivel 6']]);
  }
  hoja_('Inscripciones', ['fecha_registro', 'tipo', 'batalla_id', 'fecha_batalla', 'hora_batalla', 'usuario', 'nivel', 'link_tiktok', 'potenciadores', 'whatsapp', 'acepto_normativas']);
  var h1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (h1 && ss.getSheets().length > 1 && h1.getLastRow() === 0) ss.deleteSheet(h1);
}

function hoja_(nombre, cols, textoCols) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
  if (textoCols) sh.getRange(textoCols).setNumberFormat('@');
  var head = sh.getLastRow() ? sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0] : [];
  if (!head.join('')) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else {
    // agrega columnas que falten al final (no borra nada)
    var low = head.map(function (h) { return String(h).trim().toLowerCase(); });
    cols.forEach(function (c) { if (low.indexOf(c) < 0) { sh.getRange(1, sh.getLastColumn() + 1).setValue(c).setFontWeight('bold'); low.push(c); } });
  }
  return sh;
}

// ---------- datos de ejemplo ----------
// Borra las batallas y creadores actuales y carga ejemplos a partir de hoy.
function cargarEjemplos() {
  setup();
  var ss = SpreadsheetApp.getActive();
  var hoy = new Date();
  function dia(n) { var d = new Date(hoy.getTime() + n * 86400000); return Utilities.formatDate(d, ZONA, 'yyyy-MM-dd'); }

  var creadores = [
    ['@luna.live', 'Luna', 1], ['@sol.vibes', 'Sol', 1], ['@nico.beats', 'Nico', 1],
    ['@ana.star', 'Ana', 2], ['@leo.on', 'Leo', 2], ['@kim.rx', 'Kim', 2],
    ['@valen.vibes', 'Valentina', 3], ['@dani.beats', 'Daniel', 3], ['@sofi.rt', 'Sofía', 3],
    ['@mateo.rx', 'Mateo', 4], ['@kari.star', 'Karina', 4], ['@lucas.on', 'Lucas', 4],
    ['@anyi.live', 'Anyi', 5], ['@rey.dj', 'Rey', 5],
    ['@mia.queen', 'Mía', 6], ['@thiago.top', 'Thiago', 6]
  ];
  var c = ss.getSheetByName('Creadores');
  if (c.getLastRow() > 1) c.getRange(2, 1, c.getLastRow() - 1, c.getLastColumn()).clearContent();
  c.getRange(2, 1, creadores.length, 3).setValues(creadores);

  var b = ss.getSheetByName('Batallas');
  var head = b.getRange(1, 1, 1, b.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  if (b.getLastRow() > 1) b.getRange(2, 1, b.getLastRow() - 1, b.getLastColumn()).clearContent();
  var filas = [
    ['B1', dia(-2), '19:00', 3, '@valen.vibes', '@sofi.rt', 'terminada', '', '@valen.vibes'],
    ['B2', dia(-1), '20:30', 5, '@anyi.live', '@rey.dj', 'terminada', '', '@rey.dj'],
    ['B3', dia(0), '20:00', 4, '@mateo.rx', '@kari.star', 'confirmada', '', ''],
    ['B4', dia(0), '21:30', 1, '@luna.live', '', 'abierta', '', ''],
    ['B5', dia(1), '19:30', 3, '@dani.beats', '', 'abierta', '', ''],
    ['B6', dia(1), '21:00', 6, '@mia.queen', '@thiago.top', 'confirmada', '', ''],
    ['B7', dia(2), '20:00', 2, '@ana.star', '', 'abierta', '', ''],
    ['B8', dia(2), '21:30', 4, '@lucas.on', '', 'abierta', '', ''],
    ['B9', dia(3), '19:00', 2, '@leo.on', '@kim.rx', 'por_confirmar', '', ''],
    ['B10', dia(3), '20:30', 5, '@rey.dj', '', 'abierta', '', ''],
    ['B11', dia(4), '18:00', 1, '@sol.vibes', '', 'abierta', '', ''],
    ['B12', dia(5), '20:00', 6, '@thiago.top', '', 'abierta', '', '']
  ];
  var datos = filas.map(function (f) {
    var row = head.map(function () { return ''; });
    COLS.forEach(function (col, k) { var i = head.indexOf(col); if (i > -1) row[i] = f[k] === undefined ? '' : f[k]; });
    return row;
  });
  b.getRange(2, 1, datos.length, head.length).setValues(datos);
}

// ---------- utilidades ----------
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function cell_(v, kind) {
  if (v instanceof Date) return Utilities.formatDate(v, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), kind === 'hora' ? 'HH:mm' : 'yyyy-MM-dd');
  return String(v == null ? '' : v).trim();
}
function tabla_(nombre) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nombre);
  if (!sh || sh.getLastRow() < 2) return [];
  var data = sh.getDataRange().getValues();
  var head = data.shift().map(function (h) { return String(h).trim().toLowerCase(); });
  return data.map(function (r, n) {
    var o = { _row: n + 2 };
    head.forEach(function (h, k) { if (h) o[h] = cell_(r[k], h); });
    return o;
  });
}
function batallas_() { return tabla_('Batallas').filter(function (o) { return o.id && o.fecha; }); }
function niveles_() {
  return tabla_('Niveles').filter(function (o) { return o.nivel; })
    .map(function (o) { return { nivel: Number(o.nivel), nombre: o.nombre || ('Nivel ' + o.nivel) }; });
}
function arroba_(u) { u = String(u || '').trim().toLowerCase(); return u && u[0] !== '@' ? '@' + u : u; }
function creador_(usuario) {
  var u = arroba_(usuario);
  return tabla_('Creadores').filter(function (o) { return arroba_(o.usuario) === u; })[0];
}

// Guarda una fila en "Inscripciones" según los encabezados que tenga la hoja.
function inscripcion_(v) {
  var ins = SpreadsheetApp.getActive().getSheetByName('Inscripciones');
  var ih = ins.getRange(1, 1, 1, ins.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  v.fecha_registro = new Date();
  v.whatsapp = "'" + texto_(v.whatsapp, 25).replace(/^'/, '');   // el apóstrofo guarda el número como texto
  v.link_tiktok = texto_(v.link_tiktok, 200);
  v.acepto_normativas = 'sí';
  ins.appendRow(ih.map(function (h) { return v.hasOwnProperty(h) ? v[h] : ''; }));
}

// ---------- API ----------
// ---------- protección ----------
// Cuenta eventos en la caché; devuelve false si se pasó del límite en la ventana de tiempo.
function cupo_(clave, max, segundos) {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get(clave) || 0);
  if (n >= max) return false;
  cache.put(clave, String(n + 1), segundos);
  return true;
}
// Texto limpio y corto; si empieza como fórmula se guarda como texto.
function texto_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max || 100);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function minuto_() { return Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHHmm'); }

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'creador') {
    if (!cupo_('q:' + minuto_(), LIMITE_CONSULTAS_MINUTO, 70)) return json_({ ok: false, error: 'Demasiadas consultas. Intenta en un minuto.' });
    var u = arroba_(p.usuario);
    if (!/^@[a-z0-9._]{2,30}$/.test(u)) return json_({ ok: false });
    var c = creador_(u);
    return json_(c ? { ok: true, nivel: Number(c.nivel) } : { ok: false });
  }
  var cache = CacheService.getScriptCache(), hit = cache.get('publico');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  var body = JSON.stringify(publico_());
  if (body.length < 90000) cache.put('publico', body, 20);
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
// Solo columnas públicas y sin batallas "solicitada".
function publico_() {
  var list = batallas_().filter(function (o) { return String(o.estado).toLowerCase() !== 'solicitada'; }).map(function (o) {
    var r = {}; COLS_PUBLICAS.forEach(function (k) { if (o.hasOwnProperty(k)) r[k] = o[k]; }); return r;
  });
  return { ok: true, batallas: list, niveles: niveles_(), tolerancia: TOLERANCIA_NIVEL };
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > 2000) return json_({ ok: false, error: 'Solicitud no válida.' });
    var p = JSON.parse(raw || '{}');
    if (p.action !== 'inscribir') return json_({ ok: false, error: 'Acción no válida.' });
    // trampa para robots: el campo "web" va oculto y siempre vacío; y nadie llena el formulario en menos de 3 s
    if (p.web || (p.t !== undefined && Number(p.t) < 3000)) return json_({ ok: true });
    if (!cupo_('p:' + minuto_(), LIMITE_ENVIOS_MINUTO, 70)) return json_({ ok: false, error: 'Hay muchas inscripciones en este momento. Intenta en un minuto.' });
    lock.waitLock(10000);
    var usuario = arroba_(p.usuario);
    var wa = String(p.whatsapp || '').trim();
    if (!/^@[a-z0-9._]{2,30}$/.test(usuario)) return json_({ ok: false, error: 'Usuario de TikTok no válido.' });
    if (!/^\+?[0-9 ()\-]{8,22}$/.test(wa) || wa.replace(/\D/g, '').length < 8 || wa.replace(/\D/g, '').length > 15) return json_({ ok: false, error: 'WhatsApp no válido.' });
    var link = String(p.link || '').trim();
    if (link.length > 200 || !/^https:\/\/([a-z0-9-]+\.)*tiktok\.com\/[^\s"'<>]*$/i.test(link)) return json_({ ok: false, error: 'Pega el link de tu perfil de TikTok (por ejemplo https://www.tiktok.com/@tuusuario).' });
    var nivelElegido = parseInt(p.nivel, 10);
    if (!nivelElegido || !niveles_().some(function (n) { return n.nivel === nivelElegido; })) return json_({ ok: false, error: 'Elige tu nivel.' });
    var pot = String(p.potenciadores || '').toLowerCase();
    if (pot !== 'con' && pot !== 'sin') return json_({ ok: false, error: 'Indica si es con o sin potenciadores.' });

    var c = creador_(usuario);
    var nom = {}; niveles_().forEach(function (n) { nom[n.nivel] = n.nombre; });
    if (VERIFICAR_CREADORES && !c) return json_({ ok: false, error: 'Tu usuario no está en la lista de creadores de ADN. Escríbele a tu agente para que te agregue.' });
    if (c && Number(c.nivel) && Number(c.nivel) !== nivelElegido) return json_({ ok: false, error: 'Según ADN tu nivel es ' + (nom[Number(c.nivel)] || 'Nivel ' + c.nivel) + '. Elige ese nivel.' });
    var potTxt = pot === 'con' ? 'Con potenciadores' : 'Sin potenciadores';

    if (p.modo === 'nueva') {
      var fecha = String(p.fecha || ''), hora = String(p.hora || '');
      var hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
      var tope = Utilities.formatDate(new Date(Date.now() + 61 * 864e5), ZONA, 'yyyy-MM-dd');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < hoy || fecha > tope) return json_({ ok: false, error: 'Elige una fecha entre hoy y los próximos 60 días.' });
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return json_({ ok: false, error: 'Elige la hora de la batalla.' });
      var choque = batallas_().filter(function (o) {
        var st = String(o.estado).toLowerCase();
        return o.fecha === fecha && o.hora === hora && st !== 'cancelada' && st !== 'terminada' &&
          (arroba_(o.creador1) === usuario || arroba_(o.creador2) === usuario);
      })[0];
      if (choque) return json_({ ok: false, error: 'Ya tienes una batalla en esa fecha y hora.' });
      if (!cupo_('u:' + usuario, 1, ESPERA_USUARIO_SEG)) return json_({ ok: false, error: 'Ya enviaste una solicitud hace poco. Espera un minuto.' });
      if (!cupo_('d:' + usuario, LIMITE_PROPUESTAS_DIA, 86400)) return json_({ ok: false, error: 'Ya enviaste varias propuestas hoy. Espera a que ADN las revise.' });
      var nid = 'S' + Utilities.formatDate(new Date(), ZONA, 'MMddHHmmss');
      var bs = SpreadsheetApp.getActive().getSheetByName('Batallas');
      var bh = bs.getRange(1, 1, 1, bs.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
      var nv = { id: nid, fecha: fecha, hora: hora, nivel: nivelElegido, creador1: usuario, creador2: '', estado: 'solicitada', potenciadores: potTxt };
      bs.appendRow(bh.map(function (h) { return nv.hasOwnProperty(h) ? nv[h] : ''; }));
      inscripcion_({ tipo: 'propuesta', batalla_id: nid, fecha_batalla: fecha, hora_batalla: hora, usuario: usuario, nivel: nivelElegido, link_tiktok: link, potenciadores: potTxt, whatsapp: wa });
      CacheService.getScriptCache().remove('publico');
      return json_({ ok: true, id: nid });
    }

    var b = batallas_().filter(function (o) { return o.id === String(p.id).slice(0, 30); })[0];
    if (!b) return json_({ ok: false, error: 'Esa batalla ya no existe.' });
    if (b.estado.toLowerCase() !== 'abierta' || b.creador2) return json_({ ok: false, error: 'Esta batalla ya no tiene cupo. Elige otra.' });
    if (arroba_(b.creador1) === usuario) return json_({ ok: false, error: 'No puedes batallar contra ti mismo.' });

    var nivelC = c && Number(c.nivel) ? Number(c.nivel) : nivelElegido, nivelB = Number(b.nivel);
    if (nivelB && Math.abs(nivelC - nivelB) > TOLERANCIA_NIVEL) {
      return json_({ ok: false, error: 'Esta batalla es para ' + (nom[nivelB] || 'Nivel ' + nivelB) + ' y tú estás en ' + (nom[nivelC] || 'Nivel ' + nivelC) + '. Elige una batalla de tu nivel.' });
    }

    if (!cupo_('u:' + usuario, 1, ESPERA_USUARIO_SEG)) return json_({ ok: false, error: 'Ya enviaste una solicitud hace poco. Espera un minuto.' });
    var sh = SpreadsheetApp.getActive().getSheetByName('Batallas');
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
    sh.getRange(b._row, head.indexOf('creador2') + 1).setValue(usuario);
    sh.getRange(b._row, head.indexOf('estado') + 1).setValue('por_confirmar');

    inscripcion_({ tipo: 'unirse', batalla_id: b.id, fecha_batalla: b.fecha, hora_batalla: b.hora, usuario: usuario, nivel: nivelC, link_tiktok: link, potenciadores: potTxt, whatsapp: wa });
    CacheService.getScriptCache().remove('publico');
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'Error del servidor. Intenta de nuevo.' });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Cuando editas la hoja a mano, el portal muestra el cambio al instante (borra la caché).
function onEdit(e) {
  try { CacheService.getScriptCache().remove('publico'); } catch (x) {}
}
