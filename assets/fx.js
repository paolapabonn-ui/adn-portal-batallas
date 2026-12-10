// Efecto de ondas en el fondo de la portada: los puntos se iluminan y se abren
// en ondas azules (izquierda) o rojas (derecha) al pasar el mouse o tocar.
// Además, puntitos de colores flotan hacia arriba todo el tiempo.
(function () {
  "use strict";
  // soft = versión suave (para el pie de página): menos puntos, más transparentes y sin hebras de ADN grandes.
  function initFx(hero, cv, soft) {
    if (!hero || !cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var W = 0, H = 0, dpr = 1, GAP = 28, ripples = [], last = 0, running = false, visible = true;
    hero.classList.add("has-fx");
    var light = soft;

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fillMotes();
      STR_MAX = soft ? (W < 700 ? 1 : 3) : (W < 700 ? 3 : 7);
      if (!strands.length) for (var q = 0; q < Math.ceil(STR_MAX / 2); q++) strands.push(strand(true));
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
    // puntitos flotantes (amarillo, azul, rojo)
    var motes = [];
    function mote(any) {
      var r = Math.random();
      return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, s: 0.8 + Math.random() * 2.4,
        v: 0.1 + Math.random() * 0.35, w: Math.random() * 6.28,
        c: r < 0.45 ? [255, 217, 61] : r < 0.75 ? [143, 176, 255] : [255, 110, 120], o: 0.3 + Math.random() * 0.55 };
    }
    function fillMotes() {
      var n = soft ? Math.round(Math.min(26, Math.max(10, W * H / 14000))) : Math.round(Math.min(70, Math.max(24, W * H / 16000)));
      while (motes.length < n) motes.push(mote(true));
      if (motes.length > n) motes.length = n;
    }
    function drawMotes(t) {
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        if (!reduce) { m.y -= m.v; m.x += Math.sin(t / 1400 + m.w) * 0.18; }
        if (m.y < -10) { motes[i] = mote(false); continue; }
        var tw = 0.65 + 0.35 * Math.sin(t / 700 + m.w * 3);
        ctx.fillStyle = "rgba(" + m.c[0] + "," + m.c[1] + "," + m.c[2] + "," + (m.o * tw).toFixed(3) + ")";
        if (m.s > 2.2) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8; } else ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, 6.283); ctx.fill();
      }
      ctx.shadowBlur = 0;
    }
    // hebras de ADN que suben despacio
    var strands = [], STR_MAX = 0;
    function strand(any) {
      return { x: W * (0.04 + Math.random() * 0.92), y: any ? H * (0.25 + Math.random() * 0.75) : H + 50, v: 0.18 + Math.random() * 0.22,
        len: 60 + Math.random() * 40, ph: Math.random() * 6.28, amp: 8 + Math.random() * 6, a: 0.45 + Math.random() * 0.3 };
    }
    function drawStrands(t) {
      if (strands.length < STR_MAX && Math.random() < 0.006) strands.push(strand(false));
      for (var i = strands.length - 1; i >= 0; i--) {
        var p = strands[i];
        if (!reduce) p.y -= p.v;
        if (p.y < -p.len) { strands.splice(i, 1); continue; }
        var fade = Math.max(0, Math.min(1, (H + 50 - p.y) / 140, p.y / (H * 0.45)));
        for (var k = 0; k <= 10; k++) {
          var yy = p.y + k * p.len / 10, ang = p.ph + t / 900 + k * 0.75, dx = Math.sin(ang) * p.amp, z = Math.cos(ang);
          ctx.globalAlpha = fade * p.a;
          ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x - dx, yy); ctx.lineTo(p.x + dx, yy); ctx.stroke();
          ctx.fillStyle = z > 0 ? "#4C7BE8" : "#FF4A52"; ctx.beginPath(); ctx.arc(p.x + dx, yy, 2.6 + z * 1, 0, 6.283); ctx.fill();
          ctx.fillStyle = z > 0 ? "#FF4A52" : "#4C7BE8"; ctx.beginPath(); ctx.arc(p.x - dx, yy, 2.6 - z * 1, 0, 6.283); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    function draw(t) {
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
          var c = tint(x), a = (soft ? 0.14 : 0.3) + glow * 0.7, rad = (soft ? 1.1 : 1.4) + glow * 2.6;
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
      drawStrands(t || performance.now());
      drawMotes(t || performance.now());
    }
    function tick(t) {
      for (var j = ripples.length - 1; j >= 0; j--) {
        var r = ripples[j]; r.r += r.v;
        if (r.r >= r.max) ripples.splice(j, 1);
      }
      draw(t);
      if (visible && !document.hidden && (!reduce || ripples.length)) requestAnimationFrame(tick); else running = false;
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
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }).observe(hero);
    }
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(hero); else window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
    size(); start();
    if (!soft) {
      // ondas de bienvenida
      setTimeout(function () { add(W * 0.25, H * 0.55, true); }, 500);
      setTimeout(function () { add(W * 0.8, H * 0.45, true); }, 1400);
    }
  }
  document.addEventListener("DOMContentLoaded", function () {
    initFx(document.querySelector(".hero"), document.getElementById("hero-fx"), false);
    // pie de página: mismo efecto, más suave
    var foot = document.querySelector(".site-footer");
    if (foot) {
      var c = document.createElement("canvas");
      c.className = "foot-fx"; c.setAttribute("aria-hidden", "true");
      foot.insertBefore(c, foot.firstChild);
      initFx(foot, c, true);
    }
  });
})();
