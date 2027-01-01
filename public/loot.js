/* Magic and War: the card collection. Rarities, levels, packs, coins, golden jokers, platinum and what a match is worth. Pure functions on plain data;
   the server decides everything, the browser only keeps the signed result. Nothing here can be bought. */
(function (root) {
  const B = typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.MWB, { CARDS } = B;
  const RAR = {
    common: { name: 'Common', steps: [1, 4, 10, 20], back: 4, c: '#9fb8b6', l: 'waxsoldier bat archer bandit shield wolf repair miner knight crossbow waxarcher digger dart minigolem' },
    rare: { name: 'Rare', steps: [1, 3, 8, 15], back: 8, c: '#4aa3ff', l: 'longbow powder waxgiant waxmage candlemaker quake tornado waxarmy bear mage catapult olddragon bowtower firetower heal berserker builder icewall' },
    epic: { name: 'Epic', steps: [1, 3, 6, 11], back: 20, c: '#c06bff', l: 'icemage harpoon tesla bolt waxdragon giant healer dragon ram waxhut inferno ward factory poacher banner samurai colossus necro assassin swapper poison troll' },
    legendary: { name: 'Legendary', steps: [1, 2, 4, 7], back: 50, c: '#ffb52e', l: 'waxking mountain book egg alpha archmage black golem anchoron phoenix portal' }
  };
  /* steps: copies for level 1, 2, 3 and platinum. back: coins for a copy that is not needed any more */
  const RK = Object.keys(RAR), OF = {}; for (const r of RK) for (const k of RAR[r].l.split(' ')) OF[k] = r;
  const ALL = Object.keys(CARDS).filter(k => !CARDS[k].token); for (const k of ALL) if (!OF[k]) OF[k] = 'rare'; // a card that is new in the game and not sorted yet
  const G = B.GROUPS, has = s => k => s.split(' ').includes(k);
  /* cost: what a pack costs in coins; coins only come from battles, never from money */
  /* w: chances of the four rarities for every card. floor: at least one card of this rarity. joker, gold: chance that the pack also holds one */
  const PACKS = {
    bell: { name: 'Bell Pack', n: 5, w: [0, 60, 34, 6], floor: 'epic', fresh: true, text: 'Your welcome gift. Every card in it is new.' },
    iron: { name: 'Wood Pack' /* called iron in older collections, so the key stays */, n: 3, cost: 40, w: [84, 14.2, 1.5, .3] },
    bronze: { name: 'Bronze Pack', n: 4, cost: 90, w: [65, 28.5, 5.5, 1], floor: 'rare', gold: .008 },
    gold: { name: 'Gold Pack', n: 5, cost: 230, w: [43, 40, 14.4, 2.6], floor: 'epic', gold: .035 },
    dragon: { name: 'Dragon Pack', n: 6, cost: 650, w: [0, 60, 33, 7], floor: 'legendary', gold: .1 },
    wax: { name: 'Wax Pack', n: 4, cost: 130, w: [55, 31, 11.5, 2.5], only: k => !!CARDS[k].wax || k === 'waxhut', gold: .015, text: 'Only cards of the Wax King.' },
    beast: { name: 'Beast Pack', n: 4, cost: 130, w: [55, 31, 11.5, 2.5], only: k => has(G.beast)(k) || ['poacher', 'egg'].includes(k), gold: .015, text: 'Only beasts, dragons and their trainer.' },
    arcane: { name: 'Arcane Pack', n: 4, cost: 130, w: [43, 37, 16, 4], only: k => CARDS[k].kind === 'spell' || has(G.mage)(k), gold: .015, text: 'Only spells and wizards.' }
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
    const draw = r => { let l = pool(r); for (let i = RK.indexOf(r); !l.length && i > 0;) l = pool(RK[--i]); if (!l.length) l = ALL.filter(k => !P.only || P.only(k)); const u = l.filter(k => !got.has(k)); if (u.length) l = u; const miss = l.filter(k => !own(s, k)), open = l.filter(k => !plat(s, k)); if (P.fresh) { if (miss.length) l = miss; } else if (miss.length && rnd() < .5) l = miss; else if (open.length) l = open; const k = pick(l, rnd); got.add(k); out.push(add(s, k)); };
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
  /* coins: by how good the battle was and how strong the opponent. A lost one pays two thirds of it, a broken bell pays extra */
  const PAY = { easy: 10, normal: 20, hard: 35, master: 65, human: 35 }, TIMES = { D: .2, C: .5, B: 1, A: 1.4, S: 2 }, earn = (s, n) => { s.m = Math.min(999999, s.m + n); s.n++; }, siegeCoins = r => r < 5 ? 0 : Math.round(Math.min(r, 80));
  const coins = (grade, foe, foes = 1, won = true) => Math.round(PAY[foe] * TIMES[grade] * [1, 1, 1.3, 1.6][Math.min(3, foes)] * (won ? 1 : .67)), bounty = (foe, n) => Math.round(PAY[foe] * .4 * n);
  /* the secret code: every card that is still missing, one copy each. Gives how many were new */
  const unlock = (s, one) => { const l = ALL.filter(k => !own(s, k) && (!one || k === one)); for (const k of l) s.c[k] = 1; if (l.length) s.n++; return l.length; };
  const give = (s, l) => { for (const k of l) s.p[k] = Math.min(999, (s.p[k] || 0) + 1); s.n++; };

  /* how good a battle was, from what the player did in it. m: { won, dealt, taken, cured, bell: 0..1 life left of the own bell, rung: 0..1 damage done to an enemy bell, round, busy: actions per turn, foe: easy|normal|hard|master|human, left: the opponent quit, fake: no real fight }
     Up to 100 points. Short battles can never be great ones, whatever happened in them */
  const FOE = { easy: 2, normal: 8, hard: 12, master: 15, human: 15 }, FOEN = { easy: 'Easy bots', normal: 'Normal bots', hard: 'Hard bots', master: 'Master bots', human: 'Real opponents' }, GR = 'DCBAS', to1 = v => Math.max(0, Math.min(1, v)), least = (a, b) => GR.indexOf(a) < GR.indexOf(b) ? a : b;
  function rate(m) {
    const l = [['Damage', 30 * to1((m.dealt + Math.min(m.cured / 2, m.dealt * .3)) / 300), 30], ['Fight', 20 * to1(m.dealt / Math.max(1, m.dealt + m.taken) * 1.5), 20], ['Bells', m.won ? 12 + 8 * to1(m.bell) : 16 * to1(m.rung), 20], ['Length', 15 * to1((m.round - 5) / 20) * to1(m.busy / 1.2), 15], [FOEN[m.foe], FOE[m.foe], 15]].map(([n, v, t]) => [n, Math.round(v), t]), sum = l.reduce((a, b) => a + b[1], 0);
    let grade = sum >= 88 ? 'S' : sum >= 67 ? 'A' : sum >= 49 ? 'B' : sum >= 30 ? 'C' : 'D'; grade = least(grade, m.round < 6 ? 'D' : m.round < 10 ? 'C' : m.round < 15 ? 'B' : m.round < 24 ? 'A' : 'S'); grade = least(grade, m.foe === 'easy' ? 'B' : m.foe === 'normal' || !m.won ? 'A' : 'S'); if (m.left && m.rung < .5) grade = least(grade, 'B'); if (m.fake) grade = least(grade, 'C'); return { grade, sum, l };
  }
  /* the packs of a battle. A loser gets what one grade less is worth */
  function prize(grade, foe, won = true, rnd = Math.random) {
    const g = GR.indexOf(grade) - (won ? 0 : 1), v = rnd(); if (g < 1) return []; if (foe === 'easy') return v < [0, .2, .6][Math.min(2, g)] ? ['iron'] : [];
    const l = g === 1 ? v < (won ? .35 : .5) ? ['iron'] : [] : g === 2 ? [v < (won ? .25 : .5) ? 'bronze' : 'iron'] : g === 3 ? [v < .2 ? 'gold' : 'bronze'] : v < .07 ? ['dragon'] : v < .65 ? ['gold'] : ['bronze', 'bronze'];
    if (l[0] === 'bronze' && rnd() < .2) l[0] = pick(THEMED, rnd); return l;
  }
  /* survival has no end but defeat: here the rounds count */
  const siege = r => r >= 60 ? ['dragon', 'bronze'] : r >= 45 ? ['gold', 'gold'] : r >= 32 ? ['gold'] : r >= 22 ? ['bronze', 'iron'] : r >= 15 ? ['bronze'] : r >= 8 ? ['iron'] : [], siegeGrade = r => r >= 45 ? 'S' : r >= 32 ? 'A' : r >= 15 ? 'B' : r >= 8 ? 'C' : 'D';
  const api = { RAR, RK, OF, ALL, PACKS, START, fresh, mend, own, need, plat, shine, count, closed, open, joker, unlock, give, buy, PAY, bounty, coins, siegeCoins, earn, step, level, levels, rate, prize, siege, siegeGrade };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MWL = api;
})(typeof window !== 'undefined' ? window : globalThis);
