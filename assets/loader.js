// Pantalla de carga de ADN: letras A·D·N y hélices de ADN que giran.
// Se cierra cuando la página llama a ADNLoader.done() (o a los 8 s como máximo).
// Al recargar, la página siempre empieza arriba (el navegador no recuerda dónde estabas).
(function () {
  try {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    var nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    var recarga = nav ? nav.type === "reload" || nav.type === "back_forward" : false;
    // si se recarga con #inscripcion u otra marca en la dirección, se quita para no saltar abajo
    if (recarga && location.hash) history.replaceState(null, "", location.pathname + location.search);
    var arriba = function () { if (!location.hash) window.scrollTo(0, 0); };
    arriba();
    document.addEventListener("DOMContentLoaded", arriba);
    window.addEventListener("load", function () { arriba(); setTimeout(arriba, 0); });
    window.addEventListener("pageshow", function (e) { if (e.persisted) arriba(); });
  } catch (x) {}
})();

(function () {
  "use strict";
  var el = document.getElementById("adn-loader");
  if (!el) return;
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var start = performance.now(), closed = false, raf = 0, MIN = 1100, level = 0, ready = false;
  var fills = el.querySelectorAll(".adn-word .fill");
  document.documentElement.classList.add("adn-loading");

  function build(svg) {
    var vertical = svg.getAttribute("data-helix") === "v";
    var L = vertical ? 1000 : 520, A = vertical ? 42 : 30, C = vertical ? 60 : 45, n = vertical ? 34 : 22, turns = vertical ? 4 : 2.2;
    var items = [];
    for (var i = 0; i < n; i++) {
      var g = document.createElementNS(NS, "g");
      var ln = document.createElementNS(NS, "line"); ln.setAttribute("stroke", "rgba(255,255,255,.35)"); ln.setAttribute("stroke-width", vertical ? 2 : 2.5);
      var a = document.createElementNS(NS, "circle"); a.setAttribute("fill", "#4C7BE8");
      var b = document.createElementNS(NS, "circle"); b.setAttribute("fill", "#FF4A52");
      g.appendChild(ln); g.appendChild(a); g.appendChild(b); svg.appendChild(g);
      items.push({ pos: 14 + i * (L - 28) / (n - 1), ph: (i / (n - 1)) * turns * Math.PI * 2, ln: ln, a: a, b: b });
    }
    return function (t) {
      for (var k = 0; k < items.length; k++) {
        var it = items[k], s = Math.sin(it.ph + t), c = Math.cos(it.ph + t);
        var o1 = C + s * A, o2 = C - s * A, base = vertical ? 5 : 6, dr = vertical ? 2 : 2.5;
        var p1 = vertical ? ["x", "y"] : ["y", "x"];
        it.ln.setAttribute(p1[0] + "1", o1); it.ln.setAttribute(p1[0] + "2", o2);
        it.ln.setAttribute(p1[1] + "1", it.pos); it.ln.setAttribute(p1[1] + "2", it.pos);
        it.a.setAttribute("c" + p1[0], o1); it.a.setAttribute("c" + p1[1], it.pos);
        it.b.setAttribute("c" + p1[0], o2); it.b.setAttribute("c" + p1[1], it.pos);
        it.a.setAttribute("r", (base + c * dr).toFixed(2)); it.b.setAttribute("r", (base - c * dr).toFixed(2));
        it.a.setAttribute("opacity", (0.55 + 0.45 * c).toFixed(2)); it.b.setAttribute("opacity", (1 - 0.45 * c).toFixed(2));
      }
    };
  }
  var draws = Array.prototype.map.call(el.querySelectorAll("[data-helix]"), build);
  var bar = el.querySelector(".adn-bar i"), prog = 0;
  function loop(now) {
    var t = reduce ? 0 : (now - start) / 700;
    for (var i = 0; i < draws.length; i++) draws[i](t);
    prog = Math.min((now - start) / MIN * 100, ready ? 100 : 88); if (bar) bar.style.width = prog.toFixed(1) + "%";
    level += (prog / 100 - level) * (reduce ? 1 : 0.2);
    for (var f = 0; f < fills.length; f++) {
      var pos = (-(((now - start) / 900 + f * 0.3) % 0.9)).toFixed(3) + "em " + (-0.05 - level * 0.92).toFixed(3) + "em";
      fills[f].style.webkitMaskPosition = pos; fills[f].style.maskPosition = pos;
    }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  function done() {
    if (closed) return; closed = true;
    ready = true;
    var wait = Math.max(0, MIN - (performance.now() - start)) + 200;
    setTimeout(function () {
      el.classList.add("done");
      document.documentElement.classList.remove("adn-loading");
      setTimeout(function () { cancelAnimationFrame(raf); if (el.parentNode) el.parentNode.removeChild(el); }, 450);
    }, wait);
  }
  window.ADNLoader = { done: done };
  setTimeout(done, 5000); // por si la hoja tarda demasiado
})();
