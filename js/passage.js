/* ==========================================================================
   Passer d'une page à l'autre à travers la fleur.
   1. Au clic, une fleur aux couleurs du projet s'ouvre depuis le doigt et couvre l'écran.
   2. La page suivante démarre sous la même couleur (petit script dans son <head>),
      puis une deuxième fleur s'ouvre dedans et la laisse apparaître.
   Aucune fonction récente du navigateur n'est nécessaire.
   ========================================================================== */
(() => {
  "use strict";
  const CLE = "matth-passage", racine = document.documentElement;
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ACCUEIL = { green: "#143100", yellow: "#e4c900", brown: "#b36800", navy: "#000231" };
  const PAS = 220, CREUX = Math.min(...Fleur.R); // contour lissé : en plein écran, le moindre angle se verrait
  let voile = null, parti = false;

  // contour de la fleur : centre, échelle, rotation
  const fleur = (x, y, k, tour) => {
    const pts = [];
    for (let i = 0; i <= PAS; i++) {
      const b = (i / PAS) * Math.PI * 2, a = b + tour, r = Fleur.lisse(b) * k;
      pts.push(`${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`);
    }
    return pts.join(",");
  };
  // échelle à partir de laquelle la fleur couvre tout l'écran depuis ce point
  const pleine = (x, y) => (Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / CREUX) * 1.04;
  const pose = (couleur) => {
    if (!voile) { voile = document.createElement("div"); voile.className = "voile"; voile.setAttribute("aria-hidden", "true"); document.body.append(voile); }
    voile.style.background = couleur; voile.style.clipPath = "";
    return voile;
  };
  const retire = () => { if (voile) { voile.remove(); voile = null; } parti = false; };

  /* ---------- Départ ---------- */
  const couleurDe = (a) => {
    if (a.dataset.fond) return a.dataset.fond;
    const carte = a.closest(".carte");
    if (carte) return getComputedStyle(carte).getPropertyValue("--fond").trim();
    return ACCUEIL[racine.dataset.theme || racine.dataset.season] || "#000231";
  };
  const interne = (a) => a && !a.target && !a.hasAttribute("download") && a.origin === location.origin && a.pathname !== location.pathname && /(\/|\.html)$/.test(a.pathname);
  const part = (a, x, y) => {
    parti = true;
    const couleur = couleurDe(a), o = { t: 0 }, max = pleine(x, y);
    const v = pose(couleur), trace = () => { v.style.clipPath = `polygon(${fleur(x, y, Math.max(0.001, o.t * max), (1 - o.t) * -1.4)})`; };
    trace();
    gsap.to(o, {
      t: 1, duration: 0.62, ease: "power2.in", onUpdate: trace,
      onComplete: () => {
        v.style.clipPath = "";
        try { sessionStorage.setItem(CLE, JSON.stringify({ c: couleur, t: Date.now() })); } catch (_) {}
        location.href = a.href;
        setTimeout(() => { if (parti && !document.hidden) revele(); }, 9000); // la page ne vient pas : on rend la main
      },
    });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (calme || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !interne(a)) return;
    e.preventDefault();
    if (parti) return;
    let { clientX: x, clientY: y } = e;
    if (!e.detail || (!x && !y)) { const r = a.getBoundingClientRect(); x = r.left + r.width / 2; y = Math.min(innerHeight, Math.max(0, r.top + r.height / 2)); } // au clavier
    part(a, x, y);
  });

  // la page est demandée dès qu'on approche du lien : au clic, elle est déjà là
  const vues = new Set();
  const prepare = (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!interne(a) || vues.has(a.pathname) || (navigator.connection && navigator.connection.saveData)) return;
    vues.add(a.pathname);
    fetch(a.pathname, { priority: "low" }).catch(() => {});
  };
  ["pointerover", "touchstart", "focusin"].forEach((t) => document.addEventListener(t, prepare, { passive: true }));

  /* ---------- Arrivée ---------- */
  const revele = () => {
    if (!voile) return;
    const v = voile, x = innerWidth / 2, y = innerHeight * 0.46, max = pleine(x, y), o = { t: 0 };
    const trace = () => { v.style.clipPath = `polygon(evenodd, -5px -5px, ${innerWidth + 5}px -5px, ${innerWidth + 5}px ${innerHeight + 200}px, -5px ${innerHeight + 200}px, -5px -5px, ${fleur(x, y, Math.max(0.001, o.t * max), o.t * 1.4)}, -5px -5px)`; };
    v.style.pointerEvents = "none";
    gsap.to(o, { t: 1, duration: 0.95, ease: "power2.inOut", onUpdate: trace, onComplete: retire });
  };
  if (racine.classList.contains("arrive")) {
    pose(racine.style.getPropertyValue("--voile"));
    racine.classList.remove("arrive");
    // on attend la police pour que le titre soit prêt, mais jamais plus d'une seconde
    Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 1000))]).then(() => requestAnimationFrame(revele));
  }
  // retour arrière : la page est rendue telle qu'on l'a quittée, donc couverte
  window.addEventListener("pageshow", (e) => { if (e.persisted && voile) { parti = false; revele(); } });
})();
