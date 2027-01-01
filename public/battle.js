/* Magic and War: battle rules. Pure functions on plain data, shared by server, bots and screens.
   Change balance in CARDS, WALLS and RULES. */
(function (root) {
  const RULES = { start: 4, every: 3 /* after so many turns of everyone comes an essence round */, bell: 100, shop: 5, gate: 1 /* turning a wall into a gate */, acts: 3 /* actions per turn */, keep: 1 /* putting a card into the save slot */, turn: 90, rounds: 80, hand: 3, deck: 8, pace: 1.5 /* everything on the battlefield is shown this much slower */ };
  // cost, hp, dmg, move, range. air: can hit flying. siege: only attacks buildings.
  const T = (name, cost, hp, dmg, o) => ({ name, cost, hp, dmg, move: 1, range: 1, kind: 'troop', text: '', ...o });
  const B = (name, cost, hp, dmg, o) => T(name, cost, hp, dmg, { kind: 'building', move: 0, air: true, ...o });
  const Z = (name, cost, o) => ({ name, cost, kind: 'spell', ...o });
  const CARDS = {
    waxsoldier: T('Wax Soldier', 1, 10, 5, { wax: 1, text: 'Walk one onto another and they form a Wax Army, up to five on one field.' }),
    bat: T('Bat', 1, 5, 5, { fly: true, air: true, beast: 1 }),
    archer: T('Archer', 2, 10, 10, { range: 2, air: true }),
    bandit: T('Bandit', 2, 20, 15),
    shield: T('Shieldbearer', 2, 25, 8),
    wolf: T('Wolf', 2, 15, 10, { move: 2, beast: 1 }),
    repair: T('Repairman', 2, 10, 0, { range: 3, heal: 10, fix: true, text: 'Repairs a wall or a building by 10.' }),
    miner: T('Miner', 2, 30, 10, { siege: true }),
    knight: T('Knight', 3, 30, 20),
    crossbow: T('Crossbowman', 3, 15, 15, { range: 2, air: true }),
    longbow: T('Longbowman', 3, 10, 5, { range: 3, air: true }),
    powder: T('Powder Runner', 3, 10, 0, { move: 3, boom: 10, text: 'Blows up for 10 damage in a 3x3 area.' }),
    waxgiant: T('Wax Giant', 3, 50, 10, { wax: 1 }),
    waxarcher: T('Wax Archer', 2, 15, 5, { wax: 1, range: 3, air: true, text: 'Shoots burning arrows, further than an Archer but weaker.' }),
    waxmage: T('Wax Mage', 3, 20, 10, { wax: 1, range: 2, air: true, glue: true, text: 'Pours hot wax over its target: a troop hit by it cannot walk on its next turn, but it can still attack.' }),
    candlemaker: T('Candle Maker', 4, 20, 0, { wax: 1, range: 3, heal: 20, mould: true, text: 'Heals a wax troop by 20. For a Wax Army he makes two new soldiers, up to five.' }),
    icemage: T('Ice Mage', 4, 15, 5, { range: 2, air: true, stun: true, text: 'Freezes its target for one turn.' }),
    digger: T('Essence Digger', 3, 20, 5, { text: 'Digs 1 extra essence on an essence field. After three essence rounds he is tired: he sleeps through the fourth and digs nothing extra, then he goes on.' }),
    minigolem: T('Mini Golem', 3, 50, 10, { siege: true }),
    dart: Z('Magic Dart', 2, { w: 1, h: 1, text: '10 damage to one field.' }),
    tornado: Z('Tornado', 2, { w: 7, h: 7, text: 'Pulls every enemy troop within 3 fields towards its middle.' }),
    assassin: T('Assassin', 4, 10, 10, { move: 2, veil: true, stab: 5, text: 'Nobody sees him until he attacks or is hurt. Out of hiding he deals 5 more damage. Enemies next to him and everybody in the base he enters can see him, and spells hit him anyway.' }),
    troll: T('Troll', 5, 45, 10, { regrow: 10, text: 'Heals itself by 10 in every essence round.' }),
    phoenix: T('Phoenix', 7, 25, 20, { move: 2, fly: true, air: true, text: 'When it falls it leaves an egg with 10 life. If the egg survives two of your turns, the Phoenix rises again with 15 life, once.' }),
    ember: T('Phoenix Egg', 0, 10, 0, { move: 0, token: true, text: 'If it survives two turns of its owner, a Phoenix rises from it.' }),
    swapper: T('Soul Swapper', 4, 10, 5, { move: 3, swap: 5, text: 'Swaps places with one of your own troops within 5 fields and then dies. That counts as his attack. He can also fight up close.' }),
    portal: Z('Portal', 7, { w: 1, h: 1, text: 'Opens two linked portals with 15 life each. A troop next to one can step out next to the other, enemies too. If one breaks, both are gone. A team can only have one pair.' }),
    warp: B('Portal', 0, 15, 0, { token: true, text: 'A troop next to it can step out next to the other portal, enemies too. If one breaks, both are gone.' }),
    poison: Z('Poison Cloud', 5, { w: 2, h: 2, text: '5 damage every round to enemy troops in a 2x2 area. It stays until the second essence round.' }),
    icewall: Z('Ice Wall', 4, { w: 3, h: 1, text: 'Raises ice with 10 life on three fields in a row: across, upright or slanted. It melts in the second essence round.' }),
    ice: B('Ice', 0, 10, 0, { token: true, text: 'Blocks the way until it breaks or melts.' }),
    ward: Z('Spell Ward', 4, { w: 2, h: 2, text: 'Protects a 2x2 area for 3 essence rounds. Enemies cannot cast spells on these fields.' }),
    quake: Z('Earthquake', 3, { w: 2, h: 2, text: '20 damage to buildings in a 2x2 area.' }),
    waxarmy: T('Wax Army', 4, 50, 25, { wax: 1, text: 'Five Wax Soldiers. Every fallen one takes 5 damage with him. Wax Soldiers can walk in to fill it up, and two small armies can join.' }),
    bear: T('Bear', 4, 30, 15, { move: 2, beast: 1 }),
    mage: T('Mage', 4, 20, 20, { fire: true, range: 2, air: true }),
    harpoon: T('Harpooner', 4, 20, 10, { range: 3, air: true, hook: true, text: 'Pull: drags a troop to him. Jump: drags himself to a wall, rock, building or troop.' }),
    berserker: T('Berserker', 4, 40, 15, { rage: 10, text: 'With half of his life or less he goes wild and does 10 more damage.' }),
    samurai: T('Samurai', 5, 45, 15, { sweep: true, text: 'Every attack hits all enemies on the 8 fields around him at once.' }),
    olddragon: T('Old Dragon', 4, 90, 0, { text: 'Too old to fight, but very hard to get past.' }),
    catapult: T('Catapult', 4, 20, 20, { range: 3, siege: true }),
    tesla: B('Tesla Tower', 4, 35, 5, { range: 1, all: true, text: 'Hits every enemy in range and shocks one of them: it cannot do anything for a turn.' }),
    bowtower: B('Archer Tower', 4, 30, 5, { range: 2 }),
    firetower: B('Inferno Tower', 4, 30, 15, { fire: true, range: 1 }),
    heal: Z('Healing', 4, { w: 2, h: 2, text: 'Heals your troops in a 2x2 area by 20.' }),
    bolt: Z('Lightning', 5, { w: 1, h: 1, text: '40 damage to one field.' }),
    waxdragon: T('Wax Dragon', 4, 15, 10, { fire: true, range: 2, fly: true, air: true, wax: 1 }),
    giant: T('Giant', 6, 50, 15, { range: 2, shove: true, tread: 2, text: 'Walking costs 2 actions. Pushes troops out of its way.' }),
    healer: T('Healer', 5, 20, 0, { range: 3, heal: 15, text: 'Heals a troop by 15.' }),
    dragon: T('Dragon', 5, 20, 15, { fire: true, range: 2, fly: true, air: true }),
    ram: T('Battering Ram', 5, 50, 15, { move: 2, siege: true, ramp: [15, 30, 45, 60], text: 'Hits harder every time it hits the same building: 15, 30, 45, 60. On another building it starts again at 15.' }),
    waxhut: B('Wax Hut', 6, 15, 0, { text: 'Makes a Wax Soldier every second round.' }),
    inferno: Z('Inferno', 7, { w: 4, h: 2, text: '30 damage in a 2x4 area.' }),
    factory: B('Essence Factory', 5, 30, 0, { gain: 2, wear: 5, well: true, text: 'Gives 2 more essence in every essence round, but it wears out: each time it loses 5 life for good. Only stands on essence fields outside of the bases that one of your troops holds.' }),
    waxking: T('Wax King', 7, 20, 5, { wax: 1, text: 'Your wax troops within 4 fields of him are stronger: Wax Dragon and Wax Colossus +7 life, Wax Giant +10 life and +3 damage, Wax Archer and Wax Mage +3 life and +3 damage, Candle Maker +3 life, every Wax Soldier +1 life and +1 damage. All of it is gone when he falls. You can only have one on the map.' }),
    poacher: T('Poacher', 5, 15, 5, { range: 1, charges: 2, buffs: ['dmg5', 'hp10'], reach: 2, text: 'Trains 2 beasts within 2 fields, one boost each. He can also climb onto a beast next to him: they become one, with the life and damage of both, and he can go on training from its back, also the beast he sits on.' }),
    banner: T('Standard Bearer', 5, 10, 0, { charges: 3, buffs: ['dmg10', 'hp10', 'both5'], reach: 2, text: 'Has 3 different boosts for nearby troops and gives each of them once, every time to a different troop. A second Standard Bearer can give the same troop another boost, but never the same one twice.' }),
    colossus: T('Wax Colossus', 6, 80, 15, { wax: 1, text: 'Leaves a Wax Soldier behind when it falls.' }),
    mountain: T('Mountain Giant', 6, 100, 30, { siege: true, shove: true, text: 'Pushes troops out of its way.' }),
    book: Z('Book of Anchoron', 6, { w: 1, h: 1, text: 'One of your troops gets 15 life and 5 damage. Works once per troop.' }),
    egg: B('Ancient Egg', 6, 30, 0, { out: true, text: 'Grows every essence round, up to 7 fields. Hatch it when you want. Has to be laid right next to one of your troops, outside of the bases, and only while you have no other egg and no Ancient Dragon.' }),
    necro: T('Necromancer', 6, 25, 10, { range: 2, air: true, text: 'Every troop that falls within 3 fields of him, yours or theirs, rises as a Skeleton for you.' }),
    skeleton: T('Skeleton', 0, 10, 5, { token: true, text: 'Raised by a Necromancer. It does not rise twice.' }),
    builder: T('Master Builder', 3, 20, 5, { text: 'Builds anywhere: you can put walls and towers on the 8 fields around him, on the whole map. Walls cost double where you could not build them without him.' }),
    alpha: T('Pack Leader', 6, 35, 10, { move: 2, beast: 1, text: '5 more damage for every other beast you have on the map, but never more than 30 in all, boosts included. In Survival, those of the Dark Castle get 10 more at most.' }),
    archmage: T('Archmage', 8, 15, 10, { range: 2, air: true, text: 'Every spell you cast makes him stronger for good. The dearer the spell, the more he gets: from 5 life for a Tornado up to 15 life and 5 damage for an Inferno. Spells can give him 45 life and 20 damage at most.' }),
    ancient: T('Ancient Dragon', 0, 30, 5, { fire: true, range: 2, air: true, token: true, low: true, noBook: true, text: 'Crawls like a snake and attacks only from its head.' }),
    black: T('Black Knight', 7, 50, 15, { move: 2, text: 'Every kill heals it by half of the full life of its victim, up to 20 life in total.' }),
    golem: T('Golem', 10, 170, 25, { siege: true, home: true, shove: true, tread: 2, text: 'Walking costs 2 actions. Pushes troops out of its way. Can only be placed right next to your own bell.' }),
    anchoron: T('Anchoron', 20, 200, 30, { fire: true, move: 0, range: 0, air: true, rite: true, noBook: true, text: 'Rises from your troop with the Book of Anchoron on the middle essence field. Adds its life and damage, and takes its steps and range. There can only be one on the whole map.' })
  };
  /* who belongs to what, and who is safe from what (chosen by JP, 27.12.2026) */
  const GROUPS = {
    beast: 'bat wolf bear alpha dragon olddragon', wax: 'waxarcher waxmage candlemaker waxsoldier waxgiant waxarmy waxdragon waxking colossus', undead: 'skeleton necro', human: 'archer bandit shield repair miner knight crossbow longbow powder digger harpoon healer poacher banner builder black berserker samurai assassin swapper',
    mage: 'waxmage icemage mage healer necro archmage swapper', dragon: 'olddragon waxdragon dragon ancient', giant: 'giant waxgiant mountain colossus', machine: 'catapult ram', stone: 'minigolem golem',
    noBook: 'ancient anchoron golem archmage', noBanner: 'anchoron ancient', noHeal: 'anchoron ancient', noFreeze: 'anchoron', noPull: 'ancient golem mountain anchoron minigolem giant colossus'
  };
  for (const k in CARDS) { delete CARDS[k].beast; delete CARDS[k].noBook; } for (const g in GROUPS) for (const k of GROUPS[g].split(' ')) CARDS[k][g] = true;
  const WALLS = [null, { hp: 25, cost: 2, dmg: 0, range: 0 }, { hp: 50, cost: 1, dmg: 5, range: 1 }, { hp: 75, cost: 2, dmg: 10, range: 1 }, { hp: 100, cost: 3, dmg: 10, range: 2 }];
  /* a tower needs most of the wall for itself: only a third of the wall's life is left below it, and nobody stands guard there */
  const under = hp => Math.ceil(hp / 2); // so much life of a wall goes to the tower on it
  const wallCost = (from, to) => { let c = 0; for (let i = from + 1; i <= to; i++) c += WALLS[i].cost; return c; };
  const BUFFS = { dmg5: { name: '+5 damage', dmg: 5, hp: 0 }, hp10: { name: '+10 life', dmg: 0, hp: 10 }, dmg10: { name: '+10 damage', dmg: 10, hp: 0 }, both5: { name: '+5 damage, +5 life', dmg: 5, hp: 5 } };
  /* levels. Every card starts at level 1; this is what level 2 and level 3 add, one value each. Small on purpose: a card gets a little better, never another card.
     heal: what it heals; for spells hp or dmg is what the spell does */
  const LV = Object.fromEntries(`waxsoldier hp2 dmg1|bat hp2 dmg1|archer hp3 dmg2|bandit hp4 dmg2|shield hp5 hp5|wolf hp3 dmg2|repair hp4 heal4|miner hp5 dmg3|knight hp5 dmg3|crossbow hp3 dmg2|longbow hp3 dmg2|powder hp3 dmg3|waxgiant hp5 dmg2|waxarcher hp3 dmg2|waxmage hp3 dmg2|candlemaker hp4 heal5|icemage hp3 dmg2|digger hp4 hp5|minigolem hp6 dmg3|dart dmg2 dmg2|tornado dmg2 dmg2|ward turns1 turns1|assassin hp3 dmg2|troll hp5 dmg2|phoenix hp4 dmg2|swapper hp2 dmg1|portal hp5 hp5|poison dmg1 dmg2|icewall hp5 hp5|quake dmg3 dmg4|waxarmy hp5 dmg3|bear hp4 dmg2|mage hp3 dmg3|harpoon hp4 dmg2|berserker hp4 dmg2|samurai hp5 dmg2|olddragon hp8 hp10|catapult hp4 dmg3|tesla hp5 dmg2|bowtower hp5 dmg2|firetower hp5 dmg2|heal heal3 heal4|bolt dmg3 dmg4|waxdragon hp3 dmg2|giant hp6 dmg2|healer hp4 heal3|dragon hp4 dmg2|ram hp5 dmg3|waxhut hp5 hp5|inferno dmg2 dmg3|factory hp5 hp5|waxking hp4 dmg3|poacher hp4 dmg2|banner hp3 hp5|colossus hp8 dmg3|mountain hp8 dmg4|book hp3 dmg2|egg hp5 hp8|necro hp4 dmg2|builder hp4 hp5|alpha hp5 dmg2|archmage hp4 dmg3|black hp5 dmg5|golem hp10 dmg4|anchoron hp12 dmg4`.split('|').map(l => { const [k, ...s] = l.split(' '); return [k, s.map(v => [v.replace(/\d+/, ''), +v.replace(/\D+/, '')])]; }));
  const SPELLS = { dart: { dmg: 10 }, bolt: { dmg: 40 }, inferno: { dmg: 30 }, quake: { dmg: 20 }, tornado: { dmg: 0 }, ward: { turns: 3 }, portal: { hp: 15 }, poison: { dmg: 5 }, icewall: { hp: 10 }, heal: { heal: 20 }, book: { hp: 15, dmg: 5 } };
  const gain = (k, lv) => { const o = { hp: 0, dmg: 0, heal: 0, turns: 0 }; for (const [s, n] of (LV[k] || []).slice(0, (lv || 1) - 1)) o[s] += n; return o; }, levelOf = (b, o, k) => (b.players[o] && b.players[o].lv || {})[k] || 1;
  const power0 = (k, lv) => { const g = gain(k, lv), s = SPELLS[k]; return { hp: (s.hp || 0) + g.hp, dmg: (s.dmg || 0) + g.dmg, heal: (s.heal || 0) + g.heal, turns: (s.turns || 0) + g.turns }; }; // what a spell does at this level
  /* a card as it is at a level, for the screens: its numbers and its text */
  const at1 = {}, graded = (k, lv = 1) => { if (lv < 2 || !LV[k]) return CARDS[k]; const id = k + lv; if (at1[id]) return at1[id]; const c = CARDS[k], g = gain(k, lv), o = { ...c }; if (c.kind === 'spell') { const s = SPELLS[k], n = power0(k, lv); if (k === 'tornado') o.text = c.text + ` Everybody it moves takes ${n.dmg} damage.`; else for (const v of ['hp', 'dmg', 'heal', 'turns']) if (s[v]) o.text = o.text.replace(new RegExp(`\\b${s[v]}( life| damage| essence rounds|\\.)`), n[v] + '$1'); } else { o.hp += g.hp; if (k === 'powder') { o.boom += g.dmg; o.text = o.text.replace('10', o.boom); } else o.dmg += g.dmg; if (g.heal) { o.heal += g.heal; o.text = o.text.replace(`by ${c.heal}`, `by ${o.heal}`); } if (k === 'ram') { o.ramp = c.ramp.map(v => v + g.dmg); o.text = o.text.replace('15, 30, 45, 60', o.ramp.join(', ')).replace('at 15', 'at ' + o.ramp[0]); } } return at1[id] = o; };
  const DECK = ['digger', 'black', 'banner', 'poacher', 'catapult', 'dragon', 'powder', 'book'];
  const STARTER = ['digger', 'waxsoldier', 'archer', 'wolf', 'knight', 'mage', 'catapult', 'dragon'];
  const row = (y, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, y]);
  const MAPS = {};
  { // one against one, drawn by JP in the map kit (29.12.2026), 17 x 11. # ground, b troops of the left player, w troops and walls; the right side is the mirror image
    // From a base it is at least five steps to any essence field outside, so nobody hits what stands there right after being placed
    const G = [
      '.....#######.....',
      '....#########....',
      '...###########...',
      '..wb#...#...###..',
      'wwwb#############',
      'wwwb#############',
      'wwwb#############',
      '..wb#...#...###..',
      '...###########...',
      '....#########....',
      '.....#######.....'
    ], all = G.flatMap((r, y) => [...r].map((c, x) => [x, y, c])).filter(q => q[2] !== '.'), part = (set, r) => all.filter(q => set.includes(q[2])).map(([x, y]) => [r ? 16 - x : x, y]), seat = r => { const X = x => r ? 16 - x : x; return { bell: [X(0), 5], walls: [[X(2), 4], [X(2), 6]], base: part('bw', r), wall: part('w', r), shop: [X(1), 2] }; };
    MAPS.duel = { w: 17, h: 11, cells: all.map(([x, y]) => [x, y]), seats: [seat(0), seat(1)], wells: [[8, 1, 1], [0, 4, 1], [16, 4, 1], [8, 5, 2], [0, 6, 1], [16, 6, 1], [8, 9, 1]], rocks: [[8, 3, 30], [8, 7, 30]] };
  }
  { // survival, drawn by JP in the map kit (29.12.2026), 34 x 19: one to three defenders share the camp and its bell on the left, the Dark Castle stands on the right (its seat is always number 3). Between them broken ground with holes, rocks and eleven essence fields; four more in the yard always belong to the castle
    // The castle itself (C) is part of the picture, only its gate can be hit
    // # ground, b troops of the defenders, w troops and walls, M wall and m gate of the camp (level 1, JP), y castle yard, digits: essence fields, B bell, G castle gate, W castle wall, g gate in it, T A F tower on a wall (Tesla, Archer, Inferno), r rock
    const G = [
      '.......#####...######.............',
      '.....####1#########1###..CCCCCCCCC',
      '....########r###..#####gyCCCCCCCCC',
      '...###r.#########...##gyyCCCCCCCCC',
      '...###...###..##1#####Fy1CCCCCCCCC',
      '...#1#..####...#######AyyCCCCCCCCC',
      '...####r##1##.###r####WyyCCCCCCCCC',
      '....##################Fy1CCCCCCCCC',
      '....####..####2####r##gyyCCCCCCCCC',
      '..wwb#....############gyyGCCCCCCCC',
      '.wwwb###..###....#1###FyyCCCCCCCCC',
      'Mwwwb####r##...#######Wy1CCCCCCCCC',
      'wmwwb##1######r#######AyyCCCCCCCCC',
      '1wM..####..######..###WyyCCCCCCCCC',
      'B1....##....##1##...##Fy1CCCCCCCCC',
      '.....#r##...r####r####gyyCCCCCCCCC',
      '.....###1#.########1###gyCCCCCCCCC',
      '.....########..######....CCCCCCCCC',
      '......######....###...............'], at = f => G.flatMap((r, y) => [...r].map((c, x) => [x, y, c])).filter(q => f(q[2], q[0], q[1])), xy = l => l.map(([x, y]) => [x, y]), camp = (c, x) => 'wbBMm'.includes(c) || c === '1' && x < 2, seat = shop => ({ bell: [0, 14], walls: [], base: xy(at(camp)), wall: xy(at((c, x) => camp(c, x) && c !== 'b')), shop });
    MAPS.siege = { w: 34, h: 19, shared: true, cells: xy(at(c => !'.C'.includes(c))), seats: [seat([.3, 9.4]), seat([3.1, 14.7]), seat([.8, 15.8]), { bell: [25, 9], walls: [], hp: 1000, base: xy(at((c, x) => c === 'y' || c === '1' && x > 22)), wall: [], shop: [33, 0] }],
      wells: at(c => '12'.includes(c)).map(([x, y, c]) => [x, y, +c]), rocks: at(c => c === 'r').map(([x, y]) => [x, y, 30]), start: 8, siege: true, fort: at(c => 'WgTAFMm'.includes(c)) };
  }
  { // four corners, 17 x 17. Troops reach the diagonal line x + y = 8 seen from the own corner, walls one field less
    const spans = { 0: [[0, 3], [13, 16]], 1: [[0, 4], [7, 9], [12, 16]], 2: [[0, 5], [7, 9], [11, 16]], 3: [[0, 16]], 4: [[1, 15]], 5: [[2, 14]], 6: [[3, 13]], 7: [[1, 15]], 8: [[1, 15]] }, cells = [];
    for (let y = 0; y < 17; y++) for (const [a, b] of spans[Math.min(y, 16 - y)]) cells.push(...row(y, a, b)); const ok = new Set(cells.map(c => c.join())), corner = (mx, my) => { const X = x => mx ? 16 - x : x, Y = y => my ? 16 - y : y, z = n => { const o = []; for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) if (x + y <= n && ok.has(X(x) + ',' + Y(y))) o.push([X(x), Y(y)]); return o; }; return { bell: [X(1), Y(1)], walls: [], base: z(8), wall: z(7), shop: [X(5.4), Y(.5)] }; };
    MAPS.quad = { w: 17, h: 17, cells, seats: [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)], wells: [[1, 0], [0, 1], [15, 0], [16, 1], [0, 15], [1, 16], [16, 15], [15, 16], [8, 1], [8, 15], [1, 8], [15, 8], [5, 5], [11, 5], [5, 11], [11, 11]].map(c => [...c, 1]).concat([[8, 8, 2]]) };
  }
  { // two against two (JP's sketch, 27.12.2026, the middle made one field longer on every side): 19 x 11, both partners share one base and one bell. Walls up to the red line, troops up to the yellow one
    const spans = [6, 5, 5, 0, 0, 0, 0, 0, 5, 5, 6], cells = spans.flatMap((a, y) => row(y, a, 18 - a)), zoneOf = (n, r) => [3, 4, 5, 6, 7].flatMap(y => row(y, 0, n)).map(([x, y]) => [r ? 18 - x : x, y]), seat = (r, sy) => ({ bell: [r ? 18 : 0, 5], walls: [], base: zoneOf(3, r), wall: zoneOf(2, r), shop: [r ? 16 : 2, sy] });
    MAPS.team = { w: 19, h: 11, shared: true, cells, seats: [seat(0, 1.4), seat(0, 8.6), seat(1, 8.6), seat(1, 1.4)], wells: [[0, 4, 1], [0, 6, 1], [18, 4, 1], [18, 6, 1], [4, 5, 1], [14, 5, 1], [9, 0, 1], [9, 10, 1], [9, 5, 2]], rocks: [[5, 2], [6, 3], [6, 7], [5, 8], [3, 4], [4, 4], [3, 5], [3, 6], [4, 6]].flatMap(([x, y]) => [[x, y, 30], [18 - x, y, 30]]) };
  }
  { // three players, 19 x 18. Three identical bases, each open to its front only. Steps go in all eight directions: 16 between any two bells, 8 from each to the middle. Every group of three wells or rocks below is equally far from its players
    const L = [9, 9, 9, 9, 9, 3, 5, 6, 6, 5, 5, 3, 2, 2, 2, 2, 2, 2], cells = L.flatMap((n, y) => row(y, 9 - n, 9 + n)).filter(([x, y]) => Math.abs(x - 9) > [2, 2, 1][y] || y > 2), box = (a, b, c, d) => cells.filter(([x, y]) => x >= a && x <= b && y >= c && y <= d);
    MAPS.tri = { w: 19, h: 18, cells, seats: [{ bell: [1, 2], walls: [], base: box(0, 4, 0, 4), wall: box(0, 3, 0, 4), shop: [2, 5.8] }, { bell: [17, 2], walls: [], base: box(14, 18, 0, 4), wall: box(15, 18, 0, 4), shop: [16, 5.8] }, { bell: [9, 16], walls: [], base: box(7, 11, 13, 17), wall: box(7, 11, 14, 17), shop: [5.3, 15] }],
      wells: [[0, 1, 1], [0, 3, 1], [18, 1, 1], [18, 3, 1], [8, 17, 1], [10, 17, 1], [6, 5, 1], [12, 5, 1], [9, 11, 1], [9, 4, 1], [5, 8, 1], [13, 8, 1], [9, 8, 2]], rocks: [[9, 6], [7, 8], [11, 8], [8, 5], [10, 5], [6, 7], [6, 9], [12, 7], [12, 9]].map(([x, y]) => [x, y, 30]) };
  }
  /* rocks block the way until somebody breaks them (JP's map, 26.12.2026): [x, y, life]. One corner is enough, the map is the same on all four sides */
  { const M = MAPS.quad, out = new Map(); for (const [x, y] of [[6, 3], [7, 4], [3, 6], [4, 7], [6, 7], [7, 6]]) for (const X of [x, 16 - x]) for (const Y of [y, 16 - y]) out.set(X + ',' + Y, [X, Y, 30]); M.rocks = [...out.values()]; }
  for (const k in MAPS) { const m = MAPS[k]; m.has = new Set(m.cells.map(c => c.join())); m.seats.forEach(s => { s.has = new Set(s.base.map(c => c.join())); /* the three rearmost rows of a base, around the bell: enemy spells cannot reach them */ const [bx, by] = s.bell; s.safe = new Set(s.base.filter(([x, y]) => k === 'quad' ? (bx < 8 ? x < 3 : x > 13) && (by < 8 ? y < 3 : y > 13) : k === 'tri' ? Math.max(Math.abs(x - bx), Math.abs(y - by)) < 2 : k === 'team' ? (bx < 8 ? x < 3 : x > 15) : Math.abs(x - bx) < (m.siege && x > 20 ? 2 : 3) && Math.abs(y - by) < 3).map(c => c.join())); }); }
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]], dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  /* a long dragon fills several fields: x, y is its head, body the fields behind it */
  const cells = u => u.body ? [[u.x, u.y]].concat(u.body) : [[u.x, u.y]], on = (u, x, y) => u.x === x && u.y === y || !!u.body && u.body.some(c => c[0] === x && c[1] === y), spot = (f, t) => cells(t).sort((p, q) => Math.hypot(p[0] - f.x, p[1] - f.y) - Math.hypot(q[0] - f.x, q[1] - f.y))[0];
  /* what stands on a field. A flying troop can hover over a wall or a rock: at() then gives what is below, all() gives both, the flyer first */
  const flies = u => !!(CARDS[u.k] || {}).fly, at = (b, x, y) => { let air; for (const u of b.units) if (on(u, x, y)) { if (!flies(u)) return u.gate && b.units.find(v => v.body && on(v, x, y)) || u; air = u; } return air; }, all = (b, x, y) => b.units.filter(u => on(u, x, y)).sort((p, q) => flies(q) - flies(p)), get = (b, id) => b.units.find(u => u.id === id);
  const wellAt = (b, x, y) => MAPS[b.map].wells.find(w => w[0] === x && w[1] === y);
  const side = (b, o) => b.teams ? b.teams[o] : o, foes = (b, a, o) => side(b, a) !== side(b, o), DEFENCE = new Set(['tesla', 'bowtower', 'firetower']);
  const isB = u => u.k === 'wall' || u.k === 'bell' || u.k === 'rock' || CARDS[u.k].kind === 'building', card = u => CARDS[u.k] || {};
  /* what an egg of n fields holds: [life, damage] */
  const SCALES = 50; // so much life more than its egg has a dragon that has just hatched
  const brood = n => [30 + 25 * (n - 1), [0, 10, 15, 15, 20, 20, 25, 30][n]], nested = (b, o) => b.units.some(u => u.o === o && (u.k === 'egg' || u.k === 'ancient'));
  const okDeck = d => Array.isArray(d) && d.length === RULES.deck && new Set(d).size === d.length && d.every(k => Object.hasOwn(CARDS, k) && !CARDS[k].token);
  const ev = (b, t, o) => { b.events.push({ n: ++b.n, t, ...o }); if (b.events.length > 60) b.events.shift(); };

  /* the castle plays by the same card rules, only bigger: 12 cards, 5 in hand and a save slot. The first card is always in the first hand */
  const HORDES = ['wolf bandit archer bear digger dragon ram catapult alpha giant bowtower bolt', 'shield miner knight crossbow digger catapult ram mage giant mountain firetower golem', 'waxsoldier waxarcher waxgiant waxmage digger waxarmy waxking waxdragon colossus catapult ram inferno', 'bandit bat longbow powder digger icemage harpoon necro black dragon ram bolt'];
  function make(map, players, rnd = Math.random, teams = null, ring = RULES.bell) {
    const M = MAPS[map], b = { map, teams, order: M.siege ? [0, 1, 2, 3] : teams ? [0, 2, 1, 3] : players.map((_, i) => i), theme: rnd() * 4 | 0, bell: ring /* life of every bell; less in short games */, n: 0, id: 0, round: 1, turn: 0, acts: 0, moved: {}, struck: {}, last: null, winner: null, units: [], events: [], players: [] };
    const crowd = players.filter(p => p && !p.horde).length; // how many defend
    players.forEach((p, i) => {
      if (!p) { b.players.push({ name: '', crest: 'eye', essence: 0, shop: false, hand: [], queue: [], out: true, empty: true }); return; }
      const N = p.horde ? 5 : RULES.hand, d = (p.horde ? HORDES[rnd() * HORDES.length | 0].split(' ') : okDeck(p.deck) ? p.deck : STARTER).slice(); for (let j = d.length - 1; j > 1; j--) { const k = 1 + rnd() * j | 0;[d[j], d[k]] = [d[k], d[j]]; } // the first card of a deck is its start card: always in the first hand, the rest is shuffled
      b.players.push({ name: p.name, crest: p.crest, essence: M.start || RULES.start, shop: false, hand: d.slice(0, N), queue: d.slice(N), ...(p.horde ? { horde: true, acts: 4 } : {}) });
      const s = M.seats[i]; if (!M.shared || !b.units.some(u => u.k === 'bell' && !foes(b, u.o, i))) b.units.push({ id: ++b.id, k: 'bell', o: i, x: s.bell[0], y: s.bell[1], hp: (s.hp || 0) * (1 + .5 * (crowd - 1)) || b.bell, max: (s.hp || 0) * (1 + .5 * (crowd - 1)) || b.bell, dmg: 0, range: 0 });
      s.walls.forEach(w => wall(b, i, w[0], w[1]));
    });
    for (const [x, y, hp] of M.rocks || []) b.units.push({ id: ++b.id, k: 'rock', o: -1, x, y, hp, max: hp, dmg: 0, range: 0 }); // rocks belong to nobody
    if (M.siege) { // the Dark Castle: a wall of the highest level with gates and towers
      b.siege = crowd; const w = WALLS[4], T = { T: 'tesla', A: 'bowtower', F: 'firetower' };
      for (const [x, y, c] of M.fort) { const u = wall(b, 'Mm'.includes(c) ? b.order.find(i => !b.players[i].out) : 3, x, y); { const lv = 'Mm'.includes(c) ? 1 : 4, w = WALLS[lv]; Object.assign(u, { tier: lv, hp: w.hp, max: w.hp, dmg: w.dmg, range: w.range }); } if (c === 'g' || c === 'm') u.gate = true; if (T[c]) { const C = CARDS[T[c]]; Object.assign(u, { k: T[c], wall: 4, hp: C.hp + Math.ceil(w.hp / 3), max: C.hp + Math.ceil(w.hp / 3), dmg: C.dmg, range: C.range }); delete u.tier; } }
    }
    b.turn = b.order.find(i => !b.players[i].out); b.events = []; return b;
  }
  function wall(b, o, x, y) { const u = { id: ++b.id, k: 'wall', o, x, y, tier: 1, hp: WALLS[1].hp, max: WALLS[1].hp, dmg: 0, range: 0 }; b.units.push(u); return u; }
  const risen = b => b.units.some(u => u.k === 'anchoron');
  const king = (b, o) => b.units.some(u => u.o === o && u.k === 'waxking');
  /* the Wax King strengthens the wax troops of his player that stand within 4 fields of him. u.kb: strengthened right now; u.kl: the life it lost when it last left him.
     Coming back gives only that life back, so walking in and out never heals */
  const CROWN = 4, WAXHP = { waxsoldier: 1, waxarmy: 5, waxdragon: 7, waxgiant: 10, colossus: 7, waxarcher: 3, waxmage: 3, candlemaker: 3 }, WAXDMG = { waxsoldier: 1, waxgiant: 3, waxarcher: 3, waxmage: 3 }, crowned = u => u.kb ? 11 : 10; // life of one soldier in an army
  const ruled = (b, u) => !!WAXHP[u.k] && b.units.some(w => w.k === 'waxking' && w.o === u.o && (w.x - u.x) ** 2 + (w.y - u.y) ** 2 <= (CROWN + .5) ** 2);
  function crown(u, on) {
    if (!!u.kb === on) return; const d = WAXHP[u.k];
    if (u.k === 'waxarmy') { const z = on ? 1.1 : 1 / 1.1; u.hp = Math.max(1, Math.round(u.hp * z)); u.max = Math.round(u.max * z); } else if (on) { u.max += d; u.hp += u.kl == null ? d : u.kl; } else { const was = u.hp; u.max -= d; u.hp = Math.max(1, u.hp - d); u.kl = was - u.hp; }
    if (on) u.kb = 1; else delete u.kb;
  }
  function tune(b) { for (const u of b.units) if (WAXHP[u.k]) crown(u, ruled(b, u)); }
  /* how many soldiers of a wax army still stand */
  const count = (b, u) => Math.min(5, Math.ceil(u.hp / crowned(u)));
  /* wax folk on one field: soldiers and armies join as long as there are not more than five. The one who stands there takes the other in */
  const heads = (b, u) => u.k === 'waxsoldier' ? 1 : u.k === 'waxarmy' ? count(b, u) : 9, joins = (b, u, w) => w !== u && w.o === u.o && heads(b, u) + heads(b, w) < 6;
  function join(b, u, a) {
    crown(u, false); crown(a, false); delete a.kl; const n = heads(b, u) + heads(b, a), per = crowned(a), more = v => v.dmg - CARDS[v.k].dmg, extra = more(u) + more(a), was = a.hp; a.max = Math.max(a.k === 'waxarmy' ? a.max : 0, n * per); a.hp = Math.min(a.max, a.hp + u.hp); a.k = 'waxarmy'; a.dmg = CARDS.waxarmy.dmg + extra; a.range = Math.max(a.range, u.range); if (u.book) a.book = true;
    for (const k of ['got', 'up', 'fed']) if (u[k]) a[k] = (a[k] || []).concat(u[k]); return a.hp - was;
  }
  function spawn(b, o, k, x, y) {
    const c = CARDS[k], u = { id: ++b.id, k, o, x, y, hp: c.hp, max: c.hp, dmg: c.dmg, range: c.range };
    { const lv = levelOf(b, o, k); if (lv > 1) { const g = gain(k, lv); u.lv = lv; u.hp = u.max += g.hp; u.dmg += g.dmg; if (g.heal) u.care = g.heal; } }
    if (b.players[o].horde && !isB(u)) { const n = hordeRank(b.round), z = 1 + .2 * n; if (n) { u.hp = u.max = five(u.hp * z); u.dmg = five(u.dmg * z); u.rank = n; } }
    if (c.charges) u.left = c.charges; if (c.veil) u.veil = true; if (k === 'egg') u.age = 1; if (k === 'ram') u.hits = 0;
    b.units.push(u); tune(b);
    ev(b, 'spawn', { id: u.id, x, y }); return u;
  }
  /* the Pack Leader is as strong as his pack; the Archmage grows with every spell, by what it costs: [life, damage] */
  const PEAK = [45, 20]; // so much life and damage can the spells give an Archmage in all
  const lore = c => [[5, 0], [10, 0], [5, 5], [10, 5], [15, 5]][Math.max(2, Math.min(6, c)) - 2], pack = (b, u) => u.k === 'alpha' ? Math.min(b.players[u.o].horde ? 10 : 20, 5 * b.units.filter(t => t !== u && t.o === u.o && card(t).beast).length) : 0;
  /* the ram only builds up against one building (prey); on another one it starts again. t: what it is about to hit, without t the building it is working on */
  const swing = (b, u, t) => u.hits && (t ? t.id === u.prey : b.units.some(v => v.id === u.prey)) ? Math.min(u.hits, 3) : 0;
  const power = (b, u, t) => u.k === 'ram' ? CARDS.ram.ramp[swing(b, u, t)] + u.dmg - 15 : u.k === 'waxarmy' ? count(b, u) * (u.kb ? 6 : 5) + u.dmg - 25 : u.k === 'alpha' ? Math.min(30, u.dmg + pack(b, u)) : u.k === 'berserker' ? u.dmg + (u.hp * 2 <= u.max ? CARDS.berserker.rage : 0) : u.dmg + (u.kb && WAXDMG[u.k] || 0) + (u.veil && card(u).stab || 0);
  const reach = (b, u) => u.range;
  const speed = (b, u) => { const c = card(u); return u.glue || (c.slow || u.slow) && u.rest === b.round ? 0 : u.move || c.move || 0; };

  const THIRST = 20; // so much life can a Black Knight win back in all
  let gun = -1; // whose tower or wall is shooting right now; otherwise a hit comes from the player whose turn it is
  /* what everybody did in this battle, for the judgement at the end: dealt (damage to enemies, walls count half), rung (of it to bells), d0 to d3 (of it to that player), slew (troops and buildings beaten), fell (own ones lost), broke (bells broken), cured (life given back), turns, used (actions) */
  const plus = (p, k, n) => { if (p && n > 0) p[k] = (p[k] || 0) + n; };
  function tally(b, t, d) { const o = gun < 0 ? b.turn : gun; if (t.o < 0 || o === t.o || !foes(b, o, t.o)) return; const p = b.players[o], n = t.k === 'wall' ? d / 2 : d; plus(p, 'dealt', n); plus(p, 'd' + t.o, n); if (t.k === 'bell') plus(p, 'rung', d); if (d >= t.hp && t.k !== 'wall' && t.k !== 'bell') plus(p, 'slew', 1); }
  function hurt(b, t, d, by, c) {
    unveil(b, t); tally(b, t, Math.min(d, t.hp)); t.hp -= d; ev(b, 'hit', { id: t.id, d, x: c ? c[0] : t.x, y: c ? c[1] : t.y });
    if (t.hp > 0) return false;
    b.units.splice(b.units.indexOf(t), 1); ev(b, 'die', { id: t.id, x: t.x, y: t.y }); { const p = b.players[t.o]; if (p && t.k !== 'bell' && t.k !== 'wall') p.fell = (p.fell || 0) + 1; }
    if (t.k === 'waxking') tune(b);
    if (t.k === 'warp') for (const o of b.units.filter(u => u.k === 'warp' && u.o === t.o)) { b.units.splice(b.units.indexOf(o), 1); ev(b, 'die', { id: o.id, x: o.x, y: o.y }); }
    if (t.k === 'phoenix' && !t.reborn) { const c = [[t.x, t.y]].concat(asides(b, t.x, t.y)).find(c => !at(b, c[0], c[1])); if (c) spawn(b, t.o, 'ember', c[0], c[1]); }
    if (!isB(t) && t.k !== 'skeleton' && !at(b, t.x, t.y)) { const n = b.units.filter(u => u.k === 'necro' && Math.max(Math.abs(u.x - t.x), Math.abs(u.y - t.y)) <= 3).sort((p, q) => dist(p, t) - dist(q, t))[0]; if (n && t.k !== 'colossus') spawn(b, n.o, 'skeleton', t.x, t.y); }
    if (t.k === 'colossus') spawn(b, t.o, 'waxsoldier', t.x, t.y);
    if (t.k === 'bell') { const o = gun < 0 ? b.turn : gun; if (MAPS[b.map].shared) mates(b, t.o).forEach(i => lose(b, i)); lose(b, t.o); if (foes(b, o, t.o)) plus(b.players[o], 'broke', 1); if (b.prize && b.winner == null && foes(b, o, t.o) && !b.players[o].out) ev(b, 'prize', { o, s: b.prize }); } // breaking a bell gives thinking time
    if (by && by.k === 'black' && t.k !== 'rock') { const v = Math.min(Math.ceil(t.max / 2), THIRST - (by.drank || 0), by.max - by.hp); if (v > 0) { by.drank = (by.drank || 0) + v; mend(b, by, v); } }
    return true;
  }
  const mates = (b, o) => b.players.map((_, i) => i).filter(i => i !== o && !b.players[i].out && !foes(b, i, o)); // the partners who are still in
  /* a player without a bell is out: everything they own disappears; the last side standing wins */
  function lose(b, o, why) {
    if (b.players[o].out || b.winner != null) return; b.players[o].out = true; if (why === 'quit') b.players[o].gone = true; ev(b, 'out', { o, why }); { const h = MAPS[b.map].shared && b.units.find(u => u.k === 'bell' && u.o === o), m = mates(b, o)[0]; if (h && m != null) h.o = m; } // the partner keeps the bell they share
    for (const u of b.units.filter(u => u.o === o)) { b.units.splice(b.units.indexOf(u), 1); ev(b, 'die', { id: u.id, x: u.x, y: u.y }); }
    const left = new Set(b.players.map((p, i) => p.out ? -1 : side(b, i)).filter(v => v >= 0)); if (left.size < 2) { b.winner = left.size ? [...left][0] : -1; ev(b, 'win', { o: b.winner }); }
  }
  function mend(b, t, d) { const v = Math.min(d, t.max - t.hp); if (v > 0) { t.hp += v; plus(b.players[t.o], 'cured', v); ev(b, 'heal', { id: t.id, d: v, x: t.x, y: t.y }); } }
  /* an Assassin who has not struck yet is only seen by enemies right next to him and by everybody whose base he stands in */
  const hidden = (b, t, seat) => !!t.veil && foes(b, t.o, seat) && !MAPS[b.map].seats.some((s, i) => i < b.players.length && !foes(b, i, seat) && s.has.has(t.x + ',' + t.y)) && !b.units.some(v => v.o >= 0 && v.k !== 'ice' && !foes(b, v.o, seat) && cells(v).some(c => Math.max(Math.abs(c[0] - t.x), Math.abs(c[1] - t.y)) <= 1));
  const unveil = (b, t) => { if (t.veil) { delete t.veil; ev(b, 'seen', { id: t.id, x: t.x, y: t.y }); } };
  /* whom a Soul Swapper can change places with */
  const swaps = (b, u) => !card(u).swap || u.stun || hitsLeft(b, u) <= 0 ? [] : b.units.filter(t => t !== u && t.o === u.o && !isB(t) && !t.body && !card(t).noPull && t.k !== 'ember' && !hidden(b, t, u.o) && near(b, u, t, card(u).swap, true) && all(b, t.x, t.y).length === 1 && all(b, u.x, u.y).length === 1);
  // flying troops can only be hit by other flyers and by everything that shoots
  const canHit = (b, u, t) => { const c = card(u); return foes(b, t.o, u.o) && !(t.veil && hidden(b, t, u.o)) && !(card(t).fly && !(c.fly || c.range > 1 || c.rite || isB(u))) && !(c.siege && !isB(t)); };

  /* what a unit may do, also used to light up fields on screen */
  /* every turn has three actions. One action is the move of one troop (all of its steps) or the attack of one troop or tower; everybody can move once and attack once per turn.
     b.moved: steps used by each troop that moved, b.struck: hits used by each that attacked. hits in CARDS = attacks within one action (1 if missing) */
  /* steps go in all eight directions, but nobody squeezes through between two walls that touch at a corner */
  const DIR8 = DIR.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]), isWall = (b, x, y) => { const u = at(b, x, y); return !!u && (u.k === 'wall' || u.k === 'rock' || u.k === 'ice' || !!u.wall); }, shut = (b, x, y, dx, dy) => !!(dx && dy) && isWall(b, x + dx, y) && isWall(b, x, y + dy);
  /* range is a circle, so it also counts at a slant: 1 = all eight fields around, 2 = up to two fields away ... */
  const near = (b, f, t, r, fly) => t.body ? cells(t).some(c => near1(b, f, { x: c[0], y: c[1] }, r, fly)) : near1(b, f, t, r, fly);
  /* the Ancient Dragon lies on the ground: walls, towers on walls and rocks stop its fire. It has to see its target in a straight line */
  const solid = (b, x, y) => { const w = at(b, x, y); return !!w && (w.k === 'wall' || w.k === 'rock' || !!w.wall); };
  const sees = (b, f, t) => { const X = t.x - f.x, Y = t.y - f.y, n = Math.max(Math.abs(X), Math.abs(Y)) * 10; for (let i = 1; i < n; i++) { const px = X * i / n, py = Y * i / n, x = Math.round(px), y = Math.round(py); if (Math.abs(Math.abs(px - Math.floor(px)) - .5) < .001 && Math.abs(Math.abs(py - Math.floor(py)) - .5) < .001) { if (solid(b, f.x + Math.floor(px), f.y + Math.ceil(py)) && solid(b, f.x + Math.ceil(px), f.y + Math.floor(py))) return false; continue; } if ((x || y) && (x !== X || y !== Y) && solid(b, f.x + x, f.y + y)) return false; } return true; };
  const near1 = (b, f, t, r, fly) => { if (f.k === 'ancient' && !sees(b, f, t)) return false; const x = f.x - t.x, y = f.y - t.y; return x * x + y * y <= (r + .5) * (r + .5) && !(r === 1 && !fly && shut(b, f.x, f.y, -x, -y)); };
  /* JP, 1.1.2027: one troop may use all 3 actions, for example walk and attack twice, or walk twice and attack. Walking or attacking a second time costs essence, a third time is not possible */
  const done = (b, u) => { const t = b.twice || {}; return (u.id in b.moved ? 1 : 0) + (u.id in b.struck ? 1 : 0) + (t['move' + u.id] ? 1 : 0) + (t['hit' + u.id] ? 1 : 0); }, FULL = 3;
  const actsLeft = b => (b.players[b.turn].acts || RULES.acts) - b.acts, stepsLeft = (b, u) => u.id in b.moved ? speed(b, u) - b.moved[u.id] : done(b, u) >= FULL ? 0 : actsLeft(b) >= (card(u).tread || 1) ? speed(b, u) : 0, /* tread: what a walk costs in actions, 1 if missing */ hitsLeft = (b, u) => u.id in b.struck ? (card(u).hits || 1) - b.struck[u.id] : done(b, u) < FULL && actsLeft(b) > 0 ? card(u).hits || 1 : 0;
  const spent = (b, map, u, n) => { if (!(u.id in map)) { map[u.id] = 0; b.acts += map === b.moved && card(u).tread || 1; } map[u.id] += n; b.last = u.id; };
  /* fields one passes without using a step: the own side's gates, for ground troops. Nobody can stop there. Flying troops go over everything, every field is a step; they can also stop over walls and rocks */
  const passes = (b, u, w) => !!w && !flies(u) && !!w.gate && !foes(b, w.o, u.o), hover = (b, u, w, x, y) => flies(u) && (w.k === 'wall' || w.k === 'rock' || w.k === 'ice') && !b.units.some(v => v !== u && !isB(v) && on(v, x, y));
  /* giants and the Golem walk where a troop stands: it is pushed one field on, straight ahead if there is room, otherwise to the side. Only very heavy ones stay where they are. Gives the field it ends on */
  const nudge = (b, u, w, dx, dy) => !card(u).shove || isB(w) || w.body || card(w).noPull ? null : DIR8.filter(([X, Y]) => X * dx + Y * dy >= 0 && (w.x + X !== u.x || w.y + Y !== u.y) && MAPS[b.map].has.has((w.x + X) + ',' + (w.y + Y)) && !at(b, w.x + X, w.y + Y) && !shut(b, w.x, w.y, X, Y)).sort((p, q) => (q[0] * dx + q[1] * dy) / Math.hypot(...q) - (p[0] * dx + p[1] * dy) / Math.hypot(...p)).map(([X, Y]) => [w.x + X, w.y + Y])[0] || null;
  function moves(b, u) {
    const c = card(u), out = new Map(); if (isB(u) || u.stun || stepsLeft(b, u) <= 0) return out;
    let edge = [[u.x, u.y, []]]; const seen = new Set([u.x + ',' + u.y]);
    for (let i = 0; i < stepsLeft(b, u); i++) { const nx = []; for (const [x, y, p] of edge) for (const [dx, dy] of DIR8) { if (!c.fly && shut(b, x, y, dx, dy)) continue; const X = x + dx, Y = y + dy, k = X + ',' + Y; if (seen.has(k) || !MAPS[b.map].has.has(k)) continue; const w = at(b, X, Y), free = passes(b, u, w); if (w && w.k === 'warp') { /* through the portal: out beside the other one, for the same single step */ seen.add(k); const o = !u.len && b.units.find(v => v.k === 'warp' && v !== w && v.o === w.o); if (o) for (const [ax, ay] of DIR8) { const A = o.x + ax, Z = o.y + ay, z = A + ',' + Z; if (seen.has(z) || !MAPS[b.map].has.has(z) || at(b, A, Z)) continue; seen.add(z); const q = p.concat([[X, Y], [o.x, o.y], [A, Z]]); q.n = i + 1; nx.push([A, Z, q]); out.set(z, q); } continue; } if (w && joins(b, u, w)) { seen.add(k); const q = p.concat([[X, Y]]); q.n = i + 1; q.into = w; out.set(k, q); continue; } if (w && c.shove && !free) { const z = nudge(b, u, w, dx, dy); if (z) { const q = p.concat([[X, Y]]); q.n = i + 1; q.push2 = [w, z]; seen.add(k); out.set(k, q); } continue; } if (w && !c.fly && !free) continue; seen.add(k); const q = p.concat([[X, Y]]); q.n = i + 1; (free ? edge : nx).push([X, Y, q]); if (!w || hover(b, u, w, X, Y)) out.set(k, q); } edge = nx; }
    return out;
  }
  function targets(b, u, from = u) {
    const c = card(u); if (u.stun || hitsLeft(b, u) <= 0 || (isB(u) && !DEFENCE.has(u.k))) return [];
    if (c.boom) return b.units.filter(t => canHit(b, u, t) && cells(t).some(c => Math.max(Math.abs(c[0] - from.x), Math.abs(c[1] - from.y)) <= 1));
    const r = reach(b, u);
    if (c.heal) return b.units.filter(t => t !== u && !foes(b, t.o, u.o) && (!c.mould || card(t).wax) && (t.hp < t.max || c.mould && t.k === 'waxarmy' && count(b, t) < 5) && t.k !== 'bell' && !card(t).noHeal && isB(t) === !!c.fix && near(b, from, t, r, c.fly));
    return power(b, u) > 0 ? b.units.filter(t => canHit(b, u, t) && near(b, from, t, r, c.fly)) : [];
  }
  /* the harpooner's rope. pull: a troop of either side comes to him; jump: he goes to whatever he hit. Gives [target, field where the ride ends] */
  function hooks(b, u, way) {
    if (!card(u).hook || u.stun || hitsLeft(b, u) <= 0) return []; const far = (p, q) => Math.min(...cells(q).map(c => Math.max(Math.abs(p.x - c[0]), Math.abs(p.y - c[1]))));
    if (way === 'jump' && u.glue) return []; return b.units.filter(t => t !== u && (way === 'jump' || !isB(t) && !t.body && !card(t).noPull) && far(u, t) > 1 && near(b, u, t, reach(b, u))).map(t => { const e = spot(u, t), [stay, go] = way === 'pull' ? [u, t] : [{ x: e[0], y: e[1] }, u], c = DIR8.map(([x, y]) => ({ x: stay.x + x, y: stay.y + y })).filter(c => MAPS[b.map].has.has(c.x + ',' + c.y) && !at(b, c.x, c.y)).sort((p, q) => Math.hypot(p.x - go.x, p.y - go.y) - Math.hypot(q.x - go.x, q.y - go.y))[0]; return c && Math.hypot(c.x - go.x, c.y - go.y) > 0 ? [t, c] : null; }).filter(Boolean);
  }
  const middle = (b, x, y) => { const w = wellAt(b, x, y); return !!w && w[2] === 2; };
  /* every boost of a unit can be given once; a troop takes each boost of a Standard Bearer once in its life, a beast only one boost from Poachers */
  const coach = u => u.rider ? CARDS.poacher : card(u), boosts = u => (coach(u).buffs || []).filter(k => !(u.gave || []).includes(k)), mark = (u, k) => coach(u) === CARDS.poacher ? 'poacher' : u.k + ':' + k;
  const buffable = (b, u, kind) => (kind ? boosts(u).includes(kind) : boosts(u).length) ? b.units.filter(t => (t !== u || u.rider) && !(u.k === 'banner' && (t.fed || []).includes(u.id)) && (kind ? [kind] : boosts(u)).some(k => !(t.got || []).includes(mark(u, k))) && !foes(b, t.o, u.o) && !isB(t) && near(b, u, t, coach(u).reach, true) && (coach(u) === CARDS.poacher ? card(t).beast : !card(t).noBanner)) : [];
  const ridable = (b, u) => u.k === 'poacher' && !u.glue ? b.units.filter(t => t.o === u.o && card(t).beast && !t.rider && near(b, u, t, 1)) : [];
  /* a Spell Ward: no enemy of its owner can cast a spell onto these fields. b.wards: { o, at: fields, left: essence rounds } */
  const warded = (b, seat, x, y) => !!b.wards && b.wards.some(w => foes(b, w.o, seat) && w.at.some(c => c[0] === x && c[1] === y));
  const safe = (b, seat, x, y) => MAPS[b.map].seats.some((s, o) => s.safe.has(x + ',' + y) && foes(b, o, seat) && !b.players[o].out);
  const asides = (b, x, y) => DIR8.map(([X, Y]) => [x + X, y + Y]).filter(c => MAPS[b.map].has.has(c.join()) && !at(b, c[0], c[1]));
  /* the fields around a player's Master Builders */
  const yard = (b, seat) => b.units.filter(u => u.o === seat && u.k === 'builder').flatMap(u => DIR8.map(([x, y]) => [u.x + x, u.y + y])).filter(c => MAPS[b.map].has.has(c.join()) && !at(b, c[0], c[1]));
  /* what a wall costs on this field: double where only a Master Builder can put it. Raising such a wall costs double too */
  const wallPrice = (b, seat, x, y, lv) => wallCost(0, lv) * (!b.units.some(u => u.k === 'builder' && u.o === seat) || placeable(b, seat, 'wall', true).some(c => c[0] === x && c[1] === y) ? 1 : 2), raise = (u, to) => wallCost(u.k === 'wall' ? u.tier : u.wall, to) * (u.dear ? 2 : 1);
  /* where a troop is pushed when something is built on its essence field: the free field next to it that is nearest to its own bell */
  const shove = (b, seat, x, y) => { const [X, Y] = MAPS[b.map].seats[seat].bell; return asides(b, x, y).sort((p, q) => !!wellAt(b, p[0], p[1]) - !!wellAt(b, q[0], q[1]) || Math.hypot(p[0] - X, p[1] - Y) - Math.hypot(q[0] - X, q[1] - Y))[0]; };
  function placeable(b, seat, k, plain) {
    const M = MAPS[b.map];
    if (k === 'wall') { // own wall zone, plus the 8 fields around every essence field one of your troops stands on
      const out = new Map(M.seats[seat].wall.map(c => [c.join(), c])); for (const [wx, wy] of M.wells) { const u = at(b, wx, wy); if (!u || u.o !== seat || u.k === 'wall' || u.k === 'bell') continue; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = [wx + i, wy + j]; if ((i || j) && M.has.has(c.join())) out.set(c.join(), c); } }
      if (!plain) for (const c of yard(b, seat)) out.set(c.join(), c);
      return [...out.values()].filter(([x, y]) => !at(b, x, y));
    } if (k === 'book') return b.units.filter(u => !foes(b, u.o, seat) && !isB(u) && !u.book && !card(u).noBook && !safe(b, seat, u.x, u.y) && !warded(b, seat, u.x, u.y)).map(u => [u.x, u.y]);
    if (CARDS[k].rite) return risen(b) ? [] /* one Anchoron on the whole map */ : b.units.filter(u => u.o === seat && !isB(u) && !card(u).rite && u.book && middle(b, u.x, u.y)).map(u => [u.x, u.y]);
    if (k === 'portal') return M.cells.filter(([x, y]) => !at(b, x, y) && !wellAt(b, x, y) && !warded(b, seat, x, y) && !M.seats.some((s, i) => foes(b, i, seat) && s.has.has(x + ',' + y)));
    if (CARDS[k].kind === 'spell') return M.cells.filter(c => !safe(b, seat, c[0], c[1]) && !warded(b, seat, c[0], c[1]));
    if (k === 'waxking' && king(b, seat)) return []; // one king at a time
    if (k === 'egg' && nested(b, seat)) return []; // one egg at a time, and none while its dragon lives
    if (CARDS[k].out) return M.cells.filter(([x, y]) => !M.seats.some(s => s.has.has(x + ',' + y)) && !wellAt(b, x, y) && !at(b, x, y) && b.units.some(u => u.o === seat && !isB(u) && cells(u).some(([X, Y]) => Math.max(Math.abs(X - x), Math.abs(Y - y)) === 1))); // the egg lies outside, right next to one of the own troops
    const free = M.seats[seat].base.filter(([x, y]) => !at(b, x, y) && !(k === 'digger' && wellAt(b, x, y)) && !CARDS[k].well && !(CARDS[k].home && Math.max(Math.abs(x - M.seats[seat].bell[0]), Math.abs(y - M.seats[seat].bell[1])) > 1));
    if (CARDS[k].kind === 'building') for (const u of b.units) if (u.o === seat && !isB(u) && !u.body && (CARDS[k].well ? fieldAt : wellAt)(b, u.x, u.y) && asides(b, u.x, u.y).length) free.push([u.x, u.y]); // on an essence field that one of your troops holds; the troop steps aside
    if (DEFENCE.has(k)) for (const c of yard(b, seat)) if (!free.some(f => f[0] === c[0] && f[1] === c[1])) free.push(c);
    return DEFENCE.has(k) ? free.concat(b.units.filter(u => u.k === 'wall' && u.o === seat && all(b, u.x, u.y).length === 1).map(u => [u.x, u.y])) : free; // defence towers may also stand on a wall
  }
  const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]]; // the four ways an Ice Wall can lie
  const area = (b, k, x, y, rot) => { if (k === 'icewall') { const [dx, dy] = LINES[rot & 3]; return [-1, 0, 1].map(i => [x + i * dx, y + i * dy]).filter(([X, Y]) => MAPS[b.map].has.has(X + ',' + Y) && !at(b, X, Y) && !wellAt(b, X, Y) && !safe(b, b.turn, X, Y) && !warded(b, b.turn, X, Y)); } let { w, h } = CARDS[k]; if (rot)[w, h] = [h, w]; const ox = x - ((w - 1) >> 1), oy = y - ((h - 1) >> 1), out = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (MAPS[b.map].has.has((ox + i) + ',' + (oy + j)) && !safe(b, b.turn, ox + i, oy + j) && !warded(b, b.turn, ox + i, oy + j)) out.push([ox + i, oy + j]); return out; };
  /* whom a tornado at x, y would pull where: the nearest ones first, each onto the free field closest to the middle. The screen shows it before the spell is cast */
  function pulls(b, seat, x, y) {
    const c = { x, y }, F = area(b, 'tornado', x, y), out = [], l = b.units.filter(u => foes(b, u.o, seat) && !isB(u) && !u.body && !card(u).noPull && F.some(([X, Y]) => X === u.x && Y === u.y)).sort((p, q) => dist(p, c) - dist(q, c));
    for (const u of l) { const s = F.filter(([X, Y]) => !at(b, X, Y)).map(([X, Y]) => ({ x: X, y: Y })).sort((p, q) => dist(p, c) - dist(q, c))[0]; if (s && dist(s, c) < dist(u, c)) { out.push({ id: u.id, from: [u.x, u.y], to: [s.x, s.y] }); u.x = s.x; u.y = s.y; } }
    for (const p of out) { const u = l.find(v => v.id === p.id); u.x = p.from[0]; u.y = p.from[1]; } return out;
  }
  /* essence fields inside a base belong to that player for good: they always give, and nobody can dig there */
  const homeOf = (b, w) => MAPS[b.map].seats.findIndex(z => z.has.has(w[0] + ',' + w[1])), fieldAt = (b, x, y) => { const w = wellAt(b, x, y); return w && homeOf(b, w) < 0 ? w : null; };
  /* where a player's essence comes from in an essence round: [x, y, amount] */
  /* with a shared base both partners get everything the two of them hold together */
  /* a digger works three essence rounds on his field and sleeps through the fourth. extra: what a unit adds to its essence field right now */
  const asleep = u => u.k === 'digger' && (u.dug || 0) % 4 === 3, extra = u => (u.k === 'digger' ? asleep(u) ? 0 : 1 : 0) + (card(u).gain || 0);
  const crew = (b, o) => MAPS[b.map].shared ? [o].concat(mates(b, o)) : [o], sources = (b, o) => b.players[o].out ? [] : b.siege ? /* survival: everybody gets the two fields of the camp (the castle the four in its yard), and outside everything the whole team holds: each defender gets all of it */ MAPS[b.map].wells.filter(w => homeOf(b, w) === (o < 3 ? 0 : 3)).map(w => w.slice()).concat(outside(b, u => (u.o === 3) === (o === 3))) : MAPS[b.map].wells.filter(w => (h => h >= 0 && (h === o || MAPS[b.map].shared && !foes(b, h, o)))(homeOf(b, w))).map(w => [w[0], w[1], w[2]]).concat(outside(b, u => crew(b, o).includes(u.o)));
  const outside = (b, own) => b.units.filter(u => own(u) && u.k !== 'wall' && u.k !== 'bell').flatMap(u => cells(u).map((c, i) => [u, c, i])).map(([u, c, i]) => { const w = fieldAt(b, c[0], c[1]); return [c[0], c[1], (w ? w[2] + (u.k === 'digger' ? extra(u) : 0) : 0) + (i ? 0 : card(u).gain || 0)]; }).filter(q => q[2]);
  const income = (b, o) => sources(b, o).reduce((s, q) => s + q[2], 0), untilEssence = b => RULES.every - (b.round - 1) % RULES.every;

  /* one command from the player whose turn it is; returns an error text or null */
  /* the card at place i: 0 to 2 are the hand, 3 is the save slot */
  const saved = P => P.horde ? 5 : 3, held = (P, i) => i === saved(P) ? P.kept : P.hand[i];
  /* a second go: a troop that has walked or attacked may do it once more in the same turn, for another action and some essence. b.twice remembers who did */
  const AGAIN = { move: 1, hit: 2 };
  function encore(b, u) {
    const out = { moves: new Map(), targets: [] }, P = u && b.players[u.o], tw = b.twice || {}; if (!P || u.o !== b.turn || isB(u) || P.horde || done(b, u) >= FULL) return out; const v = { ...b, moved: { ...b.moved }, struck: { ...b.struck } };
    if (u.id in b.moved && !u.glue && !tw['move' + u.id] && P.essence >= AGAIN.move) { const free = stepsLeft(b, u) > 0 ? moves(b, u) : null; delete v.moved[u.id]; out.moves = moves(v, u); if (free) for (const k of free.keys()) out.moves.delete(k); /* what the steps left still reach costs nothing extra */ }
    if (u.id in b.struck && hitsLeft(b, u) <= 0 && !tw['hit' + u.id] && P.essence >= AGAIN.hit) { delete v.struck[u.id]; out.targets = targets(v, u); }
    return out;
  }
  function again(b, seat, m) {
    const u = get(b, m.id), hit = m.a === 'hit', map = hit ? b.struck : b.moved, k = m.a + m.id; if (b.winner != null || b.turn !== seat || !u || u.o !== seat || !(m.a in AGAIN)) return 'Unknown move.'; const E = encore(b, u); if (hit ? !E.targets.some(t => t.id === m.to) : !E.moves.has((m.x | 0) + ',' + (m.y | 0))) return done(b, u) >= FULL ? 'A troop has 3 actions per turn at most.' : b.players[seat].essence < AGAIN[m.a] ? 'Not enough essence.' : actsLeft(b) < 1 ? 'Your 3 actions are used.' : "It can't do that.";
    const was = map[u.id]; delete map[u.id]; const e = play(b, seat, { ...m, again: undefined }); if (e) { map[u.id] = was; return e; } b.players[seat].essence -= AGAIN[m.a]; (b.twice = { ...b.twice })[k] = 1; return null;
  }
  function act(b, seat, m) { const e = m && m.again ? again(b, seat, m) : play(b, seat, m); if (e) return e; tune(b); if (m && (m.a === 'move' || m.a === 'hit' || m.a === 'hook') && b.winner == null) { guard(b, get(b, m.id)); tune(b); } if (m && m.a === 'swap' && b.winner == null) { guard(b, get(b, m.id)); if (b.winner == null) guard(b, get(b, m.to)); tune(b); } return null; }
  function play(b, seat, m) {
    if (b.winner != null) return 'The battle is over.'; if (m.a === 'giveup') { const mine = b.turn === seat; lose(b, seat, m.why === 'time' ? 'time' : 'quit'); if (mine && b.winner == null) endTurn(b); return null; }
    if (b.turn !== seat) return "It's not your turn."; const P = b.players[seat], x = m.x | 0, y = m.y | 0, here = l => l.some(c => c[0] === x && c[1] === y), u = get(b, m.id), t = get(b, m.to);
    if (m.a === 'end') { endTurn(b); return null; }
    if (m.a === 'send') { const to = m.to | 0, n = m.n | 0; if (!mates(b, seat).includes(to)) return 'You can only send essence to your teammate.'; if (n < 1) return 'Choose how much to send.'; if (P.essence < n) return 'Not enough essence.'; P.essence -= n; b.players[to].essence += n; ev(b, 'send', { o: seat, to, d: n }); return null; }
    if (m.a === 'shop') { if (P.shop) return null; if (P.essence < RULES.shop) return 'Not enough essence.'; P.essence -= RULES.shop; P.shop = true; ev(b, 'shop', { o: seat }); return null; }
    if (m.a === 'wall') { const lv = Math.max(1, Math.min(4, m.lv | 0 || 1)), cost = wallPrice(b, seat, x, y, lv); if (!here(placeable(b, seat, 'wall'))) return 'Walls go in your wall zone, around an essence field you hold or next to your Master Builder.'; if (P.essence < cost) return cost > wallCost(0, lv) ? `Walls cost double here: ${cost} essence.` : 'Not enough essence.'; P.essence -= cost; const n = wall(b, seat, x, y), w = WALLS[lv]; if (cost > wallCost(0, lv)) n.dear = true; Object.assign(n, { tier: lv, hp: w.hp, max: w.hp, dmg: w.dmg, range: w.range }); ev(b, 'spawn', { id: n.id, x, y }); return null; }
    if (m.a === 'keep') { const i = m.i | 0; if (P.kept) return 'Your save slot is taken.'; if (!P.hand[i]) return 'No such card.'; if (P.essence < RULES.keep) return 'Not enough essence.'; P.essence -= RULES.keep; P.kept = P.hand[i]; P.hand[i] = P.queue.shift(); return null; }
    if (m.a === 'card') {
      const slot = (m.i | 0) === saved(P), k = held(P, m.i | 0), c = CARDS[k]; if (!c) return 'No such card.'; if (P.essence < c.cost) return 'Not enough essence.';
      if (c.kind === 'spell' && !P.shop) return 'Buy the spell workshop first.'; if (!here(placeable(b, seat, k))) return c.kind === 'spell' ? safe(b, seat, x, y) ? 'Spells cannot reach the back of an enemy base.' : "The spell can't go there." : c.rite && risen(b) ? 'There is already an Anchoron on the map.' : c.rite ? 'Anchoron needs your troop with the Book of Anchoron on the middle essence field.' : c.home ? 'The Golem only fits right next to your own bell.' : k === 'waxking' && king(b, seat) ? 'You already have a Wax King on the map.' : k === 'egg' && nested(b, seat) ? 'You already have an egg or an Ancient Dragon on the map.' : c.out ? 'The egg has to lie right next to one of your troops, outside of the bases and not on an essence field.' : c.well ? 'The Essence Factory only fits on an essence field outside of the bases, where one of your troops stands.' : 'That is outside your troop zone.';
      if (k === 'portal' && (m.x2 === x && m.y2 === y || !placeable(b, seat, k).some(z => z[0] === m.x2 && z[1] === m.y2))) return 'Choose two different free fields for the portals.'; if (k === 'icewall' && !area(b, k, x, y, m.rot | 0).length) return 'There is no room for the ice here.';
      const push = c.kind === 'building' && (v => v && !isB(v) && v)(at(b, x, y)); const to = push && (asides(b, x, y).find(q => q[0] === m.px && q[1] === m.py) || shove(b, seat, x, y));
      P.essence -= c.cost; if (slot) P.kept = null; else P.hand[m.i | 0] = P.queue.shift(); P.queue.push(k); ev(b, 'card', { o: seat, k });
      if (c.kind === 'spell') cast(b, seat, k, x, y, k === 'icewall' ? m.rot | 0 : !!m.rot, [m.x2, m.y2]); else if (c.rite) rise(b, seat, at(b, x, y)); else { if (push) { push.x = to[0]; push.y = to[1]; ev(b, 'move', { id: push.id, path: [[x, y], [push.x, push.y]] }); } const w = at(b, x, y); if (w) b.units.splice(b.units.indexOf(w), 1); const n = spawn(b, seat, k, x, y); if (w) { if (w.gate) n.gate = true; if (w.dear) n.dear = true; n.wall = w.tier; n.hp += under(w.hp); n.max += under(w.max); } } return null;
    }
    if (!u || u.o !== seat) return 'Pick one of your own troops.';
    if (m.a === 'up') { // one level, or straight to level lv; a tower on a wall raises the wall below it
      const now = u.k === 'wall' ? u.tier : u.wall; if (!now) return 'Pick a wall.'; const to = m.lv ? Math.min(4, m.lv | 0) : now + 1; if (now > 3 || to <= now) return now > 3 ? 'This wall is at its best.' : 'This wall is already that strong.';
      const cost = raise(u, to), more = under(WALLS[to].hp) - under(WALLS[now].hp); if (P.essence < cost) return 'Not enough essence.'; P.essence -= cost;
      if (u.wall) { u.wall = to; u.hp += more; u.max += more; } else { u.tier = to; u.hp += WALLS[to].hp - u.max; u.max = WALLS[to].hp; u.dmg = WALLS[to].dmg; u.range = WALLS[to].range; } ev(b, 'up', { id: u.id, x: u.x, y: u.y }); return null;
    }
    if (m.a === 'gate') { if (u.k !== 'wall' && !u.wall) return 'Only a wall can become a gate.'; if (u.gate) return 'This is a gate already.'; if (P.essence < RULES.gate) return 'Not enough essence.'; P.essence -= RULES.gate; u.gate = true; ev(b, 'up', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'hatch') { if (u.k !== 'egg') return 'Only an egg can hatch.'; if (u.stun) return u.shock ? 'It is shocked.' : 'It is frozen.'; const n = u.age - 1; u.k = 'ancient'; u.hp += SCALES; u.max += SCALES; u.len = 1 + n; u.body = []; u.dmg = brood(n + 1)[1]; u.range = 2; delete u.age; ev(b, 'hatch', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'raze') { if (u.k !== 'wall') return 'Only walls can be torn down.'; b.units.splice(b.units.indexOf(u), 1); ev(b, 'die', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'buff') { const f = Object.hasOwn(BUFFS, m.kind) && BUFFS[m.kind]; if (!f || !(coach(u).buffs || []).includes(m.kind) || !buffable(b, u, m.kind).includes(t)) return boosts(u).includes(m.kind) ? u.k === 'banner' && t && (t.fed || []).includes(u.id) ? 'This Standard Bearer has boosted that troop already.' : 'That troop is out of reach or has this boost already.' : 'This boost is already given.'; u.left--; u.gave = (u.gave || []).concat(m.kind); t.got = (t.got || []).concat(mark(u, m.kind)); t.up = (t.up || []).concat(m.kind); if (u.k === 'banner') t.fed = (t.fed || []).concat(u.id); t.dmg += f.dmg; t.hp += f.hp; t.max += f.hp; ev(b, 'buff', { id: t.id, x: t.x, y: t.y }); return null; }
    if (m.a === 'ride') { if (!(u.id in b.moved) && actsLeft(b) < 1) return 'Your 3 actions are used.'; if (!ridable(b, u).includes(t)) return 'No beast next to the Poacher.'; t.rider = true; t.left = u.left; if (u.gave) t.gave = u.gave.slice(); if (u.got) t.got = (t.got || []).concat(u.got); if (u.up) t.up = (t.up || []).concat(u.up); if (u.fed) t.fed = (t.fed || []).concat(u.fed); t.hp += u.hp; t.max += u.max; t.dmg += u.dmg; b.units.splice(b.units.indexOf(u), 1); spent(b, b.moved, u, 0); b.moved[t.id] = 99; b.last = t.id; ev(b, 'move', { id: u.id, path: [[u.x, u.y], [t.x, t.y]] }); ev(b, 'join', { id: u.id, to: t.id, x: t.x, y: t.y, d: u.hp, ride: true }); return null; }
    if (m.a === 'move') { if (u.glue) return 'It is stuck in wax and cannot walk this turn.'; if (stepsLeft(b, u) <= 0 && speed(b, u) > 0) return u.id in b.moved ? 'It moved already this turn.' : done(b, u) >= FULL ? 'A troop has 3 actions per turn at most.' : actsLeft(b) > 0 ? `Walking costs ${card(u).tread} actions.` : 'Your 3 actions are used.'; const p = moves(b, u).get(x + ',' + y); if (!p) { /* somebody unseen stands in the way: walking into him gives him away and costs nothing */ const H = b.units.filter(t => hidden(b, t, seat)), q = H.length && moves({ ...b, units: b.units.filter(t => !H.includes(t)) }, u).get(x + ',' + y), S = q ? H.filter(t => q.some(c => c[0] === t.x && c[1] === t.y)) : []; if (S.length) { S.forEach(t => unveil(b, t)); return null; } return "It can't go there."; } const f = [u.x, u.y]; if (u.len) { const was = u.body, body = [...p.slice(0, -1).reverse(), f, ...was].slice(0, u.len - 1); u.x = x; u.y = y; u.body = body; spent(b, b.moved, u, p.n); ev(b, 'move', { id: u.id, path: [f].concat(p), body, was }); return null; } if (p.into) { const a = p.into, h = join(b, u, a); b.units.splice(b.units.indexOf(u), 1); spent(b, b.moved, u, 99); ev(b, 'move', { id: u.id, path: [f].concat(p) }); ev(b, 'join', { id: u.id, to: a.id, x, y, d: h, army: true }); return null; } const hit = p.push2; if (hit) { const [w, z] = hit; ev(b, 'move', { id: w.id, path: [[w.x, w.y], z], shoved: true }); w.x = z[0]; w.y = z[1]; } u.x = x; u.y = y; spent(b, b.moved, u, p.n); if (card(u).slow || u.slow) u.rest = b.round + 1; ev(b, 'move', { id: u.id, path: [f].concat(p) }); if (hit) guard(b, hit[0]); return null; }
    if (m.a === 'swap') { if (!swaps(b, u).includes(t)) return 'He cannot swap places with that.'; const p = [u.x, u.y], q = [t.x, t.y]; spent(b, b.struck, u, 1); unveil(b, t); [u.x, u.y] = q; [t.x, t.y] = p; ev(b, 'swap', { id: u.id, to: t.id, a: p, b: q, x: q[0], y: q[1] }); b.units.splice(b.units.indexOf(u), 1); /* the swap costs him his own soul */ ev(b, 'die', { id: u.id, x: u.x, y: u.y }); return null; }
    if (m.a === 'hook') {
      const h = (m.way === 'pull' || m.way === 'jump') && hooks(b, u, m.way).find(v => v[0] === t); if (!h) return 'The harpoon cannot do that.'; spent(b, b.struck, u, 1); const z = spot(u, t); ev(b, 'shot', { id: u.id, k: u.k, x: u.x, y: u.y, tx: z[0], ty: z[1] });
      if (foes(b, t.o, seat) && !isB(t) && hurt(b, t, power(b, u), u)) return null; const g = m.way === 'pull' ? t : u, c = h[1], f = [g.x, g.y]; g.x = c.x; g.y = c.y; ev(b, 'move', { id: g.id, path: [f, [c.x, c.y]] }); if (g === t) guard(b, t); return null;
    }
    if (m.a === 'hit') {
      const c = card(u), l = targets(b, u); if (hitsLeft(b, u) <= 0) return u.id in b.struck ? 'It attacked already this turn.' : done(b, u) >= FULL ? 'A troop has 3 actions per turn at most.' : 'Your 3 actions are used.'; if (c.boom ? !l.length : !l.includes(t)) return 'No target in reach.'; spent(b, b.struck, u, 1); const stab = u.veil && c.stab || 0; /* out of hiding */ unveil(b, u);
      if (c.boom) { ev(b, 'boom', { id: u.id, x: u.x, y: u.y }); b.units.splice(b.units.indexOf(u), 1); l.forEach(v => hurt(b, v, c.boom + u.dmg, null)); return null; }
      if (isB(u)) { fire(b, u, [t].concat(c.all ? l.filter(v => v !== t && v.k !== 'rock') : [])); return null; }
      if (c.fire) { const F = line(b, u, t), e = F[F.length - 1][1], d = power(b, u); ev(b, 'shot', { id: u.id, k: u.k, x: u.x, y: u.y, tx: e[0], ty: e[1] }); F.forEach(([v, z]) => b.units.includes(v) && hurt(b, v, d, u, z)); return null; }
      const z = spot(u, t); ev(b, 'shot', { id: u.id, k: u.k, x: u.x, y: u.y, tx: z[0], ty: z[1], heal: !!c.heal }); if (c.heal) { if (c.mould && t.k === 'waxarmy') { const per = crowned(t), n = Math.min(5, count(b, t) + 2); t.max = Math.max(t.max, n * per); mend(b, t, 2 * per); } else mend(b, t, c.heal + (u.care || 0)); return null; }
      const d = power(b, u, t) + stab; if (u.k === 'ram') { u.hits = swing(b, u, t) + 1; u.prey = t.id; } const dead = hurt(b, t, d, u, z); if (c.sweep) for (const v of l) if (v !== t && v.k !== 'rock' && b.winner == null && b.units.includes(v)) hurt(b, v, d, u, spot(u, v)); if (dead) return null; if (c.glue && !isB(t) && !card(t).noFreeze) { t.glue = 1; ev(b, 'stun', { id: t.id, x: t.x, y: t.y, glue: true }); } if (c.stun && !isB(t) && !card(t).noFreeze) { t.stun = true; delete t.shock; ev(b, 'stun', { id: t.id, x: t.x, y: t.y }); } return null;
    }
    return 'Unknown move.';
  }
  /* Anchoron takes over the troop that called him: its life and damage on top of his own, its steps and its range */
  function rise(b, seat, u) {
    const G = graded('anchoron', levelOf(b, seat, 'anchoron')); if (u.kb) crown(u, false); b.units.splice(b.units.indexOf(u), 1); const n = { id: ++b.id, k: 'anchoron', o: seat, x: u.x, y: u.y, hp: G.hp + u.hp, max: G.hp + u.max, dmg: G.dmg + power(b, u), lv: levelOf(b, seat, 'anchoron'), range: u.range, move: u.move || card(u).move, book: true, from: u.k }; if (u.got) { n.got = u.got; n.up = u.up; n.fed = u.fed; } if (card(u).slow) { n.slow = true; n.rest = u.rest; } if (u.stun) n.stun = true;
    b.units.push(n); if (u.k === 'waxking') tune(b); for (const m of [b.moved, b.struck]) if (u.id in m) m[n.id] = m[u.id]; if (b.last === u.id) b.last = n.id; tune(b); ev(b, 'summon', { id: n.id, from: u.id, x: n.x, y: n.y });
  }
  function cast(b, seat, k, x, y, rot, two) {
    const A = k === 'portal' ? [[x, y], two] : area(b, k, x, y, rot), hit = u => u.k !== 'bell' && A.some(c => on(u, c[0], c[1])); ev(b, 'spell', { k, x, y, cells: A });
    for (const u of b.units) if (u.k === 'archmage' && u.o === seat) { const was = u.lore || [0, 0], got = lore(CARDS[k].cost).map((v, i) => Math.min(v, PEAK[i] - was[i])); if (!got[0] && !got[1]) continue; /* he knows it all */ u.lore = [was[0] + got[0], was[1] + got[1]]; u.hp += got[0]; u.max += got[0]; u.dmg += got[1]; ev(b, 'buff', { id: u.id, x: u.x, y: u.y }); }
    const l = b.units.filter(hit), Z = power0(k, levelOf(b, seat, k));
    if (k === 'bolt') l.filter(u => foes(b, u.o, seat)).forEach(u => hurt(b, u, Z.dmg)); if (k === 'dart') l.filter(u => foes(b, u.o, seat)).forEach(u => hurt(b, u, Z.dmg)); if (k === 'inferno') l.filter(u => foes(b, u.o, seat)).forEach(u => hurt(b, u, Z.dmg));
    if (k === 'quake') l.filter(u => foes(b, u.o, seat) && isB(u)).forEach(u => hurt(b, u, Z.dmg)); if (k === 'heal') l.filter(u => !foes(b, u.o, seat) && !isB(u) && !card(u).noHeal).forEach(u => mend(b, u, Z.heal));
    if (k === 'book') { const u = l.find(u => !isB(u) && !u.book && !foes(b, u.o, seat)); u.book = true; u.hp += Z.hp; u.max += Z.hp; u.dmg += Z.dmg; ev(b, 'buff', { id: u.id, x, y }); }
    if (k === 'portal') { for (const o of b.units.filter(u => u.k === 'warp' && !foes(b, u.o, seat))) { b.units.splice(b.units.indexOf(o), 1); ev(b, 'die', { id: o.id, x: o.x, y: o.y }); } for (const c of A) { const n = spawn(b, seat, 'warp', c[0], c[1]); n.hp = n.max = Z.hp; } }
    if (k === 'icewall') for (const c of A) { const n = spawn(b, seat, 'ice', c[0], c[1]); n.hp = n.max = Z.hp; n.melt = 2; }
    if (k === 'poison') b.clouds = (b.clouds || []).concat({ o: seat, at: A, left: 2, d: Z.dmg });
    if (k === 'ward') b.wards = (b.wards || []).concat({ o: seat, at: A, left: Z.turns });
    if (k === 'tornado') for (const p of pulls(b, seat, x, y)) { const u = get(b, p.id); u.x = p.to[0]; u.y = p.to[1]; ev(b, 'move', { id: u.id, path: [p.from, p.to] }); if (Z.dmg) hurt(b, u, Z.dmg); }
  }
  /* guarded walls shoot by themselves the moment an enemy troop comes into their range or fights there, once per round, or at the end of their owner's turn.
     Towers do that only once between two essence rounds; every other shot is an attack their owner makes. Either way it is one of his three actions: a free shot in the turn of somebody else is taken off his next turn (debt) */
  const inReach = (b, w, t) => t.k !== 'rock' && canHit(b, w, t) && near(b, w, t, reach(b, w)), tired = w => w.k === 'wall' ? w.shot : w.auto, tire = w => { if (w.k === 'wall') w.shot = true; else w.auto = true; };
  function fire(b, w, l) { const was = gun; gun = w.o; try { shoot(b, w, l); } finally { gun = was; } }
  function shoot(b, w, l) {
    const c = card(w); if (c.fire) { const F = line(b, w, l[0]), e = F[F.length - 1][1]; ev(b, 'shot', { id: w.id, k: w.k, x: w.x, y: w.y, tx: e[0], ty: e[1] }); F.forEach(([v, z]) => b.units.includes(v) && hurt(b, v, power(b, w), null, z)); return; } let froze = !c.all; for (const t of c.all ? l : [l[0]]) { if (!b.units.includes(t)) continue; const z = spot(w, t); ev(b, 'shot', { id: w.id, k: w.k, x: w.x, y: w.y, tx: z[0], ty: z[1] }); const by = c.splash ? b.units.filter(v => v !== t && v.k !== 'rock' && foes(b, v.o, w.o) && cells(v).some(q => Math.max(Math.abs(q[0] - z[0]), Math.abs(q[1] - z[1])) <= 1)) : []; const dead = hurt(b, t, power(b, w), null, z); if (!dead && !froze && !isB(t) && !card(t).noFreeze) { froze = true; t.stun = b.turn === t.o ? 2 : 1; t.shock = true; ev(b, 'stun', { id: t.id, x: t.x, y: t.y, shock: true }); } by.forEach(v => b.units.includes(v) && hurt(b, v, c.splash, null)); }
  }
  /* fire does not stop at the first one: every enemy on the straight line through the target burns too, as far as the fire reaches */
  const line = (b, u, t) => { const z = spot(u, cells(t).length > 1 ? { x: t.x, y: t.y, body: null, ...(q => q.length ? { x: q[0][0], y: q[0][1], body: q.slice(1) } : {})(cells(t).filter(c => near(b, u, { x: c[0], y: c[1] }, reach(b, u), card(u).fly))) } : t), L = Math.hypot(z[0] - u.x, z[1] - u.y) || 1, X = (z[0] - u.x) / L, Y = (z[1] - u.y) / L, dep = c => (c[0] - u.x) * X + (c[1] - u.y) * Y, on = v => cells(v).filter(c => dep(c) > .3 && Math.abs((c[0] - u.x) * Y - (c[1] - u.y) * X) < .4 && near(b, u, { x: c[0], y: c[1] }, reach(b, u), card(u).fly)).sort((p, q) => dep(p) - dep(q))[0]; return [[t, z]].concat(b.units.filter(v => v !== t && v.k !== 'rock' && canHit(b, u, v)).map(v => [v, on(v)]).filter(p => p[1])).sort((p, q) => dep(p[1]) - dep(q[1])); };
  const canPay = (b, w) => w.k === 'wall' || b.players[w.o].horde || (w.o === b.turn ? actsLeft(b) > 0 : (b.players[w.o].debt || 0) < RULES.acts), pay = (b, w) => { if (w.k === 'wall' || b.players[w.o].horde) return; if (w.o === b.turn) b.acts++; else b.players[w.o].debt = (b.players[w.o].debt || 0) + 1; };
  function guard(b, u) {
    if (!u || isB(u)) return; for (const w of b.units.filter(w => isB(w) && w.dmg > 0 && !tired(w) && !w.stun && foes(b, w.o, u.o))) { if (b.winner != null || !b.units.includes(u)) return; if (!b.units.includes(w) || !inReach(b, w, u) || !canPay(b, w)) continue; tire(w); pay(b, w); /* whoever comes into reach sets it off, but it shoots at the weakest one it can reach */ const l = b.units.filter(t => !isB(t) && foes(b, w.o, t.o) && inReach(b, w, t)).sort((p, q) => p.hp - q.hp || (q === u) - (p === u)); fire(b, w, l); }
  }
  /* survival: on top of the fields it holds, the castle gets essence every turn, more and more, and more actions. Every ten rounds its new troops get stronger */
  const hordeRank = r => Math.floor((r - 1) / 10), hordeIncome = b => .9 * (1.5 + b.round * .3 + Math.max(0, b.round - 15) * .3) * (1 + .9 * (b.siege - 1)), five = v => Math.round(v / 5) * 5;
  function endTurn(b) {
    /* survival with two or three: the castle answers after every single defender. Each of its troops still walks and attacks only once per round, so it keeps what they did (P.did) until the round is over */
    plus(b.players[b.turn], 'turns', 1); plus(b.players[b.turn], 'used', b.acts); const o = b.turn, H = b.siege && b.players[3], line = b.siege ? [0, 1, 2].filter(i => !b.players[i].out) : null, more = o === 3 && line && line.find(i => i > H.after);
    if (o === 3 && more != null) { H.did = { moved: b.moved, struck: b.struck }; b.turn = more; b.acts = 0; b.moved = {}; b.struck = {}; delete b.twice; b.last = null; const d = Math.min(RULES.acts, b.players[more].debt || 0); if (d) b.acts = d; delete b.players[more].debt; ev(b, 'turn', d ? { o: more, owed: d } : { o: more }); huts(b, more); return; }
    // towers and walls with archers shoot by themselves
    for (const u of b.units.filter(u => u.o === o && isB(u) && u.dmg > 0)) {
      if (b.winner != null) return;
      const wall = u.k === 'wall'; if (wall && u.shot) { delete u.shot; continue; } if (u.stun || tired(u) || !b.units.includes(u) || !canPay(b, u)) continue; const l = b.units.filter(t => (wall || !isB(t)) && inReach(b, u, t)).sort((p, q) => isB(p) - isB(q) || p.hp - q.hp); if (l.length) { if (!wall) { tire(u); pay(b, u); } fire(b, u, l); }
    }
    /* a poison cloud bites every enemy troop that is still in it at the end of its turn */
    for (const w of b.clouds || []) if (foes(b, w.o, o)) for (const u of b.units.filter(u => u.o === o && !isB(u) && cells(u).some(c => w.at.some(z => z[0] === c[0] && z[1] === c[1])))) { if (b.winner != null) return; if (!b.units.includes(u)) continue; const was = gun; gun = w.o; try { hurt(b, u, w.d, null); } finally { gun = was; } }
    b.units.forEach(u => { if (u.o === o) { delete u.glue; if (u.stun > 1) u.stun = 1; else { delete u.stun; delete u.shock; } } }); if (b.winner != null) return;
    let next = false; if (b.siege) { if (o === 3) { b.round++; next = true; b.turn = line[0]; delete H.did; } else { b.turn = 3; H.after = o; } } else { const i = b.order.indexOf(o), n = b.order.length; let k = 1; while (k < n && b.players[b.order[(i + k) % n]].out) k++; if (i + k >= n) { b.round++; next = true; } b.turn = b.order[(i + k) % n]; } b.acts = 0; b.moved = {}; b.struck = {}; delete b.twice; b.last = null; const s = b.turn, owed = Math.min(RULES.acts, b.players[s].debt || 0); if (owed) b.acts = owed; delete b.players[s].debt;
    if (b.round > RULES.rounds && !b.clocked && !b.siege) { const H = {}; b.units.forEach(u => { if (u.k === 'bell') H[side(b, u.o)] = (H[side(b, u.o)] || 0) + u.hp; }); const l = Object.entries(H).sort((p, q) => q[1] - p[1]); b.winner = l.length > 1 && l[0][1] === l[1][1] ? -1 : +l[0][0]; ev(b, 'win', { o: b.winner }); return; }
    if (next && (b.round - 1) % RULES.every === 0) { for (const k of ['wards', 'clouds']) if (b[k]) b[k] = b[k].map(w => ({ ...w, left: w.left - 1 })).filter(w => w.left > 0); for (const u of b.units.filter(u => u.k === 'ice')) if (--u.melt < 1) { b.units.splice(b.units.indexOf(u), 1); ev(b, 'die', { id: u.id, x: u.x, y: u.y }); } b.units.forEach(u => { const back = card(u).regrow; if (back && u.hp < u.max) { const v = Math.min(back, u.max - u.hp); u.hp += v; ev(b, 'heal', { id: u.id, d: v, x: u.x, y: u.y }); } delete u.auto; if (u.k === 'egg' && u.age < 7) { const d = brood(u.age + 1)[0] - brood(u.age)[0]; u.age++; u.hp += d; u.max += d; } }); const l = []; b.players.forEach((p, i) => { const q = sources(b, i), d = q.reduce((s, v) => s + v[2], 0); if (d) { p.essence += d; l.push({ o: i, d, from: q }); } }); ev(b, 'essence', { l });
      for (const u of b.units.slice()) { if (u.k === 'digger' && fieldAt(b, u.x, u.y)) u.dug = (u.dug || 0) + 1; const w = card(u).wear; if (w) { u.max -= w; gun = u.o; try { hurt(b, u, w); } finally { gun = -1; } } } }
    if (b.players[s].horde) { const P = b.players[s]; const n = line.length || 1; P.essence = Math.min(60 * b.siege, P.essence + hordeIncome(b) / n); P.acts = n < 2 ? Math.min(12, 4 + Math.floor(b.round / 3)) : Math.min(10, 3 + Math.floor(b.round / 4)); if (P.did) { b.moved = P.did.moved; b.struck = P.did.struck; } }
    ev(b, 'turn', owed ? { o: s, owed } : { o: s }); if (b.round > 1) huts(b, s);
  }
  function huts(b, s) {
    for (const u of b.units.filter(u => u.o === s)) {
      if (u.k === 'ember' && (u.age = (u.age || 0) + 1) >= 2) { const lv = levelOf(b, s, 'phoenix'), G = graded('phoenix', lv); Object.assign(u, { k: 'phoenix', hp: 15 + G.hp - CARDS.phoenix.hp, max: 15 + G.hp - CARDS.phoenix.hp, dmg: G.dmg, range: G.range, reborn: true }); if (lv > 1) u.lv = lv; delete u.age; ev(b, 'rise', { id: u.id, x: u.x, y: u.y }); }
      if (u.k === 'waxhut' && (u.brew = (u.brew || 0) + 1) % 2 === 0) { const d = DIR.map(([a, c]) => [u.x + a, u.y + c]).filter(c => MAPS[b.map].has.has(c.join()) && !at(b, c[0], c[1])).sort((p, q) => p[0] - q[0])[0]; if (d) spawn(b, s, 'waxsoldier', d[0], d[1]); }
    }
  }

  /* walking distance to a point, walls and troops count as extra steps */
  function field(b, goal, fly) { const D = new Map([[goal.join(), 0]]), q = [goal]; while (q.length) { q.sort((p, r) => D.get(p.join()) - D.get(r.join())); const [x, y] = q.shift(); for (const [dx, dy] of DIR8) { if (!fly && shut(b, x, y, dx, dy)) continue; const k = (x + dx) + ',' + (y + dy); if (!MAPS[b.map].has.has(k)) continue; const w = at(b, x + dx, y + dy), d = D.get(x + ',' + y) + 1 + (w && !fly ? w.k === 'wall' || w.k === 'rock' ? 3 : 1 : 0); if (!D.has(k) || d < D.get(k)) { D.set(k, d); q.push([x + dx, y + dy]); } } } return D; }
  /* how far every field is from the goal for this troop: what stands in the way costs extra, so it rather walks around it */
  function trek(b, u, goal) {
    const fly = card(u).fly, D = new Map([[goal.join(), 0]]), q = [[0, goal]]; while (q.length) { let i = 0; for (let j = 1; j < q.length; j++) if (q[j][0] < q[i][0]) i = j; const [d, [x, y]] = q.splice(i, 1)[0]; if (d > D.get(x + ',' + y)) continue;
      for (const [dx, dy] of DIR8) { const X = x + dx, Y = y + dy, k = X + ',' + Y; if (!MAPS[b.map].has.has(k) || !fly && shut(b, X, Y, -dx, -dy)) continue; const w = at(b, X, Y), e = d + 1 + (dx && dy ? .001 : 0) + (!w || w === u || fly || passes(b, u, w) ? 0 : isB(w) || w.k === 'wall' || w.k === 'rock' ? 12 : 3); if (!D.has(k) || e < D.get(k)) { D.set(k, e); q.push([e, [X, Y]]); } } }
    return D;
  }
  /* how long the events after number n are seen, in ms of real time */
  const STEP = 280, SEEN = { shot: 700, hit: 140, die: 140, spell: 650, spawn: 380, card: 650, heal: 200, buff: 250, up: 250, boom: 260, hatch: 700, out: 700, prize: 700, send: 700, essence: 900, turn: 260, shop: 900, join: 300, summon: 1700, swap: 500, rise: 600, seen: 200 };
  const span = (b, n) => { let ms = 0; for (const e of b.events) if (e.n > n) ms += e.t === 'move' ? (e.path.length - 1) * STEP : SEEN[e.t] || 0; return ms * RULES.pace; };
  const view = (b, seat) => ({ ...b, ...(U => U.length ? { units: b.units.filter(u => !U.includes(u)), events: b.events.filter(e => !U.some(u => u.id === e.id || u.id === e.to)) } : {})(seat < 0 ? [] : b.units.filter(u => u.veil && hidden(b, u, seat))), players: b.players.map((p, i) => i === seat ? { ...p, queue: [p.queue[0]] } : MAPS[b.map].shared && !foes(b, i, seat) ? { ...p, queue: p.queue.slice().sort() } : { ...p, essence: 0, hand: [], queue: [], kept: null }) });
  const api = { LV, gain, graded, done, encore, AGAIN, trek, PEAK, SCALES, pulls, hordeRank, CROWN, SEEN, STEP, asleep, warded, hidden, swaps, LINES, extra, mates, king, THIRST, brood, nested, under, GROUPS, actsLeft, all, flies, sees, line, held, boosts, cells, on, spot, asides, tired, hooks, count, middle, safe, sources, homeOf, fieldAt, untilEssence, near, wallCost, wallPrice, raise, lore, stepsLeft, hitsLeft, side, foes, DEFENCE, span, RULES, CARDS, WALLS, BUFFS, DECK, STARTER, MAPS, make, act, moves, targets, buffable, ridable, placeable, area, income, power, reach, view, okDeck, at, get, isB, wellAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MWB = api;
})(typeof self !== 'undefined' ? self : this);
