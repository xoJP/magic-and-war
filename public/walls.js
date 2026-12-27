/* Magic and War: walls. All touching walls of a player are one solid body with one height: the shape is worked out from
   the neighbours, then painted pixel by pixel, so stones, battlements and trims run on without any gap - straight, around corners and diagonally. */
const Walls = (() => {
  const R = 128, PAD = 6, H = .4, NH = .5, W = .235, NODE = .31, TOP = .72, DIR = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]; // left right front behind, then the four diagonals
  const MAT = [0, { c: [150, 140, 116], top: [184, 174, 146], ink: [38, 34, 26] }, { c: [158, 167, 170], top: [201, 208, 206], ink: [30, 38, 44] }, { c: [104, 117, 131], top: [150, 164, 177], ink: [16, 22, 30] }, { c: [62, 68, 96], top: [104, 114, 150], ink: [10, 11, 22] }];
  const hs = (a, b, c) => { let n = Math.imul(a + 71, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 5, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, fr = v => v - Math.floor(v), mod = (a, n) => ((a % n) + n) % n;
  const box = (x, y, a, b, r) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r; return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - r; };
  const lone = m => { let n = 0; for (let i = 0; i < 8; i++) if (m >> i & 1) n++; if (n !== 2) return false; return (m & 3) === 3 || (m & 12) === 12 || (m & 144) === 144 || (m & 96) === 96; }; // runs straight through
  const len = Math.SQRT1_2;
  /* a gate is a gatehouse of the wall's own stone. side: its front is hidden behind the next wall, so the way leads through from left to right */
  const GY = .33, PF = .39, side = S => !!(S.m & 52);

  /* the shape around one field: S = { t tier, m mask of linked neighbours, n tier of each neighbour, p platform for a tower } */
  function shape(S, x, y, o) {
    let d = 9, hi = 0, t = S.t; o.k = 0; const m = S.m, through = lone(m);
    if (S.joint) { const [dx, dy] = S.joint; const a = (x * dx + y * dy) * len; d = Math.abs(-x * dy + y * dx) * len - W; if (a > 0) t = S.n; if (S.n !== S.t) { const q = box(x, y, .25, .25, .05); if (q < 0) { o.d = q; o.t = Math.max(S.t, S.n); o.k = 2; return lay(o, x, y, H + .09, 0); } } o.d = d; o.t = t; return lay(o, x, y, H, 1); }
    for (let i = 0; i < 8; i++) if (m >> i & 1) { const [dx, dy] = DIR[i], f = i > 3 ? len : 1, a = (x * dx + y * dy) * f, b = Math.abs(-x * dy + y * dx) * f; const q = through ? b - W : Math.max(-a - .02, b - W); if (q < d) d = q;
      if (S.n[i] !== S.t && i < 4) { const q = Math.max(Math.abs(a - .5) - .12, b - W - .06); if (q < hi) { hi = q; o.k = 2; t = Math.max(S.t, S.n[i]); } } else if (S.n[i] !== S.t) { const q = box(x - dx / 2, y - dy / 2, .25, .25, .05); if (q < hi) { hi = q; o.k = 2; t = Math.max(S.t, S.n[i]); } } }
    if (o.k === 2) { o.d = hi; o.t = t; return lay(o, x, y, H + .09, 0); }
    o.t = S.t;
    if (S.p) { const q = S.t > 3 ? Math.max(box(x, y, .43, PF, .02), (Math.abs(x) + Math.abs(y)) * len - .5) : box(x, y, .43, PF, S.t === 1 ? .1 : .05); if (q < .035) { o.d = q; o.k = 1; return lay(o, x, y, H, 1); } } // a bastion: the tower stands behind its battlements
    else if (S.g) { const q = side(S) ? box(x, y, .31, .46, .04) : box(x, y, .45, GY, .04); if (q < .035) { o.d = q; o.k = 1; return lay(o, x, y, NH, 1); } }
    else if (!m) { const q = box(x, y, .42, .29, S.t === 1 ? .1 : .05); if (q < .035) { o.d = q; o.k = 1; return lay(o, x, y, NH, 1); } }
    else if (!lone(m)) { const q = S.t > 3 ? Math.max(box(x, y, NODE, NODE, .02), (Math.abs(x) + Math.abs(y)) * len - NODE * 1.2) : box(x, y, NODE, NODE, S.t === 1 ? .12 : .06); if (q < .035) { o.d = q; o.k = 1; return lay(o, x, y, NH, 1); } }
    o.d = d; return lay(o, x, y, H, 1);
  }
  /* footing, wall, parapet and battlements */
  function lay(o, x, y, h, cren) { const d = o.d, t = o.t; o.cr = 0; if (d >= .035) return 0; if (d >= 0) return .075; if (!cren || d < -.085) return h; const u = o.gy > .34 ? x : y, a = Math.abs(fr(u * 4 + .5) - .5); if (t === 1) return h + .025 + .035 * hs(Math.round(u * 8), 3, 1); o.cr = 1; return a < .285 ? h + (t > 3 ? .14 : .115) : h + .03; }

  const cache = new Map();
  function paint(S, own) {
    const id = [S.t, S.joint ? 'j' + S.joint + S.n : S.m + '/' + S.n, S.p ? 1 : 0, S.g || 0, own[0]].join('|'); let c = cache.get(id); if (c) return c;
    const J = S.joint ? .42 : .5, D = S.joint ? .42 : .5, w = Math.round(J * 2 * R), dep = Math.round(D * 2 * R), up = Math.round(TOP * R), w2 = w + PAD * 2, d2 = dep + PAD * 2, h2 = up + d2;
    const hh = new Float32Array(w2 * d2), dd = new Float32Array(w2 * d2), tt = new Uint8Array(w2 * d2), kk = new Uint8Array(w2 * d2), o = { gy: 1 }, X = i => (i + .5 - PAD) / R - J, Y = j => (j + .5 - PAD) / R - D;
    for (let j = 0; j < d2; j++) for (let i = 0; i < w2; i++) { const x = X(i), y = Y(j), q = j * w2 + i; o.gy = 1; shape(S, x, y, o); if (o.d < 0 && o.d > -.09) { const a = o.d, e = .008; shape(S, x, y + e, o); const gy = o.d - a; shape(S, x + e, y, o); const gx = o.d - a; o.gy = Math.abs(gy) / (Math.hypot(gx, gy) || 1); } hh[q] = shape(S, x, y, o); dd[q] = o.d; tt[q] = o.t; kk[q] = o.k; }
    const col = new Float32Array(w2 * h2 * 3), src = new Int16Array(w2 * h2).fill(-999), isTop = new Uint8Array(w2 * h2), Z = new Float32Array(w2 * h2);
    for (let i = 0; i < w2; i++) { let lim = 1e9; for (let j = d2 - 1; j >= 0; j--) { const h = hh[j * w2 + i]; if (!h) continue; const base = up + j, r = Math.max(0, Math.round(base - h * R)); for (let q = Math.min(lim - 1, base); q >= r; q--) { const n = q * w2 + i; src[n] = j; isTop[n] = q === r ? 1 : 0; Z[n] = (base - q) / R; } if (r < lim) lim = r; } }
    const gold = [214, 170, 84], iron = [44, 54, 64], glow = [120, 240, 222];
    for (let q = 0; q < h2; q++) for (let i = 0; i < w2; i++) { const n = q * w2 + i, j = src[n]; if (j < -900) continue; const g0 = j * w2 + i, x = X(i), y = Y(j), t = tt[g0], M = MAT[t], z = Z[n], d = dd[g0]; let r, a = 1, tint = 0;
      if (isTop[n]) { r = M.top; const hT = hh[g0], high = hT > H + .02; a = high ? 1.1 : .9;
        if (!high || d < -.085) { const s = t === 1 ? 6 : 5, ro = Math.floor(y * s + 50.5), fx = x * s + (ro & 1) * .5 + 50.5, tx = Math.floor(fx), ex = Math.min(fr(fx), 1 - fr(fx)), ey = Math.min(fr(y * s + 50.5), 1 - fr(y * s + 50.5)); a *= .92 + .13 * hs(mod(tx, s), mod(ro, s), t); if (Math.min(ex, ey) < .07) a *= .76; a *= Math.min(1, .72 + Math.max(0, -d - .085) * 5);
          if (t === 4 && kk[g0] !== 2) { const e = Math.abs(d + .17); if (e < .012) tint = 1; else if (e < .03) tint = .35; } if (t === 3 && Math.abs(d + .115) < .012) { r = gold; a = .8; } }
        if (hT < .1) a = .8; }
      else { r = M.c; const e = 3, i0 = Math.max(0, i - e), i1 = Math.min(w2 - 1, i + e), sl = Math.max(-1, Math.min(1, (hh[j * w2 + i0] > z - .01 ? 1 : 0) - (hh[j * w2 + i1] > z - .01 ? 1 : 0))); let nx = 0; { let L = 0, G = 0; for (let k = 1; k < 9; k++) { const jj = Math.min(d2 - 1, j + k); if (!L && i - k >= 0 && hh[jj * w2 + i - k] >= z) L = 1; if (!G && i + k < w2 && hh[jj * w2 + i + k] >= z) G = 1; } nx = L - G; } a = .86 + .2 * nx + .02 * sl; a *= .72 + .28 * Math.min(1, z / .3);
        const ch = t === 1 ? .1 : .0835, ro = Math.floor(z / ch), per = t === 1 ? 4 : 5, fx = x * per + (ro & 1) * .5 + .5 + (t === 1 ? (hs(ro, 1, 7) - .5) * .5 : 0) + 20, tx = Math.floor(fx), ex = Math.min(fr(fx), 1 - fr(fx)) / per, ez = Math.min(fr(z / ch), 1 - fr(z / ch)) * ch, v = hs(mod(tx, per), ro, t); a *= t === 1 ? .8 + .36 * v : .9 + .19 * v; const mr = Math.min(ex, ez); if (mr < (t === 1 ? .0085 : .006)) a *= t === 4 ? .6 : .62; else if (fr(z / ch) > .72 && mr > .008) a *= 1.09; if (t === 1 && hs(tx * 3 | 0, ro, 9) > .84 && z < .2) r = [118, 128, 78];
        if (z > H + .02 && z < H + .13 && !(kk[g0] === 1 && !S.p)) a *= 1.06; if (z < .07 && d > 0) a *= 1.12;
        if (t === 2) { if (z > .3 && z < .345 && z < H) { r = M.top; a = .93 + .2 * nx; } if (z > .285 && z <= .3) a *= .62; }
        if (t === 3) for (const b of [.115, .3]) { const e = Math.abs(z - b); if (e < .024) { r = iron; a = .95 + .3 * nx + (z > b + .012 ? .55 : 0); const u = Math.abs(fr(x * 10) - .5); if (u > .36 && e < .012) { r = [176, 188, 196]; a = 1; } } else if (z < b && z > b - .036) a *= .66; }
        if (t === 4) for (const b of [.1, .335]) { const e = Math.abs(z - b); if (e < .017) { r = gold; a = .82 + .25 * nx + (z > b + .004 ? .35 : 0); } else if (z < b && z > b - .03) a *= .6; }
        if (t === 4 && z > .15 && z < .285 && d < .001) { const u = fr(x * 4) - .5, e = Math.abs(Math.abs(u) / 4 + Math.abs(z - .217) * .55 - .03); if (e < .0055) tint = .85; } }
      let R0 = r[0] * a, G0 = r[1] * a, B0 = r[2] * a; if (tint) { R0 += (glow[0] - R0) * tint; G0 += (glow[1] - G0) * tint; B0 += (glow[2] - B0) * tint; } col[n * 3] = R0; col[n * 3 + 1] = G0; col[n * 3 + 2] = B0; }
    // ink where the shape ends or stands before something further back
    c = document.createElement('canvas'); c.width = w + 2; c.height = up + dep + 2; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), ys = PAD - 1;
    for (let q = 0; q < c.height; q++) for (let i = 0; i < c.width; i++) { const I = i + PAD - 1, Q = q + ys, n = Q * w2 + I, j = src[n]; if (j < -900 || Q >= h2) continue; if (j < PAD - 1 || j > PAD + dep) continue; let ink = 0; for (let k = 1; k < 4 && !ink; k++) { const lo = n - k, hi = n + k, u = n - k * w2, v = n + k * w2; let s = 999; if (I >= k && src[lo] < s) s = src[lo]; if (I + k < w2 && src[hi] < s) s = src[hi]; if (u >= 0 && src[u] < s) s = src[u]; if (v < src.length && src[v] < s) s = src[v]; if (s < -900 || s < j - 8) ink = k < 3 ? 1 : .5; }
      const M = MAT[tt[j * w2 + I]].ink, p = (q * c.width + i) * 4; for (let k = 0; k < 3; k++) im.data[p + k] = col[n * 3 + k] * (1 - ink) + M[k] * ink; im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0); if (!S.joint) trim(g, S, own);
    if (S.p) { // the front battlements once more, alone: they are painted over the foot of the tower
      const f = c.front = document.createElement('canvas'); f.width = c.width; f.height = c.height; const h = f.getContext('2d'), a = g.getImageData(0, 0, c.width, c.height), lim = (PF - .1 + D) * R + PAD; for (let q = 0; q < c.height; q++) for (let i = 0; i < c.width; i++) { const n = (q + ys) * w2 + i + PAD - 1; if (!(src[n] >= lim)) a.data[(q * c.width + i) * 4 + 3] = 0; } h.putImageData(a, 0, 0); } if (cache.size > 260) cache.delete(cache.keys().next().value); cache.set(id, c); return c;
  }
  /* which front face can carry a banner, and where */
  const face = S => S.m & (4 | 16 | 32) || (S.m & 12) === 8 && lone(S.m) ? null : S.p ? PF : !S.m ? .29 : lone(S.m) ? (S.m & 3) === 3 ? W : null : NODE;
  function gateTrim(g, S, own) {
    g.save(); g.scale(R, R); g.translate(.5 + 1 / R, TOP + .5 + 1 / R); const P = (c, d, w) => { const q = new Path2D(d); if (w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(q); } else { g.fillStyle = c; g.fill(q); } }, t = S.t, rim = ['', '#d9cfae', '#e3e9e7', '#a9b8c4', '#8b93b8'][t], ink = ['', '#26221a', '#1e262c', '#10161c', '#0a0a16'][t], wood = t > 2 ? ['#5a3826', '#7a5036', '#432818'] : ['#8a5c34', '#aa7848', '#6b4526'], band = t === 4 ? '#d9ab55' : t === 3 ? '#8fa0ae' : '#2c3640';
    if (!side(S)) { const h = S.p ? H : NH, w = .25, y = -(h - .215), r = .2, arch = (a, b) => `M${-a} 0V${y}A${a} ${b} 0 0 1 ${a} ${y}V0Z`; g.translate(0, S.p ? PF : GY);
      P(ink, arch(w + .05, r + .045)); P(rim, arch(w + .036, r + .032)); for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, c = Math.cos(a), s = Math.sin(a); P('rgba(10,12,18,.55)', `M${-c * w} ${y - s * r}L${-c * (w + .036)} ${y - s * (r + .032)}`, .009); } P('rgba(10,12,18,.5)', `M${-w - .036} ${y / 2}H${-w}M${w + .036} ${y / 2}H${w}`, .009); P(ink, arch(w + .006, r + .006));
      g.save(); g.clip(new Path2D(arch(w, r)));
      if (S.g === 2) { P('#0a0f13', `M-.3 0V-.6H.3V0Z`); P('#8d8776', 'M-.23 0L-.13 -.12H.13L.23 0Z'); P('#b3ab95', 'M-.1 0L-.055 -.12H.055L.1 0Z'); for (const s of [-1, 1]) { P(wood[2], `M${s * .24} .02V-.6L${s * .15} -.5V-.09Z`); P(band, `M${s * .24} -.07L${s * .15} -.14M${s * .24} -.2L${s * .15} -.23`, .022); } }
      else { P(wood[0], 'M-.3 0V-.6H.3V0Z'); for (let i = -3; i < 4; i++) P(i & 1 ? wood[1] : wood[0], `M${i * .092 - .04} 0V-.6H${i * .092 + .04}V0Z`); for (let i = -2.5; i < 3; i++) P(wood[2], `M${i * .092} 0V-.6`, .011); P(ink, 'M0 0V-.6', .018); for (const z of [-.075, -.225]) { P(ink, `M-.26 ${z}H-.02M.02 ${z}H.26`, .042); P(band, `M-.26 ${z}H-.03M.03 ${z}H.26`, .026); for (const s of [-1, 1]) for (const q of [.07, .13, .19]) P('#f1ead2', `M${s * q} ${z}h.001`, .013); } for (const s of [-1, 1]) { P(ink, `M${s * .045} -.15m-.024 0a.024 .024 0 1 0 .048 0a.024 .024 0 1 0 -.048 0`, .02); P('#e2b75c', `M${s * .045} -.15m-.024 0a.024 .024 0 1 0 .048 0a.024 .024 0 1 0 -.048 0`, .01); } P('rgba(0,0,0,.28)', `M-.3 -.6H.3V${y - .05}Q0 ${y - .16} -.3 ${y - .05}Z`); }
      g.restore(); if (!S.p) for (const x of [-.355, .355]) { P(ink, `M${x - .05} -.4H${x + .05}V-.22L${x} -.15L${x - .05} -.22Z`, .03); P(own[0], `M${x - .05} -.4H${x + .05}V-.22L${x} -.15L${x - .05} -.22Z`); P(own[1], `M${x} -.4H${x + .05}V-.22L${x} -.15Z`); }
      P(ink, `M0 ${y - r - .07}L.06 ${y - r - .035}V${y - r + .02}L0 ${y - r + .055}L-.06 ${y - r + .02}V${y - r - .035}Z`, .024); P(own[0], `M0 ${y - r - .07}L.06 ${y - r - .035}V${y - r + .02}L0 ${y - r + .055}L-.06 ${y - r + .02}V${y - r - .035}Z`); P('#f6ecd6', `M0 ${y - r - .045}L.022 ${y - r - .006} 0 ${y - r + .033}-.022 ${y - r - .006}Z`); }
    else { const b = S.p ? .42 : .3, k = S.g === 2 ? 1 : .55; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); // both leaves of each door stand out to the left and to the right, with a paved way between them
        P('#8d8776', `M${b} -.1H.5V.2H${b}Z`); P('rgba(20,18,14,.5)', `M${b} .05H.5M${(b + .5) / 2} -.1V.05M${(b + .5) / 2 + .03} .05V.2`, .009); for (const y of [-.12, .22]) { const X = b + (.5 - b) * (y > 0 ? 1 : k), d = `M${b - .02} ${y}V${y - .4}Q${(b + X) / 2} ${y - .45} ${X} ${y - .37}V${y}Z`; P(ink, d, .035); P(wood[1], d); P(wood[2], `M${(b + X) / 2} ${y - .01}V${y - .39}`, .012); P(band, `M${b} ${y - .08}H${X}M${b} ${y - .28}H${X}`, .028); } g.restore(); }
      if (!S.p) { P(ink, `M-.21 ${-NH - .09}H.21V${-NH + .09}H-.21Z`, .035); P(own[0], `M-.21 ${-NH - .09}H.21V${-NH + .09}H-.21Z`); P(own[1], `M-.21 ${-NH + .03}H.21V${-NH + .09}H-.21Z`); P('#f6ecd6', `M-.15 ${-NH}L-.08 ${-NH - .05}V${-NH + .05}ZM.15 ${-NH}L.08 ${-NH - .05}V${-NH + .05}ZM-.09 ${-NH - .014}H.09V${-NH + .014}H-.09Z`); } }
    g.restore();
  }
  function trim(g, S, own) { if (S.g) return gateTrim(g, S, own); const f = face(S); if (f == null || S.t < 2) return; g.save(); g.scale(R, R); g.translate(.5 + 1 / R, TOP + .5 + f + 1 / R); const p = (c, d, w) => { const q = new Path2D(d); if (w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(q); } else { g.fillStyle = c; g.fill(q); } }, up = S.p ? .1 : 0;
    if (S.t === 2) { p('#14191d', 'M-.1 -.33H.1V-.12L0 -.05 -.1 -.12Z', .03); p(own[0], 'M-.1 -.33H.1V-.12L0 -.05 -.1 -.12Z'); p(own[1], 'M0 -.33H.1V-.12L0 -.05Z'); }
    if (S.t === 3) { p('#10161c', 'M-.12 -.4H.12V-.13L0 -.03 -.12 -.13Z', .035); p(own[0], 'M-.12 -.4H.12V-.13L0 -.03 -.12 -.13Z'); p(own[1], 'M0 -.4H.12V-.13L0 -.03Z'); p('#e2b75c', 'M-.12 -.4V-.13L0 -.03 .12 -.13V-.4', .017); p('#e2b75c', 'M-.15 -.4H.15', .03); p('#f6ecd6', 'M0 -.31L.045 -.22 0 -.13 -.045 -.22Z'); }
    if (S.t === 4) { p('#0a0a16', 'M-.15 -.45H.15V-.2Q.12 -.07 0 -.01Q-.12 -.07 -.15 -.2Z', .045); p('#d9ab55', 'M-.15 -.45H.15V-.2Q.12 -.07 0 -.01Q-.12 -.07 -.15 -.2Z'); p(own[0], 'M-.118 -.418H.118V-.2Q.095 -.1 0 -.045Q-.095 -.1 -.118 -.2Z'); p(own[1], 'M0 -.418H.118V-.2Q.095 -.1 0 -.045Z'); p('#c9fff2', 'M0 -.38L.055 -.235 0 -.09 -.055 -.235Z'); p('#fff', 'M0 -.38V-.09L-.055 -.235Z'); }
    g.restore(); }

  /* everything that has to be painted for a set of walls: list of { y (sorting), draw(ctx) } ; w = { id, o, t, x, y in fields on screen, p, own, born, flash } */
  function plan(ws, s) {
    const key = (o, x, y) => o + ':' + Math.round(x * 2) + ',' + Math.round(y * 2), at = new Map(ws.map(w => [key(w.o, w.x, w.y), w])), get = (w, i, a = 0) => at.get(key(w.o, w.x + DIR[i][0], w.y + DIR[i][1])), out = [];
    for (const w of ws) { let m = 0; const n = [0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { const v = get(w, i); if (!v) { n[i] = w.t; continue; } if (i > 3 && (at.has(key(w.o, w.x + DIR[i][0], w.y)) || at.has(key(w.o, w.x, w.y + DIR[i][1])))) { n[i] = w.t; continue; } m |= 1 << i; n[i] = v.t;
        if (i > 5) out.push({ y: w.y - .5, w, S: { t: w.t, n: v.t, joint: DIR[i] }, x: w.x + DIR[i][0] / 2, J: .42 }); }
      w.S = { t: w.t, m, n, p: w.p, g: w.g || 0 }; out.push({ y: w.y, w, S: w.S, x: w.x, J: .5, cell: 1 }); if (w.p) out.push({ y: w.y + .03, w, S: w.S, x: w.x, J: .5, front: 1, at: w.y }); }
    for (const p of out) p.draw = g => { let c = paint(p.S, p.w.own); if (p.front) c = c.front; const b = p.w.born == null ? 1 : p.w.born, x = (p.x - p.J) * s, y = ((p.at == null ? p.y : p.at) - p.J - TOP + (1 - b) * .4) * s, k = s / R; g.globalAlpha = b; g.drawImage(c, x - k, y - k, c.width * k, c.height * k); if (p.w.flash) { g.globalAlpha = p.w.flash * b * .8; g.filter = 'brightness(0) invert(1)'; g.drawImage(c, x - k, y - k, c.width * k, c.height * k); g.filter = 'none'; } g.globalAlpha = 1; };
    return out;
  }
  const stand = S => S.p || lone(S.m) ? H : NH; // how high one stands on it
  /* one wall alone, for falling walls */
  function one(g, t, own, x, y, s, a = 1, sy = 1) { const c = paint({ t, m: 0, n: [t, t, t, t, t, t, t, t], p: 0 }, own), k = s / R; g.save(); g.globalAlpha = a; g.translate(x, y + s * .3); g.scale(1, sy); g.drawImage(c, -s / 2 - k, -(TOP + .8) * s - k, c.width * k, c.height * k); g.restore(); }
  return { plan, stand, face, one, H, _paint: paint };
})();
