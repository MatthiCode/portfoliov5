/* ==========================================================================
   Matth, portfolio : animations et interactions
   GSAP + ScrollTrigger + SplitText, Lenis (défilement fluide), squircle.js
   ========================================================================== */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (reduce) gsap.globalTimeline.timeScale(60); // animations quasi instantanées

  /* ---------- Squircle : boutons, images, cartes ---------- */
  const squircle = (root = document) => {
    const els = $$("[data-squircle]", root);
    if (root !== document && root.matches && root.matches("[data-squircle]")) els.push(root);
    if (window.squirclify && els.length) window.squirclify(els);
  };
  squircle();

  /* ---------- Lenis : défilement fluide branché sur GSAP ---------- */
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const lockScroll = (on) => {
    if (lenis) on ? lenis.stop() : lenis.start();
    document.documentElement.style.overflow = on ? "hidden" : "";
  };

  let closeMenu = null; // défini plus bas
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const target = $(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      const scroll = () => (lenis ? lenis.scrollTo(target, { duration: 1.3, offset: -$("#nav").offsetHeight }) : target.scrollIntoView({ behavior: "smooth" }));
      closeMenu ? closeMenu(scroll) : scroll();
    })
  );

  /* ---------- Curseur ---------- */
  const cursor = $(".cursor");
  if (finePointer && cursor && !reduce) {
    const label = $(".cursor__label", cursor);
    const flowerEl = $(".cursor__flower", cursor);
    gsap.set(cursor, { scale: 1 / 6 });
    gsap.to(flowerEl, { rotation: 360, duration: 14, ease: "none", repeat: -1 });
    const mx = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3" });
    const my = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3" });
    let state = "";
    const setState = (s) => {
      if (s === state) return;
      state = s;
      const o = { voir: [1, 1], link: [0.34, 0.3], hide: [0.001, 0], dot: [1 / 6, 1] }[s];
      gsap.to(cursor, { scale: o[0], duration: 0.55, ease: "expo.out", overwrite: "auto" });
      gsap.to(label, { opacity: s === "voir" ? 1 : 0, duration: 0.25 });
      gsap.to(flowerEl, { opacity: o[1], duration: 0.25 });
    };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      mx(e.clientX); my(e.clientY);
      gsap.to(cursor, { opacity: 1, duration: 0.3, overwrite: "auto" });
    });
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest ? e.target : e.target.parentElement;
      const c = t.closest("[data-cursor]");
      if (c) return setState(c.dataset.cursor === "hide" ? "hide" : "voir");
      setState(t.closest("a, button, .petal") ? "link" : "dot");
    });
    document.documentElement.addEventListener("pointerleave", () => gsap.to(cursor, { opacity: 0, duration: 0.2 }));
    $$(".btn").forEach((b) => b.addEventListener("pointerenter", () => setState("hide")));
  }

  /* ---------- Pastilles « liquid glass » : la lentille glisse sous la pastille active ---------- */
  const glassDots = (box, btns, { fit = false } = {}) => {
    const lens = document.createElement("span");
    lens.className = "rail__lens";
    lens.setAttribute("aria-hidden", "true");
    box.prepend(lens);
    let at = -1, shown = true;
    // pastilles : rond parfait (largeur = hauteur) centré sur la pastille ; liens (fit) : la lentille épouse le lien
    const target = (i) => {
      const b = btns[i];
      if (fit) return { x: b.offsetLeft, w: b.offsetWidth };
      const w = lens.offsetHeight || 28;
      return { x: b.offsetLeft + b.offsetWidth / 2 - w / 2, w };
    };
    const move = (i, instant) => {
      const { x, w } = target(i);
      if (instant || at < 0 || !shown || reduce) {
        gsap.killTweensOf(lens, "x,width,scaleY");
        gsap.set(lens, { x, width: w, scaleY: 1 });
        if (!shown) { shown = true; gsap.to(lens, { opacity: 1, duration: 0.35, overwrite: "auto" }); }
        at = i; return;
      }
      if (i === at) return;
      at = i;
      const x0 = gsap.getProperty(lens, "x"), w0 = gsap.getProperty(lens, "width");
      gsap.killTweensOf(lens, "x,width,scaleY");
      // la lentille s'étire et s'aplatit jusqu'à la nouvelle cible, puis se resserre comme une goutte
      gsap.timeline()
        .to(lens, { x: Math.min(x0, x), width: Math.abs(x - x0) + Math.max(w0, w), scaleY: 0.82, duration: 0.3, ease: "power2.out" })
        .to(lens, { x, width: w, scaleY: 1, duration: 0.95, ease: "elastic.out(1, 0.55)" });
    };
    const hide = (instant) => {
      if (!shown && !instant) return;
      shown = false;
      gsap.to(lens, { opacity: 0, duration: instant ? 0 : 0.3, overwrite: "auto" });
    };
    return { move, hide, current: () => at };
  };

  if (window.CSS && CSS.supports && CSS.supports("backdrop-filter", "url(#lg)") && /Chrome\//.test(navigator.userAgent)) {
    document.documentElement.classList.add("lg-refract");
  }
  // le ciel de l'accueil est posé tout de suite, avant même que les polices arrivent (js/ciel.js)
  const ciel = $(".hero") && Ciel.accueil($(".hero"));
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- Accueil : la fleur en 3D, puis la traversée ---------- */
  const initHero = () => {
    const hero = $(".hero");
    if (!hero) return;
    const scene = $(".hero__scene", hero), toile = $(".hero__toile", hero), place = $(".hero__a", hero);
    const lettres = $$(".hero__l", hero), bas = $(".hero__bas", hero), dire = $(".hero__dire", hero), logo = $(".logo");
    const f = window.Fleur && Fleur.creer(toile);
    const lettresI = $$(".hero__l i", hero);
    const teinte = () => getComputedStyle(hero).getPropertyValue("--accent").trim(); // la nuit, la fleur devient claire
    const toileAir = document.createElement("canvas");
    toileAir.className = "hero__air"; toileAir.setAttribute("aria-hidden", "true");
    toile.after(toileAir);
    const air = Ciel.meteo(toileAir, { etoiles: true });
    if (reduce) air.dessine(0, { ciel: ciel.maj(0).etoiles, voile: 0 }); // animations réduites : les étoiles, sans rien qui tombe
    if (!f) { // pas de WebGL : la mascotte dessinée reste en place
      gsap.from(lettresI, { yPercent: 110, duration: 1.2, stagger: 0.08, ease: "expo.out" });
      gsap.from($(".mascot", place), { scale: 0, rotation: -200, transformOrigin: "50% 50%", duration: 1.3, ease: "back.out(1.5)" });
      let vu = true;
      new IntersectionObserver(([x]) => { vu = x.isIntersecting; }).observe(scene);
      if (!reduce) gsap.ticker.add((_, ms) => { if (vu && !document.hidden) air.dessine(Math.min(ms / 1000, 0.05), { nuit: ciel.nuit(), ciel: ciel.maj(0).etoiles }); });
      return;
    }
    hero.classList.add("en-3d");
    if (!reduce) hero.classList.add("traverse");
    f.couleur(teinte());

    // mesures, au repos : où est la place de la fleur dans le mot, et quelle taille elle a
    let M = null, p = 0, vue = innerHeight; // vue : hauteur visible, qui change quand la barre du navigateur se replie
    // sur tablette et mobile, l'écran grandit quand cette barre se replie : la scène doit toujours le couvrir
    const couvre = () => {
      if (!hero.classList.contains("traverse") || innerHeight <= scene.offsetHeight) return false;
      scene.style.height = `${Math.ceil(innerHeight)}px`;
      return true;
    };
    const portee = () => { M.fin = (Math.hypot(M.w / 2, Math.max(M.h - innerHeight / 2, M.h / 2)) / f.TROU) * 1.12; }; // échelle à laquelle le trou couvre tout l'écran
    const mesure = () => {
      scene.style.height = "";
      couvre();
      f.taille(); air.taille();
      gsap.set([...lettres, dire], { clearProps: "transform" });
      const b = scene.getBoundingClientRect(), a = place.getBoundingClientRect();
      const s = a.width / 136;
      M = { w: b.width, h: b.height, x: a.left - b.left + a.width / 2 + 2.9 * s, y: a.top - b.top + a.height / 2 + 5.7 * s, s };
      portee();
      M.l = lettres.map((l) => { const r = l.getBoundingClientRect(); return r.left - b.left + r.width / 2 - M.x; });
      const r = document.createRange(); r.selectNodeContents(dire);
      const d = r.getBoundingClientRect(); M.dire = Math.hypot(d.width, d.height) / 2;
    };

    // pointeur : elle regarde, s'incline, et ses pétales bougent sur le passage
    const ptr = { x: 0, y: 0, vu: false, t: -9 };
    let horloge = 0, sur = -1;
    const local = (e) => { const b = scene.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    window.addEventListener("pointermove", (e) => {
      if (!M || p > 0.5) return;
      const [x, y] = local(e), dx = x - ptr.x, dy = y - ptr.y;
      const i = f.touche(x, y);
      if (ptr.vu && i >= 0 && i < 5 && e.pointerType === "mouse") f.pousse(i, borne(dx * 7, -170, 170), borne(dy * 7, -170, 170), -14);
      if ((i >= 0) !== (sur >= 0)) scene.style.cursor = i >= 0 ? "pointer" : "";
      sur = i; ptr.x = x; ptr.y = y; ptr.vu = true; ptr.t = horloge;
    }, { passive: true });

    // clic : un pétale s'enfonce et de petites fleurs jaillissent ; sur le visage, elle tourne sur elle-même
    let cligne = 1;
    const jaillit = (x, y) => {
      if (reduce) return;
      for (let i = 0; i < 9; i++) {
        const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        el.setAttribute("class", "petite"); el.setAttribute("aria-hidden", "true");
        el.innerHTML = '<use href="#flower"/>';
        scene.append(el);
        const a = (i / 9) * Math.PI * 2 + Math.random(), d = 90 + Math.random() * 190, t = 0.9 + Math.random() * 0.6;
        gsap.set(el, { x, y, scale: 0 });
        gsap.timeline({ onComplete: () => el.remove() })
          .to(el, { x: x + Math.cos(a) * d, duration: t, ease: "power2.out" }, 0)
          .to(el, { y: y + Math.sin(a) * d * 0.8 - 60, duration: t * 0.45, ease: "power2.out" }, 0)
          .to(el, { y: y + Math.sin(a) * d * 0.8 + 260, duration: t * 0.9, ease: "power2.in" }, t * 0.45)
          .to(el, { scale: 0.5 + Math.random() * 0.8, rotation: 200 * (Math.random() - 0.5), duration: 0.35, ease: "back.out(2)" }, 0)
          .to(el, { scale: 0, duration: 0.35, ease: "power2.in" }, t);
      }
    };
    scene.addEventListener("click", (e) => {
      if (p > 0.12 || e.target.closest("a, button")) return;
      const [x, y] = local(e), i = f.touche(x, y);
      if (i < 0) return;
      if (i === 5) { f.sursaute(); f.tourne(11); } else f.pince(i);
      jaillit(x, y);
      cligne = 0.12;
    });

    let couleurVue = teinte();
    window.addEventListener("matth:ciel", () => { if (ciel.sombre() === ciel.nuit()) { couleurVue = teinte(); f.couleur(couleurVue); } });
    window.addEventListener("matth:couleur", () => {
      const mix = gsap.utils.interpolate(couleurVue, teinte()), o = { t: 0 };
      couleurVue = teinte();
      gsap.to(o, { t: 1, duration: 0.7, ease: "power2.inOut", onUpdate: () => f.couleur(mix(o.t)) });
      f.sursaute(); f.tourne(6);
    });

    // éclosion : les pétales s'ouvrent l'un après l'autre
    const ne = { t: reduce ? 1 : 0 };
    if (!reduce) {
      f.etat.eclosion = [0, 0, 0, 0, 0];
      gsap.to(ne, { t: 1, duration: 0.9, ease: "back.out(1.5)" });
      [3, 4, 0, 1, 2].forEach((i, k) => gsap.to(f.etat.eclosion, { [i]: 1, duration: 1.1, delay: 0.25 + k * 0.11, ease: "elastic.out(1, 0.55)" }));
      gsap.from(lettresI, { yPercent: 115, duration: 1.3, delay: 0.35, stagger: 0.09, ease: "expo.out" });
      gsap.from(bas.children, { y: 34, opacity: 0, duration: 1.1, delay: 0.75, stagger: 0.09, ease: "expo.out", clearProps: "opacity,transform" });
      f.tourne(-5);
    }

    const image = (dt) => {
      const haut = hero.classList.contains("traverse") ? innerHeight : M.h;
      vue = dt ? vue + (haut - vue) * (1 - Math.exp(-9 * dt)) : haut;
      const z = doux(borne(p / 0.86)), s = M.s * Math.pow(M.fin / M.s, z), g = s / M.s, e = f.etat;
      const c = doux(borne(p / 0.5)), calme = 1 - borne(p / 0.35);
      const repos = horloge - ptr.t > 2.5 || !ptr.vu;
      const rx = repos ? Math.sin(horloge * 0.7) * 0.5 : borne((ptr.x - M.x) / (M.w * 0.45), -1, 1);
      const ry = repos ? Math.sin(horloge * 0.9 + 1) * 0.35 : borne((ptr.y - M.y) / (M.h * 0.5), -1, 1);
      e.x = M.x + (M.w / 2 - M.x) * c; e.y = M.y + (vue / 2 - M.y) * c; e.s = s * ne.t;
      e.lacet = rx * 0.5 * calme; e.tangage = -ry * 0.42 * calme;
      e.regardX = rx; e.regardY = ry;
      e.roulis = Math.sin(horloge * 0.5) * 0.05 * calme + p * 0.9;
      const pau = horloge % 4.6; // clignement
      const vise = pau > 4.42 ? 0.1 : 1;
      cligne += ((reduce ? 1 : vise) - cligne) * (1 - Math.exp(-22 * dt));
      e.yeux = cligne * (1 - borne((p - 0.1) / 0.14));
      f.dessine(dt);
      const c2 = ciel.maj(p);
      if (dt) air.dessine(dt, { nuit: ciel.nuit(), ciel: c2.etoiles, zoom: 1 + z * 5, voile: 1 - borne((p - 0.12) / 0.4) });
      if (hero.classList.contains("traverse")) {
        lettres.forEach((l, i) => gsap.set(l, { x: M.l[i] * (g - 1) + (e.x - M.x), y: e.y - M.y, scale: Math.min(g, 2.4) }));
        // la phrase grandit au fond du trou, toujours plus petite que lui
        const k = Math.min(1, (f.TROU * 0.9 * s) / M.dire);
        gsap.set(dire, { x: e.x - M.w / 2, y: e.y - M.h / 2, scale: k, opacity: borne((p - 0.24) / 0.07) });
      }
    };

    let visible = true, sale = true;
    mesure();
    // le canvas ne travaille que quand on le voit
    new IntersectionObserver(([x]) => { visible = x.isIntersecting; }).observe(scene);
    if (!reduce) {
      window.addEventListener("resize", () => {
        if (couvre()) { M.h = scene.offsetHeight; f.taille(); image(0.001); }
        air.taille();
        portee(); sale = true;
      });
      ScrollTrigger.create({
        trigger: hero, start: "top top", end: "bottom bottom",
        onUpdate: (st) => {
          p = st.progress; sale = true;
          gsap.set(bas, { autoAlpha: 1 - borne(p / 0.09), y: -p * 260 });
          toile.style.visibility = p > 0.9 ? "hidden" : "visible";
        },
        onRefresh: (st) => { p = 0; mesure(); p = st.progress; sale = true; },
      });
      gsap.set(logo, { autoAlpha: 0, y: -14 });
      ScrollTrigger.create({
        trigger: hero, start: "top+=120 top", end: "max",
        onToggle: (st) => gsap.to(logo, { autoAlpha: st.isActive ? 1 : 0, y: st.isActive ? 0 : -14, duration: 0.5, ease: "power3.out", overwrite: "auto" }),
      });
      gsap.ticker.add((_, ms) => {
        if (!visible || document.hidden || (p > 0.9 && !sale)) return;
        const dt = Math.min(ms / 1000, 0.05);
        horloge += dt; image(dt); sale = false;
      });
    } else {
      image(0);
      window.addEventListener("resize", () => { mesure(); image(0); });
      window.addEventListener("matth:couleur", () => { f.couleur(teinte()); image(0); });
    }
    document.fonts.ready.then(() => { if (p === 0) { mesure(); if (reduce) image(0); } });
  };

  /* ---------- Images en fleur : elles s'ouvrent en grand au défilement ---------- */
  const initOuvertures = () => {
    if (reduce || !window.Fleur) return;
    $$("[data-ouvre]").forEach((el, i) => {
      const coin = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const trace = (p) => Fleur.ouvre(el, doux(p), { coin, taille: 0.8, tour: i % 2 ? -1.2 : 1.2 });
      ScrollTrigger.create({
        trigger: el, start: "top 96%", end: () => `top ${innerWidth < 760 ? 52 : 40}%`, scrub: true,
        onUpdate: (st) => trace(st.progress), onRefresh: (st) => trace(st.progress),
      });
    });
  };

  /* ---------- Boucles vidéo : lues seulement quand elles sont à l'écran ---------- */
  const initBoucles = () => {
    const vids = $$("video[data-boucle]");
    if (reduce || (navigator.connection && navigator.connection.saveData)) return; // l'image fixe suffit
    const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { const q = v.play(); q && q.catch(() => {}); } else v.pause();
    }), { rootMargin: "15% 0px" });
    vids.forEach((v) => io.observe(v));
  };

  /* ---------- Moi : la photo est une fleur, elle s'ouvre quand on la touche ---------- */
  const initMoi = () => {
    const photo = $(".moi__photo");
    if (!photo) return;
    const p = $(".moi__p");
    SplitText.create(p, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 115, duration: 1.1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: p, start: "top 88%", once: true } }),
    });
    gsap.from(".moi__liens > *", { y: 26, opacity: 0, duration: 1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".moi__liens", start: "top 96%", once: true } });

    const o = { t: 0, tour: 0 };
    let ouverte = false;
    const trace = () => Fleur.ouvre(photo, o.t, { taille: 0.98, tour: o.tour });
    const vers = (v) => gsap.to(o, { t: v ? 1 : 0, duration: 0.9, ease: "expo.inOut", overwrite: "auto", onUpdate: trace });
    trace();
    window.addEventListener("resize", trace);
    if (!reduce) {
      ScrollTrigger.create({ trigger: photo, start: "top bottom", end: "bottom top", onUpdate: (st) => { o.tour = (st.progress - 0.5) * 1.3; if (o.t < 1) trace(); } });
      gsap.from(photo, { scale: 0.6, rotation: -30, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: photo, start: "top 86%", once: true } });
    }
    photo.addEventListener("click", () => {
      ouverte = !ouverte;
      photo.setAttribute("aria-pressed", ouverte);
      photo.setAttribute("aria-label", ouverte ? "Refermer la photo en fleur" : "Ouvrir la photo en grand");
      vers(ouverte);
    });
  };

  /* ---------- Titres de section : mot qui monte + fleur qui tourne ---------- */
  const initHeadings = () => {
    gsap.utils.toArray("[data-tourne]").forEach((b) => !reduce && gsap.fromTo(b, { rotation: -40 }, { rotation: 60, ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "bottom top", scrub: 0.6 } }));
    $$("main .h2").forEach((h) => {
      const word = $(".h2__word", h);
      const fl = $(".h2__flower", h);
      const st = { trigger: h, start: "top 88%", once: true };
      if (word) {
        const split = SplitText.create(word, { type: "chars" });
        gsap.from(split.chars, { yPercent: 110, duration: 1, stagger: 0.05, ease: "expo.out", scrollTrigger: st });
      }
      gsap.from(fl, { scale: 0, rotation: -180, duration: 1.2, ease: "back.out(1.6)", scrollTrigger: st });
      if (!reduce) {
        gsap.to(fl, {
          rotation: 200, ease: "none",
          scrollTrigger: { trigger: h, start: "top bottom", end: "bottom top", scrub: 0.6 },
        });
      }
    });
  };

  /* ---------- Boutons magnétiques ---------- */
  const initMagnetic = () => {
    if (!finePointer || reduce) return;
    $$("[data-magnetic]").forEach((b) => {
      const x = gsap.quickTo(b, "x", { duration: 0.6, ease: "elastic.out(1, 0.6)" });
      const y = gsap.quickTo(b, "y", { duration: 0.6, ease: "elastic.out(1, 0.6)" });
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        x((e.clientX - (r.left + r.width / 2)) * 0.35);
        y((e.clientY - (r.top + r.height / 2)) * 0.45);
      });
      b.addEventListener("pointerleave", () => { x(0); y(0); });
    });
  };

  /* ---------- Parcours : la fleur ---------- */
  const PARCOURS = [
    { year: "2022", label: "2022 et avant", title: "Découverte du web",
      text: "Je découvre le web, j’invente de fausses marques de vêtements et des produits digitaux, et j’apprends le développement web. Je fais du design pour m’amuser et je crée du contenu Minecraft." },
    { year: "2023", title: "Équipe Hippocast",
      text: "Recruté par l’équipe Hippocast, en bénévolat, pour faire leur community management. Je travaille en équipe, je refais le design de leur application et je continue le contenu Minecraft." },
    { year: "2024", title: "Premiers clients",
      text: "J’ai mes premiers clients, sans entreprise : je crée des sites gratuitement. Je me mets à la callisthénie et au badminton, j’obtiens le PSC1 et je crée du contenu autour du dev perso." },
    { year: "2025", title: "Micro-entreprise",
      text: "Je me lance en micro-entreprise dans le développement web et le design UX/UI." },
    { year: "2026", title: "BUT MMI, Lannion",
      text: "L’année la plus chargée. BUT MMI à l’IUT de Lannion, Université de Rennes. Armor Calistenics, Quemen’Hair, mon portfolio actuel, du contenu dev perso et dev web, et un carousel maker pour Maxime Lim." },
  ];

  const initParcours = () => {
    const wrap = $("#pflower");
    if (!wrap) return;
    const svg = $("svg", wrap), petals = $$(".petal", wrap), coeur = $$(".pflower__core, .pflower__hole", wrap);
    const centre = $(".pflower__center", wrap), detail = $(".pflower__detail", wrap), desc = $("#parcours-desc");
    const fiche = (d) => `<p class="parcours__an">${d.year}</p><h3>${d.title}</h3><p>${d.text}</p>`;
    let actif = PARCOURS.length - 1; // la dernière étape est affichée d'office

    // Chaque pétale a deux valeurs : ne (0 : fermé, 1 : ouvert) et choisi (0 à 1).
    // Une seule fonction les dessine : l'éclosion et la sélection ne peuvent pas se gêner.
    const etat = petals.map((_, i) => ({ ne: reduce ? 1 : 0, choisi: i === actif ? 1 : 0 }));
    const fond = { ne: reduce ? 1 : 0 };
    const trace = () => {
      petals.forEach((p, i) => {
        const { ne, choisi } = etat[i], d = -4 + 20 * choisi, k = Math.max(0.001, ne * (0.97 + 0.1 * choisi));
        p.setAttribute("transform", `rotate(${((1 - ne) * -45).toFixed(2)}) translate(${(p.dataset.dx * d).toFixed(2)} ${(p.dataset.dy * d).toFixed(2)}) scale(${k.toFixed(4)})`);
      });
      coeur.forEach((c) => c.setAttribute("transform", `scale(${Math.max(0.001, fond.ne).toFixed(4)})`));
    };
    const marque = () => petals.forEach((p, i) => { p.classList.toggle("is-active", i === actif); p.setAttribute("aria-pressed", i === actif); });
    const nomme = () => { $("small", detail).textContent = PARCOURS[actif].year; $("b", detail).textContent = PARCOURS[actif].title; };

    // place réservée pour le texte le plus long : rien ne saute d'une étape à l'autre
    let largeur = 0;
    const reserve = () => {
      if (desc.clientWidth === largeur) return;
      largeur = desc.clientWidth;
      const garde = desc.innerHTML;
      desc.style.minHeight = "0";
      const h = Math.max(...PARCOURS.map((d) => { desc.innerHTML = fiche(d); return desc.offsetHeight; }));
      desc.innerHTML = garde; desc.style.minHeight = `${h}px`;
    };

    const choisit = (i) => {
      if (i === actif || i < 0) return;
      actif = i; marque(); nomme();
      etat.forEach((e, k) => gsap.to(e, { choisi: k === i ? 1 : 0, duration: reduce ? 0 : 0.6, ease: k === i ? "back.out(2)" : "power3.out", overwrite: "auto", onUpdate: trace, onComplete: trace }));
      desc.innerHTML = fiche(PARCOURS[i]);
      if (reduce) return;
      gsap.fromTo(desc.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power3.out" });
      gsap.fromTo(detail, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", overwrite: true });
    };

    // le pétale est choisi selon l'angle du pointeur : comme les pétales bougent, viser leur forme les ferait trembler
    const sous = (e) => {
      const r = svg.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      const loin = Math.hypot(x, y) / (r.width / 420);
      if (loin < 74 || loin > 192) return -1;
      let best = -1, bd = -Infinity;
      petals.forEach((p, i) => { const v = x * p.dataset.dx + y * p.dataset.dy; if (v > bd) { bd = v; best = i; } });
      return best;
    };
    svg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") choisit(sous(e)); });
    petals.forEach((p, i) => {
      p.addEventListener("click", (e) => { const k = e.detail ? sous(e) : i; choisit(k < 0 ? i : k); });
      p.addEventListener("focus", () => { if (p.matches(":focus-visible")) choisit(i); });
      p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choisit(i); } });
    });

    marque(); nomme(); trace(); reserve();
    window.addEventListener("resize", reserve);
    if (reduce) return;

    // arrivée : le cœur, puis les pétales un à un, puis le texte
    gsap.set([centre, desc], { autoAlpha: 0 });
    gsap.timeline({ scrollTrigger: { trigger: wrap, start: "top 72%", once: true }, onUpdate: trace })
      .to(fond, { ne: 1, duration: 0.7, ease: "back.out(1.6)" }, 0)
      .to(etat, { ne: 1, duration: 0.9, stagger: 0.09, ease: "back.out(1.5)", overwrite: false }, 0.12)
      .to(centre, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0.45)
      .fromTo(desc, { y: 26 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0.5);
  };

  /* ---------- Pied de page + copie de l'email ---------- */
  let persoCelebrate = null; // défini dans initPerso : le personnage saute et lève les bras quand l'e-mail est copié
  const initFooter = () => {
    // la saison tombe aussi dans le pied de page, derrière le texte
    const panneau = $(".foot__panel");
    if (panneau && !reduce) {
      const toile = document.createElement("canvas");
      toile.className = "foot__air"; toile.setAttribute("aria-hidden", "true");
      panneau.prepend(toile);
      const air = Ciel.meteo(toile, { densite: 0.8, teinte: () => getComputedStyle(panneau).color });
      let vu = false;
      new IntersectionObserver(([x]) => { vu = x.isIntersecting; air.taille(); }).observe(panneau);
      gsap.ticker.add((_, ms) => { if (vu && !document.hidden) air.dessine(Math.min(ms / 1000, 0.05)); });
    }
    const lead = $(".foot__lead");
    SplitText.create(lead, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, { yPercent: 115, duration: 1.1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: lead, start: "top 92%", once: true } }),
    });
    const title = $(".foot__title");
    SplitText.create(title, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 115, duration: 1.2, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: title, start: "top 92%", once: true } }),
    });
    gsap.from(".foot__col", { y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: ".foot__cols", start: "top 95%", once: true } });
    // heure locale à Lannion
    const clock = $("#clock");
    const tick = () => {
      try {
        const t = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date());
        clock.textContent = `Il est ${t} à Lannion`;
      } catch (_) {}
    };
    tick(); setInterval(tick, 20000);
    $("#to-top").addEventListener("click", () => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: "smooth" })));
    gsap.from(".foot__contact", { y: 30, opacity: 0, duration: 1.1, delay: 0.2, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: ".foot__row", start: "top 98%", once: true } });

    const btn = $("#copy-mail"), state = $(".foot__state"), toast = $("#toast");
    // ---- le second bouton se détache du premier comme une goutte (formes fondues par le filtre #goo)
    const box = $("#foot-contact"), write = $(".foot__write", box);
    const gb = $(".goo__b", box), bridge = $(".goo__bridge", box);
    const st = { y: 0 };
    let dropOpen = false, dropTween = null;
    const cssPx = (v) => parseFloat(getComputedStyle(box).getPropertyValue(v));
    const paintDrop = () => {
      const h = cssPx("--h");
      gsap.set(gb, { y: st.y });
      gsap.set(write, { y: st.y, opacity: gsap.utils.clamp(0, 1, (st.y / (h + cssPx("--gap")) - 0.6) / 0.4) });
      gsap.set(bridge, { height: Math.max(0, st.y - h + 30) });
    };
    const setDrop = (v) => {
      if (v === dropOpen) return;
      dropOpen = v;
      dropTween && dropTween.kill();
      const h = cssPx("--h"), D = h + cssPx("--gap");
      write.style.pointerEvents = v ? "auto" : "none";
      if (reduce) { st.y = v ? D : 0; paintDrop(); return; }
      dropTween = v
        ? gsap.timeline({ onUpdate: paintDrop })
            .to(st, { y: h * 0.4, duration: 0.32, ease: "power2.in" })          // la goutte se forme
            .to(st, { y: D, duration: 1.3, ease: "elastic.out(1, 0.45)" })       // elle tombe et se stabilise
        : gsap.to(st, { y: 0, duration: 0.75, ease: "power3.inOut", onUpdate: paintDrop }); // elle remonte et se fond
    };
    box.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") setDrop(true); });
    box.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") setDrop(false); });
    box.addEventListener("focusin", () => setDrop(true));
    box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) setDrop(false); });
    document.addEventListener("pointerdown", (e) => { if (dropOpen && !e.target.closest("#foot-contact")) setDrop(false); });

    let timer = null;
    const copy = async (text) => {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.append(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (_) {}
      ta.remove();
      return ok;
    };
    btn.addEventListener("click", async () => {
      const ok = await copy(btn.dataset.email);
      const msg = ok ? "E-mail copié dans le presse-papiers" : "Copie impossible, écris-moi via « ou écrire directement »";
      toast.textContent = msg;
      state.textContent = ok ? "Copié !" : "Échec";
      state.classList.add("is-on"); toast.classList.add("is-on");
      gsap.fromTo($(".flower", btn), { rotation: 0, scale: 1 }, { rotation: 360, duration: 0.9, ease: "expo.out" });
      if (ok && persoCelebrate) persoCelebrate();
      // sur écran tactile (pas de survol), le second bouton sort au toucher
      setDrop(true);
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.classList.toggle("is-on", false); toast.classList.toggle("is-on", false);
        if (!box.matches(":hover")) setDrop(false);
      }, 4000);
    });
  };

  /* ---------- Couleur du site : par défaut la saison, au choix du visiteur ---------- */
  const THEMES = {
    green: { name: "Vert", season: "Printemps", color: "#143100", cv: "assets/cv/cv-matthieu-bayle-vert.pdf" },
    yellow: { name: "Jaune", season: "Été", color: "#e4c900", cv: "assets/cv/cv-matthieu-bayle-jaune.pdf" },
    brown: { name: "Marron", season: "Automne", color: "#b36800", cv: "assets/cv/cv-matthieu-bayle-marron.pdf" },
    navy: { name: "Bleu nuit", season: "Hiver", color: "#000231", cv: "assets/cv/cv-matthieu-bayle-bleu-nuit.pdf" },
  };
  const racine = document.documentElement.dataset.racine || "";
  const initTheme = () => {
    const root = document.documentElement;
    const season = root.dataset.season || "green";
    if (!$("#theme")) { $$("[data-cv]").forEach((a) => (a.href = racine + THEMES[root.dataset.theme || season].cv)); return; } // pages projet : couleur fixe
    const box = $("#theme"), btn = $(".theme__btn", box), pop = $("#theme-pop"), swatches = $$(".swatch", box);
    const auto = $(".theme__auto", box), seasonName = $("#season-name", box);
    const icon = $('link[rel="icon"]');
    const flowerPath = $("#flower path").getAttribute("d");
    const vb = $("#flower").getAttribute("viewBox");
    seasonName.textContent = `${THEMES[season].season.toLowerCase()} (${THEMES[season].name.toLowerCase()})`;

    const hasChoice = () => {
      try { return ["green", "yellow", "brown", "navy"].includes(localStorage.getItem("matth-theme")); } catch (_) { return false; }
    };
    const paint = (name) => {
      root.dataset.theme = name;
      swatches.forEach((sw) => sw.setAttribute("aria-pressed", sw.dataset.theme === name));
      auto.hidden = !hasChoice();
      $$("[data-cv]").forEach((a) => (a.href = THEMES[name].cv)); // le CV suit la couleur du site
      if (icon) {
        icon.href = "data:image/svg+xml," + encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><path fill="${THEMES[name].color}" fill-rule="evenodd" d="${flowerPath}"/></svg>`);
      }
    };
    const apply = (name, save) => {
      root.classList.add("theming");
      try { localStorage.setItem("matth-theme", save ? name : ""); } catch (_) {}
      paint(name);
      window.dispatchEvent(new Event("matth:couleur"));
      setTimeout(() => root.classList.toggle("theming", false), 800);
    };
    paint(root.dataset.theme);

    let open = false;
    const toggle = (v) => {
      open = typeof v === "boolean" ? v : !open;
      btn.setAttribute("aria-expanded", open);
      if (open) {
        pop.hidden = false;
        gsap.fromTo(pop, { opacity: 0, scale: 0.85, y: -8 }, { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: "expo.out" });
        gsap.fromTo(swatches, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.7, stagger: 0.06, delay: 0.05, ease: "back.out(1.8)" });
      } else {
        gsap.to(pop, { opacity: 0, scale: 0.9, duration: 0.25, ease: "power2.in", onComplete: () => (pop.hidden = true) });
      }
    };
    btn.addEventListener("click", () => toggle());
    swatches.forEach((sw) =>
      sw.addEventListener("click", () => {
        apply(sw.dataset.theme, true);
        gsap.fromTo($(".mascot", btn), { rotation: -180, scale: 0.4 }, { rotation: 0, scale: 1, duration: 0.9, ease: "back.out(1.7)" });
      })
    );
    auto.addEventListener("click", () => apply(season, false));
    document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest("#theme")) toggle(false); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { toggle(false); btn.focus(); } });
  };

  /* ---------- Mascottes : les yeux suivent le curseur, et clignent ---------- */
  const initMascots = () => {
    const mascots = $$(".mascot, .perso__head");
    const eyes = mascots.map((m) => {
      const g = $(".eyes", m);
      return { m, g, x: gsap.quickTo(g, "x", { duration: 0.35, ease: "power3" }), y: gsap.quickTo(g, "y", { duration: 0.35, ease: "power3" }) };
    });
    window.addEventListener("pointermove", (e) => {
      eyes.forEach((o) => {
        const r = o.m.getBoundingClientRect();
        if (!r.width) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
        const kk = parseFloat(o.m.dataset.eye || 1);
        o.x((dx / d) * 6 * k * kk); o.y((dy / d) * 5 * k * kk);
      });
    }, { passive: true });
    if (reduce) return;
    const blink = () => {
      eyes.forEach((o) => gsap.to($$("rect", o.g), { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.09, yoyo: true, repeat: 1, ease: "power1.inOut" }));
      gsap.delayedCall(2.5 + Math.random() * 4, blink);
    };
    gsap.delayedCall(2.5, blink);
  };

  /* ---------- Personnage du pied de page ---------- */
  const initPerso = () => {
    const btn = $(".foot__char"), perso = $(".perso"), head = $(".perso__head"), body = $(".perso__body");
    if (!btn) return;
    const neck = "55.8 83.1";
    gsap.set(head, { svgOrigin: neck });
    gsap.from(perso, { yPercent: 45, opacity: 0, duration: 1.5, ease: "expo.out", scrollTrigger: { trigger: btn, start: "top 98%", once: true } });
    gsap.from(head, { scale: 0, rotation: -60, svgOrigin: neck, duration: 1.2, delay: 0.5, ease: "back.out(1.8)", scrollTrigger: { trigger: btn, start: "top 98%", once: true } });
    if (!reduce) {
      gsap.to(body, { scaleY: 1.012, svgOrigin: "56 228", duration: 2.2, yoyo: true, repeat: -1, ease: "sine.inOut" });
    }
    // la tête s'incline vers le curseur
    let spinning = false;
    const tilt = gsap.quickTo(head, "rotation", { duration: 0.6, ease: "power3" });
    window.addEventListener("pointermove", (e) => {
      if (spinning) return;
      const r = head.getBoundingClientRect();
      if (!r.width) return;
      const dx = e.clientX - (r.left + r.width / 2);
      tilt(Math.max(-12, Math.min(12, dx / 40)));
    }, { passive: true });
    // e-mail copié : il s'accroupit, saute en levant les bras, les agite en l'air puis les rabaisse
    const armL = $(".perso__arm--l", perso), armR = $(".perso__arm--r", perso);
    gsap.set(armL, { svgOrigin: "15 102" }); // les bras pivotent aux épaules
    gsap.set(armR, { svgOrigin: "96 102" });
    persoCelebrate = () => {
      if (reduce || spinning) return;
      spinning = true;
      const UP = 135; // bras en « V », écartés de la tête
      const joints = $$(".perso__joint", perso);
      gsap.timeline({
        onComplete: () => { gsap.set([armL, armR, head], { rotation: 0 }); gsap.set(perso, { y: 0, scaleY: 1 }); gsap.set(joints, { opacity: 0 }); spinning = false; },
      })
        .set(joints, { opacity: 1 }, 0)
        .to(perso, { scaleY: 0.93, transformOrigin: "50% 100%", duration: 0.16, ease: "power2.out" })          // il s'accroupit
        .to(perso, { y: -56, scaleY: 1.05, duration: 0.34, ease: "power2.out" })                               // il saute
        .to(armL, { rotation: UP, duration: 0.4, ease: "power3.out" }, "<")                                    // et lève les bras
        .to(armR, { rotation: -UP, duration: 0.4, ease: "power3.out" }, "<")
        .to(perso, { y: 0, scaleY: 1, duration: 0.75, ease: "bounce.out" }, ">-0.0")                           // il retombe
        .to(armL, { rotation: UP - 12, duration: 0.2, yoyo: true, repeat: 5, ease: "sine.inOut" }, "<0.1")     // il agite les bras
        .to(armR, { rotation: -(UP - 12), duration: 0.2, yoyo: true, repeat: 5, ease: "sine.inOut" }, "<")
        .to(head, { rotation: 8, svgOrigin: neck, duration: 0.22, yoyo: true, repeat: 5, ease: "sine.inOut" }, "<")
        .to([armL, armR], { rotation: 0, duration: 0.7, ease: "power2.inOut" }, "+=0.15")                     // puis les rabaisse
        .to(joints, { opacity: 0, duration: 0.25 }, ">-0.25");
    };
    // clic : il saute et fait tourner sa tête
    btn.addEventListener("click", () => {
      if (spinning) return;
      spinning = true;
      gsap.timeline()
        .to(perso, { y: -40, scaleY: 1.04, transformOrigin: "50% 100%", duration: 0.3, ease: "power2.out" })
        .to(perso, { y: 0, scaleY: 1, duration: 0.7, ease: "bounce.out" });
      gsap.fromTo(head, { rotation: 0 }, {
        rotation: 360, svgOrigin: neck, duration: 1, ease: "back.out(1.3)",
        onComplete: () => { gsap.set(head, { rotation: 0 }); spinning = false; },
      });
    });
  };

  /* ---------- Barre de navigation ---------- */
  const initNav = () => {
    const nav = $("#nav"), burger = $(".burger"), menu = $("#menu");
    // fond au scroll, masquée quand on descend, visible quand on remonte
    let lastY = 0, hidden = false;
    const onScroll = (y) => {
      const down = y > lastY && y > 200;
      if (down !== hidden && !menu.classList.contains("is-open")) {
        hidden = down;
        gsap.to(nav, { yPercent: down ? -100 : 0, duration: 0.6, ease: "power3.out", overwrite: "auto" });
      }
      lastY = y;
    };
    if (lenis) lenis.on("scroll", (l) => onScroll(l.scroll));
    else window.addEventListener("scroll", () => onScroll(window.scrollY), { passive: true });

    // sur le pied de page coloré, la nav prend la couleur du texte du pied de page
    let pied = false, surCiel = false;
    const habille = () => {
      const nuit = !!ciel && surCiel && ciel.sombre();
      nav.classList.toggle("is-inverse", pied || nuit);
      nav.classList.toggle("is-nuit", nuit);
      document.documentElement.classList.toggle("ciel-nuit", nuit);
    };
    ScrollTrigger.create({
      trigger: ".foot__panel", start: "top 40px", end: "bottom 40px",
      onToggle: (self) => { pied = self.isActive; habille(); },
    });
    // la nuit, sur l'accueil, la nav et le curseur s'éclaircissent aussi
    if (ciel) {
      ScrollTrigger.create({ trigger: ".hero", start: "top bottom", end: "bottom 40px", onToggle: (self) => { surCiel = self.isActive; habille(); }, onRefresh: (self) => { surCiel = self.isActive; habille(); } });
      window.addEventListener("matth:ciel", habille);
    }

    // lien actif selon la section visible ; une lentille de verre glisse sous le lien actif
    const links = $$(".nav__link");
    const navGlass = glassDots($(".nav__list"), links, { fit: true });
    navGlass.hide(true);
    const activeLink = () => links.findIndex((a) => a.classList.contains("is-active"));
    let navQueued = false;
    const syncNav = () => {
      navQueued = false;
      const i = activeLink();
      i < 0 ? navGlass.hide() : navGlass.move(i);
    };
    links.forEach((a) => {
      const h = a.getAttribute("href"), sec = h[0] === "#" && $(h);
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec, start: "top 55%", end: "bottom 55%",
        onToggle: (self) => {
          a.classList.toggle("is-active", self.isActive);
          if (!navQueued) { navQueued = true; requestAnimationFrame(syncNav); } // un seul calcul quand deux sections se relaient
        },
      });
    });
    ["resize", "load"].forEach((t) => window.addEventListener(t, () => { const i = activeLink(); if (i >= 0) navGlass.move(i, true); }));

    // menu mobile
    const items = $$(".menu__list a", menu);
    closeMenu = (after) => {
      if (!menu.classList.contains("is-open")) { after && after(); return; }
      menu.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      burger.setAttribute("aria-label", "Ouvrir le menu");
      gsap.to(items, { yPercent: 110, duration: 0.5, stagger: 0.04, ease: "power3.in" });
      gsap.to(menu, { clipPath: "inset(0 0 100% 0)", duration: 0.7, delay: 0.15, ease: "expo.inOut", onComplete: () => { menu.hidden = true; lockScroll(false); after && after(); } });
    };
    const openMenu = () => {
      menu.hidden = false; menu.classList.add("is-open");
      burger.setAttribute("aria-expanded", "true");
      burger.setAttribute("aria-label", "Fermer le menu");
      lockScroll(true);
      gsap.fromTo(menu, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.9, ease: "expo.inOut" });
      gsap.fromTo(items, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.07, delay: 0.3, ease: "expo.out" });
      gsap.fromTo(".menu__foot", { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.7 });
    };
    burger.addEventListener("click", () => (menu.classList.contains("is-open") ? closeMenu() : openMenu()));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
    matchMedia("(min-width: 700px)").addEventListener("change", (m) => { if (m.matches && menu.classList.contains("is-open")) { menu.hidden = true; menu.classList.remove("is-open"); gsap.set(menu, { clearProps: "clipPath" }); burger.setAttribute("aria-expanded", "false"); lockScroll(false); } });
  };

  /* ---------- Visionneuse ---------- */
  const lightbox = $("#lightbox");
  let lastFocus = null;
  if (lightbox) {
  const lbImg = $("img", lightbox), lbCap = $("figcaption", lightbox);
  const openLightbox = (a) => {
    lastFocus = document.activeElement;
    lbImg.src = a.getAttribute("href");
    lbImg.alt = a.dataset.title || "";
    lbCap.textContent = [a.dataset.title, a.dataset.meta].filter(Boolean).join(" · ");
    lightbox.hidden = false;
    lightbox.classList.add("is-open");
    squircle(lightbox);
    lockScroll(true);
    gsap.fromTo(lightbox, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    gsap.fromTo($(".lightbox__fig", lightbox), { y: 60, scale: 0.92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.9, ease: "expo.out" });
    $(".lightbox__close", lightbox).focus({ preventScroll: true });
  };
  const closeLightbox = () => {
    gsap.to(lightbox, {
      opacity: 0, duration: 0.3,
      onComplete: () => {
        lightbox.classList.remove("is-open"); lightbox.hidden = true;
        lockScroll(false);
        lastFocus && lastFocus.focus({ preventScroll: true });
      },
    });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-lightbox]");
    if (a) { e.preventDefault(); openLightbox(a); }
  });
  $(".lightbox__close", lightbox).addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (lightbox.classList.contains("is-open")) closeLightbox();
  });
  }

  /* ---------- Pages projet ---------- */
  const initFiche = () => {
    const t = $(".fiche__titre");
    if (!t) return;
    if (reduce) return;
    // l'image principale s'ouvre en fleur, dans la foulée de celle qui a couvert l'écran (js/passage.js)
    const une = $(".fiche__une .fiche__media, .fiche__une .cordes");
    if (une) {
      const coin = parseFloat(getComputedStyle(une).borderTopLeftRadius) || 0, o = { t: 0 }, trace = () => Fleur.ouvre(une, o.t, { coin, taille: 0.8, tour: 1.6 });
      trace();
      gsap.to(o, { t: 1, duration: 1.5, delay: 0.3, ease: "expo.inOut", onUpdate: trace, onComplete: () => { une.style.clipPath = ""; } });
    }
    const mots = SplitText.create(t, { type: "words,chars", mask: "words", wordsClass: "mot" });
    gsap.from(mots.chars, { yPercent: 150, duration: 1.1, delay: 0.2, stagger: 0.025, ease: "expo.out" });
    gsap.from(".fiche__intro > *", { y: 34, opacity: 0, duration: 1.1, delay: 0.45, stagger: 0.09, ease: "expo.out" });
    $$(".fiche__bloc").forEach((b) => gsap.from(b.children, { y: 46, opacity: 0, duration: 1.1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: b, start: "top 82%", once: true } }));
  };

  /* ---------- Démarrage ---------- */
  document.fonts.ready.then(() => {
    initTheme(); initMascots(); initPerso(); initHero(); initNav(); initOuvertures(); initFiche(); initMoi(); initHeadings(); initMagnetic(); initParcours(); initFooter(); initBoucles();
    ScrollTrigger.refresh();
    if (!reduce) gsap.ticker.add(Ciel.finImage); // en dernier : tous les canvas ont vu le coup de vent
  });
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
