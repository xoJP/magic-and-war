/* Magic and War: the card collection. Rarities, levels, packs, coins, golden jokers, platinum and what a match is worth. Pure functions on plain data;
   the server decides everything, the browser only keeps the signed result. Nothing here can be bought. */
(function (root) {
  const B = typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.MWB, { CARDS } = B;
  const RAR = {
    common: { name: 'Common', steps: [1, 4, 10, 20], back: 4, c: '#9fb8b6', l: 'waxsoldier bat archer bandit shield wolf repair miner knight crossbow waxarcher digger dart minigolem' },
    rare: { name: 'Rare', steps: [1, 3, 8, 15], back: 8, c: '#4aa3ff', l: 'longbow powder waxgiant waxmage candlemaker quake tornado waxarmy bear mage catapult olddragon bowtower firetower heal berserker builder' },
    epic: { name: 'Epic', steps: [1, 3, 6, 11], back: 20, c: '#c06bff', l: 'icemage harpoon tesla bolt waxdragon giant healer dragon ram waxhut inferno factory poacher banner samurai colossus necro' },
    legendary: { name: 'Legendary', steps: [1, 2, 4, 7], back: 50, c: '#ffb52e', l: 'waxking mountain book egg alpha archmage black golem anchoron' }
  };
  /* steps: copies for level 1, 2, 3 and platinum. back: coins for a copy that is not needed any more */
  const RK = Object.keys(RAR), OF = {}; for (const r of RK) for (const k of RAR[r].l.split(' ')) OF[k] = r;
  const ALL = Object.keys(CARDS).filter(k => !CARDS[k].token); for (const k of ALL) if (!OF[k]) OF[k] = 'rare'; // a card that is new in the game and not sorted yet
  const G = B.GROUPS, has = s => k => s.split(' ').includes(k);
  /* cost: what a pack costs in coins; coins only come from battles, never from money */
  /* w: chances of the four rarities for every card. floor: at least one card of this rarity. joker, gold: chance that the pack also holds one */
  const PACKS = {
    bell: { name: 'Bell Pack', n: 5, w: [0, 60, 34, 6], floor: 'epic', fresh: true, text: 'Your welcome gift. Every card in it is new.' },
    iron: { name: 'Wood Pack' /* called iron in older collections, so the key stays */, n: 3, cost: 40, w: [80, 17, 2.5, .5], gold: .015 },
    bronze: { name: 'Bronze Pack', n: 4, cost: 75, w: [60, 31, 7.5, 1.5], floor: 'rare', gold: .04 },
    gold: { name: 'Gold Pack', n: 5, cost: 190, w: [38, 41, 17.5, 3.5], floor: 'epic', gold: .1 },
    dragon: { name: 'Dragon Pack', n: 6, cost: 450, w: [0, 54, 36, 10], floor: 'legendary', gold: .25 },
    wax: { name: 'Wax Pack', n: 4, cost: 110, w: [48, 32, 15, 5], only: k => !!CARDS[k].wax || k === 'waxhut', joker: .14, gold: .09, text: 'Only cards of the Wax King.' },
    beast: { name: 'Beast Pack', n: 4, cost: 110, w: [48, 32, 15, 5], only: k => has(G.beast)(k) || ['poacher', 'egg'].includes(k), joker: .14, gold: .09, text: 'Only beasts, dragons and their trainer.' },
    arcane: { name: 'Arcane Pack', n: 4, cost: 110, w: [34, 38, 21, 7], only: k => CARDS[k].kind === 'spell' || has(G.mage)(k), joker: .14, gold: .09, text: 'Only spells and wizards.' }
  }, THEMED = ['wax', 'beast', 'arcane'];
  const START = B.STARTER, uid = rnd => Array.from({ length: 16 }, () => (rnd() * 36 | 0).toString(36)).join('');
  /* s.c: copies of every card, s.p: closed packs, s.g: golden jokers, s.m: coins, s.t: tutorial done, s.x: platinum cards shown in their normal look, s.w: wins, s.o: packs opened, s.n: number of the last change */
  const fresh = (rnd = Math.random) => ({ v: 1, u: uid(rnd), n: 1, c: Object.fromEntries(START.map(k => [k, 1])), p: {}, m: 0, g: 0, t: 0, w: 0, x: [] });
  const num = (v, top) => Number.isSafeInteger(v) && v > 0 ? Math.min(v, top) : 0;
  const mend = s => { if (!s || s.v !== 1 || typeof s.u !== 'string' || !/^[a-z0-9]{16}$/.test(s.u) || !num(s.n, 1e12)) return null; const o = { v: 1, u: s.u, n: s.n, c: {}, p: {}, m: Math.min(999999, num(s.m, 999999) + num(s.j, 9999) * 40) /* the old common jokers became coins */, g: num(s.g, 9999), t: s.t ? 1 : 0, w: num(s.w, 1e7), o: num(s.o, 1e7), x: [] }; for (const k of ALL) { const n = num(s.c && s.c[k], 999); if (n || START.includes(k)) o.c[k] = n || 1; } for (const k in PACKS) { const n = num(s.p && s.p[k], 999); if (n) o.p[k] = n; } if (Array.isArray(s.x)) o.x = s.x.filter(k => OF[k] && ALL.includes(k)); return o; };
  const own = (s, k) => !!(s && s.c[k]), step = (k, i) => RAR[OF[k]].steps[i], need = k => step(k, 3), level = (s, k) => { const n = s && s.c[k] || 0; return !n ? 0 : n >= step(k, 2) ? 3 : n >= step(k, 1) ? 2 : 1; }, levels = s => Object.fromEntries(ALL.map(k => [k, level(s, k)]).filter(l => l[1] > 1)), plat = (s, k) => !!s && (s.c[k] || 0) >= need(k), shine = s => ALL.filter(k => plat(s, k) && !s.x.includes(k));
  const count = s => ALL.filter(k => own(s, k)).length, closed = s => Object.values(s.p).reduce((a, b) => a + b, 0);
  const pick = (l, rnd) => l[rnd() * l.length | 0];
  /* one copy more. up: the level it reached with it; a copy of a platinum card turns into coins */
  function add(s, k) { const was = s.c[k] || 0, back = RAR[OF[k]].back; if (was >= need(k)) { s.m = Math.min(999999, s.m + back); return { k, n: was, isNew: false, plat: false, coins: back }; } const n = s.c[k] = was + 1, r = { k, n, isNew: !was, plat: n === need(k) }; if (n === step(k, 1)) r.up = 2; if (n === step(k, 2)) r.up = 3; return r; }
  /* opens one pack: changes s and says what was inside. Cards that are missing or still on their way to platinum come first */
  function open(s, id, rnd = Math.random) {
    if (!Object.hasOwn(PACKS, id) || !Object.hasOwn(s.p, id)) return null; const P = PACKS[id]; s.o = (s.o || 0) + 1; if (!--s.p[id]) delete s.p[id];
    const pool = r => ALL.filter(k => OF[k] === r && (!P.only || P.only(k))), out = [], got = new Set();
    const draw = r => { let l = pool(r); for (let i = RK.indexOf(r); !l.length && i > 0;) l = pool(RK[--i]); if (!l.length) l = ALL.filter(k => !P.only || P.only(k)); const u = l.filter(k => !got.has(k)); if (u.length) l = u; const miss = l.filter(k => !own(s, k)), open = l.filter(k => !plat(s, k)); if (P.fresh) { if (miss.length) l = miss; } else if (miss.length && rnd() < .6) l = miss; else if (open.length) l = open; const k = pick(l, rnd); got.add(k); out.push(add(s, k)); };
    const roll = () => { let v = rnd() * P.w.reduce((a, b) => a + b, 0); for (let i = 0; i < 4; i++) if ((v -= P.w[i]) < 0) return i; return 0; };
    const rs = Array.from({ length: P.n }, roll), f = RK.indexOf(P.floor); if (f > 0 && !rs.some(r => r >= f)) rs[rs.indexOf(Math.min(...rs))] = f; rs.sort((a, b) => a - b).forEach(r => draw(RK[r]));
    /* new cards come easily: as long as something is missing, every pack holds at least one new card */
    if (!out.some(x => x.isNew)) { const miss = ALL.filter(k => !own(s, k) && (!P.only || P.only(k))), all = miss.length ? miss : ALL.filter(k => !own(s, k)); if (all.length) { const low = Math.min(...all.map(k => RK.indexOf(OF[k]))), x = out[0]; if (x.coins) s.m -= x.coins; else if (!--s.c[x.k]) delete s.c[x.k]; out[0] = add(s, pick(all.filter(k => RK.indexOf(OF[k]) === low), rnd)); } }
    if (rnd() < (P.gold || 0)) { s.g++; out.push({ joker: 'gold' }); }
    s.n++; return out;
  }
  /* a golden joker brings any card you miss; once you have them all it is one copy of a card you choose */
  function joker(s, k) { if (!ALL.includes(k)) return 'No such card.'; if (!s.g) return 'You have no Golden Joker.'; if (own(s, k) && count(s) < ALL.length) return 'You already have this card. A Golden Joker brings you a new one.'; if (plat(s, k)) return 'This card is already platinum.'; s.g--; s.n++; return add(s, k); }
  function buy(s, id) { const P = Object.hasOwn(PACKS, id) && PACKS[id]; if (!P || !P.cost) return 'No such pack.'; if (s.m < P.cost) return 'Not enough coins. Win battles to earn some.'; if ((s.p[id] || 0) >= 999) return 'You cannot carry more of these.'; s.m -= P.cost; s.p[id] = (s.p[id] || 0) + 1; s.n++; return null; }
  /* coins for a win: a normal player beats Easy nearly always, Normal every second time, Hard about one time in five and Master hardly ever, so every level is worth about the same time.
     The grade changes it a little, more opponents at once bring more. A battle that was fought to the end but lost still gives a fifth */
  const PAY = { easy: 10, normal: 20, hard: 40, master: 75, human: 40 }, TIMES = { C: .75, B: 1, A: 1.25, S: 1.5 }, coins = (grade, foe, foes = 1) => Math.round(PAY[foe] * TIMES[grade] * [1, 1, 1.3, 1.6][Math.min(3, foes)]), solace = foe => Math.round(PAY[foe] / 5), siegeCoins = r => r < 5 ? 0 : Math.round(Math.min(r, 80) * 1.3), earn = (s, n) => { s.m = Math.min(999999, s.m + n); s.n++; };
  const give = (s, l) => { for (const k of l) s.p[k] = Math.min(999, (s.p[k] || 0) + 1); s.n++; };

  /* what a match is worth. m: { bell: 0..1 life left of the own bell, slain, fallen, round, foe: easy|normal|hard|master|human } */
  const FOE = { easy: 4, normal: 12, hard: 20, master: 25, human: 25 }, FOEN = { easy: 'Easy bots', normal: 'Normal bots', hard: 'Hard bots', master: 'Master bots', human: 'Real opponents' };
  function rate(m) {
    const l = [['Your bell', Math.round(35 * Math.max(0, Math.min(1, m.bell))), 35], ['Fighting', Math.round(25 * m.slain / Math.max(4, m.slain + m.fallen)), 25], ['Speed', Math.round(15 * Math.max(0, Math.min(1, (32 - m.round) / 22))), 15], [FOEN[m.foe], FOE[m.foe], 25]];
    const sum = l.reduce((a, b) => a + b[1], 0); let grade = sum >= 80 ? 'S' : sum >= 62 ? 'A' : sum >= 44 ? 'B' : 'C'; if (m.foe === 'easy' && 'SA'.includes(grade)) grade = 'B'; if (m.foe === 'normal' && grade === 'S') grade = 'A'; return { grade, sum, l };
  }
  /* the harder the opponent, the more there is: Easy only ever gives one small pack, S is only possible from Hard on */
  const MORE = { hard: ['iron'], master: ['bronze', 'iron'], human: ['bronze'] };
  function prize(grade, foe, rnd = Math.random) {
    if (foe === 'easy') return [grade !== 'C' && rnd() < .35 ? 'bronze' : 'iron'];
    let l = grade === 'S' ? rnd() < .16 ? ['dragon', 'bronze'] : ['gold', 'bronze'] : grade === 'A' ? rnd() < .35 ? ['gold'] : ['bronze', 'iron'] : grade === 'B' ? rnd() < .25 ? ['iron', 'iron'] : ['bronze'] : ['iron'];
    l = l.concat(MORE[foe] || []); if (rnd() < .3) { const i = l.findIndex(k => k === 'bronze' || k === 'iron'); if (i >= 0) l[i] = pick(THEMED, rnd); } return l;
  }
  /* survival has no end but defeat: here the rounds count */
  const siege = r => r >= 60 ? ['dragon', 'gold', 'bronze'] : r >= 45 ? ['dragon', 'bronze'] : r >= 32 ? ['gold', 'bronze'] : r >= 22 ? ['gold'] : r >= 15 ? ['bronze', 'iron'] : r >= 10 ? ['bronze'] : r >= 5 ? ['iron'] : [], siegeGrade = r => r >= 45 ? 'S' : r >= 22 ? 'A' : r >= 10 ? 'B' : 'C';
  const api = { RAR, RK, OF, ALL, PACKS, START, fresh, mend, own, need, plat, shine, count, closed, open, joker, give, buy, PAY, solace, coins, siegeCoins, earn, step, level, levels, rate, prize, siege, siegeGrade };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MWL = api;
})(typeof window !== 'undefined' ? window : globalThis);
