/* Magic and War: everything painted (scene, bells, towers, crests) and the bell sound. */
const Art = (() => {
  const COL = { flame: ['#c23a2e', '#7d1f1e'], moon: ['#3a6db8', '#1f3f78'], sun: ['#dda032', '#93611a'], sword: ['#6d8f3f', '#3f5a24'], crown: ['#8a56a6', '#53306b'], eye: ['#ded3ba', '#8f8672'], /* secret, see god.js */ god: ['#d8380a', '#3d0706'] };
  const SYM = {
    flame: 'M50 8C58 28 80 40 78 64 76 82 64 92 50 92 36 92 24 82 22 64 21 52 28 44 34 36 35 46 38 50 43 52 40 36 42 20 50 8Z',
    moon: 'M64 10C40 12 22 30 22 52 22 76 42 92 64 90 72 89 78 86 82 82 58 84 44 68 44 50 44 32 52 18 64 10Z',
    sun: 'M50 30A20 20 0 1 1 49.9 30ZM45 24 50 4 55 24ZM45 76 50 96 55 76ZM24 45 4 50 24 55ZM76 45 96 50 76 55ZM28 35 17 17 35 28ZM72 35 83 17 65 28ZM28 65 17 83 35 72ZM72 65 83 83 65 72Z',
    sword: 'M50 3 58 14V60H74V69H56V84H62V95H38V84H44V69H26V60H42V14Z',
    crown: 'M12 28 32 50 50 16 68 50 88 28 80 72H20ZM20 78H80V88H20Z',
    eye: 'M4 50C20 26 36 20 50 20 64 20 80 26 96 50 80 74 64 80 50 80 36 80 20 74 4 50ZM50 32A18 18 0 1 0 50.1 32ZM50 42A8 8 0 1 1 49.9 42Z',
    god: 'M8 58C26 38 38 33 50 33 62 33 74 38 92 58 74 76 62 81 50 81 38 81 26 76 8 58ZM24 58C34 69 42 72 50 72 58 72 66 69 76 58 66 46 58 43 50 43 42 43 34 46 24 58ZM50 44 58 58 50 71 42 58ZM50 1 57 28H43ZM27 9 40 31 31 35ZM73 9 69 35 60 31ZM9 27 25 41 18 46ZM91 27 82 46 75 41ZM50 99 43 85H57Z'
  };
  const P = {}; for (const k in SYM) P[k] = new Path2D(SYM[k]);
  const LICK = ['M8 30C0 8 14 4 12-16 24-6 24 8 30 2 28-14 40-22 40-38 52-24 48-8 56-4 62-12 60-24 68-32 74-16 72-4 78 0 86-6 84-14 90-20 98-2 100 16 92 30Z', 'M16 30C10 14 22 10 22-4 32 4 30 14 38 8 38-6 48-10 50-24 58-10 56 2 62 6 68 0 68-8 74-14 80 2 78 8 86 30Z', 'M28 30C26 18 36 16 38 4 46 10 44 16 50 12 52 4 54 0 58-6 64 6 62 14 70 30Z'];
  const godBadge = () => `<svg class="crest god" viewBox="0 0 100 116" role="img" aria-label="crest of the god"><g class="lick"><path fill="#c41c00" d="${LICK[0]}"/><path fill="#ff7a10" d="${LICK[1]}"/><path fill="#ffe27a" d="${LICK[2]}"/></g><path d="M3 3H97V66C97 92 72 106 50 114 28 106 3 92 3 66Z" fill="#160606" stroke="#ffb52e" stroke-width="6"/><path class="glow" d="M9 60C24 74 34 58 50 72 66 58 78 76 91 60V66C91 88 69 101 50 108 31 101 9 88 9 66Z" fill="#e23c00"/><g transform="translate(17 15) scale(.66)"><path class="sig" d="${SYM.god}" fill-rule="evenodd" fill="#fff3c4"/></g></svg>`;
  const badge = c => c === 'god' ? godBadge() : `<svg class="crest" viewBox="0 0 100 116" role="img" aria-label="${c} crest"><path d="M3 3H97V66C97 92 72 106 50 114 28 106 3 92 3 66Z" fill="${COL[c][0]}" stroke="${COL[c][1]}" stroke-width="6"/><path d="M50 3H97V66C97 92 72 106 50 114Z" fill="${COL[c][1]}" opacity=".35"/><g transform="translate(20 22) scale(.6)"><path d="${SYM[c]}" fill-rule="evenodd" fill="${c === 'eye' ? '#2a2620' : '#f6ecd6'}"/></g></svg>`;
  const rng = s => () => { s = s * 1664525 + 1013904223 >>> 0; return s / 4294967296; };
  const lin = (g, x0, y0, x1, y1, st) => { const r = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([a, c]) => r.addColorStop(a, c)); return r; };
  const rad = (g, x, y, r, st) => { const q = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([a, c]) => q.addColorStop(a, c)); return q; };
  const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  /* stone courses clipped to the current path */
  function stones(g, x, y, w, h, ch, base, R) {
    g.save(); g.clip('evenodd'); g.fillStyle = base; g.fillRect(x, y, w, h);
    for (let r = 0, yy = y; yy < y + h; r++, yy += ch) {
      let xx = x - ch * R() * 1.6;
      while (xx < x + w) {
        const bw = ch * (1.3 + R() * 1.3), k = R();
        g.fillStyle = k > .5 ? `rgba(255,214,176,${(k - .5) * .16})` : `rgba(4,18,24,${(.5 - k) * .5})`; g.fillRect(xx, yy, bw, ch);
        g.fillStyle = 'rgba(3,14,20,.5)'; g.fillRect(xx, yy + ch * .93, bw, ch * .07); g.fillRect(xx + bw - ch * .05, yy, ch * .05, ch);
        g.fillStyle = 'rgba(255,206,160,.13)'; g.fillRect(xx, yy, bw, ch * .06);
        if (k > .8) { g.fillStyle = 'rgba(3,14,20,.22)'; g.fillRect(xx + bw * R() * .7, yy + ch * R() * .7, ch * .3, ch * .1); }
        xx += bw;
      }
    }
    g.restore();
  }
  function bellPath(g, w, h) {
    g.beginPath(); g.moveTo(-w * .15, 0);
    g.bezierCurveTo(-w * .29, h * .02, -w * .28, h * .16, -w * .3, h * .34);
    g.bezierCurveTo(-w * .33, h * .66, -w * .4, h * .8, -w * .5, h * .94);
    g.quadraticCurveTo(-w * .5, h, -w * .46, h); g.quadraticCurveTo(0, h * 1.07, w * .46, h);
    g.quadraticCurveTo(w * .5, h, w * .5, h * .94);
    g.bezierCurveTo(w * .4, h * .8, w * .33, h * .66, w * .3, h * .34);
    g.bezierCurveTo(w * .28, h * .16, w * .29, h * .02, w * .15, 0); g.closePath();
  }
  /* bell painted once to its own canvas, pivot at the yoke */
  function makeBell(h, crest, dpr) {
    const w = h * .98, c = document.createElement('canvas'), pad = h * .3; c.width = (w + pad) * dpr; c.height = h * 1.45 * dpr;
    const g = c.getContext('2d'), R = rng(7); g.scale(dpr, dpr); g.translate((w + pad) / 2, h * .2);
    // yoke and straps
    g.fillStyle = '#20313a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * w * .05, h * .03); g.lineTo(s * w * .15, -h * .1); g.lineTo(s * w * .09, -h * .1); g.lineTo(0, h * .02); g.fill(); }
    g.fillStyle = lin(g, 0, -h * .19, 0, -h * .06, [[0, '#94643f'], [.25, '#6b432b'], [1, '#2e1d18']]); g.beginPath(); g.roundRect(-w * .34, -h * .18, w * .68, h * .11, h * .02); g.fill();
    g.fillStyle = '#1c2a30'; for (const x of [-.26, 0, .2]) g.fillRect(w * x, -h * .185, w * .055, h * .12);
    // clapper
    g.fillStyle = '#241a17'; g.fillRect(-w * .015, h * .8, w * .03, h * .24); g.beginPath(); g.arc(0, h * 1.07, w * .062, 0, 7); g.fill();
    g.fillStyle = 'rgba(243,178,124,.7)'; g.beginPath(); g.arc(w * .02, h * 1.055, w * .022, 0, 7); g.fill();
    // body
    bellPath(g, w, h);
    g.fillStyle = lin(g, -w * .5, 0, w * .5, 0, [[0, '#12292c'], [.16, '#2f6460'], [.3, '#8fb9a2'], [.38, '#5c8a7b'], [.58, '#7a5a35'], [.76, '#3b2b22'], [.9, '#a4663b'], [1, '#ffcf96']]); g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 190; i++) { const x = (R() - .5) * w, y = R() * h, r = h * (.008 + R() * .035); g.fillStyle = R() > .45 ? `rgba(120,184,164,${R() * .17})` : `rgba(20,16,16,${R() * .16})`; g.beginPath(); g.ellipse(x, y, r * .6, r * (1 + R() * 2), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = (R() - .5) * w * .8, y = h * (.2 + R() * .5); g.fillStyle = `rgba(150,206,184,${.05 + R() * .1})`; g.fillRect(x, y, h * .005, h * (.05 + R() * .2)); }
    g.fillStyle = lin(g, 0, 0, 0, h, [[0, 'rgba(5,16,22,.5)'], [.2, 'rgba(5,16,22,0)'], [.72, 'rgba(5,16,22,0)'], [1, 'rgba(5,16,22,.4)']]); g.fillRect(-w, 0, w * 2, h * 1.1);
    const band = (y, t) => { const a = h * .035 + y * h * .045; for (const [o, col] of [[t * .6, 'rgba(8,18,22,.65)'], [0, 'rgba(208,170,116,.6)'], [-t * .5, 'rgba(255,232,190,.35)']]) { g.strokeStyle = col; g.lineWidth = h * t * .6; g.beginPath(); g.ellipse(0, y * h + o * h, w * .52, a, 0, 0, Math.PI); g.stroke(); } };
    band(.13, .014); band(.18, .02); band(.62, .012); band(.67, .02); band(.87, .022);
    // raised studs around the waist
    for (let i = -5; i <= 5; i++) { const a = i / 5.6 * Math.PI / 2, x = Math.sin(a) * w * .345, y = h * (.77 + Math.cos(a) * .045), r = h * .017; g.fillStyle = 'rgba(8,18,22,.55)'; g.beginPath(); g.ellipse(x + r * .3, y + r * .4, r * Math.cos(a) + r * .2, r, 0, 0, 7); g.fill(); g.fillStyle = '#c59a62'; g.beginPath(); g.ellipse(x, y, r * Math.cos(a) * .8 + r * .1, r * .8, 0, 0, 7); g.fill(); }
    // crest in relief
    const s = h * .3 / 100; for (const [dx, dy, col] of [[.012, .014, 'rgba(6,14,18,.75)'], [-.007, -.008, 'rgba(255,235,198,.7)'], [0, 0, '#a98658']]) { g.save(); g.translate(-50 * s + dx * h, h * .28 + dy * h); g.scale(s, s); g.fillStyle = col; g.fill(P[crest], 'evenodd'); g.restore(); }
    g.restore();
    bellPath(g, w, h); g.strokeStyle = 'rgba(5,14,18,.6)'; g.lineWidth = h * .006; g.stroke();
    return { c, w: w + pad, h: h * 1.45, py: h * .2 + -h * .13, ph: h };
  }
  function drawBell(g, b, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(b.c, -b.w / 2, -b.py, b.w, b.h); g.restore(); }

  function banner(g, x, y, w, h, crest, t, ph = 0) {
    const n = 14, [c1, c2] = COL[crest], wave = i => Math.sin(t * 2.1 + ph - i * .42) * w * .075 * (i / n);
    g.save(); g.fillStyle = '#1a2529'; g.fillRect(x - w * .62, y - h * .035, w * 1.24, h * .03);
    g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(x - w / 2 + wave(i), y + h * i / n); g.lineTo(x + wave(n), y + h * .86); for (let i = n; i >= 0; i--) g.lineTo(x + w / 2 + wave(i), y + h * i / n); g.closePath();
    const god = crest === 'god'; if (god) { g.save(); g.clip(); g.fillStyle = '#120505'; g.fillRect(x - w, y, w * 2, h); const T = God.texture(), H = w * 2.2, o = (t * .55 % 1) * H; g.globalCompositeOperation = 'lighter'; for (let i = -1; i < h / H + 1; i++) g.drawImage(T, x - w * .75, y + i * H - o + H, w * 1.5, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = lin(g, 0, y, 0, y + h, [[0, 'rgba(14,3,3,.2)'], [.3, 'rgba(14,3,3,.86)'], [.72, 'rgba(14,3,3,.7)'], [1, 'rgba(14,3,3,0)']]); g.fillRect(x - w, y, w * 2, h); g.restore(); } else { g.fillStyle = lin(g, x - w / 2, y, x + w / 2, y, [[0, c2], [.35, c1], [.65, c1], [1, mix(c1, '#ffd9a8', .25)]]); g.fill(); } g.clip();
    for (let i = 0; i < n; i++) { const k = Math.cos(t * 2.1 + ph - i * .42) * (i / n); g.fillStyle = k > 0 ? `rgba(255,225,180,${k * .16})` : `rgba(4,12,18,${-k * .3})`; g.fillRect(x - w, y + h * i / n, w * 2, h / n + 1); }
    g.strokeStyle = 'rgba(246,226,184,.55)'; g.lineWidth = w * .03; for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(x + s * w * .42 + wave(i), y + h * i / n); g.stroke(); }
    const k = w * .56 / 100; g.translate(x - 50 * k + wave(6), y + h * .22); g.scale(k, k); g.fillStyle = crest === 'eye' ? '#2a2620' : god ? '#fff3c4' : '#f6ecd6'; if (god) { g.shadowColor = '#ff6a00'; g.shadowBlur = 14 + Math.sin(t * 5) * 6; g.fill(P.god, 'evenodd'); } g.fill(P[crest], 'evenodd'); g.restore();
    if (god) { for (let i = 0; i < 4; i++) God.tongue(g, x + (i - 1.5) * w * .27, y + h * .02, w * .5, h * (.26 + (i % 2) * .08), t * 1000, i * .7 + ph); for (const s of [-1, 1]) for (let i = 1; i < 4; i++) God.tongue(g, x + s * w * .5 + wave(i * 4), y + h * i * .27, w * .3, h * .22, t * 1000, i + s * .4); }
  }

  /* ---- the world: one painted land for menu and rooms. Everything stands on the ground: size and overlap follow the distance ---- */
  const poly = (g, c, p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  /* depth 0 = at the foot of the castle hill, 1 = right in front of us */
  const yOf = (L, d) => L.far + (L.near - L.far) * d, manOf = (L, d) => L.man * (.13 + .87 * d), roadX = (L, d) => L.cx + (L.rx - L.cx) * d + L.bend * Math.sin(Math.sqrt(d) * Math.PI * 1.75) * Math.sqrt(d);
  function mountain(g, R, x, base, w, h, c) { // dark side, lit side, snow
    const px = x + (R() - .5) * w * .16, py = base - h, n = 9, L = [], C = [], Q = [], jag = (x0, y0, x1, y1, amp, out) => { for (let i = 0; i <= n; i++) { const k = i / n; out.push(x0 + (x1 - x0) * k + (i && i < n ? (R() - .5) * w * amp : 0), y0 + (y1 - y0) * Math.pow(k, .93) + (i && i < n ? (R() - .5) * h * amp * .5 : 0)); } };
    jag(px, py, x - w / 2, base, .07, L); jag(px, py, x + w / 2, base, .07, Q); jag(px, py, x + w * (.02 + R() * .1), base, .13, C);
    const rev = a => { const o = []; for (let i = a.length - 2; i >= 0; i -= 2) o.push(a[i], a[i + 1]); return o; };
    const f = (a, b) => lin(g, 0, py, 0, base, [[0, a], [1, b]]); poly(g, f(c[0], c[3]), L.concat(rev(Q))); poly(g, f(c[1], c[3]), C.concat(rev(Q)));
    for (let i = 0; i < 4; i++) { const k = .2 + i * .17, X = px + (x + w * .3 - px) * k, Y = py + h * k; poly(g, 'rgba(60,40,50,.13)', [X, Y, X + w * .07, Y + h * .16, X + w * .015, Y + h * .22]); poly(g, 'rgba(255,220,180,.07)', [px - (px - x + w * .32) * k, Y, px - (px - x + w * .32) * k - w * .06, Y + h * .17, px - (px - x + w * .32) * k + w * .02, Y + h * .2]); }
    const cap = (a, m) => { const o = [px, py]; for (let i = 2; i < 6; i += 2) o.push(a[i], a[i + 1]); return o; }; const l = cap(L), q = cap(Q), k = .26; poly(g, c[2], [px, py, l[2], l[3], px - w * .06, py + h * k, px - w * .025, py + h * .17, px + w * .012, py + h * (k + .05), px + w * .05, py + h * .19, q[2], q[3]]);
  }
  /* castle: towers go down into the rock, the rock is painted over their feet */
  function castle(g, R, x, y, s, flag) {
    const wall = ['#2b454c', '#3f5f63', '#c08a6b'], T = (dx, w, top, bot, roof) => { const X = x + dx * s, W = w * s, a = y - top * s, b = y - bot * s; g.fillStyle = lin(g, X - W / 2, 0, X + W / 2, 0, [[0, wall[0]], [.62, wall[1]], [.86, wall[1]], [1, wall[2]]]); g.fillRect(X - W / 2, a, W, b - a); g.fillRect(X - W * .58, a - W * .02, W * 1.16, W * .16);
      if (roof) { poly(g, '#23363e', [X - W * .7, a, X, a - W * 1.75, X + W * .7, a]); poly(g, '#a4574a', [X + W * .12, a, X, a - W * 1.75, X + W * .7, a]); g.fillStyle = '#23363e'; g.fillRect(X - s * .006, a - W * 2.35, s * .012, W * .7); poly(g, flag, [X, a - W * 2.35, X + W * .95, a - W * 2.1, X, a - W * 1.88]); } else for (let i = 0; i < 4; i++) g.fillRect(X - W * .58 + i * W * .32, a - W * .17, W * .2, W * .2);
      for (let i = 0; i < 5; i++) { const Y = a + W * .5 + i * s * .1; if (Y < b - s * .14 && R() > .25) { g.fillStyle = '#ffdc93'; g.fillRect(X + (R() - .6) * W * .4, Y, Math.max(1.3, s * .02), Math.max(2, s * .042)); } } };
    const W = (a, b, h, bot) => { g.fillStyle = lin(g, x + a * s, 0, x + b * s, 0, [[0, wall[0]], [1, wall[1]]]); g.fillRect(x + a * s, y - h * s, (b - a) * s, (h - bot) * s); for (let i = 0, n = Math.round((b - a) / .075); i < n; i++) g.fillRect(x + (a + i * .075) * s, y - (h + .035) * s, .045 * s, .04 * s); g.fillStyle = 'rgba(255,206,160,.35)'; g.fillRect(x + a * s, y - h * s, (b - a) * s, Math.max(1, s * .01)); };
    T(-.2, .19, .92, .1, 1); T(.22, .17, .84, .1, 1); T(.02, .27, 1.16, .1, 1); T(-.42, .16, .6, .05, 0); T(.44, .16, .58, .05, 0); W(-.5, .5, .4, -.1); T(-.56, .15, .56, -.16, 1); T(.57, .15, .52, -.16, 1); W(-.8, .8, .16, -.3); T(-.82, .14, .3, -.4, 1); T(.82, .14, .28, -.4, 1); T(-.17, .13, .36, -.1, 0); T(.17, .13, .36, -.1, 0);
    g.fillStyle = '#ffc873'; g.beginPath(); g.moveTo(x - s * .07, y + s * .04); g.lineTo(x - s * .07, y - s * .1); g.quadraticCurveTo(x, y - s * .22, x + s * .07, y - s * .1); g.lineTo(x + s * .07, y + s * .04); g.fill();
  }
  function rockHill(g, R, L) { const { cx: x, cs: s, hy: y } = L, b = L.far, p = [x - s * 2.5, b + s * .1], n = 13; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, k = Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)); p.push(x + u * s * 1.55, b + (y + s * .06 - b) * k + (i && i < n && Math.abs(u) > .12 ? (R() - .35) * s * .1 : 0)); } p.push(x + s * 2.5, b + s * .1); poly(g, lin(g, 0, y, 0, b + s * .1, [[0, '#55686a'], [1, '#3f5a56']]), p);
    for (let i = 0; i < 16; i++) { const u = (R() * 2 - 1) * .8, k = 1 - Math.pow(Math.abs(u), 2.2), X = x + u * s * 1.5, Y = b + (y + s * .14 - b) * k * (.35 + R() * .6), w = s * (.09 + R() * .13); if (Math.abs(u) < .13) continue; poly(g, 'rgba(18,40,46,.42)', [X - w, Y + w * .9, X - w * .3, Y - w * .3, X + w * .1, Y + w]); poly(g, 'rgba(238,176,136,.34)', [X - w * .3, Y - w * .3, X + w * .8, Y + w * .8, X + w * .1, Y + w]); }
    // the way winds up to the gate
    g.strokeStyle = '#c79d78'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s * .075; g.beginPath(); g.moveTo(x, y + s * .06); const h = b - y; g.quadraticCurveTo(x + s * .3, y + h * .35, x - s * .02, y + h * .52); g.quadraticCurveTo(x - s * .3, y + h * .72, x + s * .0, b + s * .05); g.stroke(); }
  function tree(g, R, x, y, h, k) { // k 0 far .. 1 near
    const w = h * (.44 + R() * .12), dark = mix('#50695c', '#12343a', k), mid = mix('#6b7f66', '#24504c', k), lit = mix('#d8a37c', '#b98a62', k); g.fillStyle = 'rgba(4,20,26,.32)'; g.beginPath(); g.ellipse(x - w * .12, y, w * .62, h * .055, 0, 0, 7); g.fill(); g.fillStyle = mix('#5a4c42', '#2a221f', k); g.fillRect(x - h * .035, y - h * .16, h * .07, h * .16);
    for (let i = 0; i < 3; i++) { const b = y - h * (.1 + i * .25), t = b - h * (.46 - i * .04), W = w * (.5 - i * .115), z = h * .035; poly(g, dark, [x, t, x + W, b, x + W * .45, b + z, x, b - z * .2, x - W * .5, b + z, x - W, b]); poly(g, mid, [x, t, x + W, b, x + W * .45, b + z, x + W * .06, b]); poly(g, lit, [x, t, x + W, b, x + W * .72, b - z * .3]); }
  }
  const rock = (g, R, x, y, r) => { g.fillStyle = 'rgba(4,20,26,.3)'; g.beginPath(); g.ellipse(x, y, r * 1.25, r * .3, 0, 0, 7); g.fill(); const j = () => (R() - .5) * r * .3; const a = [x - r, y, x - r * .75 + j(), y - r * .7 + j(), x + j(), y - r * 1.05, x + r * .7, y - r * .65 + j(), x + r, y]; poly(g, '#334d50', a); poly(g, '#7f8478', [a[4], a[5], a[6], a[7], a[8], a[9], x + r * .1, y]); poly(g, 'rgba(255,210,164,.5)', [a[4], a[5], a[6], a[7], x + r * .25, y - r * .6]); };
  /* essence field: a stone ring in the grass; the crystal itself is drawn every frame */
  function ring(g, x, y, s) { g.fillStyle = 'rgba(4,20,26,.42)'; g.beginPath(); g.ellipse(x, y + s * .06, s * 1.3, s * .42, 0, 0, 7); g.fill(); g.fillStyle = '#1d3a3f'; g.beginPath(); g.ellipse(x, y, s, s * .32, 0, 0, 7); g.fill(); g.fillStyle = '#5fd3c2'; g.beginPath(); g.ellipse(x, y - s * .02, s * .74, s * .22, 0, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9 + .2, X = x + Math.cos(a) * s, Y = y + Math.sin(a) * s * .32, w = s * .24, h = s * (.24 + (i % 3) * .06); g.fillStyle = '#3d5558'; g.fillRect(X - w / 2, Y - h, w, h + s * .05); g.fillStyle = '#93998c'; g.fillRect(X + w * .1, Y - h, w * .4, h + s * .05); g.fillStyle = '#b9b7a4'; g.fillRect(X - w / 2, Y - h - s * .04, w, s * .07); } }
  /* all standing things, far to near */
  function things(L, W) { const R = rng(77), out = []; for (const [x, d] of L.wells) out.push({ d, x, k: 'ring' });
    const free = (x, d, m) => Math.abs(x - roadX(L, d)) > manOf(L, d) * (d > .5 ? 2.1 : 2.6) && !L.wells.some(w => d > w[1] - .06 && d < w[1] + .34 && Math.abs(w[0] - x) < manOf(L, w[1]) * 1.05 + manOf(L, d) * .55) && !(L.keep && Math.abs(x - L.keep.x) < L.keep.s * .6 && d > .55);
    for (let c = 0; c < 26; c++) { const d0 = Math.pow(R(), 1.35) * .93, x0 = R() * W * 1.1 - W * .05, n = 4 + R() * 9 | 0; for (let i = 0; i < n; i++) { const d = Math.max(.012, Math.min(.97, d0 + (R() - .5) * .13 * (.3 + d0))), m = manOf(L, d), x = x0 + (R() - .5) * m * 9; if (!free(x, d, m) || (d < .12 && Math.abs(x - L.cx) < L.cs * 1.25)) continue; out.push({ d, x, k: 'tree', h: m * (2 + R() * 1.25), r: R() * 1e6 | 0 }); } }
    for (let i = 0; i < 26; i++) { const d = Math.pow(R(), 1.2) * .95, x = R() * W; if (free(x, d)) out.push({ d, x, k: 'rock', h: manOf(L, d) * (.22 + R() * .3), r: R() * 1e6 | 0 }); }
    return out.sort((a, b) => a.d - b.d); }
  function put(g, L, o) { const y = yOf(L, o.d); if (o.k === 'tree') tree(g, rng(o.r), o.x, y, o.h, Math.pow(o.d, .7)); else if (o.k === 'rock') rock(g, rng(o.r), o.x, y, o.h); else ring(g, o.x, y, manOf(L, o.d) * .92); }

  function paint(cv, W, H, dpr, kind, L) {
    let g = cv.getContext('2d'); const R = rng(42), hz = L.hz; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = lin(g, 0, 0, 0, hz, [[0, '#0c2c36'], [.38, '#1f5059'], [.66, '#5c807a'], [.85, '#d99a74'], [1, '#f9d6a2']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,240,214,${R() * .55})`; g.fillRect(R() * W, R() * hz * .5, 1.4, 1.4); }
    const sr = Math.min(W, H) * .085, sy = hz - sr * 1.1; g.fillStyle = rad(g, L.sx, sy, sr * 7.5, [[0, 'rgba(255,230,176,.85)'], [.22, 'rgba(253,190,134,.4)'], [1, 'rgba(252,170,120,0)']]); g.fillRect(0, 0, W, H); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(L.sx, sy, sr, 0, 7); g.fill();
    // long flat clouds, lit from below
    for (let k = 0; k < 9; k++) { const y = hz * (.16 + k * .078), x = R() * W, w = Math.max(W, H) * (.12 + R() * .2), h = hz * .017 * (1 + R()), d = k / 9; for (const [o, c] of [[-h * .5, `rgba(20,62,70,${.3 - d * .12})`], [h * .55, `rgba(${d > .35 ? '255,188,142' : '120,160,156'},${.2 + d * .2})`]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1, X = x + u * w * .62, Y = y + o + (R() - .5) * h * 1.2, a = w * (.36 - Math.abs(u) * .2); g.moveTo(X + a, Y); g.ellipse(X, Y, a, h * (1.05 - Math.abs(u) * .5), 0, 0, Math.PI * 2); } g.fill(); } }
    // three ranges of mountains, paler with distance
    const U = Math.min(W * .5, H * .42); for (const [h, w, gap, c, o] of [[.62, .95, .55, ['#b98d80', '#f2bd96', '#ffe6cc', '#f0c39c'], 0], [.44, .74, .46, ['#8a8580', '#dba685', '#f6d8bd', '#cda58a'], .35], [.24, .56, .3, ['#5d7874', '#ab9078', '#b99c82', '#7f8b7c'], .1]]) for (let x = -U * o; x < W + U * .4; x += U * gap * (.75 + R() * .5)) mountain(g, R, x, hz + H * .012, U * w * (.8 + R() * .4), U * h * (.62 + R() * .5), c);
    g.fillStyle = lin(g, 0, hz - H * .07, 0, hz + H * .02, [[0, 'rgba(250,214,170,0)'], [1, 'rgba(250,214,170,.5)']]); g.fillRect(0, hz - H * .07, W, H * .09);
    // land: rolling hills from far to near
    const hills = 6; for (let i = 0; i < hills; i++) { const d = i / hills, y = i ? yOf(L, Math.pow(d, 1.25)) : hz + H * .004, a = manOf(L, d) * .5, p = [-9, H + 9], f = R() * 9, w = 5 + R() * 4; for (let j = 0; j <= 36; j++) p.push(W * j / 36, y + Math.sin(j / 36 * w + f) * a * .6 - (i ? a * .35 : 0)); p.push(W + 9, H + 9); poly(g, lin(g, 0, y - a, 0, y + (L.near - L.far) * .42, [[0, mix(['#8f9470', '#7d8a68', '#687c62', '#53705c', '#3f6256', '#2f544e'][i], '#f2c08e', .16)], [.16, ['#8f9470', '#7d8a68', '#687c62', '#53705c', '#3f6256', '#2f544e'][i]], [1, ['#7d8a68', '#687c62', '#53705c', '#3f6256', '#2f544e', '#1f4142'][i]]]), p); if (i === 1) { castle(g, rng(8), L.cx, L.hy, L.cs, '#c23a2e'); rockHill(g, rng(21), L); } }
    // meadow light and dark
    for (let i = 0; i < 240; i++) { const d = Math.pow(R(), 1.4), m = manOf(L, d), x = R() * W; g.fillStyle = R() > .5 ? 'rgba(250,206,146,.09)' : 'rgba(6,30,34,.11)'; g.beginPath(); g.ellipse(x, yOf(L, d) + m * .1, m * (1 + R() * 2.6), m * .16, 0, 0, 7); g.fill(); }
    // road
    for (const [m, c] of [[1.16, 'rgba(40,60,54,.55)'], [1, '#b08f70'], [.62, '#c7a583']]) { const l = [], q = []; for (let i = 0; i <= 60; i++) { const d = Math.pow(i / 60, 1.6) * 1.12, w = manOf(L, d) * .95 * m, x = roadX(L, d), y = yOf(L, d); l.push(x - w, y); q.unshift(x + w, y); } const o = []; for (let i = 0; i < q.length; i += 2) o.push(q[i], q[i + 1]); poly(g, lin(g, 0, L.far, 0, L.near, [[0, c], [1, m === 1.16 ? c : mix(c, '#4c5a50', .45)]]), l.concat(o)); }
    for (let i = 0; i < 90; i++) { const d = Math.pow(R(), 1.3), m = manOf(L, d); g.fillStyle = R() > .5 ? 'rgba(60,54,46,.25)' : 'rgba(255,226,186,.22)'; g.beginPath(); g.ellipse(roadX(L, d) + (R() - .5) * m * 1.5, yOf(L, d), m * .1, m * .035, 0, 0, 7); g.fill(); }
    const all = things(L, W); for (const o of all) put(g, L, o);
    // what stands in front of a crystal is painted a second time over it
    L.front = L.wells.map(([x, d]) => { const m = manOf(L, d), w = m * 5, h = m * 5.4, y = yOf(L, d), c = document.createElement('canvas'), l = all.filter(o => o.d > d && Math.abs(o.x - x) < w); if (!l.length) return null; c.width = w * dpr; c.height = h * dpr; const q = c.getContext('2d'); q.scale(dpr, dpr); q.translate(w / 2 - x, h * .72 - y); for (const o of l) put(q, L, o); return { c, x: x - w / 2, y: y - h * .72, w, h }; });
    if (L.keep) { const { x, s } = L.keep, y = L.keep.y, p = [x - s * 1.5, L.near + 40]; for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; p.push(x + u * s * 1.25, y - s * .1 + Math.pow(Math.abs(u), 2.4) * (L.near - y + s * .3) + (R() - .5) * s * .02); } p.push(x + s * 1.5, L.near + 40); poly(g, lin(g, 0, y - s * .1, 0, L.near + 10, [[0, '#6f8466'], [.2, '#48695a'], [1, '#234846']]), p); for (let i = 0; i < 9; i++) { const u = (R() * 2 - 1) * .9; if (Math.abs(u) > .5) rock(g, R, x + u * s * .95, y + Math.pow(Math.abs(u), 2.4) * (L.near - y) + s * .04, s * (.03 + R() * .03)); } }
    // walls, arch and shading lie on their own sheet in front of troops and crystals
    const dusk = () => { const v = g.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .4, W / 2, H * .5, Math.hypot(W, H) * .6); v.addColorStop(0, 'rgba(5,20,26,0)'); v.addColorStop(1, 'rgba(5,20,26,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }; if (L.tall || kind !== 'home') dusk();
    if (kind !== 'home') { g.fillStyle = lin(g, 0, 0, 0, H, [[0, 'rgba(8,30,37,.5)'], [.3, 'rgba(8,30,37,0)'], [.7, 'rgba(8,30,37,0)'], [1, 'rgba(8,30,37,.75)']]); g.fillRect(0, 0, W, H); return; }
    { const c = L.fore = document.createElement('canvas'), top = L.fy = L.tall ? Math.floor(L.wall - 60) : 0; c.width = W * dpr; c.height = (H - top) * dpr; g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, -top * dpr); }
    if (kind === 'home') {
      // belfry: only on wide screens. Upright screens show the land and your own bell tower instead
      if (!L.tall) {
      const { bx, aw, pw, top, spr } = L, R2 = rng(5), x0 = bx - aw / 2 - pw, x1 = bx + aw / 2 + pw, arch = i => { const a = aw / 2 + i; g.moveTo(bx - a, H + 9); g.lineTo(bx - a, spr); g.bezierCurveTo(bx - a, spr - aw * .4 - i, bx - a * .45, top + aw * .08 - i, bx, top - i); g.bezierCurveTo(bx + a * .45, top + aw * .08 - i, bx + a, spr - aw * .4 - i, bx + a, spr); g.lineTo(bx + a, H + 9); g.closePath(); };
      g.beginPath(); g.rect(x0, -9, x1 - x0, H + 18); arch(0); stones(g, x0, -9, x1 - x0, H + 18, pw * .26, '#26444a', R2);
      g.save(); g.beginPath(); g.rect(x0, -9, x1 - x0, H + 18); arch(0); g.clip('evenodd'); g.fillStyle = lin(g, x0, 0, x1, 0, [[0, 'rgba(255,196,142,.34)'], [.03, 'rgba(255,196,142,0)'], [.14, 'rgba(4,18,24,.35)'], [.86, 'rgba(4,18,24,.35)'], [1, 'rgba(4,18,24,.7)']]); g.fillRect(x0, 0, x1 - x0, H); g.fillStyle = lin(g, 0, 0, 0, H * .5, [[0, 'rgba(4,18,24,.8)'], [1, 'rgba(4,18,24,0)']]); g.fillRect(x0, 0, x1 - x0, H * .5); g.restore();
      // moulded edge of the arch
      g.save(); g.beginPath(); arch(pw * .3); arch(0); g.clip('evenodd'); g.fillStyle = lin(g, bx - aw / 2, 0, bx + aw / 2, 0, [[0, '#d99f79'], [.12, '#5a6a66'], [.8, '#2d4a4e'], [1, '#e8ad82']]); g.fillRect(x0, 0, x1 - x0, H); g.restore();
      for (const [i, c, w] of [[pw * .3, 'rgba(4,16,22,.7)', 3], [pw * .15, 'rgba(4,16,22,.5)', 2], [0, 'rgba(255,214,166,.85)', 2]]) { g.beginPath(); arch(i); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
      // timber the bell hangs from
      { const y = L.bell.y, t = L.bell.h * .1, l = bx - aw * .6, w = aw * 1.2; g.fillStyle = 'rgba(4,16,22,.4)'; g.fillRect(l, y + t * .5, w, t * .5); g.fillStyle = lin(g, 0, y - t / 2, 0, y + t / 2, [[0, '#a87450'], [.2, '#6b462f'], [1, '#2a1c19']]); g.fillRect(l, y - t / 2, w, t); g.fillStyle = 'rgba(20,14,14,.35)'; for (let i = 0; i < 16; i++) g.fillRect(l + R2() * w, y - t * .35 + R2() * t * .7, w * .1, 1.5); for (const d of [-1, 1]) { g.fillStyle = '#4a3226'; g.beginPath(); g.moveTo(bx + d * aw * .5, y + t * 3.4); g.lineTo(bx + d * aw * .5, y + t * 2.3); g.lineTo(bx + d * aw * .36, y + t * .4); g.lineTo(bx + d * aw * .31, y + t * .4); g.fill(); g.fillStyle = '#1c2a30'; g.fillRect(bx + d * aw * .3 - t * .3, y - t * .62, t * .6, t * 1.24); } }
      }
      // battlement
      const wall = L.wall, ch = H - wall, m = Math.min(80, Math.max(40, ch * .62)), R3 = rng(9); g.beginPath(); g.moveTo(-9, H + 9); g.lineTo(-9, wall); for (let x = -m * .3; x < W + m * 2; x += m * 1.7) { g.lineTo(x, wall); g.lineTo(x, wall - m * .5); g.lineTo(x + m, wall - m * .5); g.lineTo(x + m, wall); } g.lineTo(W + 9, H + 9); g.closePath(); const p2 = () => { stones(g, -9, wall - m * .5, W + 18, ch + m, Math.min(24, Math.max(15, ch * .17)), '#1d3a41', R3); }; p2();
      g.fillStyle = 'rgba(255,205,156,.7)'; for (let x = -m * .3; x < W + m * 2; x += m * 1.7) { g.fillRect(x, wall - m * .5, m, 2.5); g.fillRect(x + m, wall, m * .7, 2); }
      g.fillStyle = lin(g, 0, wall, 0, H, [[0, 'rgba(6,24,30,0)'], [1, 'rgba(6,24,30,.85)']]); g.fillRect(0, wall, W, ch);
    } else { g.fillStyle = lin(g, 0, 0, 0, H, [[0, 'rgba(8,30,37,.5)'], [.3, 'rgba(8,30,37,0)'], [.7, 'rgba(8,30,37,0)'], [1, 'rgba(8,30,37,.75)']]); g.fillRect(0, 0, W, H); }
    if (L.shade) { g.fillStyle = lin(g, 0, 0, W * .56, 0, [[0, 'rgba(8,32,39,.74)'], [.5, 'rgba(8,32,39,.42)'], [1, 'rgba(8,32,39,0)']]); g.fillRect(0, 0, W * .56, H); }
    if (!L.tall) dusk();
  }
  /* where everything is: hz horizon, near = lower edge of the visible land, man = height of a person right in front */
  function layout(W, H, kind, acts, top) {
    const tall = W < H * .95, home = kind === 'home';
    if (!home) { const hz = H * (tall ? .445 : .4), cs = Math.min(W * .17, H * .13); return fin({ tall, hz, near: H, man: H * (tall ? .06 : .085), sx: W * .68, cx: W * .5, cs, rx: W * .54, bend: W * .05, wells: [[W * .1, .3], [W * .9, .26]], n: 0 }, H); }
    if (tall) { const wall = Math.max(H * .42, (acts || H * .6) - Math.min(34, H * .035)), T = (top || H * .2) + 6, hz = T + (wall - T) * .52, k = Math.min(W * .42, (wall - T - 6) / 1.68); return fin({ tall, hz, near: wall + 4, wall, sky: T, man: Math.min(H * .05, W * .1), sx: W * .9, cx: W * .69, cs: Math.min(W * .185, (hz - T) / 2.42), rx: W * .66, bend: W * .09, keep: { x: W * .235, y: wall - k * .2, s: k }, wells: [[W * .93, .42], [W * .47, .2], [W * .87, .8]], n: 11 }, H); }
    const hz = H * .6, bx = W * .7, aw = Math.min(W * .37, H * .74), wall = H * .88;
    return fin({ tall, hz, near: wall + 4, wall, man: H * .078, bx, aw, pw: aw * .19, top: H * .05, spr: H * .4, sx: bx + aw * .3, cx: bx - aw * .27, cs: Math.min(aw * .125, H * .092), rx: W * .4, bend: -W * .035, shade: true, bell: { x: bx + aw * .06, y: H * .15, h: Math.min(aw * .46, H * .29) }, wells: [[bx + aw * .33, .34], [bx + aw * .12, .7], [W * .47, .22], [W * .955, .5], [W * .24, .5]], n: 14 }, H);
  }
  function fin(L, H) { L.far = L.hz + H * .02; L.hy = L.far - L.cs * .52; return L; }

  /* marching troops: the real figures of the game, darkened by the evening light */
  const FOLK = ['knight', 'banner', 'archer', 'shield', 'mage', 'knight', 'giant', 'crossbow', 'bandit', 'wolf', 'knight', 'longbow', 'healer', 'golem'], KINDS = [...new Set(FOLK), 'dragon'], FRAMES = 6, CELL = 132;
  /* all walking pictures share one sheet; at most one new picture is painted per frame, so the start stays quick */
  let sheet = null, sheetC = '', done = null, budget = 0;
  function figure(g, k, crest, f, x, y, w) { // draws picture f of k with the feet at x,y; w = width of its cell on screen
    if (sheetC !== crest) { if (!sheet) sheet = document.createElement('canvas'); sheet.width = FRAMES * CELL; sheet.height = KINDS.length * CELL; sheetC = crest; done = new Set(); }
    const row = KINDS.indexOf(k); let n = Math.floor(f * FRAMES) % FRAMES, id = row * 10 + n; if (!done.has(id)) { if (budget > 0) { budget--; done.add(id); const q = sheet.getContext('2d'), px = 60; q.save(); q.beginPath(); q.rect(n * CELL, row * CELL, CELL, CELL); q.clip(); Units.draw(q, k, COL[crest], (n + .5) * CELL, (row + .86) * CELL, k === 'dragon' ? 100 : px, { once: true, an: { w: k === 'dragon' ? null : n / FRAMES, f: n / FRAMES } }); q.globalCompositeOperation = 'source-atop'; q.fillStyle = k === 'dragon' ? 'rgba(24,40,52,.25)' : 'rgba(16,46,54,.34)'; q.fillRect(n * CELL, row * CELL, CELL, CELL); q.restore(); } else { n = [0, 1, 2, 3, 4, 5].find(i => done.has(row * 10 + i)); if (n == null) return; } }
    g.drawImage(sheet, n * CELL, row * CELL, CELL, CELL, x - w / 2, y - w * .86, w, w); }

  class Scene {
    constructor(cv) { this.cv = cv; cv.addEventListener('contextrestored', () => { sheetC = ''; this.bell = null; this.relayout(); }); this.g = cv.getContext('2d'); this.back = {}; this.kind = 'home'; this.crest = 'flame'; this.a = .05; this.v = 0; this.rings = []; this.still = matchMedia('(prefers-reduced-motion:reduce)').matches; this.motes = Array.from({ length: 34 }, () => [Math.random(), Math.random(), .3 + Math.random(), Math.random() * 7]); this.size(); let z; addEventListener('resize', () => { clearTimeout(z); z = setTimeout(() => this.size(), 120); }); const f = t => { this.draw(t / 1000); requestAnimationFrame(f); }; requestAnimationFrame(f); }
    size() { const W = innerWidth, H = innerHeight; if (W === this.W && Math.abs(H - this.H) < 90 && H <= this.H) return; this.W = W; this.H = H; this.dpr = Math.min(devicePixelRatio || 1, Math.min(W, H) < 600 ? 1.6 : 1.5); this.cv.width = W * this.dpr; this.cv.height = H * this.dpr; this.cv.style.height = H + 'px'; this.back = {}; this.bell = null; this.last = 0; }
    set(kind, crest) { this.kind = kind; if (crest !== this.crest) { this.crest = crest; this.bell = null; } this.last = 0; }
    relayout() { this.back = {}; this.last = 0; }
    ring(p = 1) { this.v += (this.a >= 0 ? -1 : 1) * p; this.rings.push(performance.now() / 1000); if (this.rings.length > 4) this.rings.shift(); }
    draw(t) {
      if (document.hidden || document.body.classList.contains('fight') || (this.last && t - this.last < .03)) return;
      const dt = Math.min(.05, t - (this.last || t)), first = !this.last; this.last = t; if (this.still && !first && !this.rings.length) return;
      const { g, W, H, dpr, kind } = this; const top = i => { const e = document.querySelector(i); return e ? e.getBoundingClientRect() : { top: 0, bottom: 0 }; }; if (kind === 'home' && this.back.home && t - (this.look || 0) > .4) { this.look = t; const y = top('#home .acts').top, b = top('#home h1').bottom; if (y && W < H * .95 && (Math.abs(y - this.back.home.q) > 5 || Math.abs(b - this.back.home.b) > 5)) this.back.home = null; }
      if (!this.back[kind]) { const q = kind === 'home' ? top('#home .acts').top : 0, b = kind === 'home' ? top('#home h1').bottom : 0, c = this.back[kind] = document.createElement('canvas'); c.q = q; c.b = b; c.L = layout(W, H, kind, q, b); c.width = W * dpr; c.height = H * dpr; paint(c, W, H, dpr, kind, c.L); } const L = this.back[kind].L, T = this.still ? 3 : t;
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.back[kind], 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // a dragon crosses the evening sky now and then
      if (kind === 'home') { const k = (T / 34 + .12) % 1, z = Math.min(W, H) * (L.tall ? .34 : .3), x = L.tall ? -z + k * (W + z * 2) : W * .3 + k * (W * .7 + z), y = (L.tall ? L.sky + (L.hz - L.sky) * .2 : L.hz * .42) + Math.sin(T * .5) * z * .16, c = 0; budget = 1; g.save(); if (!L.tall) g.globalAlpha = Math.min(1, k * 14); g.translate(x, y); figure(g, 'dragon', this.crest, (T * .95) % 1, 0, z * .3, z); g.restore(); }
      // crystals and troops, far to near; whatever stands in front covers them
      const J = L.wells.map((w, i) => ({ d: w[1], i })); for (let i = 0; i < L.n; i++) { const q = (T * .0105 + i / L.n + (i % 3) * .012) % 1, d = Math.pow(1 - q, 1.7) * 1.08; J.push({ d, k: FOLK[i % FOLK.length], n: i, q }); } J.sort((a, b) => a.d - b.d);
      for (const o of J) { const m = manOf(L, o.d), y = yOf(L, o.d);
        if (o.k) { const px = 64, big = o.k === 'giant' ? 1.55 : o.k === 'golem' ? 1.6 : o.k === 'wolf' ? .95 : 1.1, z = m * big / 64 / .72, side = ((o.n * 7) % 5 - 2) * .27, x = roadX(L, o.d) + side * m, a = Math.min(1, o.q * 26, (1 - o.q) * 16), left = roadX(L, Math.max(0, o.d - .02)) < roadX(L, o.d), step = (T * 1.25 + o.n * .37) % 1; g.globalAlpha = a * .4; g.fillStyle = '#08222a'; g.beginPath(); g.ellipse(x - m * .1, y, m * .34 * big, m * .09 * big, 0, 0, 7); g.fill(); g.globalAlpha = a; g.save(); g.translate(x, y - Math.abs(Math.sin(step * Math.PI * 2)) * m * .035); g.scale(left ? -z : z, z); figure(g, o.k, this.crest, step, 0, 0, CELL * px / 60); g.restore(); g.globalAlpha = 1; continue; }
        const x = L.wells[o.i][0], s = m * .92, b = y - s * 1.0 + Math.sin(T * 1.6 + x) * s * .1, p = .62 + Math.sin(T * 2.2 + x) * .2; g.fillStyle = rad(g, x, b, s * 3.4, [[0, `rgba(150,255,232,${.62 * p})`], [.3, `rgba(120,240,220,${.2 * p})`], [1, 'rgba(120,240,220,0)']]); g.fillRect(x - s * 3.5, b - s * 3.5, s * 7, s * 7); const Z = s * .62; poly(g, '#0f4a50', [x, b - Z * 1.38, x + Z * .56, b - Z * .1, x, b + Z * 1.2, x - Z * .56, b - Z * .1]); poly(g, '#3fc3b2', [x, b - Z * 1.25, x, b + Z * 1.06, x - Z * .47, b - Z * .1]); poly(g, '#9ff5e4', [x, b - Z * 1.25, x + Z * .47, b - Z * .1, x, b + Z * 1.06]); poly(g, '#f2fffb', [x, b - Z * 1.25, x + Z * .47, b - Z * .1, x + Z * .06, b + Z * .02]); const f = L.front[o.i]; if (f) g.drawImage(f.c, f.x, f.y, f.w, f.h); }
      if (!L.keep && L.fore) g.drawImage(L.fore, 0, L.fy, W, H - L.fy);
      if (kind === 'home') {
        const K = L.keep, B = K ? { x: K.x, y: K.y - K.s * 1.04, h: K.s * .19 } : L.bell; if (!K && !this.bell) this.bell = makeBell(B.h, this.crest, dpr);
        if (!this.still) { this.v += (-this.a * 5.2 - this.v * .32) * dt; this.a = Math.max(-.5, Math.min(.5, this.a + this.v * dt)); if (Math.abs(this.v) < .02 && Math.abs(this.a) < .02) this.v += .035; }
        this.rings = this.rings.filter(r => t - r < 1.6); for (const r of this.rings) { const k = (t - r) / 1.6; g.strokeStyle = `rgba(255,232,190,${(1 - k) * .55})`; g.lineWidth = 5 * (1 - k) + .5; g.beginPath(); g.arc(B.x, B.y + B.h * .75, B.h * (.4 + k * (K ? 5 : 2.4)), 0, 7); g.stroke(); }
        if (K) keepAt(g, this.crest, K.x, K.y, K.s, 1, T, dpr, this.still ? 0 : this.a * 1.5), g.drawImage(L.fore, 0, L.fy, W, H - L.fy); else { drawBell(g, this.bell, B.x, B.y, this.still ? 0 : this.a);
        const bh = Math.min(H * .26, L.pw * 2.6), bw = bh * .42, y = L.spr + L.pw * .5; for (const d of [-1, 1]) banner(g, L.bx + d * (L.aw / 2 + L.pw * .52), y, Math.min(bw, L.pw * .72), bh, this.crest, this.still ? 0 : t, d); }
      } else this.rings = [];
      if (this.crest === 'god') God.land(g, W, H, t);
      if (!this.still) for (const m of this.motes) { const y = 1 - (m[1] + t * .016 * m[2]) % 1, x = m[0] + Math.sin(t * .4 + m[3]) * .012; g.fillStyle = `rgba(255,214,150,${Math.sin(y * Math.PI) * .7})`; g.beginPath(); g.arc(x * W, y * H, 1 + m[2] * 1.1, 0, 7); g.fill(); }
    }
  }

  /* a player's bell tower in the room */
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, cache = new Map();
  function tower(cv, crest, on, t) {
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const s = Math.min(H / 1.52, W / 1.06); keepAt(g, crest, W / 2, H - s * .1, s, on, t, dpr);
  }
  function keepAt(g, crest, x, y, s, on, t, dpr, swing) {
    const key = crest + '|' + Math.round(s) + '|' + dpr; let k = cache.get(key);
    if (!k) {
      const [c1, c2] = COL[crest], c = document.createElement('canvas'); c.width = s * 1.1 * dpr; c.height = s * 1.56 * dpr; const q = c.getContext('2d'), R = rng(crest.length * 31 + 3); q.scale(dpr, dpr); q.translate(s * .55, s * 1.44);
      q.fillStyle = 'rgba(5,22,28,.5)'; q.beginPath(); q.ellipse(-s * .03, s * .015, s * .52, s * .085, 0, 0, 7); q.fill();
      const wallp = (x0, y0, w, h, ch, b) => { q.beginPath(); q.rect(x0, y0, w, h); stones(q, x0, y0, w, h, ch, b, R); q.fillStyle = lin(q, x0, 0, x0 + w, 0, [[0, 'rgba(4,18,24,.62)'], [.45, 'rgba(4,18,24,.08)'], [.86, 'rgba(255,200,146,.12)'], [1, 'rgba(255,214,166,.62)']]); q.fillRect(x0, y0, w, h); };
      // corner turrets and wall
      for (const d of [-1, 1]) { wallp(d * s * .4 - s * .075, -s * .4, s * .15, s * .4, s * .045, '#6b7a74'); q.fillStyle = lin(q, d * s * .4 - s * .1, 0, d * s * .4 + s * .1, 0, [[0, c2], [.6, c1], [1, mix(c1, '#ffd9a8', .45)]]); q.beginPath(); q.moveTo(d * s * .4 - s * .1, -s * .39); q.lineTo(d * s * .4, -s * .6); q.lineTo(d * s * .4 + s * .1, -s * .39); q.fill(); }
      wallp(-s * .34, -s * .25, s * .68, s * .25, s * .05, '#73817a'); for (let i = 0; i < 6; i++) wallp(-s * .33 + i * s * .118, -s * .295, s * .07, s * .05, s * .05, '#7e8a82');
      // keep
      wallp(-s * .2, -s * .7, s * .4, s * .7, s * .055, '#7f8b84'); wallp(-s * .235, -s * .74, s * .47, s * .05, s * .05, '#8f988f');
      // belfry opening
      for (const d of [-1, 1]) wallp(d * s * .185 - s * .035, -s * 1.08, s * .07, s * .35, s * .045, '#7f8b84'); wallp(-s * .235, -s * 1.12, s * .47, s * .05, s * .05, '#8f988f');
      q.fillStyle = '#0d272d'; q.fillRect(-s * .15, -s * 1.07, s * .3, s * .33); q.fillStyle = lin(q, 0, -s * 1.07, 0, -s * .74, [[0, 'rgba(255,196,140,.05)'], [1, 'rgba(255,196,140,.42)']]); q.fillRect(-s * .15, -s * 1.07, s * .3, s * .33);
      // roof with tile rows
      q.beginPath(); q.moveTo(-s * .28, -s * 1.11); q.quadraticCurveTo(-s * .07, -s * 1.2, 0, -s * 1.41); q.quadraticCurveTo(s * .07, -s * 1.2, s * .28, -s * 1.11); q.closePath(); q.fillStyle = lin(q, -s * .28, 0, s * .28, 0, [[0, c2], [.5, c1], [1, mix(c1, '#ffd9a8', .5)]]); q.fill(); q.save(); q.clip(); q.strokeStyle = 'rgba(5,16,22,.35)'; q.lineWidth = s * .006; for (let i = 0; i < 8; i++) { q.beginPath(); for (let j = -8; j <= 8; j++) q.arc(j * s * .045 + (i % 2) * s * .022, -s * (1.12 + i * .036), s * .023, 0, Math.PI); q.stroke(); } q.restore();
      q.fillStyle = '#e2b679'; q.beginPath(); q.arc(0, -s * 1.41, s * .017, 0, 7); q.fill();
      // gate
      q.fillStyle = '#12262b'; q.beginPath(); q.moveTo(-s * .075, 0); q.lineTo(-s * .075, -s * .12); q.quadraticCurveTo(-s * .07, -s * .19, 0, -s * .215); q.quadraticCurveTo(s * .07, -s * .19, s * .075, -s * .12); q.lineTo(s * .075, 0); q.fill(); q.strokeStyle = '#a9835c'; q.lineWidth = s * .009; for (let i = -1; i <= 1; i++) { q.beginPath(); q.moveTo(i * s * .037, 0); q.lineTo(i * s * .037, -s * .18); q.stroke(); }
      k = { c, w: s * 1.1, h: s * 1.56, bell: makeBell(s * .19, crest, dpr * 1.5) }; if (cache.size > 40) cache.clear(); cache.set(key, k);
    }
    g.save(); g.drawImage(k.c, x - s * .55, y - s * 1.44, k.w, k.h);
    if (on) { g.fillStyle = rad(g, x, y - s * .88, s * .42, [[0, 'rgba(255,226,160,.75)'], [.4, 'rgba(255,196,120,.25)'], [1, 'rgba(255,196,120,0)']]); g.fillRect(x - s * .45, y - s * 1.32, s * .9, s * .9); }
    drawBell(g, k.bell, x, y - s * 1.04, swing != null ? swing : still ? 0 : on ? Math.sin(t * 5) * .34 : Math.sin(t * 1.3 + x) * .03);
    banner(g, x, y - s * .66, s * .19, s * .34, crest, still ? 0 : t, x); g.restore();
  }

  /* bell sound */
  let ac = null, vol = 1; const sound = { on: true };
  function toll(f = 146, gain = .5, len = 4.5) {
    if (!sound.on) return; try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + .01, out = ac.createGain(); out.gain.value = gain * vol * .5; out.connect(ac.destination);
      [[.5, .5, 1], [1, .6, .8], [1.19, .42, .6], [1.5, .22, .5], [2, .5, .42], [2.51, .18, .3], [3.01, .16, .22], [4.1, .1, .14], [5.4, .07, .1]].forEach(([r, a, d]) => { for (const u of [-.35, .35]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f * r + u; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a * .3, t + .006); e.gain.exponentialRampToValueAtTime(.0001, t + len * d); o.connect(e).connect(out); o.start(t); o.stop(t + len * d + .05); } });
    } catch (e) { /* no audio here */ }
  }
  return { COL, badge, Scene, tower, toll, sound };
})();
