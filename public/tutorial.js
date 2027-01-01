/* Magic and War: the first battle. A real battle with the real rules, only set up so that it is won after a few taps. It runs in the browser alone. */
const Tut = (() => {
  const $ = i => document.getElementById(i); let api = null, on = false, w = null, at = 0, n = 0, busy = false, raf = 0, done = null;
  /* the guided part, step by step: what the coach says, the only command that counts, and where the ring points. of(sel) gives a field [x, y] or an element.
     After it comes the free part: a real fight against a real (easy) computer player, where the coach only gives tips */
  const unit = k => w.units.find(u => u.mk === k), hand = k => document.querySelector(`#wHand [data-h] canvas[data-k=${k}]`), has = (s, k) => s && s.t === 'unit' && unit(k) && s.id === unit(k).id, place = u => u && [u.x, u.y], card = s => s && s.t === 'card', bell = o => w.units.find(u => u.k === 'bell' && u.o === o);
  const STEPS = [
    { t: 'This is <b>your bell</b>. If its life drops to 0, you lose. Protect it!', go: 'Next', of: () => place(bell(0)) },
    { t: 'And this is the <b>enemy bell</b>. Break it and you win. Your troops have to get there.', go: 'Let’s go', of: () => place(bell(1)) },
    { t: s => card(s) ? 'New troops start in <b>your base</b>. Tap a glowing field.' : 'Every card costs <b>essence</b>, the number in its corner. Heart is life, sword is damage. Tap your <b>Knight</b>.', ok: m => m.a === 'card' && w.players[0].hand[m.i] === 'knight', of: s => card(s) ? [3, 5] : hand('knight'), no: 'Place your Knight first.' },
    { t: s => has(s, 'wolf') ? 'White fields: he can walk there. Send him onto the <b>crystal</b>.' : 'Your essence is gone. You get more from <b>crystals</b>, but only while a troop stands on them. Tap your <b>Wolf</b>.', ok: m => m.a === 'move' && m.id === unit('wolf').id && m.x === 8 && m.y === 5, of: s => has(s, 'wolf') ? [8, 5] : place(unit('wolf')), no: 'Send the Wolf onto the crystal in the middle.' },
    { t: s => has(s, 'archer') ? 'The arrow does 10 damage and the Bandit has 10 life. Tap <b>him</b>!' : 'A Bandit is coming. Most troops only hit the field next to them, but your <b>Archer</b> shoots 2 fields far. Tap the Archer.', ok: m => m.a === 'hit' && m.id === unit('archer').id, of: s => place(unit(has(s, 'archer') ? 'foe' : 'archer')), no: 'Shoot the Bandit with your Archer.' },
    { t: 'Every step and every attack costs <b>1 action</b>. You have 3 per turn, one troop can even use all of them, cards are free of actions. <b>End your turn</b> and see what the enemy does.', ok: m => m.a === 'end', of: () => $('endT') },
    { t: s => card(s) ? 'He is weak up close, so keep him behind others. Place him in your base.' : 'Every third round is an <b>essence round</b>: 2 for you, 2 more from your crystal. Spend it on the <b>Mage</b>, he hits hard from afar.', ok: m => m.a === 'card' && w.players[0].hand[m.i] === 'mage', of: s => card(s) ? [3, 4] : hand('mage'), no: 'Play the Mage first.' },
    { t: s => has(s, 'archer') ? 'He has 15 life, your arrow does 10. Shoot him anyway!' : 'That Wolf bit yours: only 5 life left! Alone nobody can stop him now, but <b>two together</b> can. Start with the <b>Archer</b>.', ok: m => m.a === 'hit' && m.id === unit('archer').id, of: s => place(unit(has(s, 'archer') ? 'foe2' : 'archer')), no: 'Attack the enemy Wolf with your Archer.' },
    { t: s => has(s, 'wolf') ? 'Bite back!' : 'Now finish him with your <b>Wolf</b>.', ok: m => m.a === 'hit' && m.id === unit('wolf').id, of: s => place(unit(has(s, 'wolf') ? 'foe2' : 'wolf')), no: 'Attack with your Wolf.' },
    { t: 'Well fought! Now <b>you</b> are in command. Bring your Dragon and the others to the enemy bell and break it. The enemy fights back!', go: 'I am ready', of: () => place(unit('dragon')), free: true }
  ];
  function setup(name, crest) {
    w = MWB.make('duel', [{ name, crest, deck: MWB.STARTER }, { name: 'Bandit camp', crest: crest === 'eye' ? 'flame' : 'eye', deck: MWB.STARTER }]); w.seat = 0; w.theme = 0; w.left = 9e6; w.clocks = null; w.turn = 0; w.round = MWB.RULES.every; w.units = w.units.filter(u => u.k !== 'wall' || u.o === 0);
    const b = bell(1); b.hp = 30; const [P, E] = w.players; P.essence = 3; P.hand = ['knight', 'mage', 'waxsoldier']; P.queue = ['digger', 'archer', 'wolf', 'catapult', 'dragon']; E.essence = 0; E.hand = ['bandit', 'waxsoldier', 'archer']; E.queue = ['wolf', 'shield', 'bat', 'miner', 'digger'];
    const put = (mk, k, o, x, y, hp) => { const c = MWB.CARDS[k]; w.units.push({ id: ++w.id, k, o, x, y, hp: hp || c.hp, max: c.hp, dmg: c.dmg, range: c.range, mk }); }; put('wolf', 'wolf', 0, 6, 5); put('archer', 'archer', 0, 9, 4); put('foe', 'bandit', 1, 11, 4, 10); put('foe2', 'wolf', 1, 11, 5); put('dragon', 'dragon', 0, 11, 6);
  }
  const copy = () => JSON.parse(JSON.stringify(w)), push = () => MWWar.show({ ...copy(), left: 9e6 }, 'tutorial', 1e12, true);
  function begin(o) { if (on) return; done = o.done; on = true; at = 0; n++; busy = false; document.body.classList.add('tut'); setup(o.name, o.crest); push(); $('coach').hidden = false; shown = seen = ''; cancelAnimationFrame(raf); raf = requestAnimationFrame(look); }
  function stop(won) { if (!on) return; on = false; cancelAnimationFrame(raf); $('coach').hidden = $('cring').hidden = true; document.body.classList.remove('tut'); MWWar.show(null); done(won); }
  const later = (f, ms) => { const my = n; setTimeout(() => { if (on && n === my) f(); }, ms); };
  /* plays a list of enemy commands, each after the one before has been seen, then ends the enemy turn */
  function enemy(list) {
    busy = true; let from = w.n - 1, i = 0; const next = () => { const wait = MWB.span(w, from); from = w.n; later(() => { if (w.winner != null) return over(); if (i < list.length) { MWB.act(w, 1, list[i++]); push(); return next(); } MWB.act(w, 1, { a: 'end' }); push(); later(() => { busy = false; }, Math.min(6000, MWB.span(w, from) * .8)); }, wait + 500); }; next();
  }
  function over() {
    busy = true; if (w.winner === 0) return later(() => stop(true), 4200);
    later(() => { api.toast('Your bell has fallen. Try again, you can do it!'); w = JSON.parse(saved); n++; busy = false; moved = Date.now(); MWWar.show(null); push(); }, 3600);
  }
  /* the battle sends its commands here instead of to the server */
  function send(m) {
    if (m.type === 'leave') { stop(false); return 0; } if (m.type !== 'play') return 0; const s = STEPS[at], c = m.cmd; if (busy) return 0;
    if (s && !s.ok) return 0; if (s && !s.ok(c)) { api.toast(s.no || 'Follow the ring first.'); setTimeout(push, 0); return 0; } const e = MWB.act(w, 0, c); if (e) { if (!s) api.toast(e, true); return 0; } moved = Date.now(); setTimeout(push, 0);
    if (s) { Art.toll([392, 392, 392, 440, 494, 523, 587, 659, 698, 784][at], .3, 1.4); at++; } if (w.winner != null) { over(); return 0; }
    if (c.a === 'end') { let l; if (s) { const f = unit('foe2'), t = unit('wolf'); l = [{ a: 'move', id: f.id, x: 9, y: 6 }, { a: 'hit', id: f.id, to: t.id }]; } else { const t0 = Date.now(), think = MWBot.turn(w, 1, MWBot.SKILL.easy, () => Date.now() - t0 > 250); let r = think.next(); while (!r.done) r = think.next(); l = r.value.map(x => x.m || x).filter(x => x.a !== 'end'); } enemy(l); }
    return 0;
  }
  let saved = '', moved = 0;
  /* the free part: one short tip that fits the moment, and a ring once somebody hesitates */
  function tip() {
    const mine = w.units.filter(u => u.o === 0 && !MWB.isB(u)), foes = w.units.filter(u => u.o === 1), B = bell(1), acts = MWB.actsLeft(w), P = w.players[0], wait = Date.now() - moved > 9000, near = foes.find(u => u.k !== 'bell' && Math.max(Math.abs(u.x - 0), Math.abs(u.y - 5)) <= 4), can = mine.filter(u => MWB.hitsLeft(w, u) > 0 && MWB.targets(w, u).some(t => t.o === 1)), on = can.find(u => MWB.targets(w, u).includes(B)), play = P.hand.findIndex(k => MWB.CARDS[k].cost <= P.essence && MWB.CARDS[k].kind !== 'spell'), go = mine.filter(u => MWB.stepsLeft(w, u) > 0 && MWB.moves(w, u).size);
    if (on) return ['The <b>bell</b> is in reach. Hit it!', place(on)]; if (near && can.length) return ['An enemy is close to <b>your bell</b>. Stop him!', wait && place(can[0])]; if (can.length) return ['You can <b>attack</b> somebody. Red marks show who is in reach.', wait && place(can[0])];
    if (play >= 0) return [`You have ${P.essence} essence. <b>Play a card</b>, more troops mean more pressure.`, wait && document.querySelector(`#wHand [data-h="${play}"]`)]; if (acts > 0 && go.length) { const u = go.find(u => u.mk === 'dragon') || go.sort((a, b) => b.x - a.x)[0]; return [u.k === 'dragon' ? 'Your <b>Dragon</b> flies over everything, only shooters can hurt him. Move on!' : `${acts} action${acts > 1 ? 's' : ''} left. <b>Move closer</b> to the enemy bell.`, wait && place(u)]; }
    return [acts > 0 ? 'Nothing left to do. <b>End your turn.</b>' : 'All 3 actions used. <b>End your turn.</b>', $('endT')];
  }
  let shown = '', seen = '';
  function look() {
    raf = requestAnimationFrame(look); const ring = $('cring'), co = $('coach'), free = at >= STEPS.length, T = free && !busy && w.winner == null && w.turn === 0 ? tip() : null, s = free ? T && { t: T[0], of: () => T[1] } : STEPS[at]; if (!s || busy) { ring.hidden = true; co.classList.add('off'); return; } co.classList.remove('off');
    const sel = MWWar.sel(), h = typeof s.t === 'function' ? s.t(sel) : s.t, k = at + h; if (k !== shown) { shown = k; $('coachT').innerHTML = Lang.t(h); $('coachB').hidden = !s.go; if (s.go) $('coachB').textContent = s.go; co.classList.remove('pop'); void co.offsetWidth; co.classList.add('pop'); $('coachN').style.setProperty('--w', `${at / STEPS.length * 100}%`); }
    const o = s.of(sel); let r = null; if (Array.isArray(o)) { if (at + '' + o !== seen) { seen = at + '' + o; MWWar.focus(o[0], o[1]); } const p = MWWar.where(o[0], o[1]); if (p) { const z = p[2] * 1.16; r = [p[0] - z / 2, p[1] - z / 2, z, z]; } } else if (o) { const e = o.closest('button') || o, q = e.getBoundingClientRect(); r = [q.left - 5, q.top - 5, q.width + 10, q.height + 10]; }
    ring.hidden = !r; if (r) ring.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
    /* the coach stands where he does not cover the ring */
    const H = co.offsetHeight, foe = $('wFoe').getBoundingClientRect(), dock = $('wHand').getBoundingClientRect(), wide = innerWidth > innerHeight && innerHeight < 521, top = (wide ? 8 : foe.bottom + 10), low = (wide ? innerHeight : Math.min(dock.top, $('wOwn').getBoundingClientRect().top)) - H - 14, hides = y => r && r[1] < y + H + 26 && r[1] + r[3] > y - 26 && Math.abs(r[0] + r[2] / 2 - innerWidth / 2) < co.offsetWidth / 2 + r[2] / 2; co.style.top = (hides(top) ? low : top) + 'px';
  }
  function init(a) { api = a; $('coachB').addEventListener('click', () => { if (on && STEPS[at] && STEPS[at].go) { if (STEPS[at].free) { saved = JSON.stringify(w); moved = Date.now(); } at++; Art.toll(392, .3, 1.4); } }); $('coachX').addEventListener('click', () => stop(false)); }
  return { init, begin, send, _w: () => w, get on() { return on; } };
})();
