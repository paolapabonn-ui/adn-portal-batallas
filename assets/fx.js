// Efecto de ondas en el fondo de la portada: los puntos se iluminan y se abren
// en ondas azules (izquierda) o rojas (derecha) al pasar el mouse o tocar.
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var hero = document.querySelector(".hero");
    var cv = document.getElementById("hero-fx");
    if (!hero || !cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var W = 0, H = 0, dpr = 1, GAP = 28, ripples = [], last = 0, running = false, visible = true;
    hero.classList.add("has-fx");

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function tint(x) {
      var t = Math.min(1, Math.max(0, (x / W - 0.35) / 0.4));
      return [Math.round(143 + 112 * t), Math.round(176 - 66 * t), Math.round(255 - 135 * t)];
    }
    function add(x, y, big) {
      if (reduce) return;
      ripples.push({ x: x, y: y, r: 0, v: big ? 9 : 5.5, max: big ? Math.max(W, H) * 0.9 : 260, w: big ? 70 : 46 });
      if (ripples.length > 14) ripples.shift();
      start();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var y = GAP / 2; y < H; y += GAP) {
        for (var x = GAP / 2; x < W; x += GAP) {
          var dx = 0, dy = 0, glow = 0;
          for (var i = 0; i < ripples.length; i++) {
            var rp = ripples[i], ex = x - rp.x, ey = y - rp.y, d = Math.sqrt(ex * ex + ey * ey) || 1;
            var k = 1 - Math.abs(d - rp.r) / rp.w;
            if (k > 0) {
              var s = k * k * (1 - rp.r / rp.max);
              dx += ex / d * s * 10; dy += ey / d * s * 10; if (s > glow) glow = s;
            }
          }
          var c = tint(x), a = 0.3 + glow * 0.7, rad = 1.4 + glow * 2.6;
          ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")";
          if (glow > 0.15) { ctx.shadowColor = "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0.9)"; ctx.shadowBlur = 10 * glow; } else ctx.shadowBlur = 0;
          ctx.beginPath(); ctx.arc(x + dx, y + dy, rad, 0, 6.283); ctx.fill();
        }
      }
      ctx.shadowBlur = 0;
      for (var j = ripples.length - 1; j >= 0; j--) {
        var r = ripples[j], f = 1 - r.r / r.max, c2 = tint(r.x);
        ctx.strokeStyle = "rgba(" + c2[0] + "," + c2[1] + "," + c2[2] + "," + (0.35 * f).toFixed(3) + ")";
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke();
      }
    }
    function tick() {
      for (var j = ripples.length - 1; j >= 0; j--) {
        var r = ripples[j]; r.r += r.v;
        if (r.r >= r.max) ripples.splice(j, 1);
      }
      draw();
      if (ripples.length && visible) requestAnimationFrame(tick); else running = false;
    }
    function start() { if (!running && visible) { running = true; requestAnimationFrame(tick); } }
    function pos(e) { var b = hero.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }

    hero.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var now = performance.now(); if (now - last < 110) return; last = now;
      var p = pos(e); add(p[0], p[1], false);
    });
    hero.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a,button,input,select,label,.datepop")) return;
      var p = pos(e); add(p[0], p[1], true);
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible && ripples.length) start(); }).observe(hero);
    }
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(hero); else window.addEventListener("resize", size);
    size();
    // ondas de bienvenida
    setTimeout(function () { add(W * 0.25, H * 0.55, true); }, 500);
    setTimeout(function () { add(W * 0.8, H * 0.45, true); }, 1400);
  });
})();
