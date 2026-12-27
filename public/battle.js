/* Magic and War: battle rules. Pure functions on plain data, shared by server, bots and screens.
   Change balance in CARDS, WALLS and RULES. */
(function (root) {
  const RULES = { start: 4, every: 3 /* after so many turns of everyone comes an essence round */, bell: 100, shop: 5, gate: 1 /* turning a wall into a gate */, acts: 3 /* actions per turn */, keep: 1 /* putting a card into the save slot */, turn: 90, rounds: 80, hand: 3, deck: 8, pace: 1.5 /* everything on the battlefield is shown this much slower */ };
  // cost, hp, dmg, move, range. air: can hit flying. siege: only attacks buildings.
  const T = (name, cost, hp, dmg, o) => ({ name, cost, hp, dmg, move: 1, range: 1, kind: 'troop', text: '', ...o });
  const B = (name, cost, hp, dmg, o) => T(name, cost, hp, dmg, { kind: 'building', move: 0, air: true, ...o });
  const Z = (name, cost, o) => ({ name, cost, kind: 'spell', ...o });
  const CARDS = {
    waxsoldier: T('Wax Soldier', 1, 10, 5, { wax: 1 }),
    bat: T('Bat', 1, 5, 5, { fly: true, air: true, beast: 1 }),
    archer: T('Archer', 2, 10, 10, { range: 2, air: true }),
    bandit: T('Bandit', 2, 20, 15),
    shield: T('Shieldbearer', 2, 30, 5),
    wolf: T('Wolf', 2, 15, 10, { move: 2, beast: 1 }),
    repair: T('Repairman', 2, 10, 0, { range: 3, heal: 20, fix: true, text: 'Repairs walls and buildings by 20.' }),
    miner: T('Miner', 2, 30, 15, { siege: true }),
    knight: T('Knight', 3, 30, 20),
    crossbow: T('Crossbowman', 3, 10, 20, { range: 2, air: true }),
    longbow: T('Longbowman', 3, 10, 10, { range: 3, air: true }),
    powder: T('Powder Runner', 3, 10, 0, { move: 3, boom: 10, text: 'Blows up for 10 damage in a 3x3 area.' }),
    waxgiant: T('Wax Giant', 3, 50, 10, { wax: 1 }),
    icemage: T('Ice Mage', 3, 15, 5, { range: 2, air: true, stun: true, text: 'Freezes its target for one turn.' }),
    digger: T('Essence Digger', 3, 20, 5, { text: 'Digs 1 extra essence on an essence field.' }),
    minigolem: T('Mini Golem', 3, 80, 10, { siege: true }),
    tornado: Z('Tornado', 2, { w: 3, h: 3, text: 'Pulls nearby enemy troops towards one point.' }),
    quake: Z('Earthquake', 3, { w: 2, h: 2, text: '20 damage to buildings in a 2x2 area.' }),
    waxarmy: T('Wax Army', 4, 50, 25, { wax: 1, text: 'Five Wax Soldiers. Every fallen one takes 5 damage with him. Walk Wax Soldiers in to fill it up.' }),
    bear: T('Bear', 4, 30, 15, { move: 2, beast: 1 }),
    mage: T('Mage', 4, 20, 20, { fire: true, range: 2, air: true }),
    harpoon: T('Harpooner', 4, 20, 10, { range: 3, air: true, hook: true, text: 'Pull: drags a troop to him. Jump: drags himself to a wall, rock, building or troop.' }),
    olddragon: T('Old Dragon', 4, 90, 0, { text: 'Too old to fight, but very hard to get past.' }),
    catapult: T('Catapult', 4, 45, 20, { range: 4, siege: true }),
    tesla: B('Tesla Tower', 4, 35, 5, { range: 2, all: true, text: 'Hits every enemy in range and freezes one of them for a turn.' }),
    bowtower: B('Archer Tower', 4, 30, 10, { range: 3 }),
    firetower: B('Inferno Tower', 4, 30, 20, { fire: true, range: 2 }),
    heal: Z('Healing', 4, { w: 2, h: 2, text: 'Heals your troops in a 2x2 area by 20.' }),
    bolt: Z('Lightning', 4, { w: 1, h: 1, text: '50 damage to one field.' }),
    waxdragon: T('Wax Dragon', 4, 15, 10, { fire: true, range: 2, fly: true, air: true, wax: 1 }),
    giant: T('Giant', 5, 80, 20, { range: 2, slow: true, text: 'Can only move every second round.' }),
    healer: T('Healer', 5, 20, 0, { range: 3, heal: 30, text: 'Heals a troop by 30.' }),
    dragon: T('Dragon', 5, 30, 15, { fire: true, range: 2, fly: true, air: true }),
    ram: T('Battering Ram', 5, 50, 15, { move: 2, siege: true, ramp: [15, 30, 45, 60], text: 'Hits harder every time: 15, 30, 45, 60.' }),
    waxhut: B('Wax Hut', 5, 15, 0, { text: 'Makes a Wax Soldier every round.' }),
    inferno: Z('Inferno', 5, { w: 4, h: 2, text: '30 damage in a 2x4 area.' }),
    factory: B('Essence Factory', 5, 30, 0, { gain: 2, well: true, text: 'Gives 2 more essence in every essence round. Only stands on essence fields.' }),
    waxking: T('Wax King', 7, 20, 5, { wax: 1, text: 'All your wax troops on the map are stronger while he lives.' }),
    poacher: T('Poacher', 5, 10, 5, { range: 1, charges: 2, buffs: ['dmg5', 'hp10'], reach: 2, text: 'Trains 2 beasts, one boost each, and can ride one.' }),
    banner: T('Standard Bearer', 5, 10, 0, { charges: 3, buffs: ['dmg10', 'hp10', 'both5'], reach: 2, text: 'Has 3 different boosts for nearby troops and gives each of them once. No troop gets the same one twice.' }),
    colossus: T('Wax Colossus', 6, 80, 15, { wax: 1, text: 'Leaves a Wax Soldier behind when it falls.' }),
    mountain: T('Mountain Giant', 6, 150, 30, { siege: true }),
    book: Z('Book of Anchoron', 6, { w: 1, h: 1, text: 'One of your troops gets 30 life, 10 damage and 1 range. Works once per troop.' }),
    egg: B('Ancient Egg', 6, 30, 0, { out: true, text: 'Grows every essence round, up to 7 fields. Hatch it when you want. Only stands outside of the bases.' }),
    ancient: T('Ancient Dragon', 0, 30, 5, { fire: true, range: 2, air: true, token: true, low: true, noBook: true, text: 'Crawls like a snake and attacks only from its head.' }),
    sin: B('Tower of Sin', 7, 40, 15, { range: 2, splash: 5, text: '5 damage around its target. Range 4 on an essence field.' }),
    black: T('Black Knight', 7, 55, 20, { move: 2, text: 'Every kill heals it by half of the full life of its victim.' }),
    golem: T('Golem', 10, 400, 25, { siege: true, home: true, text: 'Can only be placed right next to your own bell.' }),
    anchoron: T('Anchoron', 15, 200, 30, { fire: true, move: 0, range: 0, air: true, rite: true, text: 'Rises from your troop with the Book of Anchoron on the middle essence field. Adds its life and damage, and takes its steps and range.' })
  };
  const WALLS = [null, { hp: 30, cost: 1, dmg: 0, range: 0 }, { hp: 60, cost: 1, dmg: 5, range: 1 }, { hp: 90, cost: 2, dmg: 10, range: 1 }, { hp: 120, cost: 3, dmg: 10, range: 2 }];
  const wallCost = (from, to) => { let c = 0; for (let i = from + 1; i <= to; i++) c += WALLS[i].cost; return c; };
  const BUFFS = { dmg5: { name: '+5 damage', dmg: 5, hp: 0 }, hp10: { name: '+10 life', dmg: 0, hp: 10 }, dmg10: { name: '+10 damage', dmg: 10, hp: 0 }, both5: { name: '+5 damage, +5 life', dmg: 5, hp: 5 } };
  const DECK = ['book', 'black', 'banner', 'poacher', 'catapult', 'dragon', 'powder', 'digger'];
  const STARTER = ['digger', 'waxsoldier', 'archer', 'wolf', 'knight', 'mage', 'catapult', 'dragon'];
  const row = (y, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, y]);
  /* how far each player may build, per row: troops reach one field further than walls (JP's sketch, 26.12.2026) */
  const zone = (rows, first) => rows.flatMap((y, i) => row(y, first[i], 9));
  const MAPS = {
    duel: {
      w: 10, h: 9, cells: [0, 1, 2, 6, 7, 8].flatMap(y => row(y, 0, 9)).concat([3, 4, 5].flatMap(y => row(y, 0, 4))),
      wells: [[8, 0, 1], [8, 2, 1], [2, 1, 1], [2, 4, 2], [2, 7, 1], [8, 6, 1], [8, 8, 1]],
      seats: [{ bell: [9, 1], walls: [[7, 0], [7, 2]], base: zone([0, 1, 2], [3, 4, 5]), wall: zone([0, 1, 2], [4, 5, 6]) }, { bell: [9, 7], walls: [[7, 6], [7, 8]], base: zone([6, 7, 8], [5, 4, 3]), wall: zone([6, 7, 8], [6, 5, 4]) }]
    }
  };
  { // four corners, 17 x 17. Troops reach the diagonal line x + y = 8 seen from the own corner, walls one field less
    const spans = { 0: [[0, 3], [13, 16]], 1: [[0, 4], [7, 9], [12, 16]], 2: [[0, 5], [7, 9], [11, 16]], 3: [[0, 16]], 4: [[1, 15]], 5: [[2, 14]], 6: [[3, 13]], 7: [[1, 15]], 8: [[1, 15]] }, cells = [];
    for (let y = 0; y < 17; y++) for (const [a, b] of spans[Math.min(y, 16 - y)]) cells.push(...row(y, a, b)); const ok = new Set(cells.map(c => c.join())), corner = (mx, my) => { const X = x => mx ? 16 - x : x, Y = y => my ? 16 - y : y, z = n => { const o = []; for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) if (x + y <= n && ok.has(X(x) + ',' + Y(y))) o.push([X(x), Y(y)]); return o; }; return { bell: [X(1), Y(1)], walls: [], base: z(8), wall: z(7), shop: [X(5.4), Y(.5)] }; };
    MAPS.quad = { w: 17, h: 17, cells, seats: [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)], wells: [[1, 0], [0, 1], [15, 0], [16, 1], [0, 15], [1, 16], [16, 15], [15, 16], [8, 1], [8, 15], [1, 8], [15, 8], [5, 5], [11, 5], [5, 11], [11, 11]].map(c => [...c, 1]).concat([[8, 8, 2]]) };
  }
  /* rocks block the way until somebody breaks them (JP's map, 26.12.2026): [x, y, life]. One corner is enough, the map is the same on all four sides */
  { const M = MAPS.quad, out = new Map(); for (const [x, y] of [[6, 3], [7, 4], [3, 6], [4, 7], [6, 7], [7, 6]]) for (const X of [x, 16 - x]) for (const Y of [y, 16 - y]) out.set(X + ',' + Y, [X, Y, 30]); M.rocks = [...out.values()]; }
  for (const k in MAPS) { const m = MAPS[k]; m.has = new Set(m.cells.map(c => c.join())); m.seats.forEach(s => { s.has = new Set(s.base.map(c => c.join())); /* the three rearmost rows of a base, around the bell: enemy spells cannot reach them */ const [bx, by] = s.bell; s.safe = new Set(s.base.filter(([x, y]) => k === 'quad' ? (bx < 8 ? x < 3 : x > 13) && (by < 8 ? y < 3 : y > 13) : x > 6).map(c => c.join())); }); }
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]], dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  /* a long dragon fills several fields: x, y is its head, body the fields behind it */
  const cells = u => u.body ? [[u.x, u.y]].concat(u.body) : [[u.x, u.y]], on = (u, x, y) => u.x === x && u.y === y || !!u.body && u.body.some(c => c[0] === x && c[1] === y), spot = (f, t) => cells(t).sort((p, q) => Math.hypot(p[0] - f.x, p[1] - f.y) - Math.hypot(q[0] - f.x, q[1] - f.y))[0];
  /* what stands on a field. A flying troop can hover over a wall or a rock: at() then gives what is below, all() gives both, the flyer first */
  const flies = u => !!(CARDS[u.k] || {}).fly, at = (b, x, y) => { let air; for (const u of b.units) if (on(u, x, y)) { if (!flies(u)) return u.gate && b.units.find(v => v.body && on(v, x, y)) || u; air = u; } return air; }, all = (b, x, y) => b.units.filter(u => on(u, x, y)).sort((p, q) => flies(q) - flies(p)), get = (b, id) => b.units.find(u => u.id === id);
  const wellAt = (b, x, y) => MAPS[b.map].wells.find(w => w[0] === x && w[1] === y);
  const side = (b, o) => b.teams ? b.teams[o] : o, foes = (b, a, o) => side(b, a) !== side(b, o), DEFENCE = new Set(['tesla', 'bowtower', 'firetower', 'sin']);
  const isB = u => u.k === 'wall' || u.k === 'bell' || u.k === 'rock' || CARDS[u.k].kind === 'building', card = u => CARDS[u.k] || {};
  const okDeck = d => Array.isArray(d) && d.length === RULES.deck && new Set(d).size === d.length && d.every(k => Object.hasOwn(CARDS, k) && !CARDS[k].token);
  const ev = (b, t, o) => { b.events.push({ n: ++b.n, t, ...o }); if (b.events.length > 60) b.events.shift(); };

  function make(map, players, rnd = Math.random, teams = null) {
    const M = MAPS[map], b = { map, teams, order: teams ? [0, 2, 1, 3] : players.map((_, i) => i), theme: rnd() * 4 | 0, n: 0, id: 0, round: 1, turn: 0, acts: 0, moved: {}, struck: {}, last: null, winner: null, units: [], events: [], players: [] };
    players.forEach((p, i) => {
      if (!p) { b.players.push({ name: '', crest: 'eye', essence: 0, shop: false, hand: [], queue: [], out: true, empty: true }); return; }
      const d = (okDeck(p.deck) ? p.deck : STARTER).slice(); for (let j = d.length - 1; j > 0; j--) { const k = rnd() * (j + 1) | 0;[d[j], d[k]] = [d[k], d[j]]; }
      b.players.push({ name: p.name, crest: p.crest, essence: RULES.start, shop: false, hand: d.slice(0, RULES.hand), queue: d.slice(RULES.hand) });
      const s = M.seats[i]; b.units.push({ id: ++b.id, k: 'bell', o: i, x: s.bell[0], y: s.bell[1], hp: RULES.bell, max: RULES.bell, dmg: 0, range: 0 });
      s.walls.forEach(w => wall(b, i, w[0], w[1]));
    });
    for (const [x, y, hp] of M.rocks || []) b.units.push({ id: ++b.id, k: 'rock', o: -1, x, y, hp, max: hp, dmg: 0, range: 0 }); // rocks belong to nobody
    b.turn = b.order.find(i => !b.players[i].out); b.events = []; return b;
  }
  function wall(b, o, x, y) { const u = { id: ++b.id, k: 'wall', o, x, y, tier: 1, hp: 30, max: 30, dmg: 0, range: 0 }; b.units.push(u); return u; }
  const king = (b, o) => b.units.some(u => u.o === o && u.k === 'waxking');
  /* the Wax King strengthens every wax troop of his player for as long as he stands */
  const WAXHP = { waxsoldier: 2, waxarmy: 10, waxdragon: 5, waxgiant: 10, colossus: 10 }, WAXDMG = { waxsoldier: 2, waxdragon: 5, colossus: 5 };
  function tune(b, o) { const on = king(b, o); for (const u of b.units) { const d = u.o === o && WAXHP[u.k]; if (!d || !!u.kb === on) continue; if (on) { u.kb = 1; u.hp += d; u.max += d; } else { delete u.kb; u.max -= d; u.hp = Math.min(u.hp, u.max); } } }
  /* how many soldiers of a wax army still stand */
  const count = (b, u) => Math.min(5, Math.ceil(u.hp / (king(b, u.o) ? 12 : 10)));
  function spawn(b, o, k, x, y) {
    const c = CARDS[k], u = { id: ++b.id, k, o, x, y, hp: c.hp, max: c.hp, dmg: c.dmg, range: c.range };
    if (c.charges) u.left = c.charges; if (k === 'egg') u.age = 1; if (k === 'ram') u.hits = 0;
    b.units.push(u); tune(b, o);
    ev(b, 'spawn', { id: u.id, x, y }); return u;
  }
  const power = (b, u) => u.k === 'ram' ? CARDS.ram.ramp[Math.min(u.hits, 3)] + u.dmg - 15 : u.k === 'waxarmy' ? count(b, u) * (king(b, u.o) ? 7 : 5) + u.dmg - 25 : u.dmg + (WAXDMG[u.k] && king(b, u.o) ? WAXDMG[u.k] : 0);
  const reach = (b, u) => u.k === 'sin' && wellAt(b, u.x, u.y) ? u.range + 2 : u.range;
  const speed = (b, u) => { const c = card(u); return (c.slow || u.slow) && u.rest === b.round ? 0 : u.move || c.move || 0; };

  function hurt(b, t, d, by, c) {
    t.hp -= d; ev(b, 'hit', { id: t.id, d, x: c ? c[0] : t.x, y: c ? c[1] : t.y });
    if (t.hp > 0) return false;
    b.units.splice(b.units.indexOf(t), 1); ev(b, 'die', { id: t.id, x: t.x, y: t.y });
    if (t.k === 'waxking') tune(b, t.o);
    if (t.k === 'colossus') spawn(b, t.o, 'waxsoldier', t.x, t.y);
    if (t.k === 'bell') lose(b, t.o);
    if (by && by.k === 'black' && t.k !== 'rock') mend(b, by, Math.ceil(t.max / 2));
    return true;
  }
  /* a player without a bell is out: everything they own disappears; the last side standing wins */
  function lose(b, o, why) {
    if (b.players[o].out || b.winner != null) return; b.players[o].out = true; ev(b, 'out', { o, why });
    for (const u of b.units.filter(u => u.o === o)) { b.units.splice(b.units.indexOf(u), 1); ev(b, 'die', { id: u.id, x: u.x, y: u.y }); }
    const left = new Set(b.players.map((p, i) => p.out ? -1 : side(b, i)).filter(v => v >= 0)); if (left.size < 2) { b.winner = left.size ? [...left][0] : -1; ev(b, 'win', { o: b.winner }); }
  }
  function mend(b, t, d) { const v = Math.min(d, t.max - t.hp); if (v > 0) { t.hp += v; ev(b, 'heal', { id: t.id, d: v, x: t.x, y: t.y }); } }
  // flying troops can only be hit by other flyers and by everything that shoots
  const canHit = (b, u, t) => { const c = card(u); return foes(b, t.o, u.o) && !(card(t).fly && !(c.fly || c.range > 1 || c.rite || isB(u))) && !(c.siege && !isB(t)); };

  /* what a unit may do, also used to light up fields on screen */
  /* every turn has three actions. One action is the move of one troop (all of its steps) or the attack of one troop or tower; everybody can move once and attack once per turn.
     b.moved: steps used by each troop that moved, b.struck: hits used by each that attacked. hits in CARDS = attacks within one action (1 if missing) */
  /* steps go in all eight directions, but nobody squeezes through between two walls that touch at a corner */
  const DIR8 = DIR.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]), isWall = (b, x, y) => { const u = at(b, x, y); return !!u && (u.k === 'wall' || u.k === 'rock' || !!u.wall); }, shut = (b, x, y, dx, dy) => !!(dx && dy) && isWall(b, x + dx, y) && isWall(b, x, y + dy);
  /* range is a circle, so it also counts at a slant: 1 = all eight fields around, 2 = up to two fields away ... */
  const near = (b, f, t, r, fly) => t.body ? cells(t).some(c => near1(b, f, { x: c[0], y: c[1] }, r, fly)) : near1(b, f, t, r, fly);
  /* the Ancient Dragon lies on the ground: walls, towers on walls and rocks stop its fire. It has to see its target in a straight line */
  const solid = (b, x, y) => { const w = at(b, x, y); return !!w && (w.k === 'wall' || w.k === 'rock' || !!w.wall); };
  const sees = (b, f, t) => { const X = t.x - f.x, Y = t.y - f.y, n = Math.max(Math.abs(X), Math.abs(Y)) * 10; for (let i = 1; i < n; i++) { const px = X * i / n, py = Y * i / n, x = Math.round(px), y = Math.round(py); if (Math.abs(Math.abs(px - Math.floor(px)) - .5) < .001 && Math.abs(Math.abs(py - Math.floor(py)) - .5) < .001) { if (solid(b, f.x + Math.floor(px), f.y + Math.ceil(py)) && solid(b, f.x + Math.ceil(px), f.y + Math.floor(py))) return false; continue; } if ((x || y) && (x !== X || y !== Y) && solid(b, f.x + x, f.y + y)) return false; } return true; };
  const near1 = (b, f, t, r, fly) => { if (f.k === 'ancient' && !sees(b, f, t)) return false; const x = f.x - t.x, y = f.y - t.y; return x * x + y * y <= (r + .5) * (r + .5) && !(r === 1 && !fly && shut(b, f.x, f.y, -x, -y)); };
  const actsLeft = b => RULES.acts - b.acts, stepsLeft = (b, u) => u.id in b.moved ? speed(b, u) - b.moved[u.id] : actsLeft(b) > 0 ? speed(b, u) : 0, hitsLeft = (b, u) => u.id in b.struck ? (card(u).hits || 1) - b.struck[u.id] : actsLeft(b) > 0 ? card(u).hits || 1 : 0;
  const spent = (b, map, u, n) => { if (!(u.id in map)) { map[u.id] = 0; b.acts++; } map[u.id] += n; b.last = u.id; };
  /* fields one passes without using a step: the own side's gates, for ground troops. Nobody can stop there. Flying troops go over everything, every field is a step; they can also stop over walls and rocks */
  const passes = (b, u, w) => !!w && !flies(u) && !!w.gate && !foes(b, w.o, u.o), hover = (b, u, w, x, y) => flies(u) && (w.k === 'wall' || w.k === 'rock') && !b.units.some(v => v !== u && !isB(v) && on(v, x, y));
  function moves(b, u) {
    const c = card(u), out = new Map(); if (isB(u) || u.stun || stepsLeft(b, u) <= 0) return out;
    let edge = [[u.x, u.y, []]]; const seen = new Set([u.x + ',' + u.y]);
    for (let i = 0; i < stepsLeft(b, u); i++) { const nx = []; for (const [x, y, p] of edge) for (const [dx, dy] of DIR8) { if (!c.fly && shut(b, x, y, dx, dy)) continue; const X = x + dx, Y = y + dy, k = X + ',' + Y; if (seen.has(k) || !MAPS[b.map].has.has(k)) continue; const w = at(b, X, Y), free = passes(b, u, w); if (w && u.k === 'waxsoldier' && w.k === 'waxarmy' && w.o === u.o && count(b, w) < 5) { seen.add(k); const q = p.concat([[X, Y]]); q.n = i + 1; q.into = w; out.set(k, q); continue; } if (w && !c.fly && !free) continue; seen.add(k); const q = p.concat([[X, Y]]); q.n = i + 1; (free ? edge : nx).push([X, Y, q]); if (!w || hover(b, u, w, X, Y)) out.set(k, q); } edge = nx; }
    return out;
  }
  function targets(b, u, from = u) {
    const c = card(u); if (u.stun || hitsLeft(b, u) <= 0 || (isB(u) && !DEFENCE.has(u.k))) return [];
    if (c.boom) return b.units.filter(t => canHit(b, u, t) && cells(t).some(c => Math.max(Math.abs(c[0] - from.x), Math.abs(c[1] - from.y)) <= 1));
    const r = reach(b, u);
    if (c.heal) return b.units.filter(t => t !== u && !foes(b, t.o, u.o) && t.hp < t.max && t.k !== 'bell' && isB(t) === !!c.fix && near(b, from, t, r, c.fly));
    return power(b, u) > 0 ? b.units.filter(t => canHit(b, u, t) && near(b, from, t, r, c.fly)) : [];
  }
  /* the harpooner's rope. pull: a troop of either side comes to him; jump: he goes to whatever he hit. Gives [target, field where the ride ends] */
  function hooks(b, u, way) {
    if (!card(u).hook || u.stun || hitsLeft(b, u) <= 0) return []; const far = (p, q) => Math.min(...cells(q).map(c => Math.max(Math.abs(p.x - c[0]), Math.abs(p.y - c[1]))));
    return b.units.filter(t => t !== u && (way === 'jump' || !isB(t) && !t.body) && far(u, t) > 1 && near(b, u, t, reach(b, u))).map(t => { const e = spot(u, t), [stay, go] = way === 'pull' ? [u, t] : [{ x: e[0], y: e[1] }, u], c = DIR8.map(([x, y]) => ({ x: stay.x + x, y: stay.y + y })).filter(c => MAPS[b.map].has.has(c.x + ',' + c.y) && !at(b, c.x, c.y)).sort((p, q) => Math.hypot(p.x - go.x, p.y - go.y) - Math.hypot(q.x - go.x, q.y - go.y))[0]; return c && Math.hypot(c.x - go.x, c.y - go.y) > 0 ? [t, c] : null; }).filter(Boolean);
  }
  const middle = (b, x, y) => { const w = wellAt(b, x, y); return !!w && w[2] === 2; };
  /* every boost of a unit can be given once; a troop takes each boost of a Standard Bearer once in its life, a beast only one boost from Poachers */
  const boosts = u => (card(u).buffs || []).filter(k => !(u.gave || []).includes(k)), mark = (u, k) => u.k === 'poacher' ? 'poacher' : u.k + ':' + k;
  const buffable = (b, u, kind) => (kind ? boosts(u).includes(kind) : boosts(u).length) ? b.units.filter(t => t !== u && (kind ? [kind] : boosts(u)).some(k => !(t.got || []).includes(mark(u, k))) && !foes(b, t.o, u.o) && !isB(t) && near(b, u, t, card(u).reach, true) && (u.k !== 'poacher' || card(t).beast)) : [];
  const ridable = (b, u) => u.k === 'poacher' ? b.units.filter(t => t.o === u.o && card(t).beast && !t.rider && near(b, u, t, 1)) : [];
  const safe = (b, seat, x, y) => MAPS[b.map].seats.some((s, o) => s.safe.has(x + ',' + y) && foes(b, o, seat) && !b.players[o].out);
  const asides = (b, x, y) => DIR8.map(([X, Y]) => [x + X, y + Y]).filter(c => MAPS[b.map].has.has(c.join()) && !at(b, c[0], c[1]));
  function placeable(b, seat, k) {
    const M = MAPS[b.map];
    if (k === 'wall') { // own wall zone, plus the 8 fields around every essence field one of your troops stands on
      const out = new Map(M.seats[seat].wall.map(c => [c.join(), c])); for (const [wx, wy] of M.wells) { const u = at(b, wx, wy); if (!u || u.o !== seat || u.k === 'wall' || u.k === 'bell') continue; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = [wx + i, wy + j]; if ((i || j) && M.has.has(c.join())) out.set(c.join(), c); } }
      return [...out.values()].filter(([x, y]) => !at(b, x, y));
    } if (k === 'book') return b.units.filter(u => !foes(b, u.o, seat) && !isB(u) && !u.book && !card(u).noBook && !safe(b, seat, u.x, u.y)).map(u => [u.x, u.y]);
    if (CARDS[k].rite) return b.units.filter(u => u.o === seat && !isB(u) && !card(u).rite && u.book && middle(b, u.x, u.y)).map(u => [u.x, u.y]);
    if (CARDS[k].kind === 'spell') return M.cells.filter(c => !safe(b, seat, c[0], c[1]));
    if (CARDS[k].out) return M.cells.filter(([x, y]) => !M.seats.some(s => s.has.has(x + ',' + y)) && !wellAt(b, x, y) && !at(b, x, y)); // the egg lies unprotected outside
    const free = M.seats[seat].base.filter(([x, y]) => !at(b, x, y) && !(k === 'digger' && wellAt(b, x, y)) && !(CARDS[k].well && !wellAt(b, x, y)) && !(CARDS[k].home && Math.max(Math.abs(x - M.seats[seat].bell[0]), Math.abs(y - M.seats[seat].bell[1])) > 1));
    if (CARDS[k].kind === 'building') for (const u of b.units) if (u.o === seat && !isB(u) && !u.body && wellAt(b, u.x, u.y) && asides(b, u.x, u.y).length) free.push([u.x, u.y]); // on an essence field that one of your troops holds; the troop steps aside
    return DEFENCE.has(k) ? free.concat(b.units.filter(u => u.k === 'wall' && u.o === seat && all(b, u.x, u.y).length === 1).map(u => [u.x, u.y])) : free; // defence towers may also stand on a wall
  }
  const area = (b, k, x, y, rot) => { let { w, h } = CARDS[k]; if (rot)[w, h] = [h, w]; const ox = x - ((w - 1) >> 1), oy = y - ((h - 1) >> 1), out = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (MAPS[b.map].has.has((ox + i) + ',' + (oy + j)) && !safe(b, b.turn, ox + i, oy + j)) out.push([ox + i, oy + j]); return out; };
  /* essence fields inside a base belong to that player for good: they always give, and nobody can dig there */
  const homeOf = (b, w) => MAPS[b.map].seats.findIndex(z => z.has.has(w[0] + ',' + w[1])), fieldAt = (b, x, y) => { const w = wellAt(b, x, y); return w && homeOf(b, w) < 0 ? w : null; };
  /* where a player's essence comes from in an essence round: [x, y, amount] */
  const sources = (b, o) => b.players[o].out ? [] : MAPS[b.map].wells.filter(w => homeOf(b, w) === o).map(w => [w[0], w[1], w[2]]).concat(b.units.filter(u => u.o === o && u.k !== 'wall' && u.k !== 'bell').flatMap(u => cells(u).map((c, i) => [u, c, i])).map(([u, c, i]) => { const w = fieldAt(b, c[0], c[1]); return [c[0], c[1], (w ? w[2] + (u.k === 'digger' ? 1 : 0) : 0) + (i ? 0 : card(u).gain || 0)]; }).filter(q => q[2]));
  const income = (b, o) => sources(b, o).reduce((s, q) => s + q[2], 0), untilEssence = b => RULES.every - (b.round - 1) % RULES.every;

  /* one command from the player whose turn it is; returns an error text or null */
  /* the card at place i: 0 to 2 are the hand, 3 is the save slot */
  const held = (P, i) => i === 3 ? P.kept : P.hand[i];
  function act(b, seat, m) { const e = play(b, seat, m); if (!e && m && (m.a === 'move' || m.a === 'hit' || m.a === 'hook') && b.winner == null) guard(b, get(b, m.id)); return e; }
  function play(b, seat, m) {
    if (b.winner != null) return 'The battle is over.'; if (m.a === 'giveup') { const mine = b.turn === seat; lose(b, seat, m.why === 'time' ? 'time' : 'quit'); if (mine && b.winner == null) endTurn(b); return null; }
    if (b.turn !== seat) return "It's not your turn."; const P = b.players[seat], x = m.x | 0, y = m.y | 0, here = l => l.some(c => c[0] === x && c[1] === y), u = get(b, m.id), t = get(b, m.to);
    if (m.a === 'end') { endTurn(b); return null; }
    if (m.a === 'shop') { if (P.shop) return null; if (P.essence < RULES.shop) return 'Not enough essence.'; P.essence -= RULES.shop; P.shop = true; ev(b, 'shop', { o: seat }); return null; }
    if (m.a === 'wall') { const lv = Math.max(1, Math.min(4, m.lv | 0 || 1)), cost = wallCost(0, lv); if (P.essence < cost) return 'Not enough essence.'; if (!here(placeable(b, seat, 'wall'))) return 'Walls go in your wall zone or around an essence field you hold.'; P.essence -= cost; const n = wall(b, seat, x, y), w = WALLS[lv]; Object.assign(n, { tier: lv, hp: w.hp, max: w.hp, dmg: w.dmg, range: w.range }); ev(b, 'spawn', { id: n.id, x, y }); return null; }
    if (m.a === 'keep') { const i = m.i | 0; if (P.kept) return 'Your save slot is taken.'; if (!P.hand[i]) return 'No such card.'; if (P.essence < RULES.keep) return 'Not enough essence.'; P.essence -= RULES.keep; P.kept = P.hand[i]; P.hand[i] = P.queue.shift(); return null; }
    if (m.a === 'card') {
      const slot = (m.i | 0) === 3, k = held(P, m.i | 0), c = CARDS[k]; if (!c) return 'No such card.'; if (P.essence < c.cost) return 'Not enough essence.';
      if (c.kind === 'spell' && !P.shop) return 'Buy the spell workshop first.'; if (!here(placeable(b, seat, k))) return c.kind === 'spell' ? safe(b, seat, x, y) ? 'Spells cannot reach the back of an enemy base.' : "The spell can't go there." : c.rite ? 'Anchoron needs your troop with the Book of Anchoron on the middle essence field.' : c.home ? 'The Golem only fits right next to your own bell.' : c.out ? 'The egg only fits outside of the bases, and not on essence fields.' : c.well ? 'The Essence Factory only fits on an essence field.' : 'That is outside your troop zone.';
      const push = c.kind === 'building' && (v => v && !isB(v) && v)(at(b, x, y)); if (push && !asides(b, x, y).some(q => q[0] === m.px && q[1] === m.py)) return 'Choose where your troop steps aside to.';
      P.essence -= c.cost; if (slot) P.kept = null; else P.hand[m.i | 0] = P.queue.shift(); P.queue.push(k); ev(b, 'card', { o: seat, k });
      if (c.kind === 'spell') cast(b, seat, k, x, y, !!m.rot); else if (c.rite) rise(b, seat, at(b, x, y)); else { if (push) { push.x = m.px; push.y = m.py; ev(b, 'move', { id: push.id, path: [[x, y], [push.x, push.y]] }); } const w = at(b, x, y); if (w) b.units.splice(b.units.indexOf(w), 1); const n = spawn(b, seat, k, x, y); if (w) { if (w.gate) n.gate = true; n.wall = w.tier; n.hp += w.hp; n.max += w.max; } } return null;
    }
    if (!u || u.o !== seat) return 'Pick one of your own troops.';
    if (m.a === 'up') { // one level, or straight to level lv; a tower on a wall raises the wall below it
      const now = u.k === 'wall' ? u.tier : u.wall; if (!now) return 'Pick a wall.'; const to = m.lv ? Math.min(4, m.lv | 0) : now + 1; if (now > 3 || to <= now) return now > 3 ? 'This wall is at its best.' : 'This wall is already that strong.';
      const cost = wallCost(now, to), more = WALLS[to].hp - WALLS[now].hp; if (P.essence < cost) return 'Not enough essence.'; P.essence -= cost;
      if (u.wall) { u.wall = to; u.hp += more; u.max += more; } else { u.tier = to; u.hp += WALLS[to].hp - u.max; u.max = WALLS[to].hp; u.dmg = WALLS[to].dmg; u.range = WALLS[to].range; } ev(b, 'up', { id: u.id, x: u.x, y: u.y }); return null;
    }
    if (m.a === 'gate') { if (u.k !== 'wall' && !u.wall) return 'Only a wall can become a gate.'; if (u.gate) return 'This is a gate already.'; if (P.essence < RULES.gate) return 'Not enough essence.'; P.essence -= RULES.gate; u.gate = true; ev(b, 'up', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'hatch') { if (u.k !== 'egg') return 'Only an egg can hatch.'; if (u.stun) return 'It is frozen.'; const n = u.age - 1; u.k = 'ancient'; u.len = 1 + n; u.body = []; u.dmg = 5 + 5 * n; u.range = 2; delete u.age; ev(b, 'hatch', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'raze') { if (u.k !== 'wall') return 'Only walls can be torn down.'; b.units.splice(b.units.indexOf(u), 1); ev(b, 'die', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'buff') { const f = Object.hasOwn(BUFFS, m.kind) && BUFFS[m.kind]; if (!f || !(card(u).buffs || []).includes(m.kind) || !buffable(b, u, m.kind).includes(t)) return boosts(u).includes(m.kind) ? 'That troop is out of reach or has this boost already.' : 'This boost is already given.'; u.left--; u.gave = (u.gave || []).concat(m.kind); t.got = (t.got || []).concat(mark(u, m.kind)); t.up = (t.up || []).concat(m.kind); t.dmg += f.dmg; t.hp += f.hp; t.max += f.hp; ev(b, 'buff', { id: t.id, x: t.x, y: t.y }); return null; }
    if (m.a === 'ride') { if (!(u.id in b.moved) && actsLeft(b) < 1) return 'Your 3 actions are used.'; if (!ridable(b, u).includes(t)) return 'No beast next to the Poacher.'; t.rider = true; if (u.got) t.got = (t.got || []).concat(u.got); if (u.up) t.up = (t.up || []).concat(u.up); t.hp += u.hp; t.max += u.max; t.dmg += u.dmg; b.units.splice(b.units.indexOf(u), 1); spent(b, b.moved, u, 0); b.moved[t.id] = 99; b.last = t.id; ev(b, 'buff', { id: t.id, x: t.x, y: t.y }); return null; }
    if (m.a === 'move') { if (stepsLeft(b, u) <= 0 && speed(b, u) > 0) return u.id in b.moved ? 'It moved already this turn.' : 'Your 3 actions are used.'; const p = moves(b, u).get(x + ',' + y); if (!p) return "It can't go there."; const f = [u.x, u.y]; if (u.len) { const was = u.body, body = [...p.slice(0, -1).reverse(), f, ...was].slice(0, u.len - 1); u.x = x; u.y = y; u.body = body; spent(b, b.moved, u, p.n); ev(b, 'move', { id: u.id, path: [f].concat(p), body, was }); return null; } if (p.into) { const a = p.into, h = Math.min(u.hp, a.max - a.hp); b.units.splice(b.units.indexOf(u), 1); a.hp += h; spent(b, b.moved, u, 99); ev(b, 'move', { id: u.id, path: [f].concat(p) }); ev(b, 'join', { id: u.id, to: a.id, x, y, d: h }); return null; } u.x = x; u.y = y; spent(b, b.moved, u, p.n); if (card(u).slow || u.slow) u.rest = b.round + 1; ev(b, 'move', { id: u.id, path: [f].concat(p) }); return null; }
    if (m.a === 'hook') {
      const h = (m.way === 'pull' || m.way === 'jump') && hooks(b, u, m.way).find(v => v[0] === t); if (!h) return 'The harpoon cannot do that.'; spent(b, b.struck, u, 1); const z = spot(u, t); ev(b, 'shot', { id: u.id, k: u.k, x: u.x, y: u.y, tx: z[0], ty: z[1] });
      if (foes(b, t.o, seat) && !isB(t) && hurt(b, t, power(b, u), u)) return null; const g = m.way === 'pull' ? t : u, c = h[1], f = [g.x, g.y]; g.x = c.x; g.y = c.y; ev(b, 'move', { id: g.id, path: [f, [c.x, c.y]] }); if (g === t) guard(b, t); return null;
    }
    if (m.a === 'hit') {
      const c = card(u), l = targets(b, u); if (hitsLeft(b, u) <= 0) return u.id in b.struck ? 'It attacked already this turn.' : 'Your 3 actions are used.'; if (c.boom ? !l.length : !l.includes(t)) return 'No target in reach.'; spent(b, b.struck, u, 1);
      if (c.boom) { ev(b, 'boom', { id: u.id, x: u.x, y: u.y }); b.units.splice(b.units.indexOf(u), 1); l.forEach(v => hurt(b, v, c.boom + u.dmg, null)); return null; }
      if (isB(u)) { fire(b, u, [t].concat(c.all ? l.filter(v => v !== t && v.k !== 'rock') : [])); return null; }
      if (c.fire) { const F = line(b, u, t), e = F[F.length - 1][1], d = power(b, u); ev(b, 'shot', { id: u.id, k: u.k, x: u.x, y: u.y, tx: e[0], ty: e[1] }); F.forEach(([v, z]) => b.units.includes(v) && hurt(b, v, d, u, z)); return null; }
      const z = spot(u, t); ev(b, 'shot', { id: u.id, k: u.k, x: u.x, y: u.y, tx: z[0], ty: z[1], heal: !!c.heal }); if (c.heal) { mend(b, t, c.heal); return null; }
      const d = power(b, u); if (u.k === 'ram') u.hits++; if (!hurt(b, t, d, u, z) && c.stun && !isB(t)) { t.stun = true; ev(b, 'stun', { id: t.id, x: t.x, y: t.y }); } return null;
    }
    return 'Unknown move.';
  }
  /* Anchoron takes over the troop that called him: its life and damage on top of his own, its steps and its range */
  function rise(b, seat, u) {
    b.units.splice(b.units.indexOf(u), 1); const n = { id: ++b.id, k: 'anchoron', o: seat, x: u.x, y: u.y, hp: CARDS.anchoron.hp + u.hp, max: CARDS.anchoron.hp + u.max, dmg: CARDS.anchoron.dmg + power(b, u), range: u.range, move: u.move || card(u).move, book: true, from: u.k }; if (u.got) { n.got = u.got; n.up = u.up; } if (card(u).slow) { n.slow = true; n.rest = u.rest; } if (u.stun) n.stun = true;
    b.units.push(n); for (const m of [b.moved, b.struck]) if (u.id in m) m[n.id] = m[u.id]; if (b.last === u.id) b.last = n.id; if (u.k === 'waxking') tune(b, seat); ev(b, 'summon', { id: n.id, from: u.id, x: n.x, y: n.y });
  }
  function cast(b, seat, k, x, y, rot) {
    const A = area(b, k, x, y, rot), hit = u => u.k !== 'bell' && A.some(c => on(u, c[0], c[1])); ev(b, 'spell', { k, x, y, cells: A });
    const l = b.units.filter(hit);
    if (k === 'bolt') l.filter(u => foes(b, u.o, seat)).forEach(u => hurt(b, u, 50)); if (k === 'inferno') l.filter(u => foes(b, u.o, seat)).forEach(u => hurt(b, u, 30));
    if (k === 'quake') l.filter(u => foes(b, u.o, seat) && isB(u)).forEach(u => hurt(b, u, 20)); if (k === 'heal') l.filter(u => !foes(b, u.o, seat) && !isB(u)).forEach(u => mend(b, u, 20));
    if (k === 'book') { const u = l.find(u => !isB(u) && !u.book && !foes(b, u.o, seat)); u.book = true; u.hp += 30; u.max += 30; u.dmg += 10; u.range++; ev(b, 'buff', { id: u.id, x, y }); }
    if (k === 'tornado') { const c = { x, y }; b.units.filter(u => foes(b, u.o, seat) && !isB(u) && !u.body && !safe(b, seat, u.x, u.y) && Math.max(Math.abs(u.x - x), Math.abs(u.y - y)) <= 2).sort((p, q) => dist(p, c) - dist(q, c)).forEach(u => { const s = area(b, k, x, y).filter(([X, Y]) => !at(b, X, Y)).map(([X, Y]) => ({ x: X, y: Y })).sort((p, q) => dist(p, c) - dist(q, c))[0]; if (s && dist(s, c) < dist(u, c)) { const f = [u.x, u.y]; u.x = s.x; u.y = s.y; ev(b, 'move', { id: u.id, path: [f, [s.x, s.y]] }); } }); }
  }
  /* guarded walls shoot by themselves the moment an enemy troop comes into their range or fights there, once per round, or at the end of their owner's turn.
     Towers do that only once between two essence rounds; every other shot is an attack their owner makes instead of moving a troop */
  const inReach = (b, w, t) => t.k !== 'rock' && canHit(b, w, t) && near(b, w, t, reach(b, w)), tired = w => w.k === 'wall' ? w.shot : w.auto, tire = w => { if (w.k === 'wall') w.shot = true; else w.auto = true; };
  function fire(b, w, l) {
    const c = card(w); if (c.fire) { const F = line(b, w, l[0]), e = F[F.length - 1][1]; ev(b, 'shot', { id: w.id, k: w.k, x: w.x, y: w.y, tx: e[0], ty: e[1] }); F.forEach(([v, z]) => b.units.includes(v) && hurt(b, v, w.dmg, null, z)); return; } let froze = !c.all; for (const t of c.all ? l : [l[0]]) { if (!b.units.includes(t)) continue; const z = spot(w, t); ev(b, 'shot', { id: w.id, k: w.k, x: w.x, y: w.y, tx: z[0], ty: z[1] }); const by = c.splash ? b.units.filter(v => v !== t && v.k !== 'rock' && foes(b, v.o, w.o) && cells(v).some(q => Math.max(Math.abs(q[0] - z[0]), Math.abs(q[1] - z[1])) <= 1)) : []; const dead = hurt(b, t, w.dmg, null, z); if (!dead && !froze && !isB(t)) { froze = true; t.stun = b.turn === t.o ? 2 : 1; ev(b, 'stun', { id: t.id, x: t.x, y: t.y }); } by.forEach(v => b.units.includes(v) && hurt(b, v, c.splash, null)); }
  }
  /* fire does not stop at the first one: every enemy on the straight line through the target burns too, as far as the fire reaches */
  const line = (b, u, t) => { const z = spot(u, cells(t).length > 1 ? { x: t.x, y: t.y, body: null, ...(q => q.length ? { x: q[0][0], y: q[0][1], body: q.slice(1) } : {})(cells(t).filter(c => near(b, u, { x: c[0], y: c[1] }, reach(b, u), card(u).fly))) } : t), L = Math.hypot(z[0] - u.x, z[1] - u.y) || 1, X = (z[0] - u.x) / L, Y = (z[1] - u.y) / L, dep = c => (c[0] - u.x) * X + (c[1] - u.y) * Y, on = v => cells(v).filter(c => dep(c) > .3 && Math.abs((c[0] - u.x) * Y - (c[1] - u.y) * X) < .4 && near(b, u, { x: c[0], y: c[1] }, reach(b, u), card(u).fly)).sort((p, q) => dep(p) - dep(q))[0]; return [[t, z]].concat(b.units.filter(v => v !== t && v.k !== 'rock' && canHit(b, u, v)).map(v => [v, on(v)]).filter(p => p[1])).sort((p, q) => dep(p[1]) - dep(q[1])); };
  function guard(b, u) {
    if (!u || isB(u)) return; for (const w of b.units.filter(w => isB(w) && w.dmg > 0 && !tired(w) && !w.stun && foes(b, w.o, u.o))) { if (b.winner != null || !b.units.includes(u)) return; if (!b.units.includes(w) || !inReach(b, w, u)) continue; tire(w); fire(b, w, [u].concat(card(w).all ? b.units.filter(t => t !== u && !isB(t) && inReach(b, w, t)) : [])); }
  }
  function endTurn(b) {
    const o = b.turn;
    // towers and walls with archers shoot by themselves
    for (const u of b.units.filter(u => u.o === o && isB(u) && u.dmg > 0)) {
      if (b.winner != null) return;
      const wall = u.k === 'wall'; if (wall && u.shot) { delete u.shot; continue; } if (u.stun || tired(u) || !b.units.includes(u)) continue; const l = b.units.filter(t => (wall || !isB(t)) && inReach(b, u, t)).sort((p, q) => isB(p) - isB(q) || p.hp - q.hp); if (l.length) { if (!wall) tire(u); fire(b, u, l); }
    }
    b.units.forEach(u => { if (u.o === o) { if (u.stun > 1) u.stun = 1; else delete u.stun; } }); if (b.winner != null) return;
    let next = false; { const i = b.order.indexOf(o), n = b.order.length; let k = 1; while (k < n && b.players[b.order[(i + k) % n]].out) k++; if (i + k >= n) { b.round++; next = true; } b.turn = b.order[(i + k) % n]; } b.acts = 0; b.moved = {}; b.struck = {}; b.last = null; const s = b.turn;
    if (b.round > RULES.rounds && !b.clocked) { const H = {}; b.units.forEach(u => { if (u.k === 'bell') H[side(b, u.o)] = (H[side(b, u.o)] || 0) + u.hp; }); const l = Object.entries(H).sort((p, q) => q[1] - p[1]); b.winner = l.length > 1 && l[0][1] === l[1][1] ? -1 : +l[0][0]; ev(b, 'win', { o: b.winner }); return; }
    if (next && (b.round - 1) % RULES.every === 0) { b.units.forEach(u => { delete u.auto; if (u.k === 'egg' && u.age < 7) { u.age++; u.hp += 30; u.max += 30; } }); const l = []; b.players.forEach((p, i) => { const q = sources(b, i), d = q.reduce((s, v) => s + v[2], 0); if (d) { p.essence += d; l.push({ o: i, d, from: q }); } }); ev(b, 'essence', { l }); }
    ev(b, 'turn', { o: s }); if (b.round === 1) return;
    for (const u of b.units.filter(u => u.o === s)) {
      if (u.k === 'waxhut') { const d = DIR.map(([a, c]) => [u.x + a, u.y + c]).filter(c => MAPS[b.map].has.has(c.join()) && !at(b, c[0], c[1])).sort((p, q) => p[0] - q[0])[0]; if (d) spawn(b, s, 'waxsoldier', d[0], d[1]); }
    }
  }

  /* walking distance to a point, walls and troops count as extra steps */
  function field(b, goal, fly) { const D = new Map([[goal.join(), 0]]), q = [goal]; while (q.length) { q.sort((p, r) => D.get(p.join()) - D.get(r.join())); const [x, y] = q.shift(); for (const [dx, dy] of DIR8) { if (!fly && shut(b, x, y, dx, dy)) continue; const k = (x + dx) + ',' + (y + dy); if (!MAPS[b.map].has.has(k)) continue; const w = at(b, x + dx, y + dy), d = D.get(x + ',' + y) + 1 + (w && !fly ? w.k === 'wall' || w.k === 'rock' ? 3 : 1 : 0); if (!D.has(k) || d < D.get(k)) { D.set(k, d); q.push([x + dx, y + dy]); } } } return D; }
  /* the computer player: returns its next command */
  /* how long the events after number n are seen, in ms of real time */
  const SEEN = { shot: 750, hit: 160, die: 160, spell: 650, spawn: 450, card: 900, heal: 200, buff: 250, up: 250, boom: 260, hatch: 700, out: 900, essence: 2300, turn: 1150, shop: 900, join: 300, summon: 1700 };
  const span = (b, n) => { let ms = 0; for (const e of b.events) if (e.n > n) ms += e.t === 'move' ? (e.path.length - 1) * 380 : SEEN[e.t] || 0; return ms * RULES.pace; };
  /* save: true means it plays no more cards this turn */
  function think(b, seat, save) {
    const P = b.players[seat], M = MAPS[b.map], foe = b.units.filter(u => foes(b, u.o, seat)), mine = b.units.filter(u => u.o === seat), troops = mine.filter(u => !isB(u)), own = mine.find(u => u.k === 'bell'), bell = own && foe.filter(u => u.k === 'bell').sort((p, q) => dist(p, own) - dist(q, own))[0]; if (!bell) return { a: 'end' };
    const free = placeable(b, seat, 'knight'), wells = M.wells.filter(w => homeOf(b, w) < 0 && M.seats[seat].has.has(w[0] + ',' + w[1]) && !at(b, w[0], w[1])), danger = foe.filter(u => !isB(u) && dist(u, own) <= 7), worth = u => u.k === 'rock' ? 0 : u.k === 'bell' ? 40 : u.k === 'wall' ? 6 : (card(u).cost || 6) * 4;
    // cards
    const E = save ? -1 : P.essence, opts = P.hand.map((k, i) => ({ k, i, c: CARDS[k] })).filter(o => o.c.cost <= E);
    const spells = P.hand.filter(k => CARDS[k].kind === 'spell').length; if (!P.shop && spells >= 2 && E >= RULES.shop) return { a: 'shop' };
    if (P.shop) for (const o of opts.filter(o => o.c.kind === 'spell')) {
      let best = null; for (const [x, y] of placeable(b, seat, o.k)) { const A = area(b, o.k, x, y).map(c => at(b, c[0], c[1])).filter(Boolean); let v = 0; for (const u of A) { if (u.k === 'bell' || u.k === 'rock') continue; const d = o.k === 'bolt' ? 50 : o.k === 'quake' ? 20 : 30; if ((o.k === 'bolt' || o.k === 'inferno' || (o.k === 'quake' && isB(u))) && foes(b, u.o, seat)) v += Math.min(d, u.hp) / 5 + (u.hp <= d ? worth(u) / 2 : 0); if (o.k === 'heal' && u.o === seat && !isB(u)) v += Math.min(20, u.max - u.hp) / 2; if (o.k === 'book') v += u.hp / 4 + (u.dmg ? 4 : 0); } if (!best || v > best.v) best = { v, x, y }; }
      if (best && best.v >= o.c.cost * 2.4) return { a: 'card', i: o.i, x: best.x, y: best.y };
    }
    { const o = opts.find(o => o.c.rite), c = o && placeable(b, seat, o.k)[0]; if (c) return { a: 'card', i: o.i, x: c[0], y: c[1] }; }
    { const o = opts.find(o => o.c.home), c = o && placeable(b, seat, o.k)[0]; if (c) return { a: 'card', i: o.i, x: c[0], y: c[1] }; }
    { const o = !danger.length && mine.filter(u => u.k === 'factory').length < 2 && opts.find(o => o.c.well), l = o ? placeable(b, seat, o.k) : [], c = l.find(c => !at(b, c[0], c[1])) || l[0]; if (c) { const a = at(b, c[0], c[1]) && asides(b, c[0], c[1])[0]; return { a: 'card', i: o.i, x: c[0], y: c[1], ...(a ? { px: a[0], py: a[1] } : {}) }; } }
    { const o = !danger.length && !mine.some(u => u.k === 'egg') && troops.length > 2 && opts.find(o => o.c.out), c = o && placeable(b, seat, o.k).sort((p, q) => dist({ x: p[0], y: p[1] }, own) - dist({ x: q[0], y: q[1] }, own))[0]; if (c) return { a: 'card', i: o.i, x: c[0], y: c[1] }; }
    const bodies = opts.filter(o => o.c.kind !== 'spell' && !o.c.out && !o.c.rite && !o.c.home && !o.c.well).sort((p, q) => q.c.cost - p.c.cost);
    if (bodies.length && free.length) {
      const put = (o, c) => ({ a: 'card', i: o.i, x: c[0], y: c[1] });
      const tow = bodies.find(o => DEFENCE.has(o.k)), wl = tow && mine.filter(u => u.k === 'wall' && all(b, u.x, u.y).length === 1).sort((p, q) => q.tier - p.tier)[0]; if (wl) return put(tow, [wl.x, wl.y]);
      if (wells.length) { const o = bodies.find(o => o.k === 'digger') || bodies.find(o => o.c.kind === 'building' && o.k !== 'waxhut') || bodies[bodies.length - 1]; if (o.c.cost <= 3 || E >= o.c.cost + 1) return put(o, wells[0]); }
      { const o = bodies.find(o => o.k === 'digger'), goal = M.wells.filter(w => homeOf(b, w) < 0 && !troops.some(u => u.k === 'digger' && dist(u, { x: w[0], y: w[1] }) < 4)).sort((p, q) => dist({ x: p[0], y: p[1] }, own) - dist({ x: q[0], y: q[1] }, own))[0], g = goal && { x: goal[0], y: goal[1] }; if (o && g && troops.filter(u => u.k === 'digger').length < 2) { const c = placeable(b, seat, 'digger').sort((p, q) => dist({ x: p[0], y: p[1] }, g) - dist({ x: q[0], y: q[1] }, g))[0]; if (c) return put(o, c); } }
      if (danger.length || troops.length < 7 || E >= 12) { const o = bodies.find(o => !['repair', 'poacher'].includes(o.k)) || bodies[0], d = danger[0], spots = free.filter(c => !wellAt(b, c[0], c[1])).sort((p, q) => d ? dist({ x: p[0], y: p[1] }, d) - dist({ x: q[0], y: q[1] }, d) : o.c.kind === 'building' ? q[0] - p[0] : p[0] - q[0]); if (spots.length) return put(o, spots[0]); }
    }
    for (const u of troops) for (const kind of boosts(u)) { const l = buffable(b, u, kind).filter(t => t.dmg > 0).sort((p, q) => q.hp - p.hp); if (l.length) return { a: 'buff', id: u.id, to: l[0].id, kind }; }
    if (income(b, seat) > 1 && (E >= 6 || (danger.length && E >= 1))) { const w = mine.filter(u => (u.tier || u.wall) && (u.tier || u.wall) < 4 && WALLS[(u.tier || u.wall) + 1].cost <= E)[0]; if (w) return { a: 'up', id: w.id }; }
    { const e = mine.find(u => u.k === 'egg' && !u.stun && (u.age >= 4 || u.age > 1 && u.hp < u.max)); if (e) return { a: 'hatch', id: e.id }; }
    // the one troop that acts, or a tower that shoots by hand
    {
      const DF = { g: field(b, [bell.x, bell.y], false), f: field(b, [bell.x, bell.y], true) }; let best = null;
      for (const u of troops.concat(mine.filter(u => DEFENCE.has(u.k)))) {
        const c = card(u), D = c.fly ? DF.f : DF.g, home = fieldAt(b, u.x, u.y), spots = [[u.x, u.y]].concat([...moves(b, u).values()].map(p => p[p.length - 1]));
        for (const [x, y] of spots) {
          const go = x !== u.x || y !== u.y, w = fieldAt(b, x, y); let v = (D.get(u.x + ',' + u.y) - D.get(x + ',' + y)) * (u.dmg || c.boom ? 1.6 + u.dmg / 40 : .4); if (home && go) v -= home[2] * 5 + (u.k === 'digger' ? 9 : 0); if (w && go) v += w[2] * 6 + (u.k === 'digger' ? 6 : 0); if (u.k === 'digger' && go && !w && !home) { const best = (X, Y) => Math.min(...M.wells.filter(q => homeOf(b, q) < 0 && !at(b, q[0], q[1])).map(q => Math.max(Math.abs(q[0] - X), Math.abs(q[1] - Y))), 99); v = (best(u.x, u.y) - best(x, y)) * 4; }
          let tv = 0, to = null; if (c.boom) tv = targets(b, u, { x, y, k: u.k }).reduce((s, t) => t.k === 'rock' ? s : s + Math.min(c.boom, t.hp) / 3 + (t.hp <= c.boom ? worth(t) / 2 : 0), 0) - 5, to = tv > 0 ? 1 : null;
          else for (const t of targets(b, u, { x, y, k: u.k })) { const d = power(b, u), s = t.k === 'rock' ? D.get(t.x + ',' + t.y) < D.get(x + ',' + y) ? 1.2 : 0 : c.heal ? Math.min(c.heal, t.max - t.hp) / 3 : Math.min(d, t.hp) / (t.k === 'bell' ? 1.2 : 2.5) + (t.hp <= d ? worth(t) * .7 : 0) + (dist(t, own) <= 6 && !isB(t) ? 5 : 0); if (s > tv) { tv = s; to = t.id; } }
          if (to) v += tv; if (!to) { const near = foe.filter(t => t.dmg && canHit(b, t, u) && Math.abs(t.x - x) + Math.abs(t.y - y) <= t.range + (card(t).move || 0)).reduce((s, t) => s + t.dmg, 0); if (go && near >= u.hp) v -= Math.max(0, 2.6 - b.round / 8); }
          if (v > .3 && (!best || v > best.v)) best = { v, u, x, y, go, to };
        }
      }
      if (best) return best.go ? { a: 'move', id: best.u.id, x: best.x, y: best.y } : best.to ? { a: 'hit', id: best.u.id, to: best.to } : { a: 'end' };
    }
    return { a: 'end' };
  }
  const view = (b, seat) => ({ ...b, players: b.players.map((p, i) => i === seat ? { ...p, queue: [p.queue[0]] } : { ...p, essence: 0, hand: [], queue: [], kept: null }) });
  const api = { actsLeft, all, flies, sees, line, held, boosts, cells, on, spot, asides, tired, hooks, count, middle, safe, sources, homeOf, fieldAt, untilEssence, near, wallCost, stepsLeft, hitsLeft, side, foes, DEFENCE, span, RULES, CARDS, WALLS, BUFFS, DECK, STARTER, MAPS, make, act, moves, targets, buffable, ridable, placeable, area, income, power, reach, think, view, okDeck, at, get, isB, wellAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MWB = api;
})(typeof self !== 'undefined' ? self : this);
