/* Magic and War: the computer player. It has no special rules for single cards: it copies the battle, really plays each idea there with the
   same rules everybody has, looks at what came out of it, and takes the idea that leaves it best off. So it understands every troop, spell,
   wall and boost as they are in battle.js, also when their numbers change. It never looks at the cards or the essence of the others. */
(function (root) {
  const B = typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.MWB, { CARDS, WALLS, RULES, MAPS, DEFENCE, foes, isB } = B;
  const card = u => CARDS[u.k] || {}, far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), gap = (a, u) => u.body ? Math.min(...B.cells(u).map(c => Math.max(Math.abs(a.x - c[0]), Math.abs(a.y - c[1])))) : far(a, u);
  const copy = b => ({ ...b, units: b.units.map(u => ({ ...u })), players: b.players.map(p => ({ ...p, hand: (p.hand || []).slice(), queue: (p.queue || []).slice() })), moved: { ...b.moved }, struck: { ...b.struck }, events: [] });

  /* ---- decks ---- every idea has cards that belong together (core) and cards that fit to it (more) */
  const IDEAS = {
    wax: { core: ['digger', 'waxking', 'waxarmy', 'waxsoldier'], more: ['waxhut', 'waxdragon', 'colossus', 'waxgiant', 'waxarcher', 'waxarcher', 'waxmage', 'candlemaker', 'miner'] },
    beasts: { core: ['digger', 'poacher', 'bear', 'wolf'], more: ['banner', 'bat', 'dragon', 'archer', 'crossbow', 'ram', 'bandit', 'black', 'miner'] },
    fortress: { core: ['digger', 'bowtower', 'catapult', 'crossbow'], more: ['tesla', 'firetower', 'repair', 'factory', 'bandit', 'mountain', 'minigolem', 'golem', 'shield', 'archer', 'giant', 'miner'] },
    ritual: { core: ['digger', 'book', 'anchoron', 'knight'], more: ['berserker', 'bandit', 'waxarmy', 'crossbow', 'archer', 'shield', 'wolf', 'miner', 'waxgiant'] },
    nest: { core: ['digger', 'egg', 'shield', 'archer'], more: ['samurai', 'bear', 'harpoon', 'icemage', 'knight', 'crossbow', 'healer', 'miner', 'catapult', 'olddragon'] },
    siege: { core: ['digger', 'ram', 'catapult', 'knight'], more: ['minigolem', 'mountain', 'miner', 'banner', 'archer', 'crossbow', 'healer', 'samurai', 'golem', 'quake', 'repair'] },
    sky: { core: ['digger', 'dragon', 'waxdragon', 'bat'], more: ['mage', 'banner', 'crossbow', 'miner', 'shield', 'bandit', 'ram', 'black', 'phoenix'] },
    wizards: { core: ['digger', 'mage', 'icemage', 'inferno', 'bolt'], more: ['shield', 'olddragon', 'factory', 'miner', 'knight', 'heal', 'tornado', 'giant', 'dart', 'poison', 'swapper'] },
    graves: { core: ['digger', 'necro', 'waxsoldier', 'bandit'], more: ['bat', 'wolf', 'archer', 'waxgiant', 'shield', 'knight', 'crossbow', 'miner', 'mage', 'powder', 'waxarmy', 'assassin'] },
    towers: { core: ['digger', 'builder', 'bowtower', 'firetower'], more: ['tesla', 'shield', 'repair', 'crossbow', 'miner', 'bandit', 'archer', 'olddragon', 'catapult', 'factory'] },
    pack: { core: ['digger', 'alpha', 'wolf', 'bat', 'bear'], more: ['poacher', 'archer', 'miner', 'crossbow', 'bandit', 'shield', 'healer', 'troll'] },
    spells: { core: ['digger', 'archmage', 'bolt', 'quake', 'tornado'], more: ['shield', 'archer', 'bandit', 'knight', 'miner', 'waxgiant', 'crossbow', 'dart', 'poison', 'swapper'] },
    army: { core: ['digger', 'knight', 'archer', 'banner'], more: ['berserker', 'samurai', 'bandit', 'shield', 'healer', 'giant', 'black', 'crossbow', 'miner', 'ram', 'harpoon', 'bear', 'assassin', 'troll'] }
  };
  /* in a team the two decks should work together: one holds the ground, the other strikes or supports. Every idea lists the ideas that fit it best */
  const PARTNERS = { wax: ['towers', 'fortress', 'wizards', 'army'], beasts: ['fortress', 'spells', 'towers', 'wizards'], fortress: ['sky', 'wizards', 'pack', 'beasts', 'nest', 'wax'], ritual: ['fortress', 'towers', 'army', 'wizards'], nest: ['fortress', 'towers', 'army', 'pack'], siege: ['wizards', 'sky', 'spells', 'towers'], sky: ['fortress', 'towers', 'army', 'siege'], wizards: ['fortress', 'towers', 'siege', 'army', 'wax'], graves: ['army', 'fortress', 'towers', 'wizards'], towers: ['sky', 'wizards', 'pack', 'wax', 'nest', 'beasts'], pack: ['towers', 'fortress', 'spells', 'wizards'], spells: ['pack', 'army', 'wax', 'beasts', 'fortress'], army: ['spells', 'wizards', 'sky', 'graves', 'towers'] };
  const fine = d => { const c = d.map(k => CARDS[k]), cost = c.reduce((s, v) => s + v.cost, 0) / 8, sp = c.filter(v => v.kind === 'spell').length; return cost <= (d.includes('anchoron') ? 6 : 4.5) && c.filter(v => v.cost <= 3).length >= 3 && sp !== 1 + (d.includes('book') && d.includes('anchoron') ? 9 : 0) && sp <= 3 && c.filter(v => v.dmg && !v.siege && v.kind !== 'spell').length >= 3 && c.some(v => v.air && v.dmg) && c.some(v => v.siege || v.dmg >= 20); };
  /* how well each idea did when the computer played it against all others (Hard against Hard, 6 games per pair, 27.-28.12.2026): % of games won. The Defence ideas lose most because towers are hard to play well */
  const STRENGTH = { graves: 85, ritual: 71, pack: 67, sky: 64, beasts: 60, army: 56, nest: 53, siege: 44, wax: 40, wizards: 39, spells: 36, fortress: 19, towers: 15 };
  /* Easy and Normal take any idea. Hard leaves out the four weakest. Master only plays the strongest ones, the better the idea the more often */
  const TIERS = { hard: n => STRENGTH[n] >= 40, master: n => STRENGTH[n] >= 56 };
  function deck(rnd = Math.random, not = [], mate = null, level = '', pool = null) {
    /* pool: the only cards this computer player may use. It takes the idea it has most cards for and fills up with whatever else there is */
    if (pool) { const L = Object.keys(CARDS).filter(k => pool.has(k) && !CARDS[k].token), rate = n => IDEAS[n].core.filter(k => pool.has(k)).length * 2 + new Set(IDEAS[n].more.filter(k => pool.has(k))).size * .5 + rnd() * 2.5 - (not.includes(n) ? 2 : 0), name = Object.keys(IDEAS).map(n => [n, rate(n)]).sort((a, b) => b[1] - a[1])[0][0], I = IDEAS[name]; let d;
      for (let i = 0; i < 80; i++) { d = I.core.filter(k => pool.has(k)); if (!d.includes('digger') && pool.has('digger')) d.unshift('digger'); for (const src of [I.more, L]) { const rest = [...new Set(src)].filter(k => pool.has(k) && !d.includes(k)); while (d.length < 8 && rest.length) d.push(rest.splice(rnd() * rest.length | 0, 1)[0]); } if (fine(d)) break; }
      d.idea = name; return d; }
    let names = Object.keys(IDEAS).filter(n => !not.includes(n)); if (!names.length) names = Object.keys(IDEAS);
    if (TIERS[level]) { const top = names.filter(TIERS[level]); if (top.length) names = top; if (level === 'master') names = names.flatMap(n => Array(Math.round((STRENGTH[n] - 45) / 8)).fill(n)); }
    if (mate && PARTNERS[mate]) { const fit = names.filter(n => PARTNERS[mate].slice(0, 4).includes(n)); if (fit.length) names = fit; } const name = names[rnd() * names.length | 0], I = IDEAS[name]; let d;
    for (let i = 0; i < 60; i++) { d = I.core.slice(); const rest = I.more.filter(k => !d.includes(k)); while (d.length < 8) { const k = rest.splice(rnd() * rest.length | 0, 1)[0]; if (!k) break; if (!d.includes(k)) d.push(k); } if (d.length === 8 && fine(d)) break; }
    d.idea = name; return d;
  }

  /* the weights of its judgement; found by letting many versions play against each other */
  const BASE = { ess: .65, inc: .7, foeInc: .55, wall: .22, march: .45, press: .25, fear: 1, hit: .84, well: 3.2, guard: .42, bell: 45, min: .12, lost: .9, race: 95, risk: .8, alarm: 2, keepW: 1.2, holdG: 0, back: 0, deny: 0, counter: 0, cycle: 0 };
  /* the weights of the Master level: it hunts the backline and the essence of the others, picks cards that answer what stands on the map and plays through its deck to the cards it needs */
  const MQ = { ...BASE };
  let Q = BASE; // the weights in use; value() sets them each time

  /* ---- what a troop is worth, from what it can do right now ---- */
  /* a dear card is dear for a reason: what it costs counts too, not only its numbers */
  const PRICE = {}; function worth(b, u) {
    const c = CARDS[u.k], w = bare(b, u); if (!c || !c.cost || u.k === 'egg' || c.rite || c.kind === 'spell') return w;
    if (!(u.k in PRICE)) { const f = bare(b, { ...u, hp: c.hp, max: c.hp, dmg: c.dmg, left: c.charges || 0, book: 0, stun: 0 }); PRICE[u.k] = Math.max(.8, Math.min(2.2, Math.pow(c.cost * 1.12 / Math.max(.5, f), .75))); } return w * PRICE[u.k];
  }
  function bare(b, u) {
    const c = card(u), body = .25 * Math.pow(Math.max(0, u.hp), .6), r = Math.max(0, u.hp / u.max);
    if (u.k === 'rock') return 0; if (u.k === 'wall') return body * Q.wall + u.dmg * .04;
    if (u.k === 'egg') return .25 * Math.pow(B.brood(u.age)[0], .6) * r + .13 * B.brood(u.age)[1] * (.5 + .5 * r) + 1.5 + (u.age < 7 ? 1.1 : -1.4);
    const pw = B.power(b, u), rng = B.reach(b, u), mv = u.move || c.move || 0; let a = .11 * pw * (1 + .22 * (rng - 1)) * (c.kind === 'building' ? .8 : 1 + .12 * (mv - 1)); if (c.siege) a *= .8;
    if (c.fly) a += .5; if (c.stun || c.all) a += 1; if (c.glue) a += .6; if (c.fire) a += .4; if (c.hook) a += .8; if (c.splash) a += .5; if (c.heal) a += c.fix ? .7 : 1.7; if (u.left) a += u.left * 1.05; if (c.boom) a += 1.5; if (c.slow) a -= .4; if (c.ramp) a += .8;
    if (u.k === 'digger') a += .7; if (u.k === 'waxhut') a += 1.8; if (u.k === 'factory') a += .8; if (u.k === 'waxking') a += .8; if (u.k === 'builder') a += 2.5; if (u.k === 'archmage') a += 2; if (u.k === 'necro') a += 2.2;
    return a * (.55 + .45 * r) + body;
  }
  const bell = h => Q.bell * Math.sqrt(Math.max(0, h) / 100);

  /* ---- ways over the map ---- cost to get from every field to the nearest goal. Walls and rocks cost what it takes to break them, own gates are open */
  function ways(b, goals, seat, fly) {
    const M = MAPS[b.map], W = M.w, H = M.h, D = new Float32Array(W * H).fill(999), S = new Float32Array(W * H).fill(-1), hard = new Uint8Array(W * H); for (const [x, y] of M.cells) S[y * W + x] = 1;
    if (!fly) for (const u of b.units) { const i = u.y * W + u.x; if (u.k === 'wall' || u.k === 'rock' || u.wall) { const mine = u.o >= 0 && !foes(b, u.o, seat); if (u.gate && mine) S[i] = .15; else { S[i] = mine ? 5 : 1 + Math.min(8, u.hp / 20); hard[i] = 1; } } else if (isB(u)) S[i] = 2.5; else if (S[i] === 1) S[i] = 1.35; }
    let Q = []; for (const [x, y] of goals) { D[y * W + x] = 0; Q.push(y * W + x); }
    while (Q.length) { const N = []; for (const i of Q) { const x = i % W, y = i / W | 0, d = D[i]; for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (S[j] < 0) continue; if (dx && dy && hard[y * W + X] && hard[Y * W + x]) continue; const c = d + (d === 0 ? 1 : S[i]) ; if (c < D[j] - .01) { D[j] = c; N.push(j); } } } Q = N; }
    return (x, y) => D[y * W + x];
  }
  /* everything about the situation that stays the same while small ideas are tried */
  function scene(b, seat) {
    const own = b.units.find(u => u.k === 'bell' && !foes(b, u.o, seat) && (u.o === seat || MAPS[b.map].shared)), bells = b.units.filter(u => u.k === 'bell' && foes(b, u.o, seat)); if (!own || !bells.length) return null;
    const near = bells.slice().sort((p, q) => far(p, own) - far(q, own) || p.hp - q.hp), focus = near.sort((p, q) => far(p, own) * 6 + p.hp - far(q, own) * 6 - q.hp)[0].o, P = b.players[seat], all = P.hand.concat(P.queue, P.kept || []);
    const c = { own, focus, bells: bells.map(u => [u.x, u.y]), aim: bells.filter(u => u.o === focus).map(u => [u.x, u.y]), many: bells.length, wells: MAPS[b.map].wells.filter(w => B.homeOf(b, w) < 0), mid: MAPS[b.map].wells.find(w => w[2] === 2), rite: all.includes('anchoron') || b.units.some(u => u.k === 'x'), spells: all.filter(k => CARDS[k] && CARDS[k].kind === 'spell').length, cs: {} };
    c.thr = b.units.filter(u => u.o >= 0 && foes(b, u.o, seat) && u.k !== 'bell' && u.k !== 'wall').map(u => ({ u, w: worth(b, u) })).filter(x => x.w > 0);
    paths(b, seat, c); return c;
  }
  function paths(b, seat, c) { c.G = ways(b, c.aim, seat, false); c.F = ways(b, c.aim, seat, true); c.H = ways(b, [[c.own.x, c.own.y]], c.focus, false); if (c.G0 == null) c.G0 = c.F(c.own.x, c.own.y) + 1; return c; }

  /* how many turns until these troops have broken a bell, if nobody stops them: [turns to get there, damage] each, three hits a turn */
  function clock(hp, l) { l.sort((p, q) => q[1] - p[1]); for (let t = 0; t < 16; t++) { let n = 0, d = 0; for (const a of l) if (a[0] <= t && n < 3) { d += a[1]; n++; } if (d >= hp) return t + hp / d; hp -= d; } return 17 + hp / 20; }

  /* ---- how good a situation is for one player ---- */
  function value(b, seat, c, care = 1) {
    Q = c.q || BASE;
    if (b.winner != null) return b.winner === B.side(b, seat) ? 1e5 : -1e5; if (b.players[seat].out) return -1e5;
    const mine = [], bad = [], P = b.players[seat]; let v = 0, bellMe = null; const W = new Map();
    for (const u of b.units) { if (u.o < 0) continue; const enemy = foes(b, u.o, seat), k = enemy ? !foes(b, u.o, c.focus) ? 1 : .62 : u.o === seat ? 1 : .7; if (u.k === 'bell') { v += (enemy ? -k : k) * bell(u.hp); if (u.o === seat || !enemy && MAPS[b.map].shared) bellMe = u; if (enemy) bad.push(u); continue; } const w = worth(b, u); W.set(u, w); v += (enemy ? -k : k) * w; if (enemy) bad.push(u); else if (u.o === seat) mine.push(u); if (u.glue && !u.stun) v += (enemy ? .13 : -.13) * w * (enemy ? k : 1); if (u.stun && !isB(u)) v += (enemy ? .3 : -.3) * w * (enemy ? k : 1); }
    if (!bellMe) return -1e5;
    // poison clouds: what still stands in them will be hurt
    for (const w of b.clouds || []) for (const [u, z] of W) if (foes(b, w.o, u.o) && !isB(u) && B.cells(u).some(c => w.at.some(a => a[0] === c[0] && a[1] === c[1]))) { const loss = z * Math.min(1, w.d / u.hp * 1.7) * .8; v += foes(b, u.o, seat) ? loss : u.o === seat ? -loss : 0; }
    // who has the stronger army? The stronger one may take risks and break walls, the weaker one is careful
    let army = 0, foe = 4; for (const [u, w] of W) if (u.k !== 'wall' && !(isB(u) && u.k !== 'golem') && u.k !== 'digger') { if (u.o === seat) army += w; else if (foes(b, u.o, seat)) foe += !foes(b, u.o, c.focus) ? w : w * .5; }
    const push = Math.max(0, Math.min(1, (army / foe - 1.2) / 1.6)); care *= 1 - .75 * push; c.push = push; if (push) for (const u of bad) if ((u.k === 'wall' || u.wall) && !foes(b, u.o, c.focus)) v -= u.hp * .035 * push; for (let i = 0; i < b.players.length; i++) if (foes(b, i, seat) && b.players[i].out && !b.players[i].empty) v += 40;
    // essence: what one has, and what will come
    const later = Math.min(8, Math.max(0, (RULES.rounds - b.round) / RULES.every)); v += Math.min(P.essence, 14) * Q.ess + Math.max(0, P.essence - 14) * .4 + B.income(b, seat) * Q.inc * later + (P.shop ? Math.min(3, c.spells) * 2.3 : 0); for (let i = 0; i < b.players.length; i++) if (foes(b, i, seat)) v -= B.income(b, i) * Q.inc * later * Q.foeInc * (!foes(b, i, c.focus) ? 1 : .5);
    if (Q.cycle && P.queue) { const need = k => CARDS[k] ? .35 + .5 * Math.min(1, counter(k, c) / 2) + (CARDS[k].cost <= P.essence + B.income(b, seat) ? .3 : 0) : 0; v += Q.cycle * (need(P.queue[0]) + .6 * need(P.queue[1]) + .35 * need(P.queue[2])); }
    if (c.rite && b.turn === seat && [...P.hand, P.kept].includes('anchoron') && b.units.some(u => u.o === seat && u.book)) v += Math.min(15, P.essence) * .7;
    if (P.kept) v += CARDS[P.kept].cost > P.essence ? .5 + CARDS[P.kept].cost * .16 : .9;
    // who could hurt whom next turn
    const hunters = bad.filter(u => !u.stun && u.k !== 'bell' && (B.power(b, u) > 0 || card(u).boom)).map(u => { const q = card(u); return { u, q, d: q.boom || B.power(b, u), r: B.reach(b, u) + (isB(u) || u.glue ? 0 : u.move || q.move || 0) + (q.boom ? 1 : 0), far: B.reach(b, u) > 1 || q.fly || isB(u) }; });
    for (const h of hunters) if (!isB(h.u)) { const d = h.q.fly ? far(h.u, bellMe) : c.H(h.u.x, h.u.y); if (d < 11) v -= Q.press * (11 - d) * Math.min(1.6, .4 + h.d / 25); }
    const danger = hunters.filter(h => !isB(h.u) && far(h.u, bellMe) <= 6);
    care *= Q.fear; if (care) {
      const loss = []; for (const u of mine) { if (u.k === 'wall') continue; const q = card(u), l = []; for (const h of hunters) if (gap(h.u, u) <= h.r && !(h.q.siege && !isB(u)) && !(q.fly && !h.far)) l.push(h.d); if (!l.length) continue; l.sort((p, r) => r - p); const d = l[0] + (l[1] || 0) + (l[2] || 0), w = W.get(u); loss.push(l[0] >= u.hp ? w * Q.lost : d >= u.hp ? w * Q.lost * .68 : w * .22 * d / u.max); }
      loss.sort((p, q) => q - p); loss.forEach((l, i) => { v -= care * l * (i < 2 ? 1 : i < 3 ? .6 : .15); });
      const l = []; for (const h of hunters) { const path = h.far ? far(h.u, bellMe) : c.H(h.u.x, h.u.y); if (path <= h.r + .4) l.push(h.d); else if (path <= h.r + 3) l.push(h.d * .3); } l.sort((p, q) => q - p); const d = (l[0] || 0) + (l[1] || 0) + (l[2] || 0); if (d) v -= care * ((bell(bellMe.hp) - bell(bellMe.hp - d)) * .75 + (d >= bellMe.hp ? 60 : 0));
    }
    // the race: whose bell falls first
    const goer = (u, D, t) => { const q = card(u), d = B.power(b, u, t); return !d || u.k === 'wall' || q.boom ? 0 : isB(u) ? 0 : [Math.max(0, Math.ceil((D(u.x, u.y) - B.reach(b, u)) / Math.max(1, u.move || q.move || 1) - .05)) + (u.stun ? 1 : 0), d]; };
    const aim = bad.find(u => u.k === 'bell' && !foes(b, u.o, c.focus)); if (aim) v += Q.race / (.6 + clock(aim.hp, mine.map(u => goer(u, card(u).fly ? c.F : c.G, aim)).filter(Boolean)));
    const T = clock(bellMe.hp, bad.filter(u => u.k !== 'bell').map(u => goer(u, card(u).fly ? (x, y) => far({ x, y }, bellMe) : c.H, bellMe)).filter(Boolean)); v -= Q.race * Q.risk / (.6 + T); const home2 = 1 + Q.alarm / (1 + T);
    // essence fields it holds: walls on the side the enemy comes from, and troops that stay near when somebody wants the field
    const crew = MAPS[b.map].shared ? new Set([seat, ...B.mates(b, seat)]) : new Set([seat]), held = [], raid = []; for (const w of c.wells) { const p = { x: w[0], y: w[1] }, h = b.units.find(t => crew.has(t.o) && t.k !== 'wall' && B.on(t, w[0], w[1])); if (!h) continue; let e = null, m = 6; for (const q of hunters) if (!isB(q.u) && far(q.u, p) < m) { m = far(q.u, p); e = q; } if (!e) continue; held.push(w); if (m <= 4) raid.push(e.u);
      if (!e.q.fly) { const l = []; for (const t of mine) if ((t.k === 'wall' || t.wall) && far(t, p) === 1 && Math.hypot(t.x - e.u.x, t.y - e.u.y) < Math.hypot(p.x - e.u.x, p.y - e.u.y)) l.push(Math.min(1.6, .5 + t.hp / 60)); l.sort((x, y) => y - x).slice(0, 3).forEach((x, i) => { v += Q.keepW * x * w[2] * (1 - i * .25) * (h.k === 'digger' ? 1.25 : 1) * Math.min(1, later / 3); }); } }
    // where the own troops are
    const home = Math.min(30, c.G0); let front = null; for (const u of mine) if (!isB(u) && B.power(b, u) >= 10 && (!front || c.G(u.x, u.y) < c.G(front.x, front.y))) front = u;
    { // free essence fields draw the nearest troop
      const used = new Set(); for (const w of c.wells) { if (b.units.some(t => crew.has(t.o) && t.k !== 'wall' && B.on(t, w[0], w[1]))) continue; let m = 99, z = null; for (const t of mine) if (!isB(t) && !used.has(t) && !B.fieldAt(b, t.x, t.y)) { const d = Math.max(Math.abs(t.x - w[0]), Math.abs(t.y - w[1])) - (t.k === 'digger' ? .5 : 0); if (d < m) { m = d; z = t; } } if (z && m < 8) { used.add(z); v += w[2] * Q.well * (1 - m / 8) * Math.min(1, later / 3); } } }
    for (const u of mine) {
      if (isB(u)) continue; const q = card(u), pw = B.power(b, u); if (B.fieldAt(b, u.x, u.y)) { v += u.k === 'digger' ? .8 : .1; if (u.k === 'digger') continue; }
      if (u.k === 'digger') { let m = 99; for (const w of c.wells) if (!mine.some(t => t !== u && B.on(t, w[0], w[1]))) m = Math.min(m, far(u, { x: w[0], y: w[1] })); v += (5 - Math.min(m, 12)) * .6; continue; }
      if (u.book && u.k !== 'anchoron' && c.rite && c.mid) { v += 6 - Math.min(12, far(u, { x: c.mid[0], y: c.mid[1] })) * .7; continue; }
      if (q.heal || u.left && !pw || u.k === 'waxking' || u.k === 'necro') { if (front) v += 1 - Math.min(10, Math.abs(far(u, front) - (q.heal ? 2 : 1))) * .3; continue; }
      const G = Math.min(30, q.fly ? c.F(u.x, u.y) : c.G(u.x, u.y)), k = Math.min(1.7, .55 + pw / 24) * Q.march * (1 + push); let s = (home - G) * k;
      if (danger.length && !q.siege) { let m = 99; for (const h of danger) m = Math.min(m, far(u, h.u)); if (m < 9) s = Math.max(s, (8 - m) * Q.guard * home2 * Math.min(1.5, .6 + pw / 25)); } if (raid.length && !q.siege) { let m = 99; for (const e of raid) m = Math.min(m, far(u, e)); if (m < 6) s += (6 - m) * Q.holdG * Math.min(1.5, .6 + pw / 25); } v += s;
    }
    // hits that are still possible this turn
    if (b.turn === seat && B.actsLeft(b) >= 0) {
      const g = []; for (const u of mine) { if (u.stun || u.k === 'wall' || B.hitsLeft(b, u) <= 0) continue; const q = card(u); let best = 0; if (q.boom) { for (const t of B.targets(b, u)) best += gain(b, t, q.boom, W, c); best -= W.get(u); } else { const d = q.heal || B.power(b, u); if (!d) continue; for (const t of B.targets(b, u)) { const s = q.heal ? Math.min(d, t.k === 'waxarmy' && q.mould ? 20 : t.max - t.hp) * .055 : gain(b, t, u.k === 'ram' ? B.power(b, u, t) : d, W, c); if (s > best) best = s; } } if (best > 0) g.push([best, u.id in b.struck]); }
      let n = B.actsLeft(b); g.sort((p, q) => q[0] - p[0]); for (const [s, free] of g) if (free || n-- > 0) v += s * Q.hit;
    }
    return v;
  }
  /* the backline: shooters, healers and everything the others build their game on. Killing it first wins fights */
  const ENGINE = new Set(['digger', 'waxking', 'necro', 'builder', 'archmage', 'banner', 'poacher', 'candlemaker', 'harpoon', 'healer', 'repair', 'alpha', 'icemage', 'waxmage', 'mage']), backline = t => !isB(t) && t.k !== 'wall' && (card(t).range > 1 || card(t).heal || ENGINE.has(t.k));
  const gain = (b, t, d, W, c) => { if (t.k === 'rock') return .05; const k = !foes(b, t.o, c.focus) ? 1 : .62; if (t.k === 'bell') return k * (d >= t.hp ? 200 : bell(t.hp) - bell(t.hp - d)); const w = (W.get(t) || 0) * (1 + (Q.back && backline(t) ? Q.back : 0)); let den = 0; if (Q.deny) { const f = B.fieldAt(b, t.x, t.y); den = ((f && !isB(t) ? f[2] + (t.k === 'digger' ? 1 : 0) : 0) + (t.k === 'factory' ? 2 : 0)) * Q.deny * Math.min(1, Math.max(0, (RULES.rounds - b.round) / RULES.every) / 3) * (d >= t.hp ? 1 : .25 * d / t.max); } return ((t.k === 'wall' || t.wall) && c.push ? Math.min(d, t.hp) * .035 * c.push : 0) + k * (d >= t.hp ? w + .3 : w * .5 * d / t.max) + k * den; };
  /* how well a card answers what the others have on the map: can it hit them, how fast does it kill them, are they worth more than it costs */
  const counter = (k, c) => { if (!c.thr || !c.cs) return 0; if (c.cs[k] != null) return c.cs[k]; const q = CARDS[k]; let s = 0; if (q.kind !== 'spell' && (q.dmg || q.boom)) for (const { u, w } of c.thr) { const t = card(u), prox = Math.max(.25, 1 - far(u, c.own) / 18); if (t.fly && !(q.fly || q.range > 1 || q.kind === 'building' || q.rite) || q.siege && !isB(u)) continue; s += Math.min(1.2, (q.dmg || q.boom) * (q.range > 1 ? 1.25 : 1) / Math.max(8, u.hp)) * Math.min(1.8, w / Math.max(2, q.cost)) * prox * (backline(u) ? 1.25 : 1); } if (q.siege) for (const { u, w } of c.thr) if (isB(u)) s += .8 * Math.max(.25, 1 - far(u, c.own) / 18) * Math.min(1.5, w / q.cost); return c.cs[k] = Math.min(3, s); };

  /* ---- ideas ---- everything it could do now; long lists are cut down to the fields that make sense */
  function ideas(b, seat, c, board) {
    const P = b.players[seat], out = [], mine = b.units.filter(u => u.o === seat), bad = b.units.filter(u => u.o >= 0 && foes(b, u.o, seat) && u.k !== 'bell'), men = bad.filter(u => !isB(u)), E = P.essence, add = (p, m) => out.push([p, m]);
    const xy = a => ({ x: a[0], y: a[1] }), toBad = a => { let m = 99; for (const u of men) m = Math.min(m, far(u, xy(a))); return m; }, pick = (l, ...by) => { const s = new Map(); for (const [n, f] of by) for (const a of l.map(a => [f(a), a]).sort((p, q) => p[0] - q[0]).slice(0, n)) s.set(a[1].join(), a[1]); return [...s.values()]; }, crewU = b.units.filter(u => (MAPS[b.map].shared ? [seat, ...B.mates(b, seat)] : [seat]).includes(u.o)), wellFar = a => { let m = 99; for (const w of c.wells) if (!crewU.some(t => B.on(t, w[0], w[1]))) m = Math.min(m, far(xy(a), xy(w))); return m; };
    for (const u of mine) {
      if (u.stun) continue; const q = card(u);
      if (u.k === 'egg' && (u.age >= 6 || u.age >= 3 && (u.hp < u.max || men.some(t => far(t, u) <= 2)))) add(5, { a: 'hatch', id: u.id });
      if (B.targets(b, u).length) { if (q.boom) add(9, { a: 'hit', id: u.id }); else for (const t of B.targets(b, u)) if (t.k !== 'rock' || c.G(u.x, u.y) < 40) add(t.k === 'bell' ? 10 : t.k === 'rock' ? 1 : 8, { a: 'hit', id: u.id, to: t.id }); }
      if (isB(u)) continue;
      for (const k of B.boosts(u)) for (const t of B.buffable(b, u, k).sort((p, r) => worth(b, r) - worth(b, p)).slice(0, 4)) add(6, { a: 'buff', id: u.id, to: t.id, kind: k });
      for (const t of B.ridable(b, u)) add(5, { a: 'ride', id: u.id, to: t.id });
      if (q.swap) for (const t of B.swaps(b, u).sort((x, y) => worth(b, y) - worth(b, x)).slice(0, 5)) add(4, { a: 'swap', id: u.id, to: t.id });
      if (q.hook) for (const way of ['pull', 'jump']) for (const [t] of B.hooks(b, u, way).slice(0, 6)) if (t.k !== 'rock') add(4, { a: 'hook', id: u.id, to: t.id, way });
      const m = [...B.moves(b, u).values()].map(p => p[p.length - 1]), D = q.fly ? c.F : c.G; for (const a of m.length > 10 ? pick(m, [4, a => D(a[0], a[1])], [3, toBad], [2, a => -toBad(a)], [2, wellFar]) : m) add(7, { a: 'move', id: u.id, x: a[0], y: a[1] });
    }
    if (board) return out.sort((p, q) => q[0] - p[0]).map(p => p[1]);
    if (!P.shop && E >= RULES.shop && c.spells) add(3, { a: 'shop' });
    [0, 1, 2, 3].forEach(i => {
      const k = B.held(P, i), q = CARDS[k]; if (!q) return; if (i < 3 && !P.kept && E >= RULES.keep && (q.cost > E && q.cost >= 5 || k === 'anchoron')) add(1, { a: 'keep', i });
      if (q.cost > E || q.kind === 'spell' && !P.shop) return; const L = B.placeable(b, seat, k); if (!L.length) return; const go = (a, z) => add(6, { a: 'card', i, x: a[0], y: a[1], ...z });
      if (k === 'book' || q.rite || q.home) return L.slice(0, 8).forEach(a => go(a));
      if (k === 'ward' || k === 'portal' || k === 'icewall') return; if (q.kind === 'spell') { const good = k === 'heal' ? mine.filter(u => !isB(u) && u.hp < u.max) : k === 'quake' ? bad.filter(isB) : k === 'tornado' || k === 'poison' ? men : bad; if (!good.length || k === 'tornado' && good.length < 2) return; const S = new Map(); for (const u of good) for (const rot of q.w !== q.h ? [false, true] : [false]) for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { if (q.w * q.h === 1 && (dx || dy)) continue; const x = u.x + dx, y = u.y + dy, id = x + ',' + y + rot; if (S.has(id) || !MAPS[b.map].has.has(x + ',' + y)) continue; const A = B.area(b, k, x, y, rot); let s = 0; for (const t of good) if (A.some(z => B.on(t, z[0], z[1]))) s += k === 'dart' ? worth(b, t) * Math.min(1, 10 / t.hp) : k === 'heal' ? Math.min(20, t.max - t.hp) / 10 : worth(b, t); S.set(id, [s, x, y, rot]); } return [...S.values()].sort((p, r) => r[0] - p[0]).slice(0, 4).forEach(s => go([s[1], s[2]], s[3] ? { rot: true } : {})); }
      if (q.out) return pick(L, [3, a => far(c.own, xy(a)) - Math.min(6, toBad(a))], [2, a => -toBad(a) + far(c.own, xy(a)) * .3]).forEach(a => go(a));
      const spots = q.kind === 'building' ? pick(L, [3, a => { const w = B.at(b, a[0], a[1]); return w && w.k === 'wall' ? -w.tier * 2 + toBad(a) * .3 : 9; }], [2, a => B.at(b, a[0], a[1]) && !isB(B.at(b, a[0], a[1])) ? 0 : 5], [3, a => c.G(a[0], a[1])], [2, a => far(c.own, xy(a))], [2, toBad]) : pick(L, [4, a => q.fly ? c.F(a[0], a[1]) : c.G(a[0], a[1])], [3, toBad], [k === 'digger' ? 4 : 1, wellFar], [2, a => far(c.own, xy(a)) + a[0] * .01]);
      for (const a of spots) { const w = B.at(b, a[0], a[1]); if (w && !isB(w)) { const s = B.asides(b, a[0], a[1]).sort((p, r) => toBad(r) - toBad(p) || c.G(p[0], p[1]) - c.G(r[0], r[1])); for (const z of [s[0], s[s.length - 1]]) if (z) go(a, { px: z[0], py: z[1] }); } else go(a); }
    });
    // walls where somebody comes near, gates where the own troops stand in front of their own wall
    const soon = men.filter(u => far(u, c.own) <= 8 && B.power(b, u) > 0); if (E >= 1 && soon.length) { for (const a of pick(B.placeable(b, seat, 'wall'), [5, a => toBad(a) + far(c.own, xy(a)) * .6], [2, a => far(c.own, xy(a))])) for (const lv of [1, 2, 3]) if (B.wallCost(0, lv) <= Math.min(E, 4)) add(2, { a: 'wall', x: a[0], y: a[1], lv }); for (const u of mine) if ((u.tier || u.wall) && (u.tier || u.wall) < 4 && WALLS[(u.tier || u.wall) + 1].cost <= E && toBad([u.x, u.y]) <= 3) add(2, { a: 'up', id: u.id }); }
    for (const w of c.wells) { const p = xy(w); if (!crewU.some(t => t.k !== 'wall' && B.on(t, w[0], w[1]))) continue; const e = men.filter(u => !card(u).fly && B.power(b, u) > 0 && far(u, p) <= 5).sort((x, y) => far(x, p) - far(y, p))[0]; if (!e) continue; const len = a => Math.hypot(a.x - e.x, a.y - e.y);
      if (E >= 1) for (const a of B.placeable(b, seat, 'wall').filter(a => far(xy(a), p) === 1 && len(xy(a)) < len(p)).sort((x, y) => len(xy(x)) - len(xy(y))).slice(0, 3)) for (const lv of [1, 2]) if (B.wallCost(0, lv) <= E) add(2, { a: 'wall', x: a[0], y: a[1], lv });
      for (const u of mine) if ((u.tier || u.wall) && (u.tier || u.wall) < 4 && far(u, p) === 1 && far(u, e) <= 2 && WALLS[(u.tier || u.wall) + 1].cost <= E) add(2, { a: 'up', id: u.id }); }
    if (E >= RULES.gate) for (const u of mine) if ((u.k === 'wall' || u.wall) && !u.gate && mine.some(t => !isB(t) && !card(t).fly && B.power(b, t) > 0 && far(t, u) <= 1)) add(1, { a: 'gate', id: u.id });
    return out.sort((p, q) => q[0] - p[0]).map(p => p[1]);
  }

  /* ---- levels ---- slip: how far off its judgement can be; care: how much it thinks about the answer of the others */
  const SKILL = { easy: { slip: 2.6, care: .15, acts: 1, cards: 1, blind: .25, plans: 1 }, normal: { slip: 1.3, care: .5, acts: 3, cards: 2, blind: .2, plans: 1 }, hard: { slip: 0, care: 1, acts: 3, cards: 99, blind: 0, plans: 6, deep: 2 },
    master: { slip: 0, care: 1, acts: 3, cards: 99, blind: 0, plans: 9, deep: 3, time: 9000, base: MQ, moods: 'master' } };
  /* one decision, bit by bit: gives a chance to pause after every idea. Result: { m: command, lead: how clear the decision was } */
  function* search(b, seat, skill, played, q, board) {
    const c = scene(b, seat), end = { m: { a: 'end' }, lead: 9 }; if (!c) return end; c.q = q; const care = board ? 0 : skill.care, base = value(b, seat, c, care), all = [];
    c.yard = b.units.some(u => u.k === 'builder' && u.o === seat);
    const P = b.players[seat], extra = board ? null : wish(b, seat, c);
    for (const m of ideas(b, seat, c, board)) {
      if ((m.a === 'card' || m.a === 'wall' || m.a === 'up' || m.a === 'shop') && played >= skill.cards) continue; if ((m.a === 'hit' || m.a === 'move' || m.a === 'hook' || m.a === 'swap' || m.a === 'ride') && b.acts >= skill.acts && !(m.id in (m.a === 'move' ? b.moved : b.struck))) continue; if (skill.blind && Math.random() < skill.blind && m.a !== 'hit') continue;
      let plus = 0; if (extra) { const k = m.a === 'card' ? B.held(P, m.i) : '', cost = m.a === 'card' ? CARDS[k].cost : m.a === 'wall' ? (c.yard ? B.wallPrice(b, seat, m.x, m.y, m.lv) : B.wallCost(0, m.lv)) : m.a === 'shop' ? RULES.shop : 0; if (cost && (k !== extra.goal || extra.shop) && !(m.a === 'shop' && extra.shop) && P.essence - cost < extra.keep) continue; if (k) plus = (k === extra.goal ? .3 : 0) * cost + extra.fond(k) + (q.counter ? q.counter * counter(k, c) * (CARDS[k].kind === 'troop' || CARDS[k].kind === 'building' ? 1 : 0) : 0); if (m.a === 'shop') plus = extra.shop ? 3 : c.spells > 1 ? 1 : 0; }
      const t = copy(b); if (B.act(t, seat, m)) { yield; continue; } let k = c; const goal = m.a === 'hit' && m.to != null && B.get(b, m.to); if (goal && (goal.k === 'wall' || goal.k === 'rock' || goal.wall) || !board && (m.a === 'wall' || m.a === 'gate' || m.a === 'card' && (DEFENCE.has(B.held(b.players[seat], m.i)) || CARDS[B.held(b.players[seat], m.i)].kind === 'spell'))) k = paths(t, seat, { ...c }); let v = value(t, seat, k, care) - base + plus; if (skill.slip) v += (Math.random() + Math.random() - 1) * skill.slip; all.push([v, m, plus]); yield;
    }
    all.sort((p, q) => q[0] - p[0]); const best = all[0]; if (!best || best[0] < q.min) return { ...end, lead: best ? q.min - best[0] : 9 };
    const other = all.find(a => a[1].id !== best[1].id || a[1].a !== best[1].a || a[1].i !== best[1].i); return { m: best[1], plus: best[2], lead: other ? best[0] - other[0] : 9 };
  }
  /* what it saves its essence for: the dearest useful card it holds, as long as nobody is about to break its bell */
  function wish(b, seat, c) {
    const P = b.players[seat], own = c.own, held = [0, 1, 2, 3].map(i => B.held(P, i)).filter(Boolean), mine = b.units.filter(u => u.o === seat && !isB(u)), calm = !b.units.some(u => foes(b, u.o, seat) && u.o >= 0 && !isB(u) && B.power(b, u) && far(u, own) <= 4), book = mine.some(u => u.book), inc = B.income(b, seat);
    const towers = b.units.filter(u => u.o === seat && DEFENCE.has(u.k) && u.k !== 'wall' && B.power(b, u)).length;
    let goal = null, best = 4; for (const k of held) { const q = CARDS[k]; if (q.rite && (!book || b.units.some(u => u.k === 'anchoron')) || k === 'book' && (book || !mine.some(u => u.k !== 'digger')) || q.home && mine.length < 2 || q.kind === 'spell' && k !== 'book' && !P.shop) continue; const cost = q.cost + (k === 'book' && !P.shop ? RULES.shop : 0); if (cost > best && (cost <= 8 || c.rite && (q.rite || k === 'book') || q.home && inc >= 4)) { best = cost; goal = k; } }
    if (goal && !book && c.rite && held.includes('book')) goal = 'book'; const need = goal ? CARDS[goal].cost : 0, few = mine.length < 2, shop = !P.shop && !few && (goal === 'book' || c.spells > 1 && b.round > 3), save = (goal || shop) && calm && !few;
    return { goal, keep: save ? Math.max(0, (shop ? RULES.shop : need) - (!shop && need > 8 ? 0 : inc)) : 0, shop, fond: k => { const q = CARDS[k]; if (DEFENCE.has(k) && q.dmg) return q.cost * (towers ? towers > 1 ? 0 : .5 : 1.05); return q.kind === 'spell' ? k === 'book' ? 3 : q.cost * .3 : (q.kind === 'building' || q.heal || q.charges || q.home || q.slow ? .45 : 0) * q.cost; } };
  }
  /* a whole turn: it makes up several plans with different moods, plays the answer of the others with the troops they have on the map, and keeps the plan that stands best after that */
  const MOODS = [{}, { fear: .3, march: 2, guard: .6 }, { fear: 1.7, march: .5, guard: 1.5 }, { ess: 1.9, inc: 1.3 }, { ess: .6, well: 1.8, press: 2 }, { bell: 1.8, march: 1.5, fear: .6 }];
  /* nine ideas for the Master: it plays them all in its head and keeps the one that stands best after the answer of the others */
  const MOODS_M = [{}, { ess: 1.9, inc: 1.3 }, { fear: .3, march: 2, guard: .6 }, { back: 1.6, deny: 1.6, counter: 1.4 }, { fear: 1.7, march: .5, guard: 1.5 }, { counter: 2, cycle: 1.8, ess: 1.2 }, { ess: .6, well: 1.8, press: 2 }, { bell: 1.8, march: 1.5, fear: .6 }, { ess: 1.4, fear: 1.3, keepW: 1.6, wall: 1.5 }];
  const mood = (o, base = BASE) => { const q = { ...base }; for (const k in o) q[k] *= o[k]; return q; }, FULL = { slip: 0, care: 0, acts: 3, cards: 0, blind: 0 };
  function* turn(b, seat, skill = SKILL.hard, late = () => false) {
    let top = null; const seen = new Set();
    for (const o of (skill.moods ? MOODS_M : MOODS).slice(0, skill.plans)) {
      if (top && late()) break;
      const t = copy(b), q = mood(o, skill.base), list = []; let played = 0, plus = 0;
      for (let n = 0; n < 24 && t.winner == null; n++) { const r = yield* search(t, seat, skill, played, q); if (r.m.a === 'end') { list.push(r); break; } if (r.m.a === 'card') r.cost = CARDS[B.held(t.players[seat], r.m.i)].cost; if (['card', 'wall', 'up', 'shop'].includes(r.m.a)) played++; if (B.act(t, seat, r.m)) break; list.push(r); plus += r.plus || 0; }
      if (skill.plans < 2 || t.winner != null) return list; const key = JSON.stringify(list.map(r => r.m)); if (seen.has(key)) continue; seen.add(key);
      B.act(t, seat, { a: 'end' }); let left = skill.deep || 1;
      for (let n = 0; n < 90 && t.winner == null; n++) { const i = t.turn; if (i === seat && !--left) break; for (let h = 0; h < 12 && t.winner == null && t.turn === i; h++) { const r = yield* search(t, i, FULL, 0, BASE, true); if (B.act(t, i, r.m)) B.act(t, i, { a: 'end' }); t.events = []; } if (t.winner == null && t.turn === i) B.act(t, i, { a: 'end' }); }
      const c = scene(t, seat), v = c || t.winner != null ? value(t, seat, c || {}, .5) + plus : -1e5; if (!top || v > top.v + .05) top = { v, list }; yield;
    }
    return top.list;
  }
  /* ---- survival ---- the army of the Dark Castle. It plays its cards, sends troops to every essence field, wins lost ones back with a squad, guards what it holds, and everybody else marches on the bell. Returns the whole turn as a list */
  function horde(b0, seat, rnd = Math.random, Q = { share: .4, siege: 1, pack: 0, bold: 1 }, sim = null) {
    const b = copy(b0), M = MAPS[b.map], out = [], P = b.players[seat], foe = u => u.o >= 0 && foes(b, u.o, seat), go = (m, lead = 0) => { const e = B.act(b, seat, m); if (!e) out.push({ m, lead }); b.events = []; return !e; }, key = (x, y) => x + ',' + y;
    const army = () => b.units.filter(u => u.o === seat && !isB(u)), outer = M.wells.filter(w => B.fieldAt(b, w[0], w[1])), gap = (a, x, y) => Math.max(Math.abs(a.x - x), Math.abs(a.y - y));
    /* how far every field is from the goals: enemy walls, towers and rocks cost extra, own walls without a gate cannot be passed */
    const field = goals => { const D = new Map(), Q = []; const put = (d, c) => { (Q[d] = Q[d] || []).push(c); }; for (const g of goals) { D.set(g.join(), 0); put(0, g); } for (let d = 0; d < Q.length; d++) for (const [x, y] of Q[d] || []) { if (D.get(key(x, y)) !== d) continue; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const X = x + a, Y = y + c, k = key(X, Y); if (!a && !c || !M.has.has(k)) continue; const w = B.at(b, X, Y); if (w && w.o === seat && isB(w) && !w.gate) continue; const z = d + 1 + (w && w.k === 'rock' ? 4 : w && isB(w) && !w.gate ? 4 : 0); if (!D.has(k) || z < D.get(k)) { D.set(k, z); put(z, [X, Y]); } } } return D; };
    const bell = b.units.find(u => u.k === 'bell' && foe(u)); if (!bell) return out; const toBell = field([[bell.x, bell.y]]), far = (D, u) => D.get(key(u.x, u.y)) ?? 99;
    const on = w => b.units.find(u => u.x === w[0] && u.y === w[1] && u.k !== 'wall' && u.k !== 'rock');

    /* cards */
    const hurtBy = (k, x, y, rot) => { const t = copy(b), i = P.kept === k ? 5 : P.hand.indexOf(k); if (B.act(t, seat, { a: 'card', i, x, y, rot })) return 0; let v = 0; for (const u of b.units) if (foe(u) && u.k !== 'bell') { const w = t.units.find(q => q.id === u.id), d = u.hp - (w ? w.hp : 0), z = isB(u) ? .4 : 1; v += d * z + (w ? 0 : 12 * z); } else if (u.o === seat) { const w = t.units.find(q => q.id === u.id); v -= u.hp - (w ? w.hp : 0); } return v; };
    let towers = 0;
    for (let n = 0; n < 7; n++) {
      const open = outer.filter(w => { const u = on(w); return !u || foe(u); }).length, walls = b.units.filter(u => foe(u) && isB(u) && u.k !== 'bell').length, size = army().filter(u => !B.fieldAt(b, u.x, u.y)).length /* guards on essence fields do not count */, hand = P.hand.concat(P.kept || []);
      if (!P.shop && b.round > 6 && P.essence >= 9 && hand.some(k => CARDS[k].kind === 'spell')) { go({ a: 'shop' }, 1); continue; }
      let top = null;
      for (const k of hand) {
        const c = CARDS[k]; if (c.cost > P.essence) continue; let at = null, v = 0;
        if (c.kind === 'spell') { if (!P.shop) continue; for (const u of b.units.filter(u => foe(u) && u.k !== 'bell').slice(0, 30)) for (const rot of [0, 1]) { const w = hurtBy(k, u.x, u.y, rot) / c.cost; if (w > 7 && w * 1.2 > v) { v = w * 1.2; at = [u.x, u.y, rot]; } } }
        else {
          const l = B.placeable(b, seat, k); if (!l.length) continue;
          if (c.kind === 'building') { const f = l.filter(c => !M.seats[seat].has.has(c.join())); if (!f.length || towers) continue; f.sort((p, q) => (toBell.get(p.join()) || 99) - (toBell.get(q.join()) || 99)); at = f[0]; v = 6 + rnd() * 5; }
          else { if (size > 10 + 4 * b.siege) continue; const f = l.map(c => [c, (toBell.get(c.join()) || 99) + rnd() * 5]).sort((p, q) => p[1] - q[1]); at = f[0][0]; v = 5 + rnd() * 5 + (open > size / 2 && (c.cost < 4 || k === 'digger') ? 4 : 0) + (c.siege || k === 'ram' ? Q.siege * Math.min(5, walls * .8) : 0) + (size > 5 ? c.cost * .7 : 0); }
        }
        if (at && v > (top ? top.v : 0)) top = { k, at, v };
      }
      if (!top) break; if (CARDS[top.k].kind === 'building') towers++; const i = P.kept === top.k ? 5 : P.hand.indexOf(top.k); if (!go({ a: 'card', i, x: top.at[0], y: top.at[1], rot: top.at[2] || 0 }, 1)) break;
      if (P.essence < 4 && rnd() < .5) break; // it does not always spend the last bit
    }
    if (!P.kept && b.round > 3 && P.essence >= 2) { const i = P.hand.findIndex(k => CARDS[k].cost >= 6 && CARDS[k].cost > P.essence); if (i >= 0) go({ a: 'keep', i }); } // a dear card waits in the save slot, so that the hand goes on

    /* orders: who goes where */
    const goal = new Map(), free = new Set(army().filter(u => !u.stun).map(u => u.id)), of = id => b.units.find(u => u.id === id);
    for (const w of outer) { const u = on(w); if (u && u.o === seat) { free.delete(u.id); goal.set(u.id, { stay: true }); } }
    const jobs = outer.filter(w => { const u = on(w); return !u || foe(u); }).map(w => ({ w, D: field([[w[0], w[1]]]), foe: on(w) })), pairs = [];
    for (const j of jobs) for (const id of free) { const u = of(id); if (CARDS[u.k].siege || u.k === 'ram' || CARDS[u.k].cost > 5) continue; pairs.push([far(j.D, u) / Math.max(1, CARDS[u.k].move) - j.w[2] * 1.5 - (j.foe ? 1 : 0) + (CARDS[u.k].siege || u.k === 'ram' ? 8 : 0) + CARDS[u.k].cost * .4, j, id]); }
    pairs.sort((p, q) => p[0] - q[0]); const sent = new Map(); let left = Math.ceil(free.size * (b.round > 8 ? Q.share : Math.max(.6, Q.share)));
    for (const [, j, id] of pairs) { if (!left || !free.has(id)) continue; const n = sent.get(j) || 0; if (n >= (j.foe ? 3 : 1)) continue; sent.set(j, n + 1); free.delete(id); goal.set(id, j); left--; }

    const worth = (u, t) => { const d = B.power(b, u, t), kill = d >= t.hp, w = B.fieldAt(b, t.x, t.y); return (t.k === 'bell' ? 9 : isB(t) ? (CARDS[u.k].siege || u.k === 'ram' ? 5 : 2) + (t.dmg || 0) / 10 : 5 + (t.dmg || 0) / 8 + (w ? 2 * w[2] : 0)) * (kill ? 2 : .5 + d / t.hp * .5); };
    const best = u => { let r = null, v = 0; if (!CARDS[u.k].dmg && !CARDS[u.k].boom) return null; for (const t of B.targets(b, u)) { if (t.k === 'rock' || !foe(t)) continue; const w = worth(u, t); if (w > v) { v = w; r = t; } } return r && { t: r, v }; };
    const from = (u, x, y) => { const f = [u.x, u.y]; u.x = x; u.y = y; const h = best(u); u.x = f[0]; u.y = f[1]; return h; };
    const done = new Set();
    for (let n = 0; n < 60 && b.winner == null && B.actsLeft(b) > 0; n++) {
      /* the best thing anybody can do now */
      let top = null;
      for (const u of army()) {
        if (done.has(u.id) || u.stun) continue; const g = goal.get(u.id), hit = B.hitsLeft(b, u) > 0 ? best(u) : null; if (hit && (!top || hit.v + 4 > top.v)) top = { u, v: hit.v + 4, hit: hit.t }; if (g && g.stay) continue;
        const D = g ? g.D : toBell, here = far(D, u), left = B.actsLeft(b), alone = !g && Q.pack && army().filter(v => v !== u && !(goal.get(v.id) || {}).stay && far(toBell, v) <= here + 2).length < Q.pack; /* nobody runs into the camp alone: they gather in front of it first */
        for (const [k, p] of B.moves(b, u)) { if (p.into || p.push2) continue; const [x, y] = k.split(',').map(Number), step = here - (D.get(k) ?? 99); if (alone && step > 0 && (toBell.get(k) ?? 99) < 9) continue; const h = left > 1 && !hit ? from(u, x, y) : null, v = (h ? h.v * .9 : 0) + step * 1.6 * Q.bold + (g && D.get(k) === 0 ? 6 * g.w[2] : 0) + (g ? .8 : Math.max(0, 8 - (toBell.get(k) ?? 99)) * .3) + (step > 0 ? 1 : 0) - (hit ? 4 : 0); if (v > .4 && (!top || v > top.v)) top = { u, v, to: [x, y] }; }
        if (!hit && (!top || top.v < 1.5)) { const rock = B.hitsLeft(b, u) > 0 && B.targets(b, u).find(t => t.k === 'rock' && (D.get(key(t.x, t.y)) ?? 99) < here); if (rock) top = { u, v: 1.5, hit: rock }; }
      }
      if (!top) break; if (!go(top.to ? { a: 'move', id: top.u.id, x: top.to[0], y: top.to[1] } : { a: 'hit', id: top.u.id, to: top.hit.id })) done.add(top.u.id);
    }
    if (sim) sim.b = b; return out;
  }
  /* it plays its turn in its head in several ways, everything that would shoot back included, and takes the best one: bell first, then essence fields, then troops traded well */
  const STYLES = [{ share: .4, siege: 1, pack: 0, bold: 1 }, { share: .4, siege: 1, pack: 3, bold: 1 }, { share: .8, siege: .5, pack: 3, bold: 1 }, { share: .15, siege: 1.5, pack: 0, bold: 1.6 }, { share: .25, siege: 1.5, pack: 4, bold: 1.2 }, { share: .6, siege: 1, pack: 2, bold: .6 }, { share: .1, siege: 1, pack: 0, bold: 2.2 }, { share: .5, siege: 1.2, pack: 5, bold: 1 }];
  function* hordeTurn(b, seat, late = () => false) {
    const M = MAPS[b.map], bell0 = b.units.find(u => u.k === 'bell' && u.o >= 0 && u.o !== seat), mine = b.units.filter(u => u.o === seat && !isB(u)).length; let top = null;
    const rate = t => {
      if (t.winner != null) return t.winner === B.side(t, seat) ? 1e6 : -1e6; let v = 0; const bell = t.units.find(u => u.k === 'bell' && u.o >= 0 && foes(t, u.o, seat)); if (!bell) return 0;
      for (const u of t.units) { if (u.k === 'rock' || u.k === 'bell') continue; const c = CARDS[u.k], own = u.o === seat, w = B.fieldAt(t, u.x, u.y), field = w && u.k !== 'wall' ? w[2] * (u.k === 'digger' ? 26 : 16) : 0, d = Math.max(Math.abs(u.x - bell.x), Math.abs(u.y - bell.y));
        if (own) v += isB(u) ? u.hp * .3 : u.hp * .6 + u.dmg * .8 + 4 + field + (field ? 0 : (28 - Math.min(28, d)) * 1.5); else v -= isB(u) ? u.hp * .55 + (u.dmg || 0) : u.hp * .9 + u.dmg * 1.2 + 10 + field + (c && c.cost || 0) * 2; }
      return v - bell.hp * 5 + t.players[seat].essence * 1.2;
    };
    for (let n = 0; n < STYLES.length * 2; n++) { if (top && late()) break; const s = {}, list = horde(b, seat, Math.random, STYLES[n % STYLES.length], s), v = s.b ? rate(s.b) : -1e5; if (!top || v > top.v) top = { v, list }; yield; }
    return top.list;
  }
  const run = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } }, plan = (b, seat, skill) => run(turn(b, seat, skill));

  /* ---- time ---- how long a person would look before doing this, in ms. what: the decision, was: the command before it, share: 1 with much time on the clock, less with little */
  function pause(b, what, was, share, rnd = Math.random) {
    const m = what.m, r = (a, z) => a + rnd() * (z - a); let ms;
    if (!was) ms = r(1500, 3300) + Math.min(1500, b.units.filter(u => !isB(u)).length * 90); // first a look at what has changed
    else if (m.a === 'end') ms = r(500, 1400);
    else if ((m.a === 'hit' || m.a === 'move') && m.id === was.id) ms = r(450, 1100); // this was planned together
    else ms = r(900, 2100);
    if (m.a !== 'end') { if (what.lead < .5) ms += r(600, 2600); else if (what.lead < 1.5) ms += r(0, 1200); if (what.cost >= 5) ms += r(500, 1700); if (rnd() < .07) ms += r(2000, 4500); }
    return ms * share;
  }
  /* how much of that time it takes when its clock says: left ms for the rest of the battle (null: no clock) */
  const share = (b, left) => left == null ? 1 : Math.max(.06, Math.min(1, (left / Math.max(14, 50 - b.round) - 4500) / 8500)); // about 4.5 s of a turn go by while troops walk and shoot
  const api = { horde, hordeTurn, Q: BASE, MQ, STRENGTH, TIERS, MOODS, MOODS_M, PARTNERS, deck, plan, turn, search, share, run, value, scene, ideas, pause, SKILL, IDEAS, worth }; B.think = (b, seat, save) => run(search(b, seat, { ...SKILL.hard, cards: save ? 0 : 99 }, 0, BASE)).m;
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MWBot = api;
})(typeof self !== 'undefined' ? self : this);
