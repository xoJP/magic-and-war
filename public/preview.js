/* the test version once handed out extra packs: that collection starts over one time, so that everything is as it is online */
try { if (!localStorage.getItem('mw_fresh1')) { localStorage.setItem('mw_fresh1', '1'); localStorage.removeItem('mw_save'); } } catch (e) { }
/* Preview only (never served online): runs the real lobby rules in the browser with example players. */
window.MWPreview = got => {
  const NAMES = [['Vessa', 'moon'], ['Korrin', 'sword'], ['OldMarrow', 'eye'], ['Tally', 'sun'], ['Brix', 'flame'], ['Nerith', 'crown'], ['Hollowpine', 'sword'], ['Juno77', 'moon'], ['Sable', 'crown']];
  const busy = {}, eye = {}, last = {}, react = (id, m) => {
    if (id === 'you') return got(m);
    if (m.type !== 'state') return; last[id] = m; const wr = m.room && m.room.war, z = eye[id] || (eye[id] = { n: 0, free: 0, turn: '', cards: 0 }); if (wr) { if (wr.n < z.n) z.n = 0; z.free = Math.max(Date.now(), z.free) + MWB.span(wr, z.n); z.n = wr.n; const k = wr.round + ':' + wr.turn; if (k !== z.turn) { z.turn = k; z.cards = 0; } }
    if (busy[id]) return;
    const later = (ms, msg) => { busy[id] = 1; setTimeout(() => { busy[id] = 0; hub.handle(id, msg); setTimeout(() => react(id, last[id]), 60); }, ms + Math.random() * 900); };
    if (m.invites.length) return later(1100, { type: 'answer', code: m.invites[0].code, yes: true });
    const mine = m.room && m.room.slots.find(s => s && s.id === id), withYou = m.room && (m.room.slots.some(s => s && s.id === 'you') || !!m.room.gm && m.room.gm.id === 'you');
    const w = m.room && m.room.war; if (withYou && w && w.winner == null && w.turn === w.seat) { const cmd = MWB.think(hub.rooms.get(hub.players.get(id).room).war, w.seat, z.cards >= 2); if (['card', 'wall', 'up', 'shop'].includes(cmd.a)) z.cards++; return later(Math.max(0, z.free - Date.now()) + 900, { type: 'play', cmd }); }
    if (withYou && m.room.phase === 'waiting' && !mine.ready) later(1800, { type: 'ready' });
  }, hub = new MW.Hub(react);
  hub.god = () => true; // only here, for trying it out: any eight taps open the secret crest
  hub.cheat = key => key.startsWith('GOLD') ? 'gold' : MW.Loot.ALL.find(k => key.startsWith(MWB.CARDS[k].name.toUpperCase().replace(/[^A-Z]/g, ''))) || true; // only here: the name of a card opens that card, anything else opens all
  const say = (i, m) => hub.handle('ex' + i, m);
  NAMES.forEach(([name, crest], i) => { hub.connect('ex' + i); say(i, { type: 'profile', name, crest, deck: [['digger', 'bandit', 'wolf', 'bear', 'archer', 'knight', 'catapult', 'dragon'], ['digger', 'shield', 'minigolem', 'mage', 'icemage', 'powder', 'bowtower', 'mountain']][i % 2] }); });
  say(0, { type: 'create', name: 'First bell of the day', mode: 'duel' });
  say(1, { type: 'create', name: 'Two against two, relaxed', mode: 'teams' }); say(2, { type: 'join', code: hub.players.get('ex1').room });
  say(3, { type: 'create', name: 'Everyone for themselves', mode: 'ffa' }); say(4, { type: 'join', code: hub.players.get('ex3').room });
  setTimeout(() => { hub.connect('you'); got({ type: 'hello' }); }, 0);
  return m => hub.handle('you', m);
};
