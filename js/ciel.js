/* ==========================================================================
   Le ciel de Lannion et la saison.
   1. Ciel.accueil(hero) : le fond de l'accueil suit la vraie hauteur du soleil à Lannion.
      Pour voir une autre heure : ajoute ?heure=22 à l'adresse (ou ?heure=7:30).
   2. Ciel.meteo(canvas) : neige, pétales, pollen ou feuilles, qui s'écartent sous le doigt.
   ========================================================================== */
window.Ciel = (() => {
  "use strict";
  const racine = document.documentElement, RAD = Math.PI / 180, TAU = Math.PI * 2;
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const hasard = (a, b) => a + Math.random() * (b - a);

  /* ---------- 1. Le soleil ---------- */
  const heure = () => {
    const d = new Date(), m = /[?&]heure=(\d{1,2})(?:[:h.](\d{2}))?/.exec(location.search);
    if (!m) return d;
    const [h, mn] = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" }).format(d).split(":").map(Number);
    return new Date(+d + ((m[1] % 24) * 60 + (+m[2] || 0) - h * 60 - mn) * 6e4);
  };
  // hauteur du soleil au-dessus de l'horizon, en degrés (formule simplifiée, précise au degré près)
  const soleil = (date = heure(), lat = 48.73, lon = -3.46) => {
    const j = +date / 864e5 - 10957.5, g = (357.529 + 0.98560028 * j) * RAD, q = 280.459 + 0.98564736 * j;
    const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
    const ad = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
    const h = ((18.697374558 + 24.06570982441908 * j) % 24) * 15 * RAD + lon * RAD - ad;
    return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(h)) / RAD;
  };
  // hauteur du soleil, haut du ciel, horizon, étoiles
  const CIELS = [
    [-18, [3, 5, 30], [16, 21, 74], 1], [-9, [10, 14, 56], [52, 42, 108], 0.8], [-5.2, [46, 46, 120], [122, 66, 128], 0.25],
    [-3, [146, 146, 220], [255, 186, 162], 0], [1, [186, 200, 247], [255, 216, 180], 0], [7, [206, 223, 255], [255, 241, 222], 0], [14, [210, 228, 255], [255, 255, 255], 0],
  ];
  const mele = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const teintes = (h) => {
    let i = 0;
    while (i < CIELS.length - 2 && h > CIELS[i + 1][0]) i++;
    const a = CIELS[i], b = CIELS[i + 1], t = borne((h - a[0]) / (b[0] - a[0]));
    return { haut: mele(a[1], b[1], t), bas: mele(a[2], b[2], t), etoiles: a[3] + (b[3] - a[3]) * t, nuit: h < -4.2 };
  };
  const css = (c) => `rgb(${c.map(Math.round).join(",")})`;

  /* ---------- 2. La saison ---------- */
  const SAISONS = { navy: "neige", green: "petales", yellow: "pollen", brown: "feuilles" };
  const chemin = (d) => new Path2D(d);
  const DESSINS = {
    petale: chemin("M0 -9C6 -8 8 -1 5 5C3.4 8.4 1.4 8.6 0 7C-1.4 8.6 -3.4 8.4 -5 5C-8 -1 -6 -8 0 -9Z"),
    feuille: chemin("M0 -11C5.5 -7.5 7.5 -1.5 5.4 3.6C4.2 6.6 2 8.4 .6 9L.5 13L-.5 13L-.6 9C-2 8.4 -4.2 6.6 -5.4 3.6C-7.5 -1.5 -5.5 -7.5 0 -11Z"),
    fleur: (() => { const p = new Path2D(), R = Fleur.R; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = R[(i * 3) % R.length] / 9; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.arc(0, 0, 2.9, 0, TAU, true); return p; })(),
  };
  const PALETTES = {
    neige: { jour: ["#8c99e6", "#a3aeea", "#7c89dc"], nuit: ["#ffffff", "#dfe5ff", "#ffffff"] },
    petales: { jour: ["#f7a8c4", "#fbc3d6", "#ee8fb2"], nuit: ["#ffc4d8", "#ffdbe7", "#f7a8c4"] },
    feuilles: { jour: ["#c8720a", "#e09a2b", "#9a4b12", "#d5561c"], nuit: ["#ffab45", "#ffc979", "#e67f2e", "#ff8b4d"] },
    pollen: { jour: ["#e4c900", "#f2dc4a", "#cfa800"], nuit: ["#fff27a", "#eaff7a", "#ffe14d"] },
  };

  // pointeur partagé par tous les canvas, en coordonnées de la fenêtre
  const doigt = { x: -999, y: -999, vx: 0, vy: 0, t: 0, coup: 0 };
  const bouge = (x, y) => {
    const n = performance.now(), dt = Math.max(8, n - doigt.t) / 1000;
    if (n - doigt.t < 120) { doigt.vx = borne((x - doigt.x) / dt, -2600, 2600); doigt.vy = borne((y - doigt.y) / dt, -2600, 2600); } else doigt.vx = doigt.vy = 0;
    doigt.x = x; doigt.y = y; doigt.t = n;
  };
  window.addEventListener("pointermove", (e) => bouge(e.clientX, e.clientY), { passive: true });
  window.addEventListener("touchmove", (e) => bouge(e.touches[0].clientX, e.touches[0].clientY), { passive: true }); // continue pendant le défilement
  window.addEventListener("pointerdown", (e) => { bouge(e.clientX, e.clientY); doigt.coup = 1; }, { passive: true });

  const meteo = (canvas, { densite = 1, teinte = null, etoiles = false } = {}) => {
    const x = canvas.getContext("2d");
    let fixe = teinte && teinte();
    let W = 0, H = 0, dpr = 1, genre = "", grains = [], astres = [], T = Math.random() * 50, lent = 0, part = 1;
    const seme = (g, partout) => {
      const z = Math.pow(Math.random(), 2.2) * 1.7 + 0.55; // proximité : peu de gros, beaucoup de petits
      const monte = genre === "pollen";
      Object.assign(g, {
        z, x: hasard(-0.05, 1.05) * W, y: partout ? Math.random() * H : monte ? H + 20 : -30, vx: 0, vy: 0,
        chute: { neige: hasard(26, 46), petales: hasard(30, 48), feuilles: hasard(38, 62), pollen: -hasard(9, 22) }[genre] * z,
        balance: hasard(0.5, 1.3), ph: Math.random() * TAU, rot: Math.random() * TAU, vr: hasard(-1, 1) * (genre === "feuilles" ? 1.5 : 0.8),
        c: Math.floor(Math.random() * 4), orne: Math.random() < 0.34,
      });
      return g;
    };
    const change = () => {
      fixe = teinte && teinte();
      const g = SAISONS[racine.dataset.theme || racine.dataset.season] || "neige";
      if (g === genre) return;
      genre = g; remplit();
    };
    const remplit = () => {
      if (!W) return;
      const par = { neige: 6800, petales: 13000, feuilles: 16000, pollen: 10500 }[genre];
      const n = Math.round(Math.min(170, (W * H) / par) * densite * part);
      grains = Array.from({ length: n }, () => seme({}, true));
    };
    const taille = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      const neuf = Math.abs(w - W) > 2 || Math.abs(h - H) > 200;
      W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (neuf) remplit();
      if (etoiles) astres = Array.from({ length: Math.round(Math.min(110, (W * H) / 11000)) }, () => ({ x: Math.random() * W, y: Math.pow(Math.random(), 1.3) * H * 0.82, r: Math.pow(Math.random(), 3) * 1.5 + 0.5, ph: Math.random() * TAU, v: hasard(0.6, 2.2) }));
    };
    // zoom et voile : pendant la traversée, les flocons passent à côté de nous puis s'effacent
    const dessine = (dt, { nuit = false, ciel = 0, zoom = 1, voile = 1 } = {}) => {
      if (!W) taille();
      if (!W) return;
      T += dt;
      // appareil lent : moins de grains plutôt qu'une page qui saccade
      lent = dt > 0.026 ? lent + 1 : Math.max(0, lent - 0.5);
      if (lent > 70 && part > 0.4) { part *= 0.6; lent = 0; grains.length = Math.round(grains.length * 0.6); }
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height);
      const bx = canvas.getBoundingClientRect(), coup = doigt.coup, frais = performance.now() - doigt.t < 90;
      const px = doigt.x - bx.left, py = doigt.y - bx.top, rayon = coup ? 300 : 150;
      if (etoiles && ciel > 0.02) {
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = "#fff";
        astres.forEach((a) => { x.globalAlpha = ciel * (0.45 + 0.4 * Math.sin(T * a.v + a.ph)); x.beginPath(); x.arc(a.x, a.y, a.r, 0, TAU); x.fill(); });
      }
      if (voile <= 0.01) { x.globalAlpha = 1; return; }
      const vent = Math.sin(T * 0.23) * 16 + Math.sin(T * 0.61 + 2) * 8 + (genre === "feuilles" || genre === "petales" ? 16 : 4);
      const pal = PALETTES[genre][nuit ? "nuit" : "jour"], ox = W / 2, oy = H / 2;
      grains.forEach((g) => {
        const dx = g.x - px, dy = g.y - py, d = Math.hypot(dx, dy) || 1;
        if (d < rayon && (frais || coup)) {
          const f = Math.pow(1 - d / rayon, 2);
          g.vx += (dx / d) * f * (coup ? 620 : 2100 * dt) + doigt.vx * f * dt * 2.4;
          g.vy += (dy / d) * f * (coup ? 620 : 2100 * dt) + doigt.vy * f * dt * 2.4;
          g.vr += f * (dx > 0 ? 1 : -1) * dt * 26;
        }
        const k = Math.exp(-1.9 * dt); g.vx *= k; g.vy *= k; g.vr *= Math.exp(-0.25 * dt);
        g.x += (g.vx + vent * g.z + Math.sin(T * g.balance + g.ph) * 20 * g.z) * dt;
        g.y += (g.vy + g.chute * (genre === "feuilles" ? 1 + 0.5 * Math.sin(T * g.balance * 2 + g.ph) : 1)) * dt;
        g.rot += (g.vr + (genre === "neige" ? 0 : Math.sin(T * g.balance + g.ph) * 0.7)) * dt;
        if (g.y > H + 34 || g.y < -44) seme(g, false);
        if (g.x > W + 40) g.x = -36; else if (g.x < -40) g.x = W + 36;

        const s = zoom, X = ox + (g.x - ox) * s, Y = oy + (g.y - oy) * s;
        if (X < -40 || Y < -40 || X > W + 40 || Y > H + 40) return;
        x.fillStyle = fixe || pal[g.c % pal.length];
        let a = voile * borne(0.35 + g.z * 0.42, 0, 0.95) * (teinte ? 0.42 : 1);
        if (genre === "neige" && !g.orne) {
          x.globalAlpha = a; x.setTransform(dpr, 0, 0, dpr, 0, 0);
          x.beginPath(); x.arc(X, Y, 2.7 * g.z * s, 0, TAU); x.fill(); return;
        }
        if (genre === "pollen") {
          a *= nuit ? 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(T * g.balance * 1.6 + g.ph)), 2) : 0.75; // la nuit : des lucioles
          x.setTransform(dpr, 0, 0, dpr, 0, 0);
          x.globalAlpha = a * 0.22; x.beginPath(); x.arc(X, Y, 8 * g.z * s, 0, TAU); x.fill();
          x.globalAlpha = a; x.beginPath(); x.arc(X, Y, 2.5 * g.z * s, 0, TAU); x.fill(); return;
        }
        // pétales, feuilles et flocons en fleur : ils tournent et se retournent en tombant
        const e = g.z * s * dpr * { neige: 0.88, petales: 1.35, feuilles: 1.4 }[genre], c = Math.cos(g.rot), i = Math.sin(g.rot);
        const plat = genre === "neige" ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(T * g.balance * 1.3 + g.ph));
        x.globalAlpha = a; x.setTransform(c * e * plat, i * e * plat, -i * e, c * e, X * dpr, Y * dpr);
        x.fill(DESSINS[genre === "neige" ? "fleur" : genre === "petales" ? "petale" : "feuille"]);
      });
      x.globalAlpha = 1;
    };
    window.addEventListener("matth:couleur", change);
    genre = SAISONS[racine.dataset.theme || racine.dataset.season] || "neige";
    taille();
    return { dessine, taille };
  };
  // un coup de vent ne dure qu'une image, partagée par tous les canvas
  const finImage = () => { doigt.coup = 0; };

  /* ---------- L'accueil ---------- */
  const accueil = (hero) => {
    const scene = hero.querySelector(".hero__scene"), meta = document.querySelector('meta[name="theme-color"]');
    let h = soleil(), base = teintes(h), vu = "", sombre = null;
    // p : avancée dans la traversée. À la fin, le jour se lève et le ciel rejoint le blanc de la page
    const maj = (p = 0) => {
      const q = borne((p - 0.84) / 0.13), t = q ? teintes(h + (15 - h) * q * q * (3 - 2 * q)) : base, blanc = borne((p - 0.92) / 0.07);
      const haut = css(mele(t.haut, [255, 255, 255], blanc)), bas = css(mele(t.bas, [255, 255, 255], blanc));
      if (haut + bas !== vu) { vu = haut + bas; scene.style.setProperty("--ciel-haut", haut); scene.style.setProperty("--ciel-bas", bas); }
      if (t.nuit !== sombre) { sombre = t.nuit; hero.classList.toggle("nuit", sombre); window.dispatchEvent(new Event("matth:ciel")); }
      return t;
    };
    maj(0);
    if (meta) {
      const barre = () => { meta.content = scrollY < innerHeight ? css(base.haut) : "#ffffff"; };
      barre(); window.addEventListener("scroll", barre, { passive: true });
    }
    const suit = () => {
      const avant = base.nuit;
      h = soleil(); base = teintes(h);
      if (base.nuit !== avant) window.dispatchEvent(new Event("matth:couleur"));
    };
    setInterval(suit, 6e4);
    return { maj, nuit: () => base.nuit, sombre: () => sombre };
  };

  return { soleil, teintes, meteo, accueil, finImage };
})();
