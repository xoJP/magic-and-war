/* Magic and War: the first battle. A real battle with the real rules, only set up so that it is won after a few taps. It runs in the browser alone. */
const Tut = (() => {
  const $ = i => document.getElementById(i); let api = null, on = false, w = null, at = 0, n = 0, busy = false, raf = 0, done = null;
  /* every step: what the coach says, the only command that counts, and where the ring points. of(sel) gives a field [x, y] or an element */
  const unit = k => w.units.find(u => u.mk === k), hand = k => document.querySelector(`#wHand [data-h] canvas[data-k=${k}]`), has = (s, k) => s && s.t === 'unit' && unit(k) && s.id === unit(k).id;
  const STEPS = [
    { t: 'Every player guards a bell. <b>Break the enemy bell</b> and you win!', go: 'Let’s go', of: () => { const b = w.units.find(u => u.k === 'bell' && u.o === 1); return [b.x, b.y]; } },
    { t: s => s && s.t === 'card' ? 'Now tap a <b>glowing field</b> to place him.' : 'Cards cost <b>essence</b>. Tap your <b>Knight</b>.', ok: m => m.a === 'card' && w.players[0].hand[m.i] === 'knight', of: s => s && s.t === 'card' ? [3, 5] : hand('knight') },
    { t: s => has(s, 'wolf') ? 'Walk onto the <b>crystal</b>. Troops on it earn you essence.' : 'Nice! Now tap your <b>Wolf</b>.', ok: m => m.a === 'move' && m.id === unit('wolf').id && m.x === 8 && m.y === 5, of: s => has(s, 'wolf') ? [8, 5] : [unit('wolf').x, unit('wolf').y], no: 'Walk onto the crystal in the middle.' },
    { t: s => has(s, 'archer') ? 'Tap the <b>Bandit</b> to shoot him.' : 'An enemy! Tap your <b>Archer</b>.', ok: m => m.a === 'hit' && m.id === unit('archer').id, of: s => { const u = unit(has(s, 'archer') ? 'foe' : 'archer'); return u && [u.x, u.y]; }, no: 'Shoot the Bandit with your Archer.' },
    { t: 'Got him! Walking and attacking cost <b>actions</b>. You have 3 every turn. <b>End your turn.</b>', ok: m => m.a === 'end', of: () => $('endT') },
    { t: s => has(s, 'dragon') ? 'Fly closer to the bell.' : 'Your crystal paid off: <b>more essence</b> for new cards! Now tap your <b>Dragon</b>.', ok: m => m.a === 'move' && m.id === unit('dragon').id && m.x === 14 && m.y === 5, of: s => has(s, 'dragon') ? [14, 5] : [unit('dragon').x, unit('dragon').y], no: 'Fly right in front of the enemy bell.' },
    { t: s => has(s, 'dragon') ? 'Burn it down! Tap the <b>bell</b>.' : 'A troop can walk <b>and</b> attack in one turn. Tap your <b>Dragon</b> again.', ok: m => m.a === 'hit' && m.id === unit('dragon').id, of: s => has(s, 'dragon') ? [16, 5] : unit('dragon') && [unit('dragon').x, unit('dragon').y] }
  ];
  function setup(name, crest) {
    w = MWB.make('duel', [{ name, crest, deck: MWB.STARTER }, { name: 'Bandit camp', crest: crest === 'eye' ? 'flame' : 'eye', deck: MWB.STARTER }]); w.seat = 0; w.theme = 0; w.left = 9e6; w.clocks = null; w.turn = 0; w.round = MWB.RULES.every; w.units = w.units.filter(u => u.k !== 'wall');
    const bell = w.units.find(u => u.k === 'bell' && u.o === 1); bell.hp = 15; w.players[0].essence = 3; w.players[0].hand = ['knight', 'mage', 'catapult']; w.players[0].queue = ['digger', 'waxsoldier', 'archer', 'wolf', 'dragon']; w.players[1].essence = 0;
    const put = (mk, k, o, x, y, hp) => { const c = MWB.CARDS[k]; w.units.push({ id: ++w.id, k, o, x, y, hp: hp || c.hp, max: c.hp, dmg: c.dmg, range: c.range, mk }); }; put('wolf', 'wolf', 0, 6, 5); put('archer', 'archer', 0, 9, 4); put('foe', 'bandit', 1, 11, 4, 10); put('dragon', 'dragon', 0, 13, 5);
  }
  const copy = () => JSON.parse(JSON.stringify(w)), push = () => MWWar.show({ ...copy(), left: 9e6 }, 'tutorial', 1e12, true);
  function begin(o) { if (on) return; done = o.done; on = true; at = 0; n++; busy = false; document.body.classList.add('tut'); setup(o.name, o.crest); push(); $('coach').hidden = false; shown = seen = ''; cancelAnimationFrame(raf); raf = requestAnimationFrame(look); }
  function stop(won) { if (!on) return; on = false; cancelAnimationFrame(raf); $('coach').hidden = $('cring').hidden = true; document.body.classList.remove('tut'); MWWar.show(null); done(won); }
  /* the battle sends its commands here instead of to the server */
  function send(m) {
    if (m.type === 'leave') { stop(false); return 0; } if (m.type !== 'play') return 0; const s = STEPS[at], c = m.cmd;
    if (busy || !s.ok) return 0; if (!s.ok(c)) { api.toast(s.no || 'Follow the ring first.'); setTimeout(push, 0); return 0; } if (MWB.act(w, 0, c)) return 0; Art.toll([392, 440, 494, 523, 587, 659, 784][at] || 392, .3, 1.4); at++; const my = n;
    if (c.a === 'end') { busy = true; setTimeout(() => { if (on && n === my) { MWB.act(w, 1, { a: 'end' }); push(); } }, 1500); setTimeout(() => { if (n === my) busy = false; }, 6400); }
    setTimeout(push, 0); if (at >= STEPS.length) { busy = true; setTimeout(() => { if (n === my) stop(true); }, 4600); } return 0;
  }
  let shown = '', seen = '';
  function look() {
    raf = requestAnimationFrame(look); const ring = $('cring'), co = $('coach'), s = STEPS[at]; if (!s || busy) { ring.hidden = true; co.classList.add('off'); return; } co.classList.remove('off');
    const sel = MWWar.sel(), h = typeof s.t === 'function' ? s.t(sel) : s.t, k = at + h; if (k !== shown) { shown = k; $('coachT').innerHTML = h; $('coachB').hidden = !s.go; if (s.go) $('coachB').textContent = s.go; co.classList.remove('pop'); void co.offsetWidth; co.classList.add('pop'); $('coachN').style.setProperty('--w', `${at / STEPS.length * 100}%`); }
    const o = s.of(sel); let r = null; if (Array.isArray(o)) { if (at + '' + o !== seen) { seen = at + '' + o; MWWar.focus(o[0], o[1]); } const p = MWWar.where(o[0], o[1]); if (p) { const z = p[2] * 1.16; r = [p[0] - z / 2, p[1] - z / 2, z, z]; } } else if (o) { const e = o.closest('button') || o, q = e.getBoundingClientRect(); r = [q.left - 5, q.top - 5, q.width + 10, q.height + 10]; }
    ring.hidden = !r; if (!r) return; ring.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
    /* the coach stands where he does not cover the ring */
    const H = co.offsetHeight, foe = $('wFoe').getBoundingClientRect(), dock = $('wHand').getBoundingClientRect(), wide = innerWidth > innerHeight && innerHeight < 521, top = (wide ? 8 : foe.bottom + 10), low = (wide ? innerHeight : Math.min(dock.top, $('wOwn').getBoundingClientRect().top)) - H - 14, over = y => r[1] < y + H + 26 && r[1] + r[3] > y - 26 && Math.abs(r[0] + r[2] / 2 - innerWidth / 2) < co.offsetWidth / 2 + r[2] / 2; co.style.top = (over(top) ? low : top) + 'px';
  }
  function init(a) { api = a; $('coachB').addEventListener('click', () => { if (on && STEPS[at].go) { at++; Art.toll(392, .3, 1.4); } }); $('coachX').addEventListener('click', () => stop(false)); }
  return { init, begin, send, get on() { return on; } };
})();
