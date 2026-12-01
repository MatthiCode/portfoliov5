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

  /* ---------- Pastilles « liquid glass » : la lentille glisse sous la pastille active (hero et projets) ---------- */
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

  /* ---------- Hero : carrousel ---------- */
  const heroFrame = $(".hero__frame");
  const slides = $$(".slide", heroFrame);
  const dots = $$(".dot", heroFrame);
  const SLIDE_TIME = 5.5;
  if (window.CSS && CSS.supports && CSS.supports("backdrop-filter", "url(#lg)") && /Chrome\//.test(navigator.userAgent)) {
    document.documentElement.classList.add("lg-refract");
  }
  const heroGlass = glassDots($(".hero__dots", heroFrame), dots);
  let cur = 0, busy = false, progress = null;
  heroGlass.move(0, true);
  ["resize", "load"].forEach((t) => window.addEventListener(t, () => heroGlass.move(cur, true)));

  const startProgress = () => {
    if (reduce) return;
    progress && progress.kill();
    progress = gsap.to({}, { duration: SLIDE_TIME, onComplete: () => go((cur + 1) % slides.length) });
  };

  const go = (n, forcedDir) => {
    if (busy || n === cur) return;
    busy = true;
    progress && progress.kill();
    const from = slides[cur], to = slides[n];
    const dir = forcedDir || (n > cur || (cur === slides.length - 1 && n === 0) ? 1 : -1);
    dots.forEach((d, i) => {
      d.classList.toggle("is-active", i === n);
      d.setAttribute("aria-selected", i === n);
    });
    heroGlass.move(n);
    // slide classique : les deux images glissent ensemble, ça freine en douceur à l'arrivée
    gsap.set(to, { opacity: 1, visibility: "visible", zIndex: 2, xPercent: dir * 100 });
    gsap.set(from, { zIndex: 1 });
    const ease = "power3.out", d = 1.1;
    gsap.timeline({
      onComplete: () => {
        gsap.set(from, { opacity: 0, visibility: "hidden", clearProps: "zIndex,transform" });
        gsap.set(to, { clearProps: "zIndex,transform" });
        from.classList.remove("is-active"); to.classList.add("is-active");
        cur = n; busy = false; startProgress();
      },
    })
      .to(to, { xPercent: 0, duration: d, ease }, 0)
      .to(from, { xPercent: -dir * 100, duration: d, ease }, 0);
  };

  dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
  document.addEventListener("visibilitychange", () => {
    if (!progress) return;
    document.hidden ? progress.pause() : progress.resume();
  });
  // glisser (doigt ou souris) pour changer de projet, sans ouvrir le lien
  {
    let sx = 0, sy = 0, tracking = false, swiped = false;
    heroFrame.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".hero__dots")) return;
      tracking = true; swiped = false; sx = e.clientX; sy = e.clientY;
    });
    window.addEventListener("pointerup", (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        swiped = true;
        go((cur + (dx < 0 ? 1 : slides.length - 1)) % slides.length, dx < 0 ? 1 : -1);
      }
    });
    heroFrame.addEventListener("click", (e) => { if (swiped) { e.preventDefault(); swiped = false; } }, true);
    heroFrame.addEventListener("dragstart", (e) => e.preventDefault());
  }

  /* ---------- Moi ---------- */
  const initMoi = () => {
    const p = $(".moi__p");
    SplitText.create(p, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 115, duration: 1.1, stagger: 0.09, ease: "expo.out",
          scrollTrigger: { trigger: p, start: "top 88%", once: true },
        }),
    });
    gsap.from(".moi__cv", { y: 30, opacity: 0, duration: 1, delay: 0.15, ease: "expo.out", scrollTrigger: { trigger: ".moi__cv", start: "top 95%", once: true } });

    const stack = $(".moi__stack"), photo = $(".moi__photo"), links = $$(".moi__link", stack);
    gsap.from(stack, {
      y: 70, scale: 0.92, opacity: 0, duration: 1.4, ease: "expo.out",
      scrollTrigger: { trigger: stack, start: "top 90%", once: true },
    });
    if (!reduce) {
      gsap.fromTo($("img", photo), { yPercent: 0 }, {
        yPercent: -15, ease: "none",
        scrollTrigger: { trigger: stack, start: "top bottom", end: "bottom top", scrub: true },
      });
    }

    // clic : la photo sort du cadre par la droite et laisse apparaître LinkedIn et GitHub
    let open = false;
    gsap.set(links, { opacity: 0, x: -30 });
    const toggle = (v) => {
      open = typeof v === "boolean" ? v : !open;
      photo.setAttribute("aria-expanded", open);
      links.forEach((l) => (l.tabIndex = open ? 0 : -1));
      gsap.to(photo, { xPercent: open ? 58 : 0, duration: 1.2, ease: "expo.inOut", overwrite: "auto" });
      // la partie visible de la photo se recadre sur le visage
      gsap.to($("img", photo), { scale: open ? 1.5 : 1, xPercent: open ? -22 : 0, transformOrigin: "45% 36%", duration: 1.2, ease: "expo.inOut" });
      gsap.to(links, {
        opacity: open ? 1 : 0, x: open ? 0 : -30, duration: open ? 0.9 : 0.3,
        stagger: open ? 0.1 : 0, delay: open ? 0.4 : 0, ease: open ? "expo.out" : "power2.in", overwrite: "auto",
      });
    };
    photo.addEventListener("click", () => toggle());
    document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest(".moi__stack")) toggle(false); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) toggle(false); });
  };

  /* ---------- Titres de section : mot qui monte + fleur qui tourne ---------- */
  const initHeadings = () => {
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

  /* ---------- Projets : rail horizontal ---------- */
  const rail = $(".cards");
  const cards = $$(".card", rail);
  const nextBtn = $(".next:not(.prev)");

  const initProjects = () => {
    const rowTrigger = { trigger: ".rail", start: "top 88%", once: true };
    gsap.from(cards, { y: 90, opacity: 0, rotate: 3, duration: 1.2, stagger: 0.12, ease: "expo.out", scrollTrigger: rowTrigger });
    gsap.from($$(".card__badge"), { scale: 0, rotation: -120, duration: 1, stagger: 0.12, delay: 0.5, ease: "back.out(1.8)", scrollTrigger: rowTrigger });
    gsap.from([nextBtn], { scale: 0, rotation: -120, duration: 1, delay: 0.9, ease: "back.out(1.8)", scrollTrigger: rowTrigger, clearProps: "scale,rotation" });

    // boutons précédent / suivant
    const prevBtn = $(".prev");
    const pitch = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth * 0.8);
    const updateEnd = () => {
      nextBtn.classList.toggle("is-end", rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 6);
      prevBtn.classList.toggle("is-start", rail.scrollLeft <= 6);
    };
    const step = (dir) => {
      locked = -1;
      const max = rail.scrollWidth - rail.clientWidth;
      const idx = Math.round(rail.scrollLeft / pitch()) + dir;
      gsap.to(rail, { scrollLeft: Math.max(0, Math.min(max, idx * pitch())), duration: 1, ease: "power3.inOut", overwrite: true });
    };
    nextBtn.addEventListener("click", () => step(1));
    prevBtn.addEventListener("click", () => step(-1));
    // pastilles : une par projet, la carte la plus proche du bord gauche est active
    const railDots = $("#rail-dots");
    let locked = -1; // pastille cliquée : la lentille y va tout de suite, sans repasser par les pastilles intermédiaires
    const goTo = (i) => {
      const max = rail.scrollWidth - rail.clientWidth;
      locked = i;
      gsap.to(rail, { scrollLeft: Math.max(0, Math.min(max, i * pitch())), duration: 1, ease: "power3.inOut", overwrite: true });
    };
    ["pointerdown", "wheel", "touchstart"].forEach((t) => rail.addEventListener(t, () => { locked = -1; }, { passive: true }));
    const dotBtns = cards.map((c, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-label", c.querySelector("b").textContent);
      b.addEventListener("click", () => goTo(i));
      railDots.appendChild(b);
      return b;
    });
    const glass = glassDots(railDots, dotBtns);
    const updateDots = (instant) => {
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 6;
      const cur = locked >= 0 ? locked : atEnd ? cards.length - 1 : Math.min(cards.length - 1, Math.round(rail.scrollLeft / pitch()));
      dotBtns.forEach((b, i) => { b.classList.toggle("is-active", i === cur); b.setAttribute("aria-selected", i === cur); });
      glass.move(cur, instant);
    };
    const badges = $$(".card__badge");
    const spinBadges = () => badges.forEach((b, i) => gsap.set(b, { rotation: rail.scrollLeft * 0.25 + i * 24 }));
    rail.addEventListener("scroll", () => { updateEnd(); updateDots(); spinBadges(); }, { passive: true });
    window.addEventListener("resize", () => { updateEnd(); updateDots(true); });
    updateEnd(); updateDots(true);
    window.addEventListener("load", () => updateDots(true)); // les polices/images peuvent décaler les pastilles

    // glisser à la souris
    let down = false, startX = 0, startLeft = 0, moved = false;
    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startLeft = rail.scrollLeft;
      gsap.killTweensOf(rail);
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add("is-drag"); }
      if (moved) rail.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", () => { down = false; rail.classList.remove("is-drag"); });
    rail.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener("dragstart", (e) => e.preventDefault());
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
    gsap.from("#all-open", { y: 30, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: "#all-open", start: "top 95%", once: true } });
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
    const petals = $$(".petal", wrap);
    const label = $(".pflower__label", wrap);
    const detail = $(".pflower__detail", wrap);
    const dSmall = $("small", detail), dTitle = $("b", detail);
    const desc = $("#parcours-desc");
    const DEFAULT_DESC = desc.textContent;
    let hover = null, selected = null, shown = null;

    // arrivée : les pétales s'ouvrent depuis le centre
    gsap.from(petals, {
      scale: 0, rotation: -50, svgOrigin: "0 0", duration: 1.3, stagger: 0.12, ease: "back.out(1.5)",
      scrollTrigger: { trigger: wrap, start: "top 80%", once: true },
    });
    gsap.from(label, { opacity: 0, scale: 0.6, duration: 1, delay: 0.7, ease: "expo.out", scrollTrigger: { trigger: wrap, start: "top 80%", once: true } });
    gsap.from(desc, { opacity: 0, y: 20, duration: 1, delay: 1, ease: "expo.out", scrollTrigger: { trigger: wrap, start: "top 80%", once: true } });

    const swapDesc = (html) => {
      gsap.killTweensOf(desc);
      gsap.to(desc, { opacity: 0, y: 8, duration: 0.18, onComplete: () => {
        desc.innerHTML = html;
        gsap.to(desc, { opacity: 0.85, y: 0, duration: 0.4, ease: "power3.out" });
      } });
    };

    const render = () => {
      const active = hover ?? selected;
      petals.forEach((p, i) => {
        const dx = +p.dataset.dx, dy = +p.dataset.dy;
        const on = active === i;
        gsap.to(p, {
          x: on ? dx * 18 : active === null ? 0 : -dx * 4,
          y: on ? dy * 18 : active === null ? 0 : -dy * 4,
          scale: on ? 1.08 : active === null ? 1 : 0.97,
          svgOrigin: "0 0", duration: 0.7, ease: on ? "back.out(2)" : "power3.out", overwrite: "auto",
        });
        p.classList.toggle("is-active", selected === i);
      });
      if (active !== shown) {
        shown = active;
        if (active === null) {
          gsap.to(detail, { opacity: 0, y: -8, duration: 0.2, overwrite: true });
          gsap.to(label, { opacity: 1, y: 0, duration: 0.45, delay: 0.1, overwrite: true });
        } else {
          const d = PARCOURS[active];
          dSmall.textContent = d.year; dTitle.textContent = d.title;
          gsap.to(label, { opacity: 0, y: 8, duration: 0.2, overwrite: true });
          gsap.fromTo(detail, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.08, ease: "power3.out", overwrite: true });
        }
      }
      const d = PARCOURS[active ?? selected ?? -1];
      swapDesc(d ? `<strong>${d.label || d.year}</strong> · ${d.title}<br>${d.text}` : DEFAULT_DESC);
    };

    petals.forEach((p, i) => {
      p.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = i; render(); } });
      p.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = null; render(); } });
      p.addEventListener("click", () => { selected = selected === i ? null : i; hover = null; render(); });
      p.addEventListener("focus", () => { hover = i; render(); });
      p.addEventListener("blur", () => { hover = null; render(); });
      p.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selected = selected === i ? null : i; render(); }
      });
    });
  };

  /* ---------- Pied de page + copie de l'email ---------- */
  let persoCelebrate = null; // défini dans initPerso : le personnage saute et lève les bras quand l'e-mail est copié
  /* ---------- Fleurs de fond : elles dérivent à des vitesses différentes quand on défile ---------- */
  const initBackground = () => {
    if (reduce) return;
    $$(".bg__f").forEach((f) => {
      const drift = parseFloat(f.dataset.drift || 0);
      gsap.to(f, {
        y: () => (drift * window.innerHeight) / 100, ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 1.2, invalidateOnRefresh: true },
      });
    });
  };

  const initFooter = () => {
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
  const initTheme = () => {
    const root = document.documentElement;
    const season = root.dataset.season || "green";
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
    ScrollTrigger.create({
      trigger: ".foot__panel", start: "top 40px", end: "bottom 40px",
      onToggle: (self) => nav.classList.toggle("is-inverse", self.isActive),
    });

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
      const sec = $(a.getAttribute("href"));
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

  /* ---------- Tous les projets + visionneuse ---------- */
  const all = $("#all"), grid = $("#all-grid"), openBtn = $("#all-open"), closeBtn = $("#all-close");
  const lightbox = $("#lightbox");
  let lastFocus = null, allBuilt = false;

  const buildAll = () => {
    if (allBuilt) return;
    allBuilt = true;
    cards.forEach((card) => {
      const a = $(".card__media", card).cloneNode(true);
      a.removeAttribute("style");
      $(".card__tag", a)?.remove();
      const li = document.createElement("li");
      li.className = "all__item";
      li.append(a);
      const txt = document.createElement("div");
      txt.className = "all__txt";
      txt.innerHTML = `<span>${a.dataset.title}</span><small>${a.dataset.meta}</small>`;
      li.append(txt);
      grid.append(li);
    });
  };

  const openAll = () => {
    lastFocus = document.activeElement;
    buildAll();
    all.hidden = false;
    all.classList.add("is-open");
    squircle(all);
    lockScroll(true);
    gsap.fromTo(all, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1, ease: "expo.inOut", onComplete: () => gsap.set(all, { clipPath: "none" }) });
    gsap.from($$(".all__item", all), { y: 70, opacity: 0, duration: 1.1, stagger: 0.07, delay: 0.45, ease: "expo.out" });
    gsap.from(".all__bar .h2__flower", { rotation: -180, scale: 0, duration: 1.1, delay: 0.5, ease: "back.out(1.6)" });
    closeBtn.focus({ preventScroll: true });
  };
  const closeAll = () => {
    gsap.to(all, {
      clipPath: "inset(0 0 100% 0)", duration: 0.8, ease: "expo.inOut",
      onComplete: () => {
        all.classList.remove("is-open"); all.hidden = true;
        lockScroll(false);
        lastFocus && lastFocus.focus({ preventScroll: true });
      },
    });
  };
  openBtn.addEventListener("click", openAll);
  closeBtn.addEventListener("click", closeAll);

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
        if (!all.classList.contains("is-open")) lockScroll(false);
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
    else if (all.classList.contains("is-open")) closeAll();
  });

  /* ---------- Intro puis démarrage ---------- */
  const loader = $(".loader");
  const start = () => {
    loader.style.animation = "none";
    initTheme(); initMascots(); initPerso(); initNav(); initMoi(); initHeadings(); initProjects(); initMagnetic(); initParcours(); initFooter(); initBackground();

    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.to(".loader__flower", { rotation: 360, duration: 1, ease: "power3.inOut" })
      .to(".loader__flower", { scale: 0, duration: 0.35, ease: "power3.in" }, "-=0.2")
      .to(loader, { yPercent: -100, duration: 0.95, ease: "expo.inOut" }, "-=0.05")
      .from(".logo", { y: -34, opacity: 0, duration: 1.1 }, "-=0.45")
      .from(".logo .mascot", { rotation: -270, scale: 0, duration: 1.3, ease: "back.out(1.7)" }, "<0.1")
      .from(".nav__list, .burger, .theme", { y: -24, opacity: 0, duration: 0.9, stagger: 0.07 }, "<0.1")
      .from(heroFrame, { y: 60, opacity: 0, duration: 1.4 }, "-=0.9")
      .from($("img", slides[0]), { scale: 1.3, duration: 1.8 }, "<")
      .from(".hero__dots", { y: 24, opacity: 0, duration: 0.9, ease: "power3.out" }, "-=0.9")
      .add(() => { loader.remove(); startProgress(); ScrollTrigger.refresh(); }, "-=0.2");
  };

  const heroImg = $("img", slides[0]);
  Promise.race([
    Promise.all([document.fonts.ready, heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve()]),
    new Promise((r) => setTimeout(r, 2000)),
  ]).then(start);
})();
