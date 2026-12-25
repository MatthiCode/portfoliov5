/* ==========================================================================
   La fleur de Matth
   1. Son contour exact, réutilisé partout (Fleur.R : un rayon tous les 2 degrés).
   2. Fleur.ouvre(el, t) : une image taillée en fleur qui s'ouvre en rectangle.
   3. Fleur.creer(canvas) : la fleur gonflée en 3D (WebGL pur, sans librairie).
      Chaque pétale est un ressort ; le trou est le visage de la mascotte.
   ========================================================================== */
window.Fleur = (() => {
  "use strict";

  const R = [63,61.6,59.8,57.5,54.5,50.7,49.3,49.5,50.5,52.1,54.8,57.4,59.7,61.8,63.6,65.2,66.7,67.8,68.6,69.1,69.5,69.5,69.3,69,68.6,68.1,67.5,66.8,66,65.2,64.3,63.6,62.8,62,61.1,60.2,59.2,58.1,56.9,55.6,54.2,52.6,50.9,49.3,47.3,44.8,43.2,43.3,45.5,48.7,51,53.1,55.1,56.8,58.4,59.7,61,62,63,63.9,64.9,65.8,66.7,67.5,68.4,69.1,69.7,70.3,70.7,70.8,70.6,70.2,69.5,68.2,66.5,64.7,62.5,60,57.2,53.9,49.9,46.6,46.3,47.7,50.2,55.2,59.1,62.4,64.9,67,68.6,69.8,70.6,71.2,71.5,71.6,71.5,71.3,70.9,70.6,70.1,69.6,69.1,68.4,67.6,66.8,65.9,64.9,63.8,62.4,60.9,59.2,57.1,54.3,51.5,49.1,47,46.9,49.4,52.9,55.3,57.5,59.4,60.9,62.3,63.6,64.6,65.6,66.4,67,67.5,67.9,68.1,68.2,68.1,68,67.7,67.2,66.7,66,65.3,64.4,63.5,62.4,61.3,60,58.5,56.9,55.1,52.6,49.9,48.5,47.9,48,48.8,50.8,53.3,55.1,56.5,57.8,58.9,59.8,60.7,61.4,62.2,62.8,63.4,63.9,64.4,64.8,65.2,65.4,65.7,65.8,65.9,65.8,65.7,65.4,64.8,64];
  const N = R.length, TAU = Math.PI * 2;
  const TROU = 28.4;                                   // rayon du trou, dans la même unité
  const PETALES = [48, 130, 196, 268, 344].map((d) => (d * Math.PI) / 180);
  const rayon = (a) => {
    const f = ((((a / TAU) * N) % N) + N) % N, i = Math.floor(f);
    return R[i] + (R[(i + 1) % N] - R[i]) * (f - i);
  };
  // version lissée du même contour, pour des reflets nets sur la fleur en 3D
  const LISSE = R.map((_, i) => { let s = 0, p = 0; for (let k = -4; k <= 4; k++) { const w = Math.exp((-k * k) / 5); s += R[(i + k + N) % N] * w; p += w; } return s / p; });
  const rayonLisse = (a) => {
    const f = ((((a / TAU) * N) % N) + N) % N, i = Math.floor(f), t = f - i;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => LISSE[(i + k + N) % N]);
    return (((-p0 + 3 * p1 - 3 * p2 + p3) * t + 3 * p0 - 6 * p1 + 3 * p2) * t + (-3 * p0 + 3 * p2)) * t / 6 + (p0 + 4 * p1 + p2) / 6; // B-spline cubique
  };

  /* ---------- 2. De la fleur au rectangle arrondi ---------- */
  // t = 0 : fleur centrée ; t = 1 : le cadre entier. tour : rotation de la fleur, en radians.
  const ouvre = (el, t, { taille = 0.86, tour = 0.9, coin = 28 } = {}) => {
    if (t >= 0.999) { el.style.clipPath = ""; return; }
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const k = (Math.min(w, h) * taille) / 143, pas = 160, pts = [];
    const c = Math.min(coin, w / 2, h / 2), hw = w / 2, hh = h / 2;
    for (let i = 0; i < pas; i++) {
      const a = (i / pas) * TAU, cx = Math.cos(a), cy = Math.sin(a);
      // le point du rectangle dans la même direction, coins arrondis compris
      let r = Math.min(hw / Math.max(1e-6, Math.abs(cx)), hh / Math.max(1e-6, Math.abs(cy)));
      const ax = Math.abs(cx * r), ay = Math.abs(cy * r), ox = hw - c, oy = hh - c;
      if (ax > ox && ay > oy) {
        const ux = Math.abs(cx), uy = Math.abs(cy), b = ux * ox + uy * oy;
        r = b + Math.sqrt(Math.max(0, b * b - (ox * ox + oy * oy - c * c)));
      }
      const f = rayon(a + tour * (1 - t)) * k, q = f + (r - f) * t;
      pts.push(`${(hw + cx * q).toFixed(1)}px ${(hh + cy * q).toFixed(1)}px`);
    }
    el.style.clipPath = `polygon(${pts.join(",")})`;
  };

  /* ---------- 3. La fleur en 3D ---------- */
  const DEFORME = `
    precision highp float;
    uniform vec4 uO[5];      // décalage x, y, z et gonflement de chaque pétale
    uniform float uB[5];     // éclosion de chaque pétale (0 : bouton, 1 : ouvert)
    uniform vec2 uP[5];
    uniform float uVent, uT;
    vec3 surface(vec2 d, float ro, vec2 cs) {
      float som = 0., ecl = 0., gonf = 0.; vec3 dep = vec3(0.);
      for (int i = 0; i < 5; i++) {
        float w = pow(max(0., dot(d, uP[i]) * .5 + .5), 9.);
        som += w; ecl += w * uB[i]; gonf += w * uO[i].w; dep += w * uO[i].xyz;
      }
      ro = mix(${(TROU + 8).toFixed(1)}, ro, ecl / som);
      ro += gonf * 5.;
      float ri = ${TROU.toFixed(1)}, mi = (ro + ri) * .5, de = (ro - ri) * .5;
      float r = mi + de * cs.x, h = (4.6 + de * .72) * (1. + gonf * .35);
      float g = smoothstep(${TROU.toFixed(1)}, 62., r);
      vec3 p = vec3(d * r, h * cs.y);
      p += dep * g;
      p.z += uVent * g * sin(uT * 1.3 + atan(d.y, d.x) * 2.) * 2.6;
      return p;
    }`;
  const PROJETTE = `
    uniform mat3 uRot; uniform vec4 uCadre; uniform float uLoin;   // centre x, y (px), échelle ; taille via uTaille
    uniform vec2 uTaille;
    varying vec3 vN; varying vec3 vP;
    void projette(vec3 p, vec3 n) {
      p = uRot * p; vN = uRot * n; vP = p;
      float k = uLoin / (uLoin - p.z);
      vec2 px = uCadre.xy + p.xy * uCadre.z * k;
      gl_Position = vec4(px.x / uTaille.x * 2. - 1., 1. - px.y / uTaille.y * 2., -p.z / 400., 1.);
    }`;
  const VS_FLEUR = DEFORME + PROJETTE + `
    attribute vec4 aD;       // direction, puis direction voisine
    attribute vec4 aR;       // rayon, rayon voisin, cos et sin de la coupe
    void main() {
      vec2 cs = aR.zw, c2 = vec2(cs.x * .9992 - cs.y * .04, cs.y * .9992 + cs.x * .04);
      vec3 p = surface(aD.xy, aR.x, cs);
      vec3 n = cross(surface(aD.zw, aR.y, cs) - p, surface(aD.xy, aR.x, c2) - p);
      projette(p, normalize(n));
    }`;
  const VS_OEIL = "precision highp float;" + PROJETTE + `
    attribute vec3 aPos; attribute vec3 aNor;
    uniform vec4 uOeil;      // x, y, z, ouverture
    void main() { projette(aPos * vec3(1., uOeil.w, 1.) + uOeil.xyz, normalize(aNor * vec3(uOeil.w, 1., uOeil.w))); }`;
  // matière : vinyle brillant, éclairé par deux boîtes à lumière
  const FS = `
    precision highp float;
    varying vec3 vN; varying vec3 vP;
    uniform vec3 uCoul, uClair; uniform float uLoin2;
    float boite(vec2 p, vec2 c, vec2 t, float f) {
      vec2 q = abs(p - c) - t;
      return 1. - smoothstep(-f, f, max(q.x, q.y));
    }
    void main() {
      vec3 n = normalize(vN), v = normalize(vec3(-vP.xy, uLoin2 - vP.z));
      if (dot(n, v) < 0.) n = -n;
      vec3 l = normalize(vec3(-.45, -.75, .62));
      float d = clamp(dot(n, l) * .5 + .5, 0., 1.);
      vec3 c = uCoul * (.60 + .44 * d) + uClair * pow(d, 3.) * .17;
      vec3 r = reflect(-v, n);
      vec2 e = r.xy / (1. + max(r.z, -.6));
      float haut = boite(e, vec2(-.30, -.46), vec2(.21, .10), .11);
      float cote = boite(e, vec2(.62, .10), vec2(.03, .30), .09);
      float sol = smoothstep(.25, .95, e.y) * .16;
      float bord = pow(1. - max(dot(n, v), 0.), 3.2);
      c += vec3(haut * .60 + cote * .26) + uClair * (sol * .8 + bord * .34);
      gl_FragColor = vec4(c, 1.);
    }`;

  const programme = (gl, vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name;
      u[n.replace("[0]", "")] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  };

  const creer = (canvas) => {
    let gl;
    try {
      gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
      if (!gl || !gl.getExtension("OES_element_index_uint")) return null;
    } catch (e) { return null; }

    let pf, po;
    try { pf = programme(gl, VS_FLEUR, FS); po = programme(gl, VS_OEIL, FS); }
    catch (e) { console.warn("Fleur 3D indisponible :", e.message); return null; }

    const tampon = (data, type = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
    const grille = (nu, nv) => {
      const ix = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j, b = a + nv + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
      return new Uint32Array(ix);
    };

    // la fleur : un anneau dont le rayon extérieur suit le contour
    const NU = 480, NV = 56, D = [], Q = [], EPS = 0.012;
    for (let i = 0; i <= NU; i++) {
      const a = (i / NU) * TAU, b = a + EPS;
      for (let j = 0; j <= NV; j++) {
        const f = (j / NV) * TAU;
        D.push(Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b));
        Q.push(rayonLisse(a), rayonLisse(b), Math.cos(f), Math.sin(f));
      }
    }
    const bD = tampon(new Float32Array(D)), bQ = tampon(new Float32Array(Q));
    const ixF = grille(NU, NV), bF = tampon(ixF, gl.ELEMENT_ARRAY_BUFFER);

    // un œil : une gélule
    const OU = 28, OV = 28, G = [], H = [];
    for (let i = 0; i <= OU; i++) for (let j = 0; j <= OV; j++) {
      const a = (i / OU) * TAU, b = -Math.PI / 2 + (j / OV) * Math.PI;
      const n = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
      G.push(n[0] * 5, n[1] * 5 + (n[1] > 0 ? 7.5 : -7.5), n[2] * 5); H.push(...n);
    }
    const bG = tampon(new Float32Array(G)), bH = tampon(new Float32Array(H));
    const ixO = grille(OU, OV), bO = tampon(ixO, gl.ELEMENT_ARRAY_BUFFER);

    const LOIN = 430;
    const dirs = new Float32Array(PETALES.flatMap((a) => [Math.cos(a), Math.sin(a)]));
    const etat = {
      x: 0, y: 0, s: 1,                              // centre et échelle, en px CSS
      lacet: 0, tangage: 0, roulis: 0,               // orientation (radians)
      regardX: 0, regardY: 0, yeux: 1,               // regard (-1 à 1) et ouverture des yeux
      eclosion: PETALES.map(() => 1), vent: 1,
    };
    const pet = PETALES.map(() => ({ p: [0, 0, 0, 0], v: [0, 0, 0, 0] }));
    const cour = { lacet: 0, tangage: 0, vl: 0, vt: 0, spin: 0, vs: 0, rx: 0, ry: 0 };
    let coul = [0, 0, 0], clair = [0, 0, 0], W = 0, HH = 0, dpr = 1, T = 0;

    const couleur = (css) => {
      const x = document.createElement("canvas").getContext("2d");
      x.fillStyle = css; x.fillRect(0, 0, 1, 1);
      coul = [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
      // teinte claire de la même famille, pour les reflets
      const m = Math.max(...coul, 0.01), sat = coul.map((v) => v / m);
      clair = sat.map((v) => 0.3 + v * 0.5);
    };
    const taille = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; HH = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(HH * dpr);
    };

    const ressort = (dt) => {
      const n = Math.min(4, Math.ceil(dt / 0.008)), h = dt / n;
      for (let q = 0; q < n; q++) {
        pet.forEach((o, i) => {
          const g = pet[(i + 4) % 5], d = pet[(i + 1) % 5];
          for (let k = 0; k < 4; k++) {
            const a = -190 * o.p[k] - 8.5 * o.v[k] + 26 * (g.p[k] + d.p[k] - 2 * o.p[k]);
            o.v[k] += a * h; o.p[k] += o.v[k] * h;
          }
        });
        cour.vl += (90 * (etat.lacet - cour.lacet) - 11 * cour.vl) * h; cour.lacet += cour.vl * h;
        cour.vt += (90 * (etat.tangage - cour.tangage) - 11 * cour.vt) * h; cour.tangage += cour.vt * h;
        // elle tourne librement, puis revient toujours la tête en haut
        cour.vs += (-7 * (cour.spin - Math.round(cour.spin / TAU) * TAU) - 1.9 * cour.vs) * h; cour.spin += cour.vs * h;
      }
      const e = 1 - Math.exp(-14 * dt);
      cour.rx += (etat.regardX - cour.rx) * e; cour.ry += (etat.regardY - cour.ry) * e;
    };

    const matrice = () => {
      const a = cour.lacet, b = cour.tangage, c = etat.roulis + cour.spin;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      // Ry(a) * Rx(b) * Rz(c), rangée en colonnes
      return [ca * cc + sa * sb * sc, cb * sc, -sa * cc + ca * sb * sc, -ca * sc + sa * sb * cc, cb * cc, sa * sc + ca * sb * cc, sa * cb, -sb, ca * cb];
    };
    const lie = (b, loc, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
    const commun = (u, m) => {
      gl.uniformMatrix3fv(u.uRot, false, m);
      gl.uniform4f(u.uCadre, etat.x, etat.y, etat.s, 0);
      gl.uniform2f(u.uTaille, W, HH);
      gl.uniform1f(u.uLoin, LOIN); gl.uniform1f(u.uLoin2, LOIN);
      gl.uniform3fv(u.uCoul, coul); gl.uniform3fv(u.uClair, clair);
    };

    const dessine = (dt = 0) => {
      T += dt;
      if (dt) ressort(Math.min(dt, 0.032));
      if (!W) taille();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      const m = matrice();
      gl.useProgram(pf.p); commun(pf.u, m);
      gl.uniform4fv(pf.u.uO, new Float32Array(pet.flatMap((o) => o.p)));
      gl.uniform1fv(pf.u.uB, new Float32Array(etat.eclosion));
      gl.uniform2fv(pf.u.uP, dirs);
      gl.uniform1f(pf.u.uVent, etat.vent); gl.uniform1f(pf.u.uT, T);
      lie(bD, gl.getAttribLocation(pf.p, "aD"), 4); lie(bQ, gl.getAttribLocation(pf.p, "aR"), 4);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bF);
      gl.drawElements(gl.TRIANGLES, ixF.length, gl.UNSIGNED_INT, 0);

      if (etat.yeux > 0.03) {
        // les yeux restent droits quand la fleur tourne sur elle-même
        const spin = cour.spin, rou = etat.roulis; cour.spin = 0; etat.roulis = 0;
        const mo = matrice(); cour.spin = spin; etat.roulis = rou;
        gl.useProgram(po.p); commun(po.u, mo);
        lie(bG, gl.getAttribLocation(po.p, "aPos"), 3); lie(bH, gl.getAttribLocation(po.p, "aNor"), 3);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bO);
        [-7.5, 7.5].forEach((dx) => {
          gl.uniform4f(po.u.uOeil, dx + cour.rx * 7, cour.ry * 6, 6, etat.yeux);
          gl.drawElements(gl.TRIANGLES, ixO.length, gl.UNSIGNED_INT, 0);
        });
      }
    };

    // quel pétale se trouve sous ce point (px) ? -1 : aucun, 5 : le visage
    const touche = (px, py) => {
      const x = (px - etat.x) / etat.s, y = (py - etat.y) / etat.s, r = Math.hypot(x, y);
      if (r < TROU) return 5;
      const a = Math.atan2(y, x) - etat.roulis - cour.spin;
      if (r > rayon(a) + 3) return -1;
      let best = 0, bd = -2;
      PETALES.forEach((q, i) => { const c = Math.cos(a - q); if (c > bd) { bd = c; best = i; } });
      return best;
    };
    // pousse un pétale ; x et y sont dans le repère de l'écran
    const pousse = (i, x, y, z = 0, g = 0) => {
      const o = pet[i]; if (!o) return;
      const a = -(etat.roulis + cour.spin), c = Math.cos(a), s = Math.sin(a);
      o.v[0] += x * c - y * s; o.v[1] += x * s + y * c; o.v[2] += z; o.v[3] += g;
    };
    const pince = (i) => { pousse(i, 0, 0, -330, -14); };
    const sursaute = () => pet.forEach((_, i) => { const a = PETALES[i] + etat.roulis + cour.spin; pousse(i, Math.cos(a) * 230, Math.sin(a) * 230, 60, 10); });

    let perdu = false;
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); perdu = true; canvas.dispatchEvent(new Event("fleur:perdue")); });
    taille();
    return { etat, cour, dessine: (dt) => { if (!perdu) dessine(dt); }, taille, couleur, touche, pousse, pince, sursaute, tourne: (v) => { cour.vs += v; }, TROU };
  };

  return { R, TROU, ouvre, creer, lisse: rayonLisse };
})();
