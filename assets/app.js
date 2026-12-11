(function () {
  "use strict";
  var CFG = window.ADN_CONFIG || {};
  var API = (CFG.API_URL || "").trim();
  var OFFSET = CFG.UTC_OFFSET || "-04:00";
  var DEMO = !API;
  var DIAS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
  var DIAS_CORTO = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
  var MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

  // ---------- utilidades ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function initials(u) {
    var s = String(u || "").replace(/^@/, "").split(/[._\-\s]+/).filter(Boolean);
    if (!s.length) return "?";
    return ((s[0][0] || "") + (s[1] ? s[1][0] : (s[0][1] || ""))).toUpperCase();
  }
  // Fecha "local" de la agencia (no la del navegador): desplazamos por el offset.
  function offsetMs() {
    var m = OFFSET.match(/([+-])(\d{2}):(\d{2})/);
    if (!m) return 0;
    var v = (parseInt(m[2], 10) * 60 + parseInt(m[3], 10)) * 60000;
    return m[1] === "-" ? -v : v;
  }
  function agencyNow() { return new Date(Date.now() + offsetMs()); } // usar getUTC*
  function ymd(d) { return d.toISOString().slice(0, 10); }
  function addDays(s, n) { var d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }
  function todayStr() { return ymd(agencyNow()); }
  function startOf(b) { return new Date(b.fecha + "T" + (b.hora || "00:00") + ":00" + OFFSET); }
  function hora12(h) {
    var p = String(h || "00:00").split(":"), H = parseInt(p[0], 10), M = p[1] || "00";
    var ap = H >= 12 ? "PM" : "AM"; H = H % 12 || 12;
    return H + ":" + M + " " + ap;
  }
  function dayInfo(f) {
    var d = new Date(f + "T00:00:00Z");
    return { dow: d.getUTCDay(), num: d.getUTCDate(), mes: MESES[d.getUTCMonth()] };
  }
  function label(b) {
    if (b.fecha === todayStr()) return "HOY";
    if (b.fecha === addDays(todayStr(), 1)) return "MAÑANA";
    return DIAS[dayInfo(b.fecha).dow];
  }
  function norm(b) {
    return {
      id: String(b.id || ""),
      fecha: String(b.fecha || "").slice(0, 10),
      hora: String(b.hora || "00:00").slice(0, 5),
      creador1: String(b.creador1 || "").trim(),
      creador2: String(b.creador2 || "").trim(),
      estado: String(b.estado || "abierta").trim().toLowerCase().replace(/\s+/g, "_"),
      link: String(b.link || "").trim(),
      ganador: String(b.ganador || "").trim(),
      nivel: parseInt(b.nivel, 10) || 0,
      potenciadores: String(b.potenciadores || "").trim().toLowerCase(),
      foto1: fotoUrl(b.foto1),
      foto2: fotoUrl(b.foto2),
      nombre1: String(b.nombre1 || "").trim(),
      nombre2: String(b.nombre2 || "").trim(),
      destacada: /^(si|sí|x|1|true)$/i.test(String(b.destacada || "").trim())
    };
  }
  function fotoUrl(u) { u = String(u || "").trim(); return /^(https:\/\/|assets\/fotos\/)[^"'<>\s]+$/i.test(u) ? u : ""; }
  // Avatar: foto si hay, si no iniciales.
  function av(u, foto, cls) {
    return foto
      ? '<div class="avatar ' + cls + ' has-foto"><img src="' + esc(foto) + '" alt="' + esc(u) + '" loading="lazy"><b>' + esc(initials(u)) + "</b></div>"
      : '<div class="avatar ' + cls + '">' + esc(initials(u)) + "</div>";
  }
  function ttUser(u) { u = String(u || "").trim().replace(/^@/, ""); return /^[A-Za-z0-9._]{2,30}$/.test(u) ? u : ""; }
  function ttProfile(u) { var x = ttUser(u); return x ? "https://www.tiktok.com/@" + x : ""; }
  function ttLive(b) {
    if (b.link && /^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\/.+/i.test(b.link)) return b.link;
    var x = ttUser(b.creador1); return x ? "https://www.tiktok.com/@" + x + "/live" : "";
  }
  function avatarLink(u, inner) {
    var href = ttProfile(u);
    return href ? '<a class="av-link" href="' + href + '" target="_blank" rel="noopener" aria-label="Perfil de ' + esc(u) + ' en TikTok">' + inner + "</a>" : inner;
  }
  function userLink(u, cls) {
    var href = ttProfile(u);
    return href ? '<a class="tt ' + (cls || "") + '" href="' + href + '" target="_blank" rel="noopener" title="Ver perfil de ' + esc(u) + ' en TikTok">' + esc(u) + "</a>" : esc(u);
  }
  var TT_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.3v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.5a6 6 0 0 0-.8-.1 5.9 5.9 0 1 0 5.9 5.9V9a7.6 7.6 0 0 0 4.4 1.4V7.1a4.3 4.3 0 0 1-3.3-1.3z"/></svg>';
  function isOpen(b) { return b.estado === "abierta" && !b.creador2; }

  // ---------- datos de ejemplo (modo demo) ----------
  var SAMPLE_CREADORES = { "@anyi.live": 5, "@sofi.rt": 5, "@valen.vibes": 3, "@lucas.on": 3, "@mateo.rx": 5, "@dani.beats": 2, "@kari.star": 4 };
  function sample() {
    var t = todayStr();
    return [
      { id: "D1", nivel: 5, fecha: addDays(t, -2), hora: "19:00", creador1: "@anyi.live", creador2: "@sofi.rt", estado: "terminada", ganador: "@anyi.live" },
      { id: "D2", nivel: 3, fecha: addDays(t, -1), hora: "20:30", creador1: "@valen.vibes", creador2: "@lucas.on", estado: "terminada", ganador: "@valen.vibes" },
      { id: "D3", nivel: 5, fecha: t, hora: "20:00", creador1: "@anyi.live", creador2: "@mateo.rx", estado: "en_vivo", link: "https://www.tiktok.com/" },
      { id: "D4", nivel: 5, fecha: t, hora: "22:00", creador1: "@sofi.rt", creador2: "@lucas.on", estado: "confirmada" },
      { id: "D5", nivel: 2, fecha: addDays(t, 1), hora: "19:30", creador1: "@dani.beats", creador2: "", estado: "abierta" },
      { id: "D6", nivel: 4, fecha: addDays(t, 1), hora: "21:00", creador1: "@valen.vibes", creador2: "@kari.star", estado: "confirmada" },
      { id: "D7", nivel: 3, fecha: addDays(t, 2), hora: "20:00", creador1: "@lucas.on", creador2: "", estado: "abierta" },
      { id: "D8", nivel: 4, fecha: addDays(t, 2), hora: "21:30", creador1: "@kari.star", creador2: "@dani.beats", estado: "por_confirmar" },
      { id: "D9", nivel: 5, fecha: addDays(t, 3), hora: "19:00", creador1: "@mateo.rx", creador2: "@sofi.rt", estado: "confirmada" },
      { id: "D10", nivel: 3, fecha: addDays(t, 4), hora: "18:00", creador1: "@valen.vibes", creador2: "", estado: "abierta" }
    ];
  }

  function load() {
    if (DEMO) return Promise.resolve(sample().map(norm));
    return fetch(API + (API.indexOf("?") > -1 ? "&" : "?") + "action=batallas&t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) return null;
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(j)); } catch (e) {}
        return parseApi(j);
      })
      .catch(function () { return null; });
  }
  // Guardamos la última respuesta para mostrar el portal al instante en la próxima visita.
  var CACHE_KEY = "adn-batallas-v1";
  function parseApi(j) {
    if (j.niveles && j.niveles.length) { state.niveles = j.niveles.map(function (n) { return { nivel: parseInt(n.nivel, 10), nombre: n.nombre }; }); }
    if (typeof j.tolerancia === "number") state.tol = j.tolerancia;
    return (j.batallas || []).map(norm).filter(function (b) { return b.fecha; });
  }
  function cached() {
    if (DEMO) return null;
    try { var j = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); return j && j.ok ? parseApi(j) : null; } catch (e) { return null; }
  }

  // ---------- portada ----------
  var state = { all: [], list: [], i: 0, timer: null, filter: "todas", q: "", dia: "", nivel: 0, miNivel: 0, tol: 0,
    niveles: [[1, "Liga D"], [2, "Liga C"], [3, "Liga B"], [4, "Liga A"]].map(function (n) { return { nivel: n[0], nombre: n[1] }; }) };
  function nivelNombre(n) {
    for (var k = 0; k < state.niveles.length; k++) if (state.niveles[k].nivel === n) return state.niveles[k].nombre;
    return n ? "Liga " + n : "";
  }
  function nivelTag(b, cls) { return b.nivel ? '<span class="lvl ' + (cls || "") + '">' + esc(nivelNombre(b.nivel)) + "</span>" : ""; }
  function compatible(b) {
    if (state.miUsuario && b.creador1.toLowerCase() === state.miUsuario) return false;
    return !state.miNivel || !b.nivel || Math.abs(b.nivel - state.miNivel) <= state.tol;
  }

  function upcoming(all) {
    var t = todayStr();
    return all.filter(function (b) { return b.estado !== "terminada" && b.estado !== "cancelada" && b.estado !== "solicitada" && b.fecha >= t; })
      .sort(function (a, b) { return startOf(a) - startOf(b); });
  }

  function renderHero(all) {
    var box = document.getElementById("hero-card");
    if (!box) return;
    var up = upcoming(all);
    var live = up.filter(function (b) { return b.estado === "en_vivo"; });
    var fut = up.filter(function (x) { return startOf(x) > new Date(); });
    var pin = up.filter(function (x) { return x.destacada && (x.estado === "en_vivo" || startOf(x) > new Date()); })[0];
    var b = pin || live[0] || fut[0];
    var st = document.getElementById("stat-live"), so = document.getElementById("stat-open"), sw = document.getElementById("stat-week");
    if (st) st.textContent = live.length;
    if (so) so.textContent = up.filter(isOpen).length;
    if (sw) sw.textContent = all.filter(function (x) { return x.fecha >= todayStr() && x.fecha <= addDays(todayStr(), 6); }).length;
    var note = document.getElementById("hero-note"), stk = document.getElementById("sticker");
    if (!b) {
      box.innerHTML = '<span class="tag tag-yellow">PRÓXIMAS BATALLAS</span><div class="info-strip">Aún no hay batallas programadas. ¡Pronto habrá nuevas!</div>';
      if (stk) stk.hidden = true; if (note) note.hidden = true;
      return;
    }
    var isLive = b.estado === "en_vivo";
    if (note) note.textContent = isLive ? "¡Pasando ahora!" : "¡No te la pierdas!";
    if (stk) stk.innerHTML = isLive
      ? "<small>EN VIVO</small><b>YA</b><span>desde " + hora12(b.hora) + "</span>"
      : "<small>" + esc(label(b)) + "</small><b>" + dayInfo(b.fecha).num + " " + dayInfo(b.fecha).mes + "</b><span>" + hora12(b.hora) + "</span>";
    function fname(u, nombre, cls) {
      var big = nombre || String(u || "").replace(/^@/, "");
      return '<div class="fname ' + cls + '"><b>' + esc(big) + "</b><small>" + userLink(u) + "</small></div>";
    }
    var right = b.creador2
      ? '<div class="aura red"><i></i><i></i>' + avatarLink(b.creador2, av(b.creador2, b.foto2, "lg red")) + "</div>" + fname(b.creador2, b.nombre2, "nr")
      : '<div class="avatar lg open" aria-hidden="true"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></div><div class="fname"><b>Tu lugar</b><small>Cupo libre</small></div>';
    var liveUrl = ttLive(b);
    var verVivo = liveUrl ? '<a class="btn btn-yellow" href="' + esc(liveUrl) + '" target="_blank" rel="noopener">' + TT_ICON + " Ver en vivo</a>" : "";
    var others = live.length > 1 ? '<a class="btn btn-ghost" href="#batallas" data-filter-go="en_vivo">Otras en vivo (' + (live.length - 1) + ")</a>" : '<a class="btn btn-ghost" href="#batallas">Más batallas</a>';
    var main = verVivo;
    if (isOpen(b)) { main = '<a class="btn btn-yellow" href="#inscripcion" data-pick="' + esc(b.id) + '">Inscribirme</a>'; others = verVivo.replace("btn-yellow", "btn-ghost") || others; }
    box.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span class="tag ' + (isLive ? "tag-red tag-dot" : "tag-yellow") + '">' + (isLive ? "BATALLA EN VIVO" : "PRÓXIMA BATALLA") + "</span>" + nivelTag(b, "on-dark") + "</div>" +
      '<div class="vs-row hero-fight"><div class="fighter">' + '<div class="aura blue"><i></i><i></i>' + avatarLink(b.creador1, av(b.creador1, b.foto1, "lg blue")) + "</div>" + fname(b.creador1, b.nombre1, "nb") + "</div>" +
      '<div class="vs-mark vs-fx" aria-hidden="true"><i class="vs-ring"></i><i class="spk s1"></i><i class="spk s2"></i><i class="spk s3"></i><i class="spk s4"></i><i class="spk s5"></i><i class="spk s6"></i><b class="vs-clash"><span class="vv">V</span><span class="vsx">S</span></b><i class="vs-flash"></i></div>' +
      '<div class="fighter">' + right + "</div></div>" +
      '<div class="power" aria-hidden="true"><div class="pb"></div><div class="pr"></div><i class="spk-run"><i class="spark"></i></i></div>' +
      (isLive ? '<div class="info-strip" id="hero-time"></div>' : '<div class="timer" id="hero-time"></div>') +
      paisesHtml(b) +
      '<div class="row-btns">' + main + others + "</div>";
    tickHero(b, isLive);
    clearInterval(state.heroTimer);
    state.heroTimer = setInterval(function () { tickHero(b, isLive); }, 1000);
  }
  // Hora de El Salvador con su bandera.
  var FLAG_SV = '<svg class="flag" width="30" height="20" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" rx="3" fill="#0F47AF"/><rect y="6.67" width="30" height="6.66" fill="#fff"/><circle cx="15" cy="10" r="2.2" fill="none" stroke="#C9A227" stroke-width=".9"/></svg>';
  function paisesHtml(b) {
    return '<div class="hora-sv">' + FLAG_SV + "<span>El Salvador</span><b>" + esc(hora12(b.hora)) + "</b></div>";
  }
  // Hélice de ADN que gira detrás del VS.
  var vsHelixOn = false;
  function vsHelix() {
    if (vsHelixOn) return; vsHelixOn = true;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function frame(t) {
      var cvs = document.querySelectorAll("canvas.vs-helix");
      for (var n = 0; n < cvs.length; n++) {
        var c = cvs[n], x = c.getContext("2d"), W = c.width, H = c.height, cx = W / 2;
        x.clearRect(0, 0, W, H);
        for (var i = 0; i <= 13; i++) {
          var y = 8 + i * (H - 16) / 13, a = (reduce ? 0 : t / 700) + i * 0.55, s = Math.sin(a) * (W * 0.36), z = Math.cos(a);
          x.strokeStyle = "rgba(255,255,255,.22)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - s, y); x.lineTo(cx + s, y); x.stroke();
          x.fillStyle = z > 0 ? "#4C7BE8" : "#FF4A52"; x.beginPath(); x.arc(cx + s, y, 3.4 + z * 1.4, 0, 6.283); x.fill();
          x.fillStyle = z > 0 ? "#FF4A52" : "#4C7BE8"; x.beginPath(); x.arc(cx - s, y, 3.4 - z * 1.4, 0, 6.283); x.fill();
        }
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function tickHero(b, isLive) {
    var el = document.getElementById("hero-time"); if (!el) return;
    var diff = startOf(b) - new Date();
    if (isLive) {
      var mins = Math.max(0, Math.round(-diff / 60000));
      el.textContent = mins > 0 ? "Empezó hace " + mins + " min" : "Está empezando";
      return;
    }
    if (diff < 0) diff = 0;
    var h = Math.floor(diff / 3600000), m = Math.floor(diff / 60000) % 60, s = Math.floor(diff / 1000) % 60;
    var d = Math.floor(h / 24);
    var parts = d >= 1 ? [[d, "DÍAS"], [h % 24, "HORAS"], [m, "MIN"]] : [[h, "HORAS"], [m, "MIN"], [s, "SEG"]];
    el.innerHTML = parts.map(function (p) { return "<div><b>" + String(p[0]).padStart(2, "0") + "</b><span>" + p[1] + "</span></div>"; }).join("");
  }

  var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function card(b) {
    var di = dayInfo(b.fecha), live = b.estado === "en_vivo", open = isOpen(b);
    var right = b.creador2
      ? av(b.creador2, b.foto2, "red")
      : '<div class="avatar open" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></div>';
    var foot;
    var lv = ttLive(b);
    if (live) foot = '<span class="pill pill-red">Pasando ahora</span>' + (lv ? '<a class="btn btn-navy" href="' + esc(lv) + '" target="_blank" rel="noopener">' + TT_ICON + " Ver en vivo</a>" : "");
    else if (open) foot = '<span class="pill pill-yellow">1 cupo libre</span><a class="btn btn-red" href="#inscripcion" data-pick="' + esc(b.id) + '">Inscribirme ' + ARROW + "</a>";
    else if (b.estado === "por_confirmar") foot = '<span class="pill pill-gray">Por confirmar</span>' + (lv ? '<a class="btn btn-outline" href="' + esc(lv) + '" target="_blank" rel="noopener">' + TT_ICON + " Ver en vivo</a>" : "");
    else foot = '<span class="pill pill-green">Confirmada</span>' + (lv ? '<a class="btn btn-outline" href="' + esc(lv) + '" target="_blank" rel="noopener">' + TT_ICON + " Ver en vivo</a>" : "");
    return '<article class="bcard">' +
      '<div class="bcard-top">' +
      '<div class="bcard-tags">' + (live ? '<span class="tag tag-red tag-dot">EN VIVO</span>' : '<span class="day-chip">' + esc(label(b)) + "</span>") + nivelTag(b, "on-dark") +
      (b.potenciadores.indexOf("con") === 0 ? '<span class="pot">⚡ Potenciadores</span>' : "") + "</div>" +
      '<div class="vs-row">' + av(b.creador1, b.foto1, "blue") + '<span class="vs-word">VS</span>' + right + "</div>" +
      '<svg class="wave" aria-hidden="true" viewBox="0 0 340 16" preserveAspectRatio="none"><path d="M0 16 V10 Q 21 0 42 10 Q 63 0 85 10 Q 106 0 127 10 Q 148 0 170 10 Q 191 0 212 10 Q 233 0 255 10 Q 276 0 297 10 Q 318 0 340 10 V16 Z" fill="#fff"/></svg></div>' +
      '<div class="date-stamp"><b>' + di.num + "</b><small>" + di.mes + "</small><span>" + hora12(b.hora) + "</span></div>" +
      '<div class="bcard-body"><div class="names"><b>' + userLink(b.creador1) + "</b><span>vs " + (b.creador2 ? userLink(b.creador2) : "Tu lugar") + "</span></div>" +
      '<div class="divider"></div><div class="bcard-foot">' + foot + "</div></div></article>";
  }

  function applyFilters() {
    var up = upcoming(state.all), t = todayStr(), q = state.q.toLowerCase().replace(/^@/, "");
    state.list = up.filter(function (b) {
      if (state.filter === "cupo" && !isOpen(b)) return false;
      if (state.filter === "en_vivo" && b.estado !== "en_vivo") return false;
      if (state.filter === "hoy" && b.fecha !== t) return false;
      if (state.dia && b.fecha !== state.dia) return false;
      if (state.nivel && b.nivel !== state.nivel) return false;
      if (q && (b.creador1 + " " + b.creador2).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    // La destacada va primero y mostramos pocas (las más próximas); con búsqueda o día se muestran todas.
    state.list.sort(function (x, y) { return (y.destacada ? 1 : 0) - (x.destacada ? 1 : 0); });
    var cnt = document.getElementById("lv-count");
    if (cnt) cnt.textContent = state.list.length === 1 ? "1 batalla" : state.list.length + " batallas";
    if (!q && !state.dia && state.list.length > 6) state.list = state.list.slice(0, 6);
    state.i = 0;
    renderCarousel();
  }
  // ---------- carrusel en movimiento continuo ----------
  var car = { off: 0, setW: 0, step: 364, n: 0, target: null, hover: false, pauseUntil: 0, raf: 0, last: 0, speed: 38 };
  var carReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function cardStep() { return (window.innerWidth <= 640 ? 300 : 340) + 24; }
  function renderCarousel() {
    var track = document.getElementById("track"), dots = document.getElementById("dots"), nav = document.getElementById("carousel-nav");
    if (!track) return;
    if (!state.list.length) {
      track.innerHTML = '<div class="empty" style="width:min(100%,720px)">No hay batallas con ese filtro. Prueba con otro o vuelve pronto.</div>';
      track.style.transform = ""; car.n = 0;
      if (nav) nav.hidden = true; return;
    }
    var vp = document.querySelector(".carousel-viewport"), vw = vp ? vp.clientWidth : 1200;
    car.step = cardStep(); car.n = state.list.length;
    var loop = car.n > 1 && car.n * car.step > vw * 0.6;
    if (!loop) {
      track.innerHTML = state.list.map(card).join(""); car.setW = 0; car.off = 0;
      track.style.transform = ""; if (nav) nav.hidden = true; return;
    }
    // repetimos la lista hasta llenar la pantalla y la duplicamos para que el giro no se note
    var reps = Math.max(1, Math.ceil((vw + car.step) / (car.n * car.step)));
    var base = [];
    for (var r = 0; r < reps; r++) base = base.concat(state.list);
    car.setW = base.length * car.step;
    var html = base.map(card).join("");
    var clone = base.map(function (b) { return card(b).replace(/^<article/, '<article aria-hidden="true" inert'); }).join("");
    track.innerHTML = html + clone;
    car.off = Math.min(car.off, car.setW - 1); if (car.off < 0) car.off = 0;
    if (nav) nav.hidden = false;
    var dh = "";
    for (var k = 0; k < car.n; k++) dh += '<button type="button" aria-label="Ir a la batalla ' + (k + 1) + '" data-dot="' + k + '"><span></span></button>';
    dots.innerHTML = dh;
    paintCar(); startCar();
  }
  function paintCar() {
    var track = document.getElementById("track"); if (!track) return;
    track.style.transform = "translate3d(" + (-car.off).toFixed(1) + "px,0,0)";
    var cur = Math.round(car.off / car.step) % car.n;
    state.i = cur;
    var ds = document.querySelectorAll("#dots button");
    for (var k = 0; k < ds.length; k++) ds[k].setAttribute("aria-current", k === cur ? "true" : "false");
  }
  function carTick(now) {
    car.raf = 0;
    if (!car.setW) return;
    var dt = Math.min(64, now - (car.last || now)); car.last = now;
    if (car.target !== null) {
      var d = car.target - car.off;
      if (Math.abs(d) < 0.6) { car.off = car.target; car.target = null; }
      else car.off += d * Math.min(1, dt / 120);
    } else if (!carReduce && !car.hover && now > car.pauseUntil && !document.hidden) {
      car.off += car.speed * dt / 1000;
    }
    if (car.off >= car.setW) { car.off -= car.setW; if (car.target !== null) car.target -= car.setW; }
    if (car.off < 0) { car.off += car.setW; if (car.target !== null) car.target += car.setW; }
    paintCar();
    car.raf = requestAnimationFrame(carTick);
  }
  function startCar() { if (!car.raf) { car.last = 0; car.raf = requestAnimationFrame(carTick); } }
  // compatibilidad con los botones: flechas y puntos saltan a una tarjeta y luego sigue el movimiento
  function move(n) {
    if (!car.setW) return;
    var cur = Math.round(car.off / car.step);
    var idx = ((n % car.n) + car.n) % car.n;
    var base = cur - (cur % car.n);
    var t = (base + idx) * car.step;
    if (n === state.i + 1 || n === state.i - 1) t = (cur + (n - state.i)) * car.step;
    car.target = t; car.pauseUntil = performance.now() + 4000; startCar();
  }
  function autoplay(on) { if (!on) car.pauseUntil = performance.now() + 4000; }

  function fillSelects() {
    var sel = document.getElementById("f-batalla");
    if (sel) {
      var prev = sel.value;
      var open = upcoming(state.all).filter(isOpen).filter(function (b) { return state.miNivel ? compatible(b) : !state.miUsuario || b.creador1.toLowerCase() !== state.miUsuario; });
      sel.innerHTML = '<option value="nueva">No, propongo mi fecha y hora</option>' + (open.length
        ? '<optgroup label="Batallas con cupo' + (state.miNivel ? " de tu liga" : "") + '">' + open.map(function (b) {
            var di = dayInfo(b.fecha);
            return '<option value="' + esc(b.id) + '">Sí, vs ' + esc(b.creador1) + " · " + di.num + " " + di.mes.toLowerCase() + " · " + hora12(b.hora) + (!state.miNivel && b.nivel ? " · " + esc(nivelNombre(b.nivel)) : "") + "</option>";
          }).join("") + "</optgroup>"
        : '<option value="" disabled>No hay batallas con cupo' + (state.miNivel ? " de tu liga" : "") + " ahora</option>");
      var hint = document.getElementById("f-bat-hint");
      if (hint) hint.textContent = open.length ? "Hay " + open.length + (open.length === 1 ? " batalla con cupo" : " batallas con cupo") + (state.miNivel ? " para tu liga" : "") + ". Elige una o propón tu fecha." : "No hay cupos abiertos ahora: propón tu fecha y hora.";
      if (prev && sel.querySelector('option[value="' + prev.replace(/"/g, "") + '"]')) sel.value = prev;
      if (window.ADNSyncBatalla) window.ADNSyncBatalla();
    }
    if (dp.open) renderDatePop();
  }

  // ---------- selector de día (calendario de mes) ----------
  var MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var dp = { open: false, month: null };
  function diaLabel(f) {
    if (!f) return "Cualquier día";
    var t = todayStr(), di = dayInfo(f);
    var pre = f === t ? "Hoy" : f === addDays(t, 1) ? "Mañana" : DIAS[di.dow].charAt(0) + DIAS[di.dow].slice(1).toLowerCase();
    return pre + " " + di.num + " de " + MESES_LARGO[new Date(f + "T00:00:00Z").getUTCMonth()];
  }
  function setDia(f) {
    document.getElementById("q-dia").value = f;
    document.getElementById("q-dia-label").textContent = diaLabel(f);
  }
  function renderDatePop() {
    var pop = document.getElementById("datepop"); if (!pop) return;
    var t = todayStr(), sel = document.getElementById("q-dia").value;
    if (!dp.month) dp.month = (sel || t).slice(0, 7);
    var first = dp.month + "-01", d0 = new Date(first + "T00:00:00Z");
    var y = d0.getUTCFullYear(), m = d0.getUTCMonth();
    var days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var lead = (d0.getUTCDay() + 6) % 7;
    var has = {};
    state.all.forEach(function (b) { if (b.estado !== "cancelada" && b.estado !== "terminada" && b.estado !== "solicitada") has[b.fecha] = (has[b.fecha] || 0) + 1; });
    var canPrev = dp.month > t.slice(0, 7);
    var html = '<div class="datepop-head"><button type="button" data-dp="prev" aria-label="Mes anterior"' + (canPrev ? "" : " disabled") + '><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      "<b>" + MESES_LARGO[m] + " " + y + "</b>" +
      '<button type="button" data-dp="next" aria-label="Mes siguiente"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>' +
      '<div class="dp-grid">' + ["L", "M", "M", "J", "V", "S", "D"].map(function (w) { return '<span class="wd" aria-hidden="true">' + w + "</span>"; }).join("");
    for (var k = 0; k < lead; k++) html += "<span></span>";
    for (var n = 1; n <= days; n++) {
      var f = dp.month + "-" + (n < 10 ? "0" + n : n);
      var cls = "dp-day" + (f === t ? " today" : "") + (f === sel ? " sel" : "") + (has[f] ? " has" : "");
      var lbl = diaLabel(f) + (has[f] ? ", " + has[f] + (has[f] === 1 ? " batalla" : " batallas") : ", sin batallas");
      html += '<button type="button" class="' + cls + '" data-dp-day="' + f + '" aria-label="' + esc(lbl) + '"' + (f < t ? " disabled" : "") + (f === sel ? ' aria-pressed="true"' : "") + ">" + n + "</button>";
    }
    html += '</div><div class="dp-legend"><i aria-hidden="true"></i>Días con batallas</div>' +
      '<div class="dp-foot"><button type="button" data-dp="any">Cualquier día</button><button type="button" class="dp-hoy" data-dp="today">Hoy</button></div>';
    pop.innerHTML = html;
  }
  function openDatePop(on) {
    var pop = document.getElementById("datepop"), btn = document.getElementById("q-dia-btn");
    if (!pop) return;
    dp.open = on; pop.hidden = !on; btn.setAttribute("aria-expanded", on ? "true" : "false");
    if (on) { dp.month = null; renderDatePop(); var f = pop.querySelector(".dp-day.sel") || pop.querySelector(".dp-day.today") || pop.querySelector(".dp-day:not(:disabled)"); if (f) f.focus(); }
  }
  function setupDatePop() {
    var btn = document.getElementById("q-dia-btn"), pop = document.getElementById("datepop");
    if (!btn) return;
    btn.addEventListener("click", function () { openDatePop(!dp.open); });
    pop.addEventListener("click", function (e) {
      var t = e.target.closest("[data-dp],[data-dp-day]"); if (!t || t.disabled) return;
      var a = t.getAttribute("data-dp");
      if (a === "prev" || a === "next") {
        var d = new Date(dp.month + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + (a === "next" ? 1 : -1));
        dp.month = ymd(d).slice(0, 7); renderDatePop(); return;
      }
      setDia(a === "any" ? "" : a === "today" ? todayStr() : t.getAttribute("data-dp-day"));
      openDatePop(false); btn.focus();
    });
    document.addEventListener("click", function (e) {
      if (dp.open && !e.target.closest(".date-field")) openDatePop(false);
    });
    document.addEventListener("keydown", function (e) {
      if (dp.open && e.key === "Escape") { openDatePop(false); btn.focus(); }
    });
  }

  function fillNivelSelect() {
    var s = document.getElementById("f-nivel-sel");
    if (!s) return;
    var v = s.value;
    s.innerHTML = '<option value="">Elige tu liga</option>' + state.niveles.map(function (n) {
      return '<option value="' + n.nivel + '">' + esc(n.nombre) + "</option>";
    }).join("");
    s.value = v;
  }

  function renderLevelChips() {
    var box = document.getElementById("level-chips");
    if (!box) return;
    var html = '<button class="chip chip-sm" type="button" data-nivel="0" aria-pressed="' + (state.nivel === 0) + '">Todas las ligas</button>';
    state.niveles.forEach(function (n) {
      html += '<button class="chip chip-sm" type="button" data-nivel="' + n.nivel + '" aria-pressed="' + (state.nivel === n.nivel) + '">' + esc(n.nombre) + "</button>";
    });
    box.innerHTML = html;
    // selector de nivel para celular (misma lógica que los botones)
    var sel = document.getElementById("lv-select");
    if (sel) {
      sel.innerHTML = '<option value="0">Todos</option>' + state.niveles.map(function (n) { return '<option value="' + n.nivel + '">' + esc(n.nombre) + "</option>"; }).join("");
      sel.value = String(state.nivel || 0);
      if (!sel.dataset.bound) {
        sel.dataset.bound = "1";
        sel.addEventListener("change", function () {
          var b = document.querySelector('#level-chips [data-nivel="' + sel.value + '"]');
          if (b) b.click();
        });
      }
    }
  }

  var lookupTimer = null;
  function lookupNivel(usuario) {
    var out = document.getElementById("f-nivel");
    if (!out) return;
    usuario = usuario.trim().toLowerCase();
    if (usuario && usuario[0] !== "@") usuario = "@" + usuario;
    if (!/^@[a-z0-9._]{2,30}$/.test(usuario)) { state.miUsuario = ""; state.nivelRegistrado = 0; out.hidden = true; fillSelects(); return; }
    out.hidden = false; out.className = "lvl-info"; out.textContent = "Buscando tu liga…";
    var done = function (nivel) {
      state.miUsuario = usuario;
      var sel = document.getElementById("f-nivel-sel");
      if (nivel) {
        state.miNivel = nivel; state.nivelRegistrado = nivel;
        if (sel) { sel.value = String(nivel); fillNivelSelect(); }
        out.className = "lvl-info ok";
        out.innerHTML = "Según ADN estás en <b>" + esc(nivelNombre(nivel)) + "</b>. Te mostramos solo batallas de tu liga.";
      } else {
        state.nivelRegistrado = 0;
        state.miNivel = sel && sel.value ? parseInt(sel.value, 10) : 0;
        out.hidden = true;
      }
      fillSelects();
    };
    if (DEMO) return done(SAMPLE_CREADORES[usuario] || 0);
    fetch(API + (API.indexOf("?") > -1 ? "&" : "?") + "action=creador&usuario=" + encodeURIComponent(usuario) + "&t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) { done(j.ok ? parseInt(j.nivel, 10) : 0); })
      .catch(function () { out.className = "lvl-info err"; out.textContent = "No pudimos revisar tu liga. Intenta de nuevo."; });
  }

  function setupForm() {
    var form = document.getElementById("signup-form");
    if (!form) return;
    var msg = document.getElementById("f-msg");
    var horaSel = document.getElementById("f-hora"), fechaIn = document.getElementById("f-fecha"), batSel = document.getElementById("f-batalla");
    // ---- selector de hora bonito ----
    var hBtn = document.getElementById("f-hora-btn"), hPop = document.getElementById("f-hora-pop"), hTxt = document.getElementById("f-hora-txt");
    function setHora(v) { horaSel.value = v; hTxt.textContent = v ? hora12(v) : "Elige la hora"; hBtn.classList.toggle("has-val", !!v); }
    function slots(a, b) { var r = []; for (var hh = a; hh <= b; hh++) [0, 30].forEach(function (mm) { r.push((hh < 10 ? "0" : "") + hh + ":" + (mm ? "30" : "00")); }); return r; }
    var GRUPOS = [["☀️ Mañana", slots(10, 11)], ["🌤️ Tarde", slots(12, 17)], ["🌙 Noche", slots(18, 23)]];
    function renderHPop() {
      var hoy = fechaIn.value === todayStr(), ahora = new Date();
      hPop.innerHTML = GRUPOS.map(function (g) {
        return '<div class="h-grp"><b>' + g[0] + '</b><div class="h-grid">' + g[1].map(function (v) {
          var pasada = hoy && startOf({ fecha: fechaIn.value, hora: v }) < ahora;
          return '<button type="button" class="h-slot' + (v === horaSel.value ? " sel" : "") + '" data-h="' + v + '"' + (pasada ? " disabled" : "") + (v === horaSel.value ? ' aria-pressed="true"' : "") + ">" + hora12(v).replace(" ", "<small>") + "</small></button>";
        }).join("") + "</div></div>";
      }).join("");
    }
    function openHPop(on) {
      hPop.hidden = !on; hBtn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { renderHPop(); var x = hPop.querySelector(".h-slot.sel") || hPop.querySelector('.h-slot[data-h="20:00"]:not(:disabled)') || hPop.querySelector(".h-slot:not(:disabled)"); if (x) { x.focus({ preventScroll: true }); hPop.scrollTop = Math.max(0, x.offsetTop - 70); } }
    }
    hBtn.addEventListener("click", function () { if (fp.open) openFPop(false); openHPop(hPop.hidden); });
    window.ADNCloseHora = function () { if (!hPop.hidden) openHPop(false); };
    hPop.addEventListener("click", function (e) {
      var t = e.target.closest("[data-h]"); if (!t || t.disabled) return;
      setHora(t.getAttribute("data-h")); msg.hidden = true; openHPop(false); hBtn.focus();
    });
    document.addEventListener("click", function (e) { if (!hPop.hidden && !e.target.closest(".hpick")) openHPop(false); });
    document.addEventListener("keydown", function (e) { if (!hPop.hidden && e.key === "Escape") { openHPop(false); hBtn.focus(); } });
    // ---- calendario bonito para la fecha ----
    var fBtn = document.getElementById("f-fecha-btn"), fPop = document.getElementById("f-fecha-pop"), fTxt = document.getElementById("f-fecha-txt");
    var fp = { open: false, month: null }, MAXF = addDays(todayStr(), 60);
    function setFecha(f) { fechaIn.value = f; fTxt.textContent = f ? (function (di) { return DIAS_CORTO[di.dow].charAt(0) + DIAS_CORTO[di.dow].slice(1).toLowerCase() + " " + di.num + " " + di.mes.toLowerCase(); })(dayInfo(f)) : "Elige el día"; fBtn.classList.toggle("has-val", !!f); }
    function renderFPop() {
      var t = todayStr(), sel = fechaIn.value;
      if (!fp.month) fp.month = (sel || t).slice(0, 7);
      var d0 = new Date(fp.month + "-01T00:00:00Z"), y = d0.getUTCFullYear(), m = d0.getUTCMonth();
      var days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), lead = (d0.getUTCDay() + 6) % 7;
      var has = {};
      state.all.forEach(function (b) { if (b.estado !== "cancelada" && b.estado !== "terminada" && b.estado !== "solicitada") has[b.fecha] = 1; });
      var html = '<div class="datepop-head"><button type="button" data-fp="prev" aria-label="Mes anterior"' + (fp.month > t.slice(0, 7) ? "" : " disabled") + '><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        "<b>" + MESES_LARGO[m] + " " + y + "</b>" +
        '<button type="button" data-fp="next" aria-label="Mes siguiente"' + (fp.month < MAXF.slice(0, 7) ? "" : " disabled") + '><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>' +
        '<div class="dp-grid">' + ["L", "M", "M", "J", "V", "S", "D"].map(function (w) { return '<span class="wd" aria-hidden="true">' + w + "</span>"; }).join("");
      for (var k = 0; k < lead; k++) html += "<span></span>";
      for (var n = 1; n <= days; n++) {
        var f = fp.month + "-" + (n < 10 ? "0" + n : n);
        html += '<button type="button" class="dp-day' + (f === t ? " today" : "") + (f === sel ? " sel" : "") + (has[f] ? " has" : "") + '" data-fp-day="' + f + '" aria-label="' + esc(diaLabel(f)) + '"' + (f < t || f > MAXF ? " disabled" : "") + (f === sel ? ' aria-pressed="true"' : "") + ">" + n + "</button>";
      }
      html += '</div><div class="dp-legend"><i aria-hidden="true"></i>Días que ya tienen batallas</div>' +
        '<div class="dp-foot"><button type="button" data-fp="today" class="dp-hoy">Hoy</button><button type="button" data-fp="tomorrow">Mañana</button></div>';
      fPop.innerHTML = html;
    }
    function openFPop(on) {
      fp.open = on; fPop.hidden = !on; fBtn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { fp.month = null; renderFPop(); var x = fPop.querySelector(".dp-day.sel") || fPop.querySelector(".dp-day.today") || fPop.querySelector(".dp-day:not(:disabled)"); if (x) x.focus(); }
    }
    fBtn.addEventListener("click", function () { if (window.ADNCloseHora) window.ADNCloseHora(); openFPop(!fp.open); });
    fPop.addEventListener("click", function (e) {
      var t = e.target.closest("[data-fp],[data-fp-day]"); if (!t || t.disabled) return;
      var a = t.getAttribute("data-fp");
      if (a === "prev" || a === "next") { var d = new Date(fp.month + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + (a === "next" ? 1 : -1)); fp.month = ymd(d).slice(0, 7); renderFPop(); return; }
      setFecha(a === "today" ? todayStr() : a === "tomorrow" ? addDays(todayStr(), 1) : t.getAttribute("data-fp-day"));
      msg.hidden = true; openFPop(false); fBtn.focus();
    });
    document.addEventListener("click", function (e) { if (fp.open && !e.target.closest(".fpick:not(.hpick)")) openFPop(false); });
    document.addEventListener("keydown", function (e) { if (fp.open && e.key === "Escape") { openFPop(false); fBtn.focus(); } });
    // Si elige una batalla existente, la fecha y la hora se llenan solas.
    function syncBatalla() {
      var b = state.all.filter(function (x) { return x.id === batSel.value; })[0];
      var nueva = !b;
      fBtn.disabled = hBtn.disabled = !nueva;
      if (b) {
        setFecha(b.fecha);
        setHora(b.hora);
      } else if (fechaIn.dataset.auto) { setFecha(""); setHora(""); }
      fechaIn.dataset.auto = b ? "1" : "";
    }
    window.ADNSyncBatalla = syncBatalla;
    batSel.addEventListener("change", function () {
      msg.hidden = true;
      var b = state.all.filter(function (x) { return x.id === batSel.value; })[0];
      if (b && b.nivel && !form.nivel.value && !state.nivelRegistrado) { form.nivel.value = String(b.nivel); state.miNivel = b.nivel; }
      syncBatalla();
    });
    form.nivel.addEventListener("change", function () {
      state.miNivel = parseInt(form.nivel.value, 10) || 0;
      var out = document.getElementById("f-nivel");
      if (state.nivelRegistrado && state.miNivel && state.miNivel !== state.nivelRegistrado) {
        out.hidden = false; out.className = "lvl-info err";
        out.innerHTML = "Según ADN tu liga es <b>" + esc(nivelNombre(state.nivelRegistrado)) + "</b>. Si crees que es un error, habla con tu agente.";
      } else if (state.nivelRegistrado) {
        out.hidden = false; out.className = "lvl-info ok";
        out.innerHTML = "Según ADN estás en <b>" + esc(nivelNombre(state.nivelRegistrado)) + "</b>. Te mostramos solo batallas de tu liga.";
      }
      fillSelects();
    });
    form.usuario.addEventListener("input", function () {
      clearTimeout(lookupTimer);
      var v = form.usuario.value;
      lookupTimer = setTimeout(function () { lookupNivel(v); }, 600);
    });
    function show(text, ok) { msg.hidden = false; msg.className = "msg " + (ok ? "ok" : "err"); msg.textContent = text; }
    function vals() {
      var u = form.usuario.value.trim(); if (u && u[0] !== "@") u = "@" + u;
      var id = batSel.value === "nueva" ? "" : batSel.value;
      return { id: id, usuario: u, wa: form.whatsapp.value.trim(), link: ttProfile(u),
        nivel: parseInt(form.nivel.value, 10) || 0, pot: (form.querySelector("input[name=potenciadores]:checked") || {}).value === "con" ? "con" : "sin",
        m: id ? "unirme" : "nueva", fecha: fechaIn.value, hora: horaSel.value };
    }
    function check() {
      var v = vals();
      if (!/^@[A-Za-z0-9._]{2,30}$/.test(v.usuario)) return "Escribe tu usuario de TikTok, por ejemplo tu.usuario.";
      if (v.wa.replace(/\D/g, "").length < 8) return "Escribe un número de WhatsApp válido, con código de país.";
      if (!v.nivel) return "Elige tu liga.";
      if (state.nivelRegistrado && v.nivel !== state.nivelRegistrado) return "Según ADN tu liga es " + nivelNombre(state.nivelRegistrado) + ". Elige esa liga.";
      if (v.m === "nueva") {
        if (!v.fecha || v.fecha < todayStr()) return "Elige una fecha de hoy en adelante.";
        if (!v.hora) return "Elige la hora de la batalla.";
        if (v.fecha === todayStr() && startOf({ fecha: v.fecha, hora: v.hora }) < new Date()) return "Esa hora ya pasó. Elige una hora más tarde.";
      }
      if (!form.acepto.checked) return "Debes aceptar las normativas para inscribirte.";
      return "";
    }
    window.ADNFormStep2 = function () { form.scrollIntoView({ behavior: "smooth", block: "center" }); };
    var btn = document.getElementById("wz-send"), btnHtml = btn.innerHTML, formT0 = Date.now();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var er = check(); if (er) return show(er, false);
      var v = vals(), m = v.m, fecha = v.fecha, hora = v.hora;
      if (DEMO) return show("Modo demostración: el portal aún no está conectado a Google Sheets, así que esta inscripción no se guardó.", false);
      btn.disabled = true; btn.textContent = "Enviando…";
      fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "inscribir", web: form.web ? form.web.value : "", t: Date.now() - formT0, modo: m, id: v.id, fecha: fecha, hora: hora, usuario: v.usuario, whatsapp: v.wa, link: v.link, nivel: v.nivel, potenciadores: v.pot }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j.ok) {
            var okMsg = m === "nueva" ? "¡Listo! Enviamos tu propuesta para el " + dayInfo(fecha).num + " " + dayInfo(fecha).mes.toLowerCase() + " a las " + hora12(hora) + ". ADN la revisa y te avisa por WhatsApp." : "¡Listo! Apartaste tu lugar. ADN confirmará la batalla y te avisará por WhatsApp.";
            form.reset(); setFecha(""); setHora(""); form.nivel.value = ""; fillNivelSelect();
            state.miNivel = 0; state.nivelRegistrado = 0; state.miUsuario = ""; document.getElementById("f-nivel").hidden = true;
            fillSelects(); syncBatalla(); show(okMsg, true); return refresh();
          }
          show(j.error || "No se pudo completar la inscripción. Intenta de nuevo.", false);
        })
        .catch(function () { show("No se pudo conectar. Revisa tu internet e intenta de nuevo.", false); })
        .then(function () { btn.disabled = false; btn.innerHTML = btnHtml; });
    });
  }

  function paintAll(all) {
    state.all = all;
    renderLevelChips(); fillNivelSelect(); renderHero(all); fillSelects(); applyFilters(); renderCalendar();
  }
  function refresh() {
    return load().then(function (all) {
      var warn = document.getElementById("load-error");
      if (all === null) {
        if (state.all.length) return; // seguimos mostrando lo último que teníamos
        if (warn) warn.hidden = false; all = [];
      } else if (warn) warn.hidden = true;
      paintAll(all);
    });
  }

  function setupHome() {
    if (!document.getElementById("track")) return;
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-dot],[data-pick],[data-filter],[data-filter-go],[data-nivel],#prev,#next") : null;
      if (!t) return;
      if (t.hasAttribute("data-dot")) { autoplay(false); move(parseInt(t.getAttribute("data-dot"), 10)); }
      else if (t.id === "prev") { autoplay(false); move(state.i - 1); }
      else if (t.id === "next") { autoplay(false); move(state.i + 1); }
      else if (t.hasAttribute("data-nivel")) { state.nivel = parseInt(t.getAttribute("data-nivel"), 10) || 0; renderLevelChips(); applyFilters(); }
      else if (t.hasAttribute("data-pick")) {
        var s = document.getElementById("f-batalla");
        if (window.ADNFormStep2) window.ADNFormStep2();
        if (s) { s.value = t.getAttribute("data-pick"); if (window.ADNSyncBatalla) window.ADNSyncBatalla(); if (s.value !== t.getAttribute("data-pick")) { var m = document.getElementById("f-msg"); m.hidden = false; m.className = "msg err"; m.textContent = state.miNivel ? "Esa batalla no es de tu liga. Elige una de la lista." : "Primero elige tu nivel; luego te mostramos las batallas de tu liga."; } }
      }
      else if (t.hasAttribute("data-filter") || t.hasAttribute("data-filter-go")) {
        state.filter = t.getAttribute("data-filter") || t.getAttribute("data-filter-go");
        var chips = document.querySelectorAll("[data-filter]");
        for (var k = 0; k < chips.length; k++) chips[k].setAttribute("aria-pressed", chips[k].getAttribute("data-filter") === state.filter ? "true" : "false");
        applyFilters();
      }
    });
    var search = document.getElementById("search");
    if (search) search.addEventListener("submit", function (e) {
      e.preventDefault();
      state.q = document.getElementById("q-creador").value.trim();
      state.dia = document.getElementById("q-dia").value;
      applyFilters();
      document.getElementById("batallas").scrollIntoView({ behavior: "smooth" });
    });
    setupSugerencias();
    var vp = document.querySelector(".carousel-viewport");
    if (vp) {
      vp.addEventListener("mouseenter", function () { car.hover = true; });
      vp.addEventListener("mouseleave", function () { car.hover = false; });
      vp.addEventListener("focusin", function () { car.hover = true; });
      vp.addEventListener("focusout", function () { car.hover = false; });
      vp.addEventListener("touchstart", function () { car.pauseUntil = performance.now() + 3000; }, { passive: true });
    }
    window.addEventListener("resize", function () { renderCarousel(); });
    autoplay(true);
  }

  // ---------- sugerencias del buscador de creadores ----------
  function creadoresIdx() {
    var m = {}, now = new Date();
    upcoming(state.all).concat(state.all).forEach(function (b) {
      [[b.creador1, b.foto1], [b.creador2, b.foto2]].forEach(function (c) {
        var u = String(c[0] || "").trim(); if (!u) return;
        var k = u.toLowerCase().replace(/^@/, "");
        if (!m[k]) m[k] = { u: u, foto: "", prox: null };
        if (c[1] && !m[k].foto) m[k].foto = c[1];
        if (!m[k].prox && b.estado !== "cancelada" && b.estado !== "solicitada" && (b.estado === "en_vivo" || startOf(b) > now)) m[k].prox = b;
      });
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function setupSugerencias() {
    var inp = document.getElementById("q-creador"), box = document.getElementById("q-sug"), form = document.getElementById("search");
    if (!inp || !box) return;
    var items = [], act = -1;
    function close() { box.hidden = true; inp.setAttribute("aria-expanded", "false"); act = -1; }
    function pick(i) {
      var it = items[i]; if (!it) return;
      inp.value = it.u; close();
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit", { cancelable: true }));
    }
    function paint() {
      box.querySelectorAll("li").forEach(function (li, i) { li.setAttribute("aria-selected", i === act ? "true" : "false"); });
    }
    function render() {
      var q = inp.value.trim().toLowerCase().replace(/^@/, "");
      if (!q) return close();
      items = creadoresIdx().filter(function (c) { return c.u.toLowerCase().replace(/^@/, "").indexOf(q) > -1; })
        .sort(function (a, b) {
          var as = a.u.toLowerCase().replace(/^@/, "").indexOf(q) === 0 ? 0 : 1, bs = b.u.toLowerCase().replace(/^@/, "").indexOf(q) === 0 ? 0 : 1;
          return as - bs || (a.prox ? 0 : 1) - (b.prox ? 0 : 1) || a.u.localeCompare(b.u);
        }).slice(0, 6);
      if (!items.length) { box.innerHTML = '<li class="none">No encontramos a ese creador</li>'; box.hidden = false; inp.setAttribute("aria-expanded", "true"); return; }
      box.innerHTML = items.map(function (c, i) {
        var sub = c.prox ? (c.prox.estado === "en_vivo" ? "En vivo ahora" : label(c.prox) + " · " + dayInfo(c.prox.fecha).num + " " + dayInfo(c.prox.fecha).mes.toLowerCase() + " · " + hora12(c.prox.hora)) : "Sin batallas próximas";
        return '<li role="option" id="q-op-' + i + '" data-i="' + i + '" aria-selected="false">' + av(c.u, c.foto, "xs") + '<span><b>' + esc(c.u) + "</b><small>" + esc(sub) + "</small></span></li>";
      }).join("");
      act = -1; box.hidden = false; inp.setAttribute("aria-expanded", "true");
    }
    inp.addEventListener("input", render);
    inp.addEventListener("focus", function () { if (inp.value.trim()) render(); });
    inp.addEventListener("keydown", function (e) {
      if (box.hidden || !items.length) return;
      if (e.key === "ArrowDown") { e.preventDefault(); act = (act + 1) % items.length; paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); act = (act - 1 + items.length) % items.length; paint(); }
      else if (e.key === "Enter" && act > -1) { e.preventDefault(); pick(act); }
      else if (e.key === "Escape") close();
    });
    box.addEventListener("mousedown", function (e) { var li = e.target.closest("li[data-i]"); if (li) { e.preventDefault(); pick(+li.getAttribute("data-i")); } });
    document.addEventListener("click", function (e) { if (!e.target.closest(".q-wrap")) close(); });
  }

  // ---------- calendario ----------
  var cal = { start: null };
  function weekStart(s) { var d = new Date(s + "T00:00:00Z"); var w = (d.getUTCDay() + 6) % 7; return addDays(s, -w); }
  function renderCalendar() {
    var grid = document.getElementById("cal-grid");
    if (!grid) return;
    if (!cal.start) cal.start = weekStart(todayStr());
    var end = addDays(cal.start, 6), a = dayInfo(cal.start), z = dayInfo(end);
    document.getElementById("cal-title").textContent = "Semana del " + a.num + " " + a.mes.toLowerCase() + " al " + z.num + " " + z.mes.toLowerCase();
    var html = "";
    for (var k = 0; k < 7; k++) {
      var f = addDays(cal.start, k), di = dayInfo(f);
      var items = state.all.filter(function (b) { return b.fecha === f && b.estado !== "cancelada" && b.estado !== "solicitada" && (!state.nivel || b.nivel === state.nivel); }).sort(function (x, y) { return x.hora < y.hora ? -1 : 1; });
      html += '<section class="cal-day' + (f === todayStr() ? " today" : "") + '" aria-label="' + DIAS[di.dow] + " " + di.num + '"><header><span>' + DIAS_CORTO[di.dow] + (f === todayStr() ? " · HOY" : "") + "</span><b>" + di.num + "</b></header>" +
        items.map(function (b) {
          var extra = b.estado === "terminada" && b.ganador ? "<span>Ganó " + esc(b.ganador) + "</span>"
            : isOpen(b) ? '<a href="index.html#inscripcion">Cupo libre · Inscribirme</a>'
            : b.estado === "por_confirmar" ? "<span>Por confirmar</span>" : "";
          return '<div class="cal-item"><div class="top"><span>' + hora12(b.hora) + '</span><i class="dot st-' + esc(b.estado) + '" aria-hidden="true"></i></div>' +
            "<b>" + userLink(b.creador1) + "</b><em>vs</em><b>" + (b.creador2 ? userLink(b.creador2) : "Tu lugar") + "</b>" + (b.nivel ? '<span class="lvl">' + esc(nivelNombre(b.nivel)) + "</span>" : "") + extra + "</div>";
        }).join("") + "</section>";
    }
    grid.innerHTML = html;
  }
  function setupCalendar() {
    if (!document.getElementById("cal-grid")) return;
    document.getElementById("cal-prev").addEventListener("click", function () { cal.start = addDays(cal.start, -7); renderCalendar(); });
    document.getElementById("cal-next").addEventListener("click", function () { cal.start = addDays(cal.start, 7); renderCalendar(); });
    document.getElementById("cal-today").addEventListener("click", function () { cal.start = weekStart(todayStr()); renderCalendar(); });
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-nivel]") : null;
      if (!t) return;
      state.nivel = parseInt(t.getAttribute("data-nivel"), 10) || 0; renderLevelChips(); renderCalendar();
    });
  }

  // ---------- menú fijo arriba ----------
  function setupHeader() {
    var h = document.querySelector(".site-header");
    if (!h) return;
    var sp = document.createElement("div");
    sp.className = "header-spacer"; sp.setAttribute("aria-hidden", "true");
    h.parentNode.insertBefore(sp, h);
    function fit() { sp.style.height = h.offsetHeight + "px"; }
    h.classList.add("hdr-fixed"); fit();
    window.addEventListener("resize", fit);
    var on = false;
    function chk() { var s = window.scrollY > 8; if (s !== on) { on = s; h.classList.toggle("scrolled", s); } }
    window.addEventListener("scroll", chk, { passive: true }); chk();
  }
  // ---------- texto que se "escribe" y se colorea al bajar ----------
  function setupScrollReveal() {
    var titles = document.querySelectorAll("[data-reveal-text]"), writes = document.querySelectorAll("[data-reveal-write]");
    if (!titles.length && !writes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var items = [], INK = [20, 24, 58], GRAY = [196, 199, 210];
    titles.forEach(function (el) {
      var txt = el.textContent; el.setAttribute("aria-label", txt);
      var m = getComputedStyle(el).color.match(/\d+/g), ink = m ? [+m[0], +m[1], +m[2]] : INK;
      el.innerHTML = txt.split("").map(function (ch) { return '<span class="rv-ch" aria-hidden="true">' + (ch === " " ? "&nbsp;" : esc(ch)) + "</span>"; }).join("");
      items.push({ el: el, kind: "t", ink: ink, ch: el.querySelectorAll(".rv-ch") });
    });
    writes.forEach(function (el) {
      var txt = el.textContent; el.setAttribute("aria-label", txt);
      el.innerHTML = '<span class="rv-ink" aria-hidden="true">' + esc(txt) + '</span><i class="rv-dot" aria-hidden="true"></i>';
      items.push({ el: el, kind: "w", ink: el.querySelector(".rv-ink"), dot: el.querySelector(".rv-dot") });
    });
    function mix(t, ink) { return "rgb(" + (ink || INK).map(function (c, i) { return Math.round(GRAY[i] + (c - GRAY[i]) * t); }).join(",") + ")"; }
    var ticking = false;
    function prog(el, a, b) {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * a - r.top) / (vh * (a - b));
      return Math.max(0, Math.min(1, p));
    }
    function paint() {
      ticking = false;
      items.forEach(function (it) {
        if (it.kind === "w") {
          var p = prog(it.el, 0.92, 0.6);
          it.ink.style.clipPath = "inset(-20% " + ((1 - p) * 100).toFixed(1) + "% -20% 0)";
          it.dot.style.left = (p * 100).toFixed(1) + "%";
          it.dot.style.opacity = p > 0.01 && p < 0.99 ? "1" : "0";
        } else {
          var q = prog(it.el, 0.88, 0.42), n = it.ch.length, head = q * (n + 3);
          for (var i = 0; i < n; i++) {
            var t = Math.max(0, Math.min(1, (head - i) / 3));
            it.ch[i].style.color = mix(t, it.ink);
          }
        }
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    paint();
  }
  // ---------- botón para volver arriba ----------
  function setupTopBtn() {
    var b = document.createElement("button");
    b.type = "button"; b.className = "to-top"; b.setAttribute("aria-label", "Volver arriba"); b.hidden = true;
    b.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(b);
    var smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" }); });
    function chk() { var show = window.scrollY > Math.min(250, window.innerHeight * 0.4); if (b.hidden === show) { b.hidden = !show; } }
    window.addEventListener("scroll", chk, { passive: true }); chk();
  }

  // Si una foto no carga, se quita y quedan las iniciales (sin código dentro del HTML).
  document.addEventListener("error", function (e) {
    var t = e.target; if (t && t.tagName === "IMG" && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains("has-foto")) t.remove();
  }, true);

  // ---------- inicio ----------
  document.addEventListener("DOMContentLoaded", function () {
    var z = document.querySelectorAll("[data-zona]");
    for (var k = 0; k < z.length; k++) z[k].textContent = CFG.ZONA_NOMBRE || "";
    var demo = document.getElementById("demo-banner");
    if (demo) demo.hidden = !DEMO;
    setupHeader(); setupTopBtn(); setupScrollReveal();
    setupHome(); setupForm(); setupCalendar(); setupDatePop();
    var prev = cached();
    if (prev) { paintAll(prev); if (window.ADNLoader) window.ADNLoader.done(); }
    refresh().then(function () { if (window.ADNLoader) window.ADNLoader.done(); });
    setInterval(refresh, 60000);
  });
})();
