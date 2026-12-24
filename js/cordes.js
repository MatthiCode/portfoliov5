/* ==========================================================================
   Page « Corde de mains » : sept cordes à gratter avec la souris ou le doigt.
   Même principe que le projet : une ligne de points suit l'équation d'onde,
   la longueur donne la note, et tout reste sur une gamme pentatonique.
   ========================================================================== */
(() => {
  "use strict";
  const boite = document.getElementById("cordes");
  if (!boite) return;
  const cv = boite.querySelector("canvas"), ctx = cv.getContext("2d"), son = boite.querySelector("button");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = 90, NOTES = [0, 2, 4, 7, 9, 12, 14], TEINTES = [345, 18, 46, 82, 165, 200, 268];
  let W = 0, H = 0, cordes = [], ac = null, visible = false, dernier = null, prochain = 0;

  const taille = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const vieux = cordes;
    // en éventail : de la plus longue (grave) à la plus courte (aiguë)
    cordes = NOTES.map((n, i) => {
      const x = W * (0.13 + (0.74 * i) / (NOTES.length - 1)), l = H * (0.76 - i * 0.065), pente = W * 0.05;
      return { A: { x: x - pente, y: H * 0.47 + l / 2 }, B: { x: x + pente, y: H * 0.47 - l / 2 }, n, h: TEINTES[i], u: vieux[i] ? vieux[i].u : new Float32Array(N + 1), v: vieux[i] ? vieux[i].v : new Float32Array(N + 1), e: 0 };
    });
  };

  const note = (c, force) => {
    if (!ac) return;
    const t = ac.currentTime, f = 196 * Math.pow(2, c.n / 12), g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.setValueAtTime(Math.min(8000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + 1.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 + force * 0.16, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
    [["triangle", 1, 1], ["sine", 2, 0.35]].forEach(([type, m, a]) => {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = type; o.frequency.value = f * m; og.gain.value = a; o.connect(og).connect(lp); o.start(t); o.stop(t + 2.1);
    });
    lp.connect(g).connect(ac.destination);
  };
  const pince = (c, t, amp) => {
    const k = Math.max(3, Math.min(N - 3, Math.round(t * N)));
    for (let i = 1; i < N; i++) c.u[i] += amp * (i < k ? i / k : (N - i) / (N - k));
  };

  // de quel côté de chaque corde est le pointeur ? s'il change de côté, la corde est grattée
  const passe = (x, y) => {
    if (dernier) cordes.forEach((c) => {
      const dx = c.B.x - c.A.x, dy = c.B.y - c.A.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      const d0 = (dernier.x - c.A.x) * nx + (dernier.y - c.A.y) * ny, d1 = (x - c.A.x) * nx + (y - c.A.y) * ny;
      if (d0 === 0 || Math.sign(d0) === Math.sign(d1)) return;
      const k = d0 / (d0 - d1), px = dernier.x + (x - dernier.x) * k, py = dernier.y + (y - dernier.y) * k;
      const t = ((px - c.A.x) * dx + (py - c.A.y) * dy) / (L * L);
      if (t < 0.03 || t > 0.97) return;
      const v = Math.min(1, Math.abs(d1 - d0) / 70);
      pince(c, t, Math.sign(d1 - d0) * (9 + v * 26)); note(c, v); prochain = performance.now() + 5000;
    });
    dernier = { x, y };
  };
  const ou = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointerdown", (e) => { dernier = null; passe(...ou(e)); });
  cv.addEventListener("pointermove", (e) => (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach((q) => passe(...ou(q))));
  ["pointerleave", "pointerup", "pointercancel"].forEach((t) => cv.addEventListener(t, (e) => { if (t === "pointerleave" || e.pointerType !== "mouse") dernier = null; }));

  son.addEventListener("click", () => {
    if (ac) { ac.close(); ac = null; } else ac = new (window.AudioContext || window.webkitAudioContext)();
    son.setAttribute("aria-pressed", !!ac);
    son.querySelector("span").textContent = ac ? "Couper le son" : "Activer le son";
    if (ac) cordes.forEach((c, i) => setTimeout(() => { pince(c, 0.4, 18); note(c, 0.4); }, i * 90));
  });

  const pas = (c) => {
    for (let s = 0; s < 3; s++) {
      for (let i = 1; i < N; i++) c.v[i] += 0.3 * (c.u[i - 1] - 2 * c.u[i] + c.u[i + 1]);
      let e = 0;
      for (let i = 1; i < N; i++) { c.v[i] *= 0.9962; c.u[i] += c.v[i]; e += Math.abs(c.u[i]); }
      c.e = e / N;
    }
  };
  const trace = (c) => {
    const dx = c.B.x - c.A.x, dy = c.B.y - c.A.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, lueur = Math.min(1, c.e / 5);
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const t = i / N; ctx.lineTo(c.A.x + dx * t + nx * c.u[i], c.A.y + dy * t + ny * c.u[i]); }
    ctx.globalCompositeOperation = "lighter"; ctx.lineCap = ctx.lineJoin = "round";
    [[30, 0.07], [15, 0.14], [7, 0.34]].forEach(([w, a]) => { ctx.strokeStyle = `hsla(${c.h},100%,62%,${a * (0.5 + lueur * 1.5)})`; ctx.lineWidth = w; ctx.stroke(); });
    ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.6; ctx.stroke();
    [c.A, c.B].forEach((q) => { ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, 7); ctx.fillStyle = "#0d0f1a"; ctx.fill(); ctx.stroke(); });
  };
  const image = (now) => {
    if (visible && !document.hidden) {
      // laissées seules, elles se rappellent à toi
      if (!calme && now > prochain) { prochain = now + 4200; cordes.forEach((c, i) => setTimeout(() => pince(c, 0.35, 15), i * 95)); }
      ctx.clearRect(0, 0, W, H); cordes.forEach((c) => { pas(c); trace(c); });
    }
    requestAnimationFrame(image);
  };
  taille(); window.addEventListener("resize", taille);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; }).observe(boite);
  requestAnimationFrame(image);
})();
