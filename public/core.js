/* Magic and War: lobby rules. Runs on the server (online) and in the browser (preview). */
(function (root) {
  const War = typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.MWB, Bot = typeof module !== 'undefined' && module.exports ? require('./bot.js') : root.MWBot, Loot = typeof module !== 'undefined' && module.exports ? require('./loot.js') : root.MWL;
  const MODES = {
    duel: { name: '1 vs 1', duel: true, size: 2, min: 2, teams: false, text: 'One against one' },
    ffa: { name: 'Free for all', size: 4, min: 2, teams: false, text: 'Up to four, last bell standing' },
    three: { name: '1 vs 1 vs 1', size: 3, min: 3, teams: false, text: 'Three players, last bell standing' },
    teams: { name: '2 vs 2', size: 4, min: 4, teams: true, text: 'Two teams, one bell each. You share your essence income' },
    siege: { name: 'Survival', size: 1, min: 1, teams: false, alone: true, siege: true, text: 'You against the Dark Castle. Hold out as long as you can' },
    siege2: { name: 'Survival duo', size: 2, min: 2, teams: false, siege: true, text: 'Two defend one bell against the Dark Castle. Every field one of you holds gives essence to all of you' },
    siege3: { name: 'Survival trio', size: 3, min: 3, teams: false, siege: true, text: 'Three defend one bell against the Dark Castle. Every field one of you holds gives essence to all of you' },
    master1: { name: 'Game Master 1 vs 1', size: 2, min: 2, teams: false, gm: true, duel: true, text: 'A duel of two others. You host, watch and see both decks' },
    master3: { name: 'Game Master 1 vs 1 vs 1', size: 3, min: 3, teams: false, gm: true, tri: true, text: 'Three others fight. You host, watch and see every deck' },
    master2: { name: 'Game Master 2 vs 2', size: 4, min: 4, teams: true, gm: true, text: 'Two teams of two fight. You host, watch and see every deck' },
    master: { name: 'Game Master free for all', size: 4, min: 2, teams: false, gm: true, text: 'Free for all for up to four. You host, watch and see every deck' }
  };
  /* prize: seconds for whoever breaks a bell while the battle goes on; with a fixed time per turn they count for the running turn. */
  /* thinking time. bell: life of the bells, 100 if missing. min: minutes each player has for the whole battle, like a chess clock; 0: a fixed time per turn instead */
  const TIMES = { 3: { name: '3 min', min: 3, bell: 30, prize: 30 }, 5: { name: '5 min', min: 5, bell: 50, prize: 60 }, 10: { name: '10 min', min: 10, prize: 120 }, 20: { name: '20 min', min: 20, prize: 240 }, turn: { name: '90 s a turn', min: 0, prize: 30 } }, LEVELS = { easy: { name: 'Easy' }, normal: { name: 'Normal' }, hard: { name: 'Hard' }, master: { name: 'Master' } }, THEMES = ['Greenlands', 'Frozen Lake', 'Ashlands', 'Desert Ruins'], mapOf = m => /^[0-3]$/.test(String(m)) ? String(m) : 'random', timeOf = t => Object.hasOwn(TIMES, t) ? String(t) : '10';
  const CRESTS = ['flame', 'moon', 'sun', 'sword', 'crown', 'eye'];
  const PARTY_MAX = 4;
  const clean = (s, n) => String(s == null ? '' : s).normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);

  class Hub {
    constructor(send, opt = {}) {
      this.send = send; this.count = opt.count || 5; this.grace = opt.grace == null ? 20000 : opt.grace; this.pace = opt.pace || 1300; this.minute = opt.minute || 60000;
      this.players = new Map(); this.rooms = new Map(); this.parties = new Map(); this.n = 0; this.queued = false;
      /* the newest state of every collection seen since the start, by its own id: an older copy (another tab, another device, an old backup) never wins against it.
         seal and unseal sign what goes to the browser and check what comes back; the server sets them, the preview has nothing to protect */
      this.given = new Map(); this.vault = new Map(); this.seal = s => ({ d: s, s: '' }); this.unseal = m => m && typeof m.d === 'string' ? m.d : null;
    }
    code() {
      const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c;
      do { c = Array.from({ length: 5 }, () => a[globalThis.crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(1))[0] & 31 : Math.random() * 32 | 0]).join(''); } while (this.rooms.has(c) || this.parties.has(c));
      return c;
    }
    connect(id, net) {
      let p = this.players.get(id);
      if (p) { clearTimeout(p.bye); p.bye = null; p.live = true; p.sent = null; }
      else { p = { id, name: '', crest: 'flame', room: null, party: null, deck: War.STARTER, live: true, invites: [], bye: null, ack: 0, sent: null }; this.players.set(id, p); }
      p.net = net; this.push(); return p;
    }
    disconnect(id) {
      const p = this.players.get(id); if (!p) return;
      p.live = false; clearTimeout(p.bye);
      const r = this.mine(p); // in a battle there is more time to come back, for example after a locked phone
      p.bye = setTimeout(() => { this.leaveRoom(p); this.leaveParty(p); this.players.delete(id); this.push(); }, r && r.war && r.war.winner == null ? this.grace * 4 : this.grace);
      this.push();
    }
    fail(p, text) { this.send(p.id, { type: 'note', bad: true, text }); }
    note(p, text) { this.send(p.id, { type: 'note', text }); }

    handle(id, m) {
      const p = this.players.get(id); if (!p || !m || typeof m.type !== 'string') return;
      if (Number.isSafeInteger(m.seq)) { if (m.seq <= p.ack) return this.push(); p.ack = m.seq; } // every command counts once, also when it was sent again after a bad connection
      if (m.type !== 'profile' && !p.name) return;
      const f = this['do_' + m.type]; if (typeof f !== 'function') return;
      f.call(this, p, m); this.push();
    }
    /* a secret crest. It opens by tapping the crests in a secret order; the server alone knows it (GOD_CODE, never in this public code) and also checks it at every login */
    isGod(key, net) {
      if (!this.god || typeof key !== 'string' || !/^[0-5]{8}$/.test(key)) return false; const now = Date.now(); if (!this.guess || now - this.guess[0] > 3600000) this.guess = [now, 0, new Map()]; const own = this.guess[2].get(net) || 0; if (own >= 30) return false;
      if (this.guess[1] >= 300) return false; const ok = this.god(key); if (!ok) { this.guess[1]++; this.guess[2].set(net, own + 1); } return ok;
    }
    do_god(p, m) { if (p.god || !this.isGod(m.key, p.net)) return; p.god = true; p.crest = 'god'; this.send(p.id, { type: 'god', key: m.key }); }
    do_profile(p, m) {
      const name = clean(m.name, 16);
      if (name.length < 2) return this.fail(p, 'Your name needs at least 2 characters.');
      p.name = name; if (m.god && !p.god && this.isGod(m.god, p.net)) p.god = true; if (CRESTS.includes(m.crest) || m.crest === 'god' && p.god) p.crest = m.crest; if (War.okDeck(m.deck)) p.want = m.deck.slice();
      if (!p.uid || m.save) this.load(p, m.save); this.dress(p);
    }
    /* ---- the card collection (rules in loot.js) ---- */
    save(p) { return this.vault.get(p.uid); }
    read(m) { try { const d = this.unseal(m); return d ? Loot.mend(JSON.parse(d)) : null; } catch (e) { return null; } }
    load(p, m) {
      const s = this.read(m), old = p.uid && this.save(p); if (!s && old) return this.keep(p); const v = s || Loot.fresh(), known = this.vault.get(v.u);
      if (!known || known.n < v.n) this.vault.set(v.u, v); p.uid = v.u; if (this.vault.size > 20000) { const used = new Set([...this.players.values()].map(q => q.uid)); for (const k of this.vault.keys()) { if (this.vault.size <= 15000) break; if (!used.has(k)) this.vault.delete(k); } } this.keep(p);
    }
    /* tells the browser its collection; also every other tab or device that uses the same one */
    keep(p, extra) { const s = this.save(p); if (!s) return; const m = { type: 'save', ...this.seal(JSON.stringify(s)) }; for (const q of this.players.values()) if (q.uid === p.uid && q.live) this.send(q.id, q === p && extra ? { ...m, ...extra } : m); }
    dress(p) { const s = this.save(p), d = p.want || p.deck; p.deck = War.okDeck(d) && d.every(k => Loot.own(s, k)) ? d : War.STARTER; }
    /* rid: the browser asks again with the same number until it has its answer, and then gets the same cards (a reply can be lost on a bad connection) */
    do_unpack(p, m) {
      const s = this.save(p), id = String(m.pack), rid = Number.isSafeInteger(m.rid) ? m.rid : 0, last = this.given.get(p.uid); if (!s) return; if (rid && last && last.rid === rid) return this.keep(p, last.x);
      const got = Loot.open(s, id, this.dice ? this.dice(s.u, s.o || 0, id) : Math.random); if (!got) return this.keep(p, { gone: id, rid }); const x = { opened: id, got, rid };
      if (rid) { this.given.delete(p.uid); this.given.set(p.uid, { rid, x }); if (this.given.size > 2000) this.given.delete(this.given.keys().next().value); } this.keep(p, x);
    }
    do_joker(p, m) { const s = this.save(p); if (!s) return; if (!m.gold) return; const r = Loot.joker(s, String(m.k)); if (typeof r === 'string') return this.fail(p, r); this.keep(p, { made: r }); }
    /* a secret code opens every card, and every card also has a code of its own (cheat gives true or the card). Only the server knows it (CARD_CODE, never in this public code); wrong tries are limited: 10 an hour per connection, 300 in all */
    do_code(p, m) {
      const s = this.save(p), no = 'This code is not valid.', key = typeof m.key === 'string' ? m.key.toUpperCase().replace(/[^A-Z0-9]/g, '') : ''; if (!s) return; if (!this.cheat || key.length < 4 || key.length > 40) return this.fail(p, no);
      const now = Date.now(); if (!this.tried || now - this.tried.t > 3600000) this.tried = { t: now, n: 0, by: new Map() }; const T = this.tried, mine = T.by.get(p.net) || 0; if (mine >= 10 || T.n >= 300) return this.fail(p, 'Too many wrong codes. Try again in an hour.');
      const ok = this.cheat(key), one = ok && ok !== true ? ok : ''; if (ok === 'gold') { Loot.earn(s, 1000); this.keep(p); return this.note(p, '1000 coins for you!'); } if (!ok) { T.n++; T.by.set(p.net, mine + 1); return this.fail(p, no); } const n = Loot.unlock(s, one); this.keep(p); this.note(p, one ? `${War.CARDS[one].name} ${n ? 'is unlocked!' : 'is already yours.'}` : n ? 'All cards unlocked!' : 'You already have every card.');
    }
    do_buy(p, m) { const s = this.save(p); if (!s) return; const e = Loot.buy(s, String(m.pack)); if (e) return this.fail(p, e); this.keep(p, { bought: String(m.pack) }); }
    do_skin(p, m) { const s = this.save(p); if (!s || !Loot.ALL.includes(m.k) || !Loot.plat(s, m.k)) return; s.x = s.x.filter(k => k !== m.k); if (!m.on) s.x.push(m.k); s.n++; this.keep(p); }
    do_tutorial(p) { const s = this.save(p); if (!s || s.t) return; s.t = 1; Loot.give(s, ['bell']); this.keep(p, { reward: { title: 'Tutorial done', packs: ['bell'] } }); }
    do_restore(p, m) { const s = this.read(m.save); if (!s) return this.fail(p, 'This backup code is not valid.'); if (p.room) return this.fail(p, 'Leave your room first.'); this.load(p, m.save); this.dress(p); this.note(p, 'Your collection is back.'); }
    /* how often two collections have met within the last two hours */
    met(a, c, no) { if (!a || !c) return 0; const k = [a, c].sort().join(), M = this.pairs || (this.pairs = new Map()), now = Date.now(); let x = M.get(k); if (!x || now - x.t > 72e5) M.set(k, x = { t: now, no: new Set() }); x.no.add(no); if (M.size > 5000) for (const [q, y] of M) if (now - y.t > 72e5) M.delete(q); return x.no.size; }
    /* packs after a battle. only: one player who leaves a survival that still goes on */
    pay(r, only) {
      const b = r.war; if (!b || b.winner == null && !only) return; if (!b.took) b.took = Math.round((Date.now() - r.began) / 1000); const paid = r.paid || (r.paid = new Set()), siege = MODES[r.mode].siege;
      r.seats.forEach((s, i) => {
        if (s.bot || !s.id || paid.has(s.id) || only && s.id !== only) return; paid.add(s.id); const p = this.players.get(s.id), v = p && this.save(p); if (!v) return;
        const P = b.players[i], did = k => P[k] || 0; if (P.gone && !siege) return; // who gives up gets nothing
        if (siege) { const n = b.winner === 0 ? 99 : b.round - 1, idle = did('dealt') < 40, packs = idle ? [] : Loot.siege(n), coins = idle ? 0 : Loot.siegeCoins(n); Loot.give(v, packs); Loot.earn(v, coins); return this.keep(p, { reward: { grade: Loot.siegeGrade(n), title: `${b.round - 1} rounds`, packs, coins, ...(packs.length ? {} : { why: idle && n >= 8 ? 'You did too little damage for a reward.' : 'Survive 8 rounds for the first pack.' }) } }); }
        const won = b.winner === War.side(b, i), foes = r.seats.map((q, j) => j).filter(j => War.foes(b, i, j) && !b.players[j].empty), rank = ['easy', 'normal', 'hard', 'master', 'human'], of = j => this.players.get(r.seats[j].id) || {}, man = j => !r.seats[j].bot || r.seats[j].was;
        if (foes.some(j => of(j).uid === p.uid)) return; // nobody earns packs against himself in a second window
        /* a real player only counts as one who really fought and whom he does not meet again and again */
        const fought = j => (b.players[j].dealt || 0) >= 30 && this.met(p.uid, r.seats[j].uid, r.no) <= 3, level = j => man(j) ? fought(j) ? 'human' : 'easy' : r.seats[j].level || r.level || 'normal', foe = foes.map(level).sort((x, y) => rank.indexOf(y) - rank.indexOf(x))[0] || 'easy';
        const outs = b.events.filter(e => e.t === 'out'), lastOut = outs[outs.length - 1], z = lastOut && lastOut.o !== i && War.foes(b, i, lastOut.o) ? lastOut.o : -1, left = z >= 0 && !!b.players[z].gone, fake = left && man(z) && foes.length > 1 && !b.teams && did('d' + z) < 20 && (b.players[z]['d' + i] || 0) < 20; // the last two never hurt each other: they played together
        const bell = b.units.find(u => u.k === 'bell' && !War.foes(b, u.o, i)), team = r.seats.map((q, j) => j).filter(j => !War.foes(b, i, j)), sum = (l, k) => l.reduce((a, j) => a + (b.players[j][k] || 0), 0), taken = foes.reduce((a, j) => a + team.reduce((c, t) => c + (b.players[j]['d' + t] || 0), 0), 0);
        const m = Loot.rate({ won, dealt: did('dealt'), taken: taken / team.length, cured: did('cured'), bell: bell ? bell.hp / bell.max : 0, rung: Math.min(1, sum(team, 'rung') / b.bell), round: b.round, busy: did('used') / Math.max(1, did('turns')), foe, left, fake });
        const n = b.round < 8 ? 0 : did('broke'), bells = Loot.bounty(foe, n), packs = Loot.prize(m.grade, foe, won), coins = Loot.coins(m.grade, foe, new Set(foes.map(j => War.side(b, j))).size, won) + bells; if (n && ['hard', 'master', 'human'].includes(foe) && Math.random() < .12 * n) packs.push('bronze');
        if (won) v.w++; if (b.round < 6) return this.keep(p, { reward: { grade: 'D', l: m.l, title: won ? 'Victory' : 'Defeat', packs: [], why: left ? 'Your opponent left too early for a reward.' : 'This battle was too short for a reward.' } });
        Loot.give(v, packs); Loot.earn(v, coins); this.keep(p, { reward: { grade: m.grade, l: m.l, title: won ? 'Victory' : 'Defeat', packs, coins, ...(n ? { bells: [n, bells] } : {}), ...(packs.length ? {} : { why: 'No pack this time. More damage and longer battles bring better ones.' }) } });
      });
    }
    /* rooms */
    group(p) {
      const g = p.party && this.parties.get(p.party); if (!g) return [p];
      return [p, ...g.members.filter(i => i !== p.id).map(i => this.players.get(i)).filter(Boolean)];
    }
    mayMove(p) {
      const g = p.party && this.parties.get(p.party);
      if (g && g.leader !== p.id) { this.fail(p, 'Your group leader picks the room.'); return false; }
      return true;
    }
    do_create(p, m) {
      if (!this.mayMove(p)) return; if (this.roomsPer && p.net && !p.room && [...this.rooms.values()].filter(r => (this.players.get(r.host) || {}).net === p.net).length >= this.roomsPer) return this.fail(p, 'Too many rooms from your connection. Try again later.');
      const mode = Object.hasOwn(MODES, m.mode) && (!MODES[m.mode].alone || m.alone) ? m.mode : 'duel', crew = this.group(p);
      if (crew.length > MODES[mode].size + (MODES[mode].gm ? 1 : 0)) return this.fail(p, `Your group has ${crew.length} players. ${MODES[mode].name} only fits ${MODES[mode].size}.`);
      const r = { code: this.code(), name: clean(m.name, 24) || p.name + "'s room", mode, time: timeOf(m.time), map: mapOf(m.map), open: m.open !== false, host: p.id, gm: null, gmReady: false, phase: 'waiting', slots: Array(MODES[mode].size).fill(null), chat: [], at: ++this.n, timer: null, left: 0 };
      this.rooms.set(r.code, r); crew.forEach(q => this.enter(q, r));
    }
    do_solo(p, m) {
      if (p.party && this.parties.get(p.party).members.length > 1) return this.fail(p, 'Leave your group first to practise alone.');
      this.do_create(p, { mode: Object.hasOwn(MODES, m.mode) && !MODES[m.mode].gm ? m.mode : 'duel', time: m.time, map: m.map, open: false, alone: true, name: 'Practice' }); const r = this.mine(p); if (!r) return;
      r.level = Object.hasOwn(LEVELS, m.level) ? m.level : 'normal'; r.solo = true; for (let i = 1; i < r.slots.length; i++) this.do_bot(p, { slot: i }); this.fight(r);
    }
    /* battles */
    /* JP, 31.12.2026: a computer player is as strong as the people it meets. Its deck has the same card levels as theirs (several people: the average, best card against best card).
       Difficulty only changes how well it thinks and which cards it may pick: Easy up to rare, Normal up to epic, Hard everything the people own, Master every card of the game */
    mirror(ids, deck) {
      const l = ids.map(i => this.players.get(i)).filter(Boolean).map(p => { const s = this.save(p); return s && p.deck.map(k => Loot.level(s, k) || 1).sort((a, b) => b - a); }).filter(Boolean); if (!l.length) return null;
      const lv = deck.map((k, n) => Math.round(l.reduce((s, d) => s + (d[n] || 1), 0) / l.length)), mid = Math.round(lv.reduce((a, b) => a + b, 0) / lv.length), out = Object.fromEntries(Loot.ALL.map(k => [k, mid])), left = lv.slice(), rest = [];
      for (const k of deck) { const i = ids.length === 1 && this.players.get(ids[0]).deck.includes(k) ? left.indexOf(Loot.level(this.save(this.players.get(ids[0])), k) || 1) : -1; if (i >= 0) out[k] = left.splice(i, 1)[0]; else rest.push(k); } // the same card as the player has: the same level
      for (const k of rest) out[k] = left.splice(Math.random() * left.length | 0, 1)[0]; return out;
    }
    fight(r) {
      clearInterval(r.timer); r.timer = null; r.phase = 'battle'; r.left = 0; r.paid = null; r.began = Date.now();
      const used = [], ideas = [], decks = [], ids = r.slots.filter(s => s && !s.bot).map(s => s.id).concat(r.gm || []), men = ids.map(i => this.save(this.players.get(i))).filter(Boolean), pool = new Set(men.flatMap(s => Object.keys(s.c))), may = l => { const top = { easy: 1, normal: 2 }[l], o = top ? new Set([...pool].filter(k => Loot.RK.indexOf(Loot.OF[k]) <= top)) : pool; return o.size >= 8 ? o : pool; }; // computer players only use cards that somebody in the room has; Masters and Survival know no limits
      const siege = MODES[r.mode].siege, castle = l => [0, 1, 2].map(i => l[i] || null).concat({ name: 'Dark Castle', crest: 'eye', horde: true }); r.war = War.make(siege ? 'siege' : MODES[r.mode].duel ? 'duel' : MODES[r.mode].teams ? 'team' : r.mode === 'three' || MODES[r.mode].tri ? 'tri' : 'quad', (siege ? castle : l => l)(r.slots.map((s, i) => !s ? null : s.bot ? { name: s.name, crest: s.crest, deck: (d => (used.push(d.idea), ideas[i] = d.idea, decks[i] = d.slice(), d))(Bot.deck(Math.random, used, MODES[r.mode].teams ? ideas[i ^ 1] : null, s.level || r.level || 'normal', siege || (s.level || r.level) === 'master' || !pool.size ? null : may(s.level || r.level || 'normal'))) } : this.players.get(s.id))), Math.random, siege ? [0, 0, 0, 1] : MODES[r.mode].teams ? [0, 0, 1, 1] : null, !siege && TIMES[r.time].bell || War.RULES.bell);
      r.slots.forEach((s, i) => { const v = s && !s.bot && this.save(this.players.get(s.id)), l = v && Loot.shine(v); if (l && l.length) r.war.players[i].plat = l; if (v) r.war.players[i].lv = Loot.levels(v); if (s && s.bot) { const o = this.mirror(ids, decks[i]); if (o) r.war.players[i].lv = o; } });
      if (r.map !== 'random') r.war.theme = +r.map;
      r.seats = r.slots.map(s => s ? { id: s.id, uid: s.bot ? null : (this.players.get(s.id) || {}).uid, bot: !!s.bot, level: s.level, picked: s.picked } : { id: '', bot: true }); while (siege && r.seats.length < 4) r.seats.push({ id: '', bot: true }); const ms = siege ? 0 : TIMES[r.time].min * this.minute; r.clocks = ms ? r.slots.map(() => ms) : null; r.war.clocked = !!ms; r.war.prize = TIMES[r.time].prize; r.run = null; r.mark = ''; r.evN = 0; r.free = 0; r.no = ++this.n; this.clock(r);
    }
    clock(r) {
      clearTimeout(r.tick); const b = r.war, now = Date.now(), was = r.run; if (!b) return;
      if (r.clocks && r.run) { const q = r.run, skipped = q.open != null && r.mark !== b.round + ':' + b.turn; /* who passes without doing anything pays from the moment the turn was his, down to the fraction of a second: nobody can pass for free forever */ r.clocks[q.seat] = Math.max(0, r.clocks[q.seat] - Math.max(0, now - (skipped ? Math.min(q.open, q.from) : q.from))); r.run = null; }
      let more = 0; for (const e of b.events) if (e.n > r.evN && e.t === 'prize') { const p = e.s * this.minute / 60; if (r.clocks) r.clocks[e.o] += p; else if (e.o === b.turn) more += p; }
      if (b.winner != null) return this.pay(r); const seat = b.turn, mark = b.round + ':' + b.turn, fresh = r.mark !== mark;
      // r.free: when everything that happened so far has been seen. A player's clock starts once the turns of the others have been seen (at most 8 s) or with his first move, and then runs without a break,
      // also during his own moves; before, every move added its own pause and the clock of a fast player hardly ever ran. Bots do not pay for the pauses they make for the others to watch
      const T = b.events.filter(e => e.n > r.evN && e.t === 'turn').pop(), after = T ? War.span(b, T.n) : 0, banner = T ? War.SEEN.turn * War.RULES.pace : 0, quick = b.players[seat].horde && !fresh ? .65 : 1 /* the army of the castle is shown faster */, ms = War.span(b, r.evN) * quick, bot = r.seats[seat].bot; r.evN = b.n; if (was && !r.seats[was.seat].bot) r.free = now; /* who plays has seen what came before */ r.free = Math.min(now + 16000, Math.max(now, r.free || 0) + ms); r.mark = mark; const start = bot ? r.free : Math.min(r.free, now + 8000);
      if (r.clocks) { /* a player can act as soon as his turn is announced, so the announcement counts already */ const cap = t => Math.max(now, Math.min(t, now + 8000)), first = fresh || !was; r.run = { seat, from: bot ? start : first ? cap(r.free - banner) : now, open: first && !bot ? cap(r.free - banner - after) : null }; r.ends = r.run.from + r.clocks[seat]; } else r.ends = fresh ? start + War.RULES.turn * 1000 : (bot ? r.ends + ms : r.ends) + more;
      r.tick = setTimeout(() => { if (r.war !== b || b.winner != null || mark !== b.round + ':' + b.turn) return; War.act(b, seat, r.clocks ? { a: 'giveup', why: 'time' } : { a: 'end' }); this.clock(r); this.push(); }, Math.max(0, r.ends - now) + 60);
      if (fresh) { clearTimeout(r.botT); if (r.seats[seat].bot) this.brain(r, b, seat); }
    }
    /* a computer player's turn: it looks at the map, makes up a plan for the whole turn (bit by bit, so the server never stands still) and then plays it with the pauses a person needs */
    brain(r, b, seat) {
      const friend = r.seats.some((s, i) => !s.bot && !War.foes(b, i, seat)), skill = Bot.SKILL[friend && r.solo && !r.seats[seat].picked ? 'hard' : r.seats[seat].level || r.level || 'normal'], pace = this.pace / 1300, on = () => r.war === b && b.winner == null && b.turn === seat, t0 = Date.now(), horde = b.players[seat].horde, think = horde ? Bot.hordeTurn(b, seat, () => Date.now() - t0 > 900 * pace) : Bot.turn(b, seat, skill, () => Date.now() - t0 > (skill.time || 3500) * pace); let list = null, was = null, n = 0;
      const share = Bot.share(b, r.clocks ? r.clocks[seat] * 60000 / this.minute : null) * pace * (horde ? .12 : b.players.length > 2 ? .7 : 1), later = (f, ms) => { r.botT = setTimeout(f, ms); };
      const mull = () => { if (!on()) return; const s = Date.now(); for (;;) { const x = think.next(); if (x.done) { list = x.value; const left = r.clocks ? r.clocks[seat] * 60000 / this.minute : 1e6; if (left < 60000) list = list.slice(0, left < 20000 ? 1 : left < 40000 ? 2 : 3); break; } if (Date.now() - s >= 6) return later(mull, 20 * pace); } next(t0); };
      const next = since => { const w = list[n] || { m: { a: 'end' }, lead: 9 }; later(() => play(w), Math.max(0, Math.max(r.free, since) - Date.now() + Bot.pause(b, w, was, share))); };
      const play = w => { if (!on()) return; n++; was = w.m; const mark = r.mark; if (War.act(b, seat, w.m)) War.act(b, seat, { a: 'end' }); this.clock(r); this.push(); if (r.mark === mark && b.winner == null) next(0); };
      later(mull, 0);
    }
    do_play(p, m) {
      const r = this.mine(p), b = r && r.war; if (!b || !m.cmd || typeof m.cmd !== 'object') return; const seat = r.seats.findIndex(s => s.id === p.id); if (seat < 0) return;
      const e = War.act(b, seat, m.cmd); if (e) return this.fail(p, e); this.clock(r);
    }
    do_join(p, m) {
      if (!this.mayMove(p)) return;
      const r = this.rooms.get(clean(m.code, 5).toUpperCase());
      if (!r) return this.fail(p, 'No room with that code. Check it with your host.');
      this.tryJoin(p, r);
    }
    tryJoin(p, r) {
      if (p.room === r.code) return;
      const crew = this.group(p).filter(q => q.room !== r.code), free = r.slots.filter(s => !s).length;
      if (r.phase !== 'waiting') return this.fail(p, 'That room has already started.');
      if (free < crew.length) return this.fail(p, crew.length > 1 ? `Your group needs ${crew.length} spots, this room has ${free}.` : 'That room is full.');
      crew.forEach(q => this.enter(q, r));
    }
    do_quick(p) {
      if (!this.mayMove(p)) return;
      const need = this.group(p).length;
      const r = [...this.rooms.values()].filter(r => r.open && r.phase === 'waiting' && r.slots.filter(s => !s).length >= need)
        .sort((a, b) => a.slots.filter(s => !s).length - b.slots.filter(s => !s).length)[0];
      if (!r) return this.fail(p, 'No open room right now. Create one and others can join you.');
      this.tryJoin(p, r);
    }
    enter(p, r) {
      this.leaveRoom(p); if (MODES[r.mode].gm && !r.gm && r.host === p.id) { r.gm = p.id; r.gmReady = false; } // the game master hosts and watches, he takes no spot
      else { const i = r.slots.indexOf(null); if (i < 0) return; r.slots[i] = { id: p.id, ready: false }; } p.room = r.code;
      p.invites = p.invites.filter(v => v.code !== r.code);
      this.say(r, null, p.name + ' joined'); this.check(r);
    }
    do_leave(p) { this.leaveRoom(p); }
    leaveRoom(p) {
      const r = p.room && this.rooms.get(p.room); p.room = null; if (!r) return; if (r.war && r.war.winner == null && MODES[r.mode].siege) this.pay(r, p.id);
      const i = r.slots.findIndex(s => s && s.id === p.id); if (i >= 0) r.slots[i] = null; if (r.gm === p.id) { r.gm = null; r.mode = MODES[r.mode].duel ? 'duel' : MODES[r.mode].tri ? 'three' : MODES[r.mode].teams ? 'teams' : 'ffa'; } // without its game master it goes on as a free for all
      const next = r.gm ? { id: r.gm } : r.slots.find(s => s && !s.bot);
      if (!next) { this.stop(r); this.rooms.delete(r.code); return; }
      this.say(r, null, p.name + ' left');
      if (r.host === p.id) { r.host = next.id; this.say(r, null, this.players.get(next.id).name + ' is the host now'); }
      if (r.war && r.phase === 'battle') { const i = r.seats.findIndex(s => s.id === p.id); if (r.war.winner == null && i >= 0 && !r.war.players[i].out) { War.act(r.war, i, { a: 'giveup' }); this.clock(r); } } else if (r.phase === 'battle') this.reset(r); else this.check(r);
    }
    mine(p) { return p.room ? this.rooms.get(p.room) : null; }
    hosted(p) { const r = this.mine(p); return r && r.host === p.id && r.phase !== 'battle' ? r : null; }
    do_ready(p) {
      const r = this.mine(p); if (!r || r.phase === 'battle') return;
      if (r.gm === p.id) { r.gmReady = !r.gmReady; const n = r.slots.filter(Boolean); if (r.gmReady && n.length < MODES[r.mode].min) { r.gmReady = false; return this.fail(p, `${['', '', 'Two', 'Three', 'Four'][MODES[r.mode].min]} players are needed. You can add bots.`); } return this.check(r); } const s = r.slots.find(s => s && s.id === p.id); if (!s) return; s.ready = !s.ready; this.check(r);
    }
    do_move(p, m) {
      const r = this.mine(p); if (!r || r.phase !== 'waiting') return;
      const to = m.slot | 0, i = r.slots.findIndex(s => s && s.id === p.id);
      if (i < 0 || to < 0 || to >= r.slots.length || r.slots[to]) return;
      r.slots[to] = r.slots[i]; r.slots[i] = null;
    }
    do_mode(p, m) {
      const r = this.hosted(p); if (!r || !Object.hasOwn(MODES, m.mode)) return;
      const gm = MODES[m.mode].gm, size = MODES[m.mode].size, here = r.slots.filter(s => s && !(gm && s.id === p.id)); if (r.gm && !gm) here.unshift({ id: r.gm, ready: false });
      if (here.length > size) return this.fail(p, `${MODES[m.mode].name} only fits ${size} players.`);
      r.mode = m.mode; r.gm = gm ? p.id : null; r.slots = here.concat(Array(size - here.length).fill(null)); this.unready(r); this.check(r);
    }
    /* how good one computer player is; the host picks it for each of them. A new one starts with the level picked last */
    do_level(p, m) { const r = this.hosted(p), s = r && r.slots[m.slot | 0]; if (!s || !s.bot || !Object.hasOwn(LEVELS, m.level)) return; s.level = r.level = m.level; s.picked = true; }
    do_time(p, m) { const r = this.hosted(p); if (!r || !Object.hasOwn(TIMES, m.time)) return; r.time = String(m.time); this.unready(r); this.check(r); }
    do_map(p, m) { const r = this.hosted(p); if (!r) return; r.map = mapOf(m.map); this.unready(r); this.check(r); }
    do_open(p, m) { const r = this.hosted(p); if (r) r.open = !!m.open; }
    do_bot(p, m) {
      const r = this.hosted(p); if (!r) return; const i = m.slot | 0;
      if (i < 0 || i >= r.slots.length || r.slots[i]) return;
      const used = r.slots.filter(s => s && s.bot).map(s => s.name), name = ['Ironclad', 'Hexer', 'Warden', 'Raider'].find(n => !used.includes(n));
      const taken = r.slots.filter(Boolean).map(s => s.bot ? s.crest : this.players.get(s.id).crest);
      r.slots[i] = { id: 'bot' + (++this.n), bot: true, name, crest: CRESTS.find(c => !taken.includes(c)) || 'eye', ready: true, level: r.level || 'normal' }; this.check(r);
    }
    do_kick(p, m) {
      const r = this.hosted(p); if (!r || m.id === p.id) return;
      const i = r.slots.findIndex(s => s && s.id === m.id); if (i < 0) return;
      if (r.slots[i].bot) { r.slots[i] = null; return this.check(r); }
      const q = this.players.get(m.id); this.leaveRoom(q); this.note(q, 'The host removed you from the room.');
    }
    do_chat(p, m) { const r = this.mine(p), t = clean(m.text, 160); if (r && t) this.say(r, p, t); }
    say(r, p, text) { r.chat.push({ n: ++this.n, who: p ? p.name : null, crest: p ? p.crest : null, text }); if (r.chat.length > 40) r.chat.shift(); }
    unready(r) { r.gmReady = false; r.slots.forEach(s => { if (s && !s.bot) s.ready = false; }); }
    stop(r) { clearInterval(r.timer); clearTimeout(r.tick); clearTimeout(r.botT); r.timer = null; r.war = null; }
    reset(r) { this.stop(r); r.phase = 'waiting'; r.left = 0; this.unready(r); }
    do_back(p) { const r = this.mine(p); if (r && r.phase === 'battle' && (!r.war || r.war.winner != null)) { if (MODES[r.mode].siege && r.solo) this.fight(r); else this.reset(r); } } // survival starts again at once
    check(r) {
      const s = r.slots.filter(Boolean), go = s.length >= MODES[r.mode].min && s.every(x => x.ready) && (!r.gm || r.gmReady);
      if (go && r.phase === 'waiting') {
        r.phase = 'count'; r.left = this.count;
        r.timer = setInterval(() => { r.left--; if (r.left <= 0) this.fight(r); this.push(); }, 1000);
      } else if (!go && r.phase === 'count') { clearInterval(r.timer); r.timer = null; r.phase = 'waiting'; r.left = 0; }
    }
    /* groups and invites */
    do_invite(p, m) {
      const q = this.players.get(m.id); if (!q || q === p || !q.name) return;
      const r = this.mine(p); let v;
      if (r) {
        if (q.room === r.code) return;
        if (!r.slots.includes(null)) return this.fail(p, 'Your room is full.');
        v = { kind: 'room', code: r.code };
      } else {
        let g = p.party && this.parties.get(p.party);
        if (!g) { g = { code: this.code(), leader: p.id, members: [p.id] }; this.parties.set(g.code, g); p.party = g.code; }
        if (g.members.includes(q.id)) return;
        if (g.members.length >= PARTY_MAX) return this.fail(p, 'Your group is full.');
        v = { kind: 'group', code: g.code };
      }
      if (!q.invites.some(x => x.code === v.code) && q.invites.length < 5) q.invites.push({ ...v, from: p.name, crest: p.crest });
      this.note(p, 'Invite sent to ' + q.name + '.');
    }
    do_answer(p, m) {
      const v = p.invites.find(v => v.code === m.code); if (!v) return;
      p.invites = p.invites.filter(x => x !== v); if (!m.yes) return;
      if (v.kind === 'group') return this.joinParty(p, v.code);
      const r = this.rooms.get(v.code); if (!r) return this.fail(p, 'That room is gone.');
      if (this.mayMove(p)) this.tryJoin(p, r);
    }
    do_group(p) { if (!p.party) { const c = this.code(); this.parties.set(c, { code: c, leader: p.id, members: [p.id] }); p.party = c; } }
    do_groupjoin(p, m) { this.joinParty(p, clean(m.code, 5).toUpperCase()); }
    joinParty(p, code) {
      const g = this.parties.get(code); if (!g) return this.fail(p, 'No group with that code.');
      if (g.members.includes(p.id)) return;
      if (g.members.length >= PARTY_MAX) return this.fail(p, 'That group is full.');
      this.leaveParty(p); g.members.push(p.id); p.party = code;
      g.members.forEach(i => { const q = this.players.get(i); if (q && q !== p) this.note(q, p.name + ' joined your group.'); });
    }
    do_groupleave(p) { this.leaveParty(p); }
    leaveParty(p) {
      const g = p.party && this.parties.get(p.party); p.party = null; if (!g) return;
      g.members = g.members.filter(i => i !== p.id);
      if (!g.members.length) return void this.parties.delete(g.code);
      if (g.leader === p.id) g.leader = g.members[0];
    }
    /* what each player sees */
    card(id) { const q = this.players.get(id); return { id, name: q.name, crest: q.crest, live: q.live }; }
    view(p) {
      const r = this.mine(p), g = p.party && this.parties.get(p.party);
      return {
        type: 'state', ack: p.ack,
        me: { id: p.id, name: p.name, crest: p.crest, god: !!p.god }, invites: p.invites,
        party: g ? { code: g.code, leader: g.leader, members: g.members.map(i => this.card(i)) } : null,
        room: r ? { war0: r.war ? r.no : 0, war: r.war ? { ...(r.gm === p.id ? { ...r.war, gm: true, seat: 0 } : { ...War.view(r.war, r.seats.findIndex(s => s.id === p.id)), seat: r.seats.findIndex(s => s.id === p.id) }), left: Math.max(0, r.ends - Date.now()), clocks: r.clocks, away: r.seats.map(s => !s.bot && !!s.id && !(this.players.get(s.id) || {}).live) } : null, code: r.code, name: r.name, mode: r.mode, time: r.time, map: r.map, open: r.open, host: r.host, gm: r.gm ? { ...this.card(r.gm), ready: r.gmReady } : null, phase: r.phase, left: r.left, chat: r.chat, slots: r.slots.map(s => s && (s.bot ? { ...s } : { ...this.card(s.id), ready: s.ready })) } : null
      };
    }
    lists() { return {
      online: [...this.players.values()].filter(q => q.name && q.live).slice(0, 200).map(q => ({ id: q.id, name: q.name, crest: q.crest, at: !q.room ? 'menu' : (this.rooms.get(q.room) || {}).phase === 'battle' ? 'battle' : 'room' })),
      rooms: [...this.rooms.values()].filter(r => r.open).sort((a, b) => b.at - a.at).slice(0, 100).map(r => ({ code: r.code, name: r.name, mode: r.mode, time: r.time, map: r.map, phase: r.phase, slots: r.slots.map(s => s && (s.bot ? s.crest : this.players.get(s.id).crest)), host: this.players.get(r.host).name }))
    }; }
    /* everybody only gets what changed for them: nothing at all, or their state with the new events; the player and room lists only when they changed, and never during a battle */
    push() {
      if (this.queued) return; this.queued = true;
      setTimeout(() => {
        this.queued = false; const L = this.lists(), on = JSON.stringify(L.online), rm = JSON.stringify(L.rooms);
        for (const p of this.players.values()) {
          if (!p.live) continue; const s = p.sent || (p.sent = { n: 0 }), v = this.view(p), w = v.room && v.room.war, left = w && w.left; if (w) w.left = 0; const key = JSON.stringify(v); if (w) w.left = left;
          const busy = w && w.winner == null && s.on, a = !busy && s.on !== on, b = !busy && s.rm !== rm; if (s.key === key && !a && !b) continue;
          s.key = key; if (a) { s.on = on; v.online = L.online; } if (b) { s.rm = rm; v.rooms = L.rooms; }
          if (w) { const same = s.war === v.room.war0; if (!same) s.n = 0; const n = s.n; s.war = v.room.war0; s.n = w.n; w.events = w.events.filter(e => e.n > n); } else s.war = null;
          this.send(p.id, v);
        }
      }, 15);
    }
  }
  const api = { Hub, War, Loot, MODES, TIMES, LEVELS, THEMES, CRESTS, PARTY_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MW = api;
})(typeof self !== 'undefined' ? self : this);
