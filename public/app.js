/* Magic and War: screens. Talks to the server, or to the in-browser preview if preview.js is loaded. */
{
  const War = MWWar, { MODES, TIMES, LEVELS, THEMES, CRESTS, PARTY_MAX } = MW, $ = i => document.getElementById(i);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mem = { get(k) { try { return localStorage.getItem('mw_' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('mw_' + k, v); } catch (e) { } } };
  const seen = {}, put = (id, h) => { if (seen[id] !== h) { seen[id] = h; $(id).innerHTML = h; return true; } return false; };
  const show = (id, on) => { $(id).hidden = !on; };
  const Loot = MWL; let mine = null, sealed = null, prize = null; try { sealed = JSON.parse(mem.get('save')); } catch (e) { } // the collection: what it holds, and the signed text the server gave us
  let S = null, me = { name: mem.get('name') || '', crest: CRESTS.includes(mem.get('crest')) || mem.get('crest') === 'god' && mem.get('god') ? mem.get('crest') : CRESTS[Math.random() * 6 | 0] }; if (mem.get('god')) me.god = mem.get('god'); let taps = []; // the last crests tapped, see do_god in core.js
  me.deck = (() => { try { const d = JSON.parse(mem.get('deck')); /* a card that left the game makes room for another one, the rest of the deck stays */ if (Array.isArray(d)) d.forEach((k, i) => { if (!Object.hasOwn(MWB.CARDS, k)) d[i] = ['tesla', 'bowtower', 'archer', 'knight', 'miner', 'shield', 'wolf', 'bandit', 'mage'].find(z => !d.includes(z)); }); return MWB.okDeck(d) ? d : MWB.DECK.slice(); } catch (e) { return MWB.DECK.slice(); } })(); let draft = me.deck.slice();
  /* a deck under construction is kept too, with its empty places */
  const unfinished = () => { try { const d = JSON.parse(mem.get('draft')), l = d.filter(Boolean); return d.length === 8 && l.length < 8 && new Set(l).size === l.length && l.every(k => Object.hasOwn(MWB.CARDS, k) && !MWB.CARDS[k].token) ? d : null; } catch (e) { return null; } };
  /* five decks to keep. decks[slot] is the one being edited and played; each holds 8 places, empty ones are null. The older single deck becomes the first */
  const SLOTS = 5, blank = () => Array(8).fill(null); let slot = /^[0-4]$/.test(mem.get('slot') || '') ? +mem.get('slot') : 0, came = 0;
  const decks = (() => { let l = null; try { l = JSON.parse(mem.get('decks')); } catch (e) { } if (!Array.isArray(l)) { slot = 0; l = [unfinished() || me.deck.slice()]; } return Array.from({ length: SLOTS }, (_, i) => { const d = Array.isArray(l[i]) && l[i].length === 8 ? l[i].map(k => typeof k === 'string' && Object.hasOwn(MWB.CARDS, k) && !MWB.CARDS[k].token ? k : null) : blank(); return d.map((k, j) => d.indexOf(k) === j ? k : null); }); })();
  const tabGet = () => { try { return sessionStorage.mwOpen; } catch (e) { return null; } }, tabSet = v => { try { sessionStorage.mwOpen = v; } catch (e) { } };
  let online = false, sheet = null, pick = me.crest, cKind = mem.get('kind'), cPick = {}, cOpen = true, cLevel = Object.hasOwn(LEVELS, mem.get('level') || '') ? mem.get('level') : 'easy', cMap = /^[0-3]$/.test(mem.get('map') || '') ? mem.get('map') : 'random', cTime = Object.hasOwn(TIMES, mem.get('time') || '') ? mem.get('time') : '10', lastReady = {}, lastLeft = 0, wasPhase = '';
  const hello = () => ({ type: 'profile', ...me, ...(sealed ? { save: sealed } : {}) });
  Art.sound.on = mem.get('mute') !== '1';
  const scene = new Art.Scene($('sky')); scene.set('home', me.crest);

  /* connection */
  let send;
  if (window.MWPreview) { document.body.classList.add('preview'); show('pv', true); send = MWPreview(got); }
  else {
    let key = mem.get('key'); if (!key) { key = Array.from(crypto.getRandomValues(new Uint8Array(20)), b => b.toString(16).padStart(2, '0')).join(''); mem.set('key', key); }
    try { if (!sessionStorage.mwTab) sessionStorage.mwTab = Math.random().toString(36).slice(2, 10).padEnd(8, '0'); key += sessionStorage.mwTab; } catch (e) { }
    /* commands go out one after the other, in order; after a bad connection they are sent again (the server counts each only once) */
    let es, beat = 0, seq = Date.now(), out = [], going = false, up = false;
    const pump = async () => {
      if (going || !out.length || !up) return; going = true; const m = out[0]; let ok = false, wait = 0;
      try { const c = new AbortController(), t = setTimeout(() => c.abort(), 7000), r = await fetch('/do', { method: 'POST', headers: { 'x-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(m), signal: c.signal }); clearTimeout(t); ok = r.status < 409; if (r.status === 409) { up = false; open(); } else if (!ok) wait = 1000; } catch (e) { wait = 700; }
      if (ok) { const i = out.indexOf(m); if (i >= 0) out.splice(i, 1); } setTimeout(() => { going = false; pump(); }, wait);
    };
    send = m => { const c = { ...m, seq: ++seq }; if (m.type === 'profile') out = [c, ...out.filter(o => o.type !== 'profile').map(o => ({ ...o, seq: ++seq }))]; else if (out.length < 40) out.push(c); pump(); return seq; };
    const lost = () => { if (online) { online = false; S && draw(); } show('net', true); };
    const open = () => { if (es) es.close(); beat = Date.now(); const s = es = new EventSource('/events?k=' + key + '&v=' + (window.MWV || '')); s.onmessage = e => { if (s !== es) return; beat = Date.now(); const m = JSON.parse(e.data); if (m.type === 'beat') return; if (m.type === 'hello' && m.v && m.v !== window.MWV) { /* the game was updated while this page was open: load the new version, at most once every ten seconds */ const n = +sessionStorage.getItem('mw_re') || 0; if (Date.now() - n > 10000) { sessionStorage.setItem('mw_re', Date.now()); location.reload(); } return; } if (m.type === 'hello') { up = true; show('net', false); } got(m); pump(); }; s.onerror = () => { if (s !== es) return; up = false; lost(); if (s.readyState === 2) setTimeout(() => s === es && open(), 1500); }; }; open();
    setInterval(() => { if (Date.now() - beat > 20000) { up = false; lost(); open(); } }, 2000);
    /* the free server falls asleep when nobody asks it anything for 15 minutes, although somebody has the game open: a small sign of life keeps it awake while the page is really in use */
    let used = Date.now(); addEventListener('pointerdown', () => { used = Date.now(); }, true); setInterval(() => { if (!document.hidden && Date.now() - used < 3600000) fetch('/health', { cache: 'no-store' }).catch(() => { }); }, 300000);
    const wake = () => { if (!document.hidden && Date.now() - beat > 9000) { up = false; open(); } }; document.addEventListener('visibilitychange', wake); addEventListener('online', () => { up = false; open(); }); addEventListener('offline', () => { up = false; lost(); });
  }
  function got(m) {
    if (m.type === 'hello') { online = true; if (me.name) { send(hello()); if (!sheet && !S && tabGet() === 'deck') openSheet('deck'); } else openSheet('name'); return; }
    if (m.type === 'note') return toast(m.text, m.bad);
    if (m.type === 'save') return collected(m);
    if (m.type === 'god') { me = { ...me, god: m.key, crest: 'god' }; mem.set('god', m.key); mem.set('crest', 'god'); taps = []; if (sheet === 'name') openSheet(null); scene.set(scene.kind, 'god'); return God.enter(me.name, 'The world kneels before', true); }
    if (m.type === 'state') { online = true; if (me.crest === 'god' && m.me.name && m.me.crest !== 'god' && !m.me.god) { delete me.god; me.crest = m.me.crest; mem.set('god', ''); mem.set('crest', me.crest); } // the server no longer knows this key
      if (!m.me.name && me.name) send(hello()); S = { ...S, ...m }; draw(); }
  }
  /* the server tells us our collection. Decks lose the cards we do not have */
  function collected(m) {
    const first = !mine; try { mine = JSON.parse(m.d); } catch (e) { return; } sealed = { d: m.d, s: m.s }; mem.set('save', JSON.stringify(sealed)); Plat.wear(Loot.shine(mine), Loot.levels(mine)); let lost = false;
    decks.forEach((d, i) => d.forEach((k, j) => { if (k && !Loot.own(mine, k)) { d[j] = null; lost = true; } })); if (!decks.some(d => d.every(Boolean))) { decks[slot] = MWB.STARTER.slice(); lost = true; } if (!me.deck.every(k => Loot.own(mine, k))) { me.deck = (decks[slot].every(Boolean) ? decks[slot] : decks.find(d => d.every(Boolean))).slice(); mem.set('deck', JSON.stringify(me.deck)); send({ type: 'profile', ...me }); } if (lost) { draft = decks[slot].slice(); mem.set('decks', JSON.stringify(decks)); mem.set('draft', JSON.stringify(draft)); }
    if (m.opened) Packs.opened(m); if (m.gone) Packs.gone(m); if (m.made) { const n = MWB.CARDS[m.made.k].name; toast(m.made.isNew ? `${n} is yours now!` : m.made.plat ? `${n} is platinum now!` : m.made.up ? `${n} is level ${m.made.up} now!` : `${n}: one more copy`); Art.toll(784, .35, 2.5); } if (m.bought) { Art.toll(660, .3, 1.6); chest(); Packs.start(m.bought); return; }
    if (m.reward) { prize = m.reward; Packs.reward($('wendR'), prize); if (prize.title === 'Tutorial done') Packs.start('bell'); else { const l = m.reward.packs.length; setTimeout(() => { if (l && !(S && S.room)) toast(`You won ${l} pack${l > 1 ? 's' : ''}!`); }, 500); } }
    chest(); if (sheet === 'deck') deck(); if (sheet === 'packs') packs(); if (first && !mine.t) setTimeout(() => { if (!me.name || S && S.room || sheet || Tut.on) return; if (mem.get('newbie')) tutorial(); else openSheet('news'); mem.set('newbie', ''); }, 60);
  }
  const chest = () => { const n = mine ? Loot.closed(mine) : 0; $('pkN').hidden = !n; $('pkN').textContent = n; $('tutB').hidden = !mine || !!mine.t; purse(); };
  /* the purse in the top bar; it counts up when coins come in */
  let shownM = null, runM = 0; const purse = () => { const b = $('monBtn'), to = mine ? mine.m : 0; b.hidden = !mine; if (!b.firstChild) b.innerHTML = Packs.COIN + '<b></b>'; const n = b.querySelector('b'); if (shownM == null || to === shownM) { shownM = to; n.textContent = to; return; } const from = shownM, t0 = performance.now(); shownM = to; b.classList.remove('up', 'dn'); void b.offsetWidth; b.classList.add(to > from ? 'up' : 'dn'); cancelAnimationFrame(runM); const go = () => { const k = Math.min(1, (performance.now() - t0) / 900); n.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) runM = requestAnimationFrame(go); }; go(); };
  const tutorial = () => { if (S && S.room) return; openSheet(null); Tut.begin({ name: me.name || 'You', crest: me.crest, done: won => { if (S) draw(); if (won) { if (mine && !mine.t) send({ type: 'tutorial' }); else toast('Well fought!'); } } }); };
  let peek = null; const ODDS = id => { const P = Loot.PACKS[id], t = P.w.reduce((a, b) => a + b, 0); return `<b>${P.name}</b>: ${P.n} cards${P.floor ? `, at least one ${Loot.RAR[P.floor].name.toLowerCase()} or better` : ''}. ${P.text || ''}<table>${Loot.RK.map((r, i) => P.w[i] ? `<tr><td style="color:${Loot.RAR[r].c}">${Loot.RAR[r].name}</td><td>${+(P.w[i] / t * 100).toFixed(1)}% per card</td></tr>` : '').join('')}${P.gold ? `<tr><td>Golden Joker</td><td>${+(P.gold * 100).toFixed(1)}% per pack</td></tr>` : ''}</table>`; };
  function packs() {
    if (!mine) return; const n = Loot.count(mine), N = Loot.ALL.length, pl = Loot.ALL.filter(k => Loot.plat(mine, k)).length; put('pkCol', `<span>${n} of ${N} cards</span><i><b style="width:${n / N * 100}%"></b></i>`);
    const have = ['bell', 'dragon', 'gold', 'arcane', 'beast', 'wax', 'bronze', 'iron'].filter(k => mine.p[k]), tile = k => { const P = Loot.PACKS[k], few = P.cost - mine.m; return `<div class="sh${few > 0 ? ' few' : ''}${peek === k ? ' on' : ''}"><button type="button" class="shi" data-peek="${k}" aria-label="${P.name}, show the chances"><canvas data-pack="${k}"></canvas><b>${P.name}</b><small>${P.n} cards${P.floor ? `<br><em style="color:${Loot.RAR[P.floor].c}">with ${P.floor === 'epic' ? 'an' : 'a'} ${Loot.RAR[P.floor].name.toLowerCase()}</em>` : { arcane: '<br>Spells, mages', beast: '<br>Beasts, dragons', wax: '<br>Wax troops' }[k] || ''}</small></button><button type="button" class="buy" data-buy="${k}" ${few > 0 ? 'disabled' : ''} aria-label="Buy for ${P.cost} coins">${Packs.COIN}${P.cost}</button></div>`; };
    put('pkL', have.length ? `<h3>Your packs</h3><div class="pks">${have.map(k => `<button type="button" class="pk" data-pk="${k}" aria-label="Open a ${Loot.PACKS[k].name}, you have ${mine.p[k]}"><canvas data-pack="${k}"></canvas><b>Open</b><u>${mine.p[k]}</u></button>`).join('')}</div>` : '');
    put('pkS', `<h3>Shop <span class="mon">${Packs.COIN}${mine.m}</span></h3><div class="shs">${['iron', 'bronze', 'gold', 'dragon'].map(tile).join('')}</div><div class="shs t3">${['arcane', 'beast', 'wax'].map(tile).join('')}</div>`);
    put('pkJ', `<div><canvas data-joker="gold"></canvas><span><b>${mine.g} Golden Joker${mine.g === 1 ? '' : 's'}</b>${Loot.count(mine) < Loot.ALL.length ? 'Any card you are missing' : 'One more copy of any card'}</span></div>`);
    put('pkInfo', peek ? ODDS(peek) : 'Every pack holds at least one new card until you have them all. Tap a pack in the shop to see its chances. Win battles for more coins and packs.'); Packs.paint($('packs'));
  }
  function toast(text, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = text; $('toasts').append(d); setTimeout(() => d.remove(), 3600); }

  /* sheets */
  function openSheet(id) {
    if (sheet) show(sheet, false); sheet = id; tabSet(id === 'deck' ? 'deck' : ''); if (!id) return; show(id, true);
    if (id === 'packs') { peek = null; packs(); } if (id === 'news') Packs.paint($('news')); if (id === 'name') { $('bkP').hidden = !mine; $('nm').value = me.name; pick = me.crest; taps = []; $('nameT').textContent = me.name ? 'Name and crest' : 'Choose your name'; $('nameGo').textContent = me.name ? 'Save name' : 'Enter'; $('name').querySelector('[data-close]').hidden = !me.name; $('erikB').textContent = Lang.on ? 'Erik-Modus ausschalten (Englisch)' : 'Erik mode (everything in German)'; crests(); }
    if (id === 'play') { if (!$('rn').value) $('rn').value = Lang.t(me.name + "'s room"); const n = crew(); if (!KINDS[cKind]) cKind = 'battle'; for (const k in KINDS) { if (!KINDS[k].l.includes(cPick[k])) cPick[k] = mem.get('mode_' + k); if (!KINDS[k].l.includes(cPick[k])) cPick[k] = KINDS[k].l[0]; if (n > MODES[cPick[k]].size) cPick[k] = KINDS[k].l.find(m => MODES[m].size >= n && !MODES[m].alone) || cPick[k]; } opts(false); play(); }
    if (id === 'mode' && S && S.room) put('rModes', Object.keys(KINDS).map(k => `<h3>${KINDS[k].name}</h3>` + tiles(KINDS[k].l.filter(m => !MODES[m].alone), S.room.mode)).join(''));
    if (id === 'side') $('sideFind').value = ''; if (id === 'deck') { draft = decks[slot].slice(); swap = null; look = innerWidth > innerHeight ? draft[0] : null; tab = 'all'; deck(); $('all').scrollTop = 0; }
    if (S) draw(); if (matchMedia('(hover:hover)').matches) { const i = $(id).querySelector('input'); if (i) i.focus(); }
  }
  const crests = () => { $('crests').innerHTML = CRESTS.concat(me.god ? 'god' : []).map(c => `<button type="button" data-crest="${c}" aria-pressed="${c === pick}">${Art.badge(c)}</button>`).join(''); };
  /* every way to play, in three kinds. The picture on each: who stands on which side */
  const KINDS = { battle: { name: 'Battle', l: ['duel', 'three', 'teams', 'ffa'] }, survival: { name: 'Survival', l: ['siege', 'siege2', 'siege3'] }, gm: { name: 'Game Master', l: ['master1', 'master3', 'master2', 'master'] } }, SHORT = { duel: '1 vs 1', three: '1 vs 1 vs 1', teams: '2 vs 2', ffa: 'Free for all', siege: 'Solo', siege2: 'Duo', siege3: 'Trio', master1: '1 vs 1', master3: '1 vs 1 vs 1', master2: '2 vs 2', master: 'Free for all' };
  const SIDES = { duel: 'a b', three: 'a b c', teams: 'aa bb', ffa: 'a b c d', siege: 'a x', siege2: 'aa x', siege3: 'aaa x', master1: 'b c', master3: 'b c d', master2: 'bb cc', master: 'b c d a' }, HUE = { a: '#8ff0dd', b: '#e2574a', c: '#e8b04a', d: '#a884e0' };
  const pic = m => { let x = 0, s = ''; for (const c of SIDES[m]) { if (c === ' ') { x += 9; continue; } s += c === 'x' ? `<path fill="#b9ccc6" d="M${x} 24V7h4v4h4V7h4V1h6v6h4v4h4V7h4v17h-11v-7h-8v7z"/>` : `<path fill="${HUE[c]}" d="M${x} 2h18v11q0 8-9 12q-9-4-9-12z"/>`; x += c === 'x' ? 30 : 21; } return `<svg viewBox="0 0 ${x} 26" aria-hidden="true">${s}</svg>`; };
  const tiles = (l, on) => `<div class="modes n${l.length}">${l.map(m => `<button type="button" data-mode="${m}" aria-pressed="${m === on}">${pic(m)}${SHORT[m]}</button>`).join('')}</div>`;
  const crew = () => S && S.party ? S.party.members.length : 1, opts = on => { show('pMain', !on); show('pMore', on); $('pT').textContent = on ? 'Options' : 'Play'; };
  function play() {
    const m = cPick[cKind], sv = cKind === 'survival', gm = cKind === 'gm', solo = MODES[m].alone, friends = crew() > 1;
    put('pKind', Object.keys(KINDS).map(k => `<button type="button" data-kind="${k}" aria-pressed="${k === cKind}">${KINDS[k].name}</button>`).join('')); put('pMode', tiles(KINDS[cKind].l, m));
    let best = 0; if (sv) try { best = +localStorage.getItem('mw_siege' + (m.slice(5) || '')) || 0; } catch (e) { }
    put('pText', { duel: 'Break the other bell before yours falls.', three: 'Three players, three bells. The last one standing wins.', teams: 'Two teams with one bell each. You share your essence.', ffa: 'Two to four players. The last bell standing wins.' }[m] || (sv ? `Hold one bell against the Dark Castle as long as you can. ${best ? `<b>Your record: ${best} rounds.</b>` : ''}` : 'You host and watch. You see every deck and start the match.'));
    stage(BOARD[m], cMap); put('pName', cMap === 'random' ? 'Random map' : mapName(cMap));
    put('pBits', [sv ? '' : TIMES[cTime].name, gm || solo ? '' : LEVELS[cLevel].name + ' bots', solo || cOpen ? '' : 'private'].filter(Boolean).map(x => `<span>${x}</span>`).join(''));
    put('pGo', solo ? '<button type="button" class="btn red" data-start="solo">Start</button>' : '<button type="button" class="btn red" data-start="room">Create room</button>' + (gm || friends ? '' : `<button type="button" class="btn bone" data-start="solo">${sv ? 'With bots' : `Against bots`}</button>`));
    maps('pMap', cMap, BOARD[m]); picker('pTime', cTime); levels(); show('pTime', !sv); show('pLevel', !gm && !solo); show('pRoom', !solo); for (const b of $('cOpen').children) b.setAttribute('aria-pressed', (b.dataset.open === '1') === cOpen);
  }
  const clockText = t => TIMES[t].min ? `${TIMES[t].min} minutes each for the whole battle. Your clock only runs on your turn. Breaking a bell gives extra time. Every bell has ${TIMES[t].bell || 100} life.` : 'No clock for the battle, 90 seconds for every turn. Breaking a bell gives 30 seconds more. Every bell has 100 life.';
  const LK = Object.keys(LEVELS), levels = () => put('pLevel', `<b>Bots</b><div class="times lv">${Object.keys(LEVELS).map(k => `<button type="button" data-level="${k}" aria-pressed="${k === cLevel}"><b>${LEVELS[k].name}</b></button>`).join('')}</div>`);
  const BOARD = { duel: 'solo', master1: 'solo', teams: 'duo', master2: 'duo', three: 'ypsilon', master3: 'ypsilon', ffa: 'quad', master: 'quad', siege: 'burg', siege2: 'burg', siege3: 'burg' };
  // the battlefield in the Play menu: the next picture waits until it is loaded and then fades in over the old one, nothing moves
  let staged = ''; const stage = (b, m) => { const key = b + m; if (staged === key) return; staged = key; const box = $('pPic'), n = document.createElement('div'), l = m === 'random' ? [0, 1, 2, 3] : [m]; n.className = 'pic' + (l.length > 1 ? ' four' : ''); n.innerHTML = l.map(i => `<img src="maps/v${b}${i}.webp" alt="">`).join('') + (l.length > 1 ? '<b>?</b>' : ''); Promise.all([...n.querySelectorAll('img')].map(i => i.decode().catch(() => { }))).then(() => { if (staged !== key) return; const old = [...box.children]; box.append(n); setTimeout(() => old.forEach(o => o.remove()), 320); }); };
  const maps = (id, m, b) => put(id, `<b>Map: ${mapName(m)}</b><div class="maps">${['random', '0', '1', '2', '3'].map(k => `<button type="button" data-map="${k}" aria-label="${mapName(k)}" aria-pressed="${k === m}">${k === 'random' ? '<i class="rnd4">' + [0, 1, 2, 3].map(i => `<img src="maps/${b ? 'v' + b : 't'}${i}.webp" alt="">`).join('') + '</i>' : `<img src="maps/${b ? 'v' + b : 't'}${k}.webp" alt="">`}<span>${mapName(k)}</span></button>`).join('')}</div>`), mapName = k => k === 'random' ? 'Random' : THEMES[k];
  const picker = (id, t) => { put(id, `<b>Thinking time</b><div class="times">${Object.keys(TIMES).map(k => `<button type="button" data-time="${k}" aria-pressed="${k === t}">${TIMES[k].min ? `<b>${TIMES[k].min}</b>min` : '<b>90 s</b>a turn'}</button>`).join('')}</div><p>${clockText(t)}</p>`); };

  /* deck: your eight cards on top, the collection below. Cards are dragged or tapped into place; a full deck saves itself */
  let look = null, swap = null, tab = 'all'; const TABS = { all: ['All', () => true], miss: ['Missing', () => true], troop: ['Troops', c => c.kind === 'troop' && !c.siege], siege: ['Siege', c => c.siege], building: ['Buildings', c => c.kind === 'building'], spell: ['Spells', c => c.kind === 'spell'] };
  const inDeck = k => draft.indexOf(k), holes = () => draft.filter(k => !k).length;
  function deck() {
    const C = MWB.CARDS, own = k => !mine || Loot.own(mine, k), chip = (k, h) => { if (!mine) return h; const c = mine.c[k] || 0, N = Packs.next(k, c), r = Loot.RAR[Loot.OF[k]].c; return h.replace('</button>', c ? `<span class="cp${c >= N ? ' f' : ''}" style="--r:${r}">${c >= N ? 'Max' : c + '/' + N}</span></button>` : '</button>').replace('<button ', `<button style="--r:${r}" `); }, n = 8 - holes(), avg = n ? draft.reduce((s, k) => s + (k ? C[k].cost : 0), 0) / n : 0;
    $('deckN').textContent = n < 8 ? `${n} of 8 cards` : mine ? `${Loot.count(mine)} of ${Loot.ALL.length} found` : `Average cost ${avg.toFixed(1)}`; $('deckN').className = n < 8 ? 'warn' : ''; $('deck').classList.toggle('swap', !!swap);
    put('slots', decks.map((d, i) => { const m = d.filter(Boolean).length; return `<button type="button" data-ds="${i}" aria-pressed="${i === slot}" aria-label="Deck ${i + 1}${m < 8 ? m ? `, ${m} of 8 cards` : ', empty' : ''}"><b>${i + 1}</b>${m === 8 ? `<canvas data-k="${d[0]}"></canvas>` : `<i>${m ? m + '/8' : '+'}</i>`}</button>`; }).join(''));
    put('mine', draft.map((k, i) => k ? War.card(k, `data-card="${k}" data-slot="${i}"`, (i ? '' : 'first ') + (k === look ? 'look' : '')) : `<button type="button" class="hole${i ? '' : ' first'}" data-slot="${i}" aria-label="${i ? 'Empty place' : 'Empty start place'}">+</button>`).join(''));
    put('tabs', Object.keys(TABS).map(t => `<button type="button" data-tab="${t}" aria-pressed="${t === tab}">${TABS[t][0]}${t === 'miss' && mine ? ' ' + (Loot.ALL.length - Loot.count(mine)) : ''}</button>`).join(''));
    const l = Object.keys(C).filter(k => !C[k].token && inDeck(k) < 0 && TABS[tab][1](C[k]) && (tab !== 'miss' || !own(k))).sort((a, b) => own(b) - own(a) || C[a].cost - C[b].cost); put('all', l.length ? l.map(k => chip(k, War.card(k, `data-card="${k}"`, (own(k) ? '' : 'lock ') + (k === look ? 'look' : '')))).join('') : `<p class="hint">${tab === 'miss' ? 'You have every card!' : 'All of these are in your deck.'}</p>`);
    const B = (w, t, c) => `<button type="button" class="btn ${c || ''}" data-dk="${w}">${t}</button>`, i = look ? inDeck(look) : -1, has = look && mine ? mine.c[look] || 0 : 0, N = look ? Packs.next(look, has) : 1, top = look && has >= Loot.need(look), LV = has ? Loot.level(mine, look) : 0, plus = look && LV && LV < 3 ? MWB.LV[look][LV - 1] : null, WHAT = { hp: 'life', dmg: 'damage', heal: 'healing', turns: 'essence round' }, R = look ? Loot.RAR[Loot.OF[look]] : null, note = look && mine ? `<span class="rar" style="--r:${R.c}"><span>${R.name}</span><i><b style="width:${Math.min(100, has / N * 100)}%"></b></i>${top ? 'Platinum' : has ? `${has}/${N} to ${LV < 3 ? 'level ' + (LV + 1) : 'platinum'}` : 'Not found yet'}</span>${plus ? `<span class="nxt">Level ${LV + 1}: +${plus[1]} ${WHAT[plus[0]]}</span>` : ''}` : '', more = !look || !mine ? '' : !has ? mine.g ? B('gold', `Golden Joker (${mine.g})`, 'gjk') : '' : !top ? mine.g && Loot.count(mine) === Loot.ALL.length ? B('gold', `Golden +1 (${mine.g})`, 'gjk') : '' : B('skin', mine.x.includes(look) ? 'Platinum look' : 'Normal look', 'pls');
    put('deckInfo', swap ? `<div><b>Swap in ${C[swap].name}</b><p>Tap the card in your deck that should go.</p></div>${B('no', 'Cancel')}` : look ? `<canvas class="pic" data-k="${look}" data-l="${Plat.level(look)}"${Plat.mine(look) ? ' data-p="1"' : ''}></canvas><div>${note}${i ? '' : '<p class="fst">Always in your first hand.</p>'}${War.about(look)}</div><span class="bts">${i < 0 ? own(look) ? B('use', 'Use', 'red') : '' : (i ? B('first', 'Start card', 'gold') : '') + B('out', 'Take out')}${more}</span>` : !n && decks[came].some(Boolean) ? `<div><b>Deck ${slot + 1} is empty</b><p>Add 8 cards below, or start with a copy.</p></div>${B('copy', `Copy deck ${came + 1}`, 'gold')}` : `<div><p>${n < 8 ? `${8 - n} place${n < 7 ? 's' : ''} free. These cards are kept. Until you have 8, you play with your last full deck.` : 'The card in the golden place is always in your first hand. Drag cards into your deck, or tap them. Blue cards only attack buildings, yellow cards are spells.'}</p></div>`);
    War.paint($('deck'), Art.COL[me.crest]);
  }
  function saveDeck() { decks[slot] = draft.slice(); mem.set('decks', JSON.stringify(decks)); mem.set('slot', slot); mem.set('draft', JSON.stringify(draft)); if (!holes() && draft.join() !== me.deck.join()) { me.deck = draft.slice(); mem.set('deck', JSON.stringify(draft)); send({ type: 'profile', ...me }); } deck(); }
  function setCard(k, to) { if (mine && !Loot.own(mine, k)) { look = k; swap = null; toast('You do not have this card yet.'); return deck(); }
    // put card k into place `to`; the card that was there changes places or goes back
    const from = inDeck(k); if (to < 0) to = draft.indexOf(null); if (to < 0) { swap = look = k; return deck(); } const old = draft[to]; draft[to] = k; if (from >= 0 && from !== to) draft[from] = old; swap = null; look = k; Art.toll(392, .16, .5); saveDeck(); }
  function useSlot(i) { if (i === slot) return; if (draft.some(Boolean)) came = slot; slot = i; draft = decks[i].slice(); swap = null; look = null; Art.toll(330, .16, .5); saveDeck(); }
  function takeOut(k) { const i = inDeck(k); if (i >= 0) { draft[i] = null; look = k; swap = null; saveDeck(); } }
  function tapDeck(b) { const d = b.dataset; if (d.tab) { tab = d.tab; $('all').scrollTop = 0; return deck(); } if (d.ds) return useSlot(+d.ds); if (d.dk) return d.dk === 'copy' ? (draft = decks[came].slice(), saveDeck()) : d.dk === 'use' ? setCard(look, -1) : d.dk === 'first' ? setCard(look, 0) : d.dk === 'out' ? takeOut(look) : d.dk === 'gold' ? send({ type: 'joker', k: look, gold: true }) : d.dk === 'skin' ? send({ type: 'skin', k: look, on: mine.x.includes(look) }) : (swap = null, deck()); if (d.slot && swap) return setCard(swap, +d.slot); if (d.card) { look = look === d.card && !swap ? null : d.card; swap = null; deck(); } }
  { // dragging: at once in the deck, after a short press in the list so that the list still scrolls
    const box = $('deck'); let d = null, hot = null; const ghost = document.createElement('div'); ghost.id = 'dghost'; ghost.hidden = true; document.body.append(ghost);
    const light = e => { const o = document.elementFromPoint(e.clientX, e.clientY), t = o && (o.closest('#mine [data-slot]') || (d.from >= 0 && o.closest('#all'))); if (t !== hot) { if (hot) hot.classList.remove('hot'); hot = t || null; if (hot) hot.classList.add('hot'); } return o; };
    const start = e => { d.on = true; clearTimeout(d.z); try { box.setPointerCapture(d.id); } catch (x) { } const r = d.b.getBoundingClientRect(), c = d.b.cloneNode(true), w = Math.max(84, r.width); c.style.cssText = `width:${w}px;height:${r.height * w / r.width}px`; ghost.style.width = w + 'px'; ghost.replaceChildren(c); const a = d.b.querySelector('canvas'), q = c.querySelector('canvas'); q.width = a.width; q.height = a.height; q.getContext('2d').drawImage(a, 0, 0); ghost.hidden = false; d.b.classList.add('lift'); box.classList.add('drag'); move(e); };
    const move = e => { ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-62%) rotate(-3deg)`; light(e); };
    box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-card]'); if (!b || d || e.button || b.classList.contains('lock')) return; d = { b, k: b.dataset.card, from: b.dataset.slot ? +b.dataset.slot : -1, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; { const v = d; for (const k of ['touchend', 'touchcancel']) b.addEventListener(k, () => setTimeout(() => { if (d === v) drop(); }, 60), { once: true }); } if (d.from < 0 && e.pointerType !== 'mouse') { const p = { clientX: e.clientX, clientY: e.clientY }; d.z = setTimeout(() => d && !d.on && start(p), 230); } });
    box.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; if (d.on) return move(e); const x = Math.abs(e.clientX - d.x), y = Math.abs(e.clientY - d.y); if (Math.hypot(x, y) < 9) return; if (d.from >= 0 || e.pointerType === 'mouse' || x > y * 1.6) start(e); else { clearTimeout(d.z); d = null; } });
    const end = e => { if (!d || e.pointerId !== d.id) return; clearTimeout(d.z); const v = d; if (v.on) { const o = e.type === 'pointerup' ? light(e) : null, slot = o && o.closest('#mine [data-slot]'), inMine = o && o.closest('#mine'); ghost.hidden = true; v.b.classList.remove('lift'); box.classList.remove('drag'); if (hot) hot.classList.remove('hot'); hot = null; if (slot) setCard(v.k, +slot.dataset.slot); else if (inMine && v.from < 0) setCard(v.k, -1); else if (v.from >= 0 && o && o.closest('#all')) takeOut(v.k); } d = null; };
    const drop = () => { if (d) end({ type: 'pointercancel', pointerId: d.id }); ghost.hidden = true; }; addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('pointerdown', e => { if (d && (e.isPrimary || e.pointerId === d.id)) drop(); }, true); box.addEventListener('lostpointercapture', e => { if (e.target !== box) return; const v = d; setTimeout(() => { if (v && d === v) drop(); }, 150); }); addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); }); box.addEventListener('contextmenu', e => { if (e.target.closest('[data-card]')) e.preventDefault(); });
    box.addEventListener('touchmove', e => { if (d && d.on) e.preventDefault(); }, { passive: false });
  }

  /* drawing the state */
  const BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-4 0-5 3-5 7 0 4-1 5-3 7h16c-2-2-3-3-3-7 0-4-1-7-5-7ZM10 20h4"/>', soundIcon = () => { $('sndBtn').innerHTML = BELL + (Art.sound.on ? '' : '<path d="M3 3 21 21"/>') + '</svg>'; $('sndBtn').setAttribute('aria-label', Art.sound.on ? 'Turn sound off' : 'Turn sound on'); }; soundIcon();
  const AT = { menu: 'In the menu', room: 'In a room', battle: 'In battle' };
  function draw() {
    const r = S.room, g = S.party, my = S.me;
    put('meBtn', me.name ? Art.badge(my.name ? my.crest : me.crest) + `<span data-own>${esc(my.name || me.name)}</span>` : '');
    $('dot').className = 'dot' + (online ? '' : ' off'); put('onTxt', online ? S.online.length + '<em> online</em>' : 'Reconnecting');
    document.body.classList.toggle('inroom', !!r); show('home', !r); show('party', !r && !!me.name); show('room', !!r);
    scene.set(r ? 'room' : 'home', me.crest);
    // group strip
    const mem_ = g ? g.members : [{ id: my.id, name: my.name, crest: me.crest, live: true }];
    put('party', `<div class="who"><b>Group</b><small>${mem_.length} of ${PARTY_MAX}</small></div>` + mem_.map(p => `<button class="seat${g && g.leader === p.id ? ' lead' : ''}${p.live ? '' : ' off'}" data-sheet="grp" aria-label="${esc(p.name)}">${Art.badge(p.crest)}</button>`).join('') + Array(PARTY_MAX - mem_.length).fill('<button class="seat free" data-sheet="grp" aria-label="Add a player">+</button>').join(''));
    // room list
    if (sheet === 'join') put('rooms', S.rooms.length ? S.rooms.map(q => { const n = q.slots.filter(Boolean).length, full = n === q.slots.length; return `<div class="row"><div><b>${esc(q.name)}</b><span>${MODES[q.mode].name}, ${TIMES[q.time].name}, ${q.map === 'random' ? 'random map' : mapName(q.map)}, hosted by ${esc(q.host)}</span></div><div class="pips" role="img" aria-label="${n} of ${q.slots.length} players">${q.slots.map(c => c ? Art.badge(c) : '<i></i>').join('')}</div><button class="btn ${full || q.phase !== 'waiting' ? '' : 'red'}" data-join="${q.code}" ${full || q.phase !== 'waiting' ? 'disabled' : ''}>${q.phase === 'battle' ? 'In battle' : full ? 'Full' : 'Join'}</button></div>`; }).join('') : '<div class="none"><b>No open rooms yet</b><p>Create one and it shows up here for everyone.</p><button class="btn red" data-go="play">Create room</button></div>');
    // players online
    if (sheet === 'side') {
      const f = $('sideFind').value.trim().toLowerCase(), l = S.online.filter(p => p.id !== my.id && p.name.toLowerCase().includes(f));
      put('people', l.length ? l.map(p => { const inn = r ? r.slots.some(s => s && s.id === p.id) : g && g.members.some(m => m.id === p.id); return `<div class="pl">${Art.badge(p.crest)}<div><b>${esc(p.name)}</b><span>${AT[p.at]}</span></div>${inn ? `<span>${r ? 'In your room' : 'In your group'}</span>` : `<button class="btn" data-invite="${esc(p.id)}">Invite</button>`}</div>`; }).join('') : `<div class="none"><b>${f ? 'Nobody by that name' : 'You are the first one here'}</b><p>${f ? 'Check the spelling.' : 'Send your friends the link to the game.'}</p></div>`);
    }
    if (sheet === 'grp') put('grpBody', mem_.map(p => `<div class="pl">${Art.badge(p.crest)}<div><b>${esc(p.name)}</b><span>${!p.live ? 'Reconnecting' : g && g.leader === p.id ? 'Group leader, picks the room' : p.id === my.id ? 'You' : 'Online'}</span></div></div>`).join('') + `<div class="two" style="margin-top:16px">${g ? `<button type="button" data-copy="${g.code}"><b style="letter-spacing:.12em;color:var(--ess)">${g.code}</b><span>Tap to copy the group code</span></button>` : '<button type="button" data-do="group"><b>Get a group code</b><span>Friends enter it to join you</span></button>'}<button type="button" data-sheet="side"><b>Invite players</b><span>From everyone online</span></button></div>` + (g ? '<button type="button" class="btn full" style="margin-top:10px" data-do="groupleave">Leave group</button>' : ''));
    // invites
    let box = $('invs'); if (!box) { box = document.createElement('div'); box.id = 'invs'; box.style.cssText = 'display:grid;gap:8px'; $('toasts').prepend(box); }
    put('invs', S.invites.map(v => `<div class="toast inv">${Art.badge(v.crest)}<p>${esc(v.from)} invites you to their ${v.kind}</p><button class="btn red" data-yes="${v.code}">Join</button><button class="btn no" data-no="${v.code}">No</button></div>`).join(''));
    if (r) room(r, my); else { if (!Tut.on) War.show(null); prizeOff(); show('count', false); show('battle', false); wasPhase = ''; lastReady = {}; }
  }
  const thumb = m => m === 'random' ? '<b class="q">?</b>' : `<img src="maps/t${m}.webp" alt="">`;
  const CLOCK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="13" r="8.500"/><path d="M12 8v5l3.500 2M9 2h6"/></svg>';
  const prizeOff = () => { if (prize && !Tut.on) { prize = null; Packs.reward($('wendR'), null); } };
  function room(r, my) {
    if (!r.war || r.war.winner == null) prizeOff();
    if (sheet === 'play' || sheet === 'join' || sheet === 'grp' || (r.war && sheet)) openSheet(null);
    const host = r.host === my.id, wait = r.phase === 'waiting', mine = r.slots.find(s => s && s.id === my.id);
    $('rName').textContent = r.name; put('rMode', host ? `<button type="button" class="rm" data-sheet="mode" aria-label="Mode ${MODES[r.mode].name}, change">${MODES[r.mode].name}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></button>` : `<div class="rm">${MODES[r.mode].name}</div>`); if (sheet === 'mode' && !host) openSheet(null);
    if (sheet === 'map') { if (host) maps('rMap', r.map); else openSheet(null); } if (sheet === 'time') { if (host) picker('rTime', r.time); else openSheet(null); } put('rKeys', (r.gm ? `<span class="pill gmp">${Art.badge(r.gm.crest)}<span>${r.gm.id === my.id ? 'You are the Game Master' : 'Game Master ' + esc(r.gm.name)}</span></span>` : '') + (host ? `<button class="pill mp" data-sheet="map" aria-label="Map ${mapName(r.map)}, change">${thumb(r.map)}<span>${mapName(r.map)}</span></button>` : `<span class="pill mp">${thumb(r.map)}<span>${mapName(r.map)}</span></span>`) + (MODES[r.mode].siege ? '' : host ? `<button class="pill clock" data-sheet="time" aria-label="Thinking time ${TIMES[r.time].name}, change">${CLOCK}${TIMES[r.time].name}</button>` : `<span class="pill clock">${CLOCK}${TIMES[r.time].name}</span>`) + `<button class="pill" data-copy="${r.code}" aria-label="Copy room code ${r.code}"><span class="cw">Code</span> <span class="code">${r.code}</span></button>` + (host ? `<button class="pill pub" data-open="${r.open ? 0 : 1}" aria-label="Switch to ${r.open ? 'private' : 'public'}">${r.open ? 'Public' : 'Private'}</button>` : `<span class="pill pub">${r.open ? 'Public' : 'Private'}</span>`));
    const n = r.slots.length; $('field').className = 'field f' + n;
    put('field', r.slots.map((s, i) => (i === n / 2 && (MODES[r.mode].duel || MODES[r.mode].teams) ? '<div class="vs got">vs</div>' : '') + (s ? `<div class="slot"><canvas data-c="${s.crest}" data-on="${s.ready ? 1 : ''}" aria-hidden="true"></canvas>${host && s.id !== my.id ? `<button class="kick" data-kick="${esc(s.id)}" aria-label="Remove ${esc(s.name)}">&times;</button>` : ''}<div class="plate${s.ready ? ' on' : ''}"><b>${esc(s.name)}</b> <span>${s.bot ? (l => host ? `<button type="button" class="lvb" data-botlv="${i}" data-to="${LK[(LK.indexOf(l) + 1) % LK.length]}" aria-label="${esc(s.name)}: ${LEVELS[l].name}, change">Bot: <b>${LEVELS[l].name}</b><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg></button>` : 'Bot, ' + LEVELS[l].name)(s.level || 'normal') : s.live === false ? 'Reconnecting' : s.ready ? 'Ready' : s.id === r.host ? 'Host, not ready' : 'Not ready'}</span></div></div>`
      : `<div class="slot free"><div class="pad"><button class="btn" data-sheet="side">Invite</button>${host ? `<button class="btn" data-bot="${i}">Add bot</button>` : ''}${MODES[r.mode].teams && mine ? `<button class="btn" data-move="${i}">Move here</button>` : ''}</div><div class="plate"><b>Open spot</b></div></div>`)).join(''));
    const log = $('log'), end = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    if (put('log', r.chat.map(c => c.who ? `<div data-own><b>${esc(c.who)}</b> ${esc(c.text)}</div>` : `<div><i>${esc(c.text)}</i></div>`).join('')) && end) log.scrollTop = log.scrollHeight;
    const gm = r.gm && r.gm.id === my.id, set = gm ? r.gm.ready : mine && mine.ready, all = r.slots.filter(Boolean); $('rdy').textContent = gm ? set ? all.every(s => s.ready) ? 'Stop the start' : 'Waiting for players' : 'Start match' : set ? 'Cancel ready' : 'Ready'; $('rdy').className = 'btn ' + (set ? '' : 'red');
    r.slots.forEach(s => { if (!s) return; if (s.ready && lastReady[s.id] === false) Art.toll({ flame: 294, moon: 330, sun: 392, sword: 440, crown: 494, eye: 587, god: 82 }[s.crest], .3, 2.2); lastReady[s.id] = s.ready; });
    show('count', r.phase === 'count'); $('count').textContent = r.left; if (r.phase === 'count' && r.left !== lastLeft) Art.toll(196, .35, 1.4); lastLeft = r.left;
    War.show(r.war, r.code + r.war0, S.ack, r.name === 'Practice' && !r.open); show('battle', r.phase === 'battle' && !r.war); if (r.phase === 'battle' && wasPhase !== 'battle') Art.toll(110, .7, 6); wasPhase = r.phase;
  }
  { const f = t => { if (S && S.room && !document.hidden) for (const c of $('field').querySelectorAll('canvas')) if (!c._t || t - c._t > 32) { c._t = t; Art.tower(c, c.dataset.c, !!c.dataset.on, t / 1000); } requestAnimationFrame(f); }; requestAnimationFrame(f); }

  /* input */
  function copy(t) { const ok = () => toast('Code ' + t + ' copied.'), no = () => toast('Code: ' + t); try { navigator.clipboard.writeText(t).then(ok, no); } catch (e) { no(); } }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b && b.dataset;
    if (!b) { if (e.target.classList.contains('sheet') && sheet === e.target.id && me.name) openSheet(null); else if (!sheet && S && !S.room && e.target.closest('body') && !e.target.closest('header,section,.acts,#toasts,#war')) { scene.ring(); Art.toll(); } return; }
    if (b.closest('#unpack') || b.closest('#coach')) return;
    if ('close' in d) openSheet(null);
    else if (d.tut) tutorial();
    else if (d.buy) send({ type: 'buy', pack: d.buy });
    else if (d.pk) Packs.start(d.pk);
    else if (d.peek) { peek = peek === d.peek ? null : d.peek; packs(); if (peek) $('pkInfo').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else if (b.id === 'bkC') { const t = btoa(JSON.stringify(sealed)); const no = () => { $('bkI').value = t; $('bkI').select(); toast('Copy the code from the field below.'); }; try { navigator.clipboard.writeText(t).then(() => toast('Backup code copied. Keep it somewhere safe.'), no); } catch (x) { no(); } }
    else if (b.id === 'ccR') { const v = $('ccI').value.trim(); if (!v) return $('ccI').focus(); send({ type: 'code', key: v }); $('ccI').value = ''; }
    else if (b.id === 'bkR') { let v = null; try { v = JSON.parse(atob($('bkI').value.trim())); } catch (x) { } if (!v || !v.d) return toast('This backup code is not valid.', true); send({ type: 'restore', save: { d: v.d, s: v.s } }); $('bkI').value = ''; openSheet(null); }
    else if (d.go) { if (d.go !== 'deck' && d.go !== 'packs' && S && S.party && S.party.leader !== S.me.id) return toast('Your group leader picks the room.', true); if (!sheet) { scene.ring(.7); Art.toll(146, .4, 3); } openSheet(d.go); }
    else if (d.sheet) openSheet(d.sheet);
    else if (b.closest('#deck')) tapDeck(b);
    else if (d.crest) { pick = d.crest; if (pick !== 'god' && !me.god && me.name) { taps.push(CRESTS.indexOf(pick)); taps = taps.slice(-8); if (taps.length === 8) send({ type: 'god', key: taps.join('') }); } crests(); $('crests').querySelector(`[data-crest=${pick}]`).focus(); }
    else if (d.kind) { cKind = d.kind; mem.set('kind', cKind); play(); $('pKind').querySelector(`[data-kind=${cKind}]`).focus(); }
    else if (d.mode) { if (sheet === 'mode') { send({ type: 'mode', mode: d.mode }); openSheet(null); } else { cPick[cKind] = d.mode; mem.set('mode_' + cKind, d.mode); play(); $('pMode').querySelector(`[data-mode=${d.mode}]`).focus(); } }
    else if ('opts' in d) { opts(!!d.opts); play(); $('play').querySelector('.box').scrollTop = 0; }
    else if (d.start) { const mode = cPick[cKind]; openSheet(null); send(d.start === 'solo' ? { type: 'solo', mode, time: cTime, level: cLevel, map: cMap } : { type: 'create', name: $('rn').value.trim() || Lang.t(me.name + "'s room"), mode, time: cTime, map: cMap, open: cOpen }); }
    else if (d.open) { if (b.closest('#cOpen')) { cOpen = d.open === '1'; play(); } else send({ type: 'open', open: d.open === '1' }); }
    else if (d.join) send({ type: 'join', code: d.join });
    else if (d.invite) send({ type: 'invite', id: d.invite });
    else if (d.copy) copy(d.copy);
    else if (d.level) { cLevel = d.level; mem.set('level', cLevel); play(); $('pLevel').querySelector(`[data-level=${cLevel}]`).focus(); }
    else if (d.time) { cTime = d.time; mem.set('time', cTime); if (sheet === 'time') { send({ type: 'time', time: d.time }); openSheet(null); } else { play(); $(sheet).querySelector(`[data-time="${cTime}"]`).focus(); } }
    else if (d.map) { cMap = d.map; mem.set('map', cMap); if (sheet === 'map') { send({ type: 'map', map: cMap }); openSheet(null); } else { play(); $(sheet).querySelector(`[data-map="${cMap}"]`).focus({ preventScroll: true }); } }
    else if (d.do) send({ type: d.do });
    else if (d.yes) send({ type: 'answer', code: d.yes, yes: true });
    else if (d.no) send({ type: 'answer', code: d.no });
    else if (d.botlv) send({ type: 'level', slot: +d.botlv, level: d.to });
    else if (d.kick) send({ type: 'kick', id: d.kick });
    else if (d.bot) send({ type: 'bot', slot: +d.bot });
    else if (d.move) send({ type: 'move', slot: +d.move });
    else if (b.id === 'meBtn') openSheet('name');
    else if (b.id === 'monBtn') { if (!(S && S.room)) openSheet('packs'); }
    else if (b.id === 'onBtn') openSheet('side');
    else if (b.id === 'sndBtn') { Art.sound.on = !Art.sound.on; mem.set('mute', Art.sound.on ? '0' : '1'); soundIcon(); if (Art.sound.on) { scene.ring(); Art.toll(); } }
    else if (b.id === 'quick') send({ type: 'quick' });
    else if (b.id === 'rdy') send({ type: 'ready' });
    else if (b.id === 'out') send({ type: 'leave' });
    else if (b.id === 'back') send({ type: 'back' });
  });
  War.init({ send: m => Tut.on ? Tut.send(m) : send(m), toast, get fast() { return !Tut.on && !window.MWPreview; } });
  Tut.init({ toast }); Packs.init({ toast, send, save: () => mine, paint: el => War.paint(el, Art.COL[me.crest]), closed: () => { chest(); const o = $('wendR').querySelector('[data-pk]'); if (o) { const k = [o.dataset.pk, ...Object.keys(mine.p)].find(k => mine.p[k]); if (k) o.dataset.pk = k; else o.remove(); } if (sheet === 'packs') packs(); if (sheet === 'deck') deck(); } });
  const form = (id, fn) => $(id).addEventListener('submit', e => { e.preventDefault(); fn(); });
  form('nameForm', () => { const n = $('nm').value.trim(); if (n.length < 2) return toast('Your name needs at least 2 characters.', true); if (!me.name) mem.set('newbie', '1'); me = { ...me, name: n, crest: pick }; mem.set('name', n); mem.set('crest', pick); send(mine ? { type: 'profile', ...me } : hello()); openSheet(null); scene.set(scene.kind, pick); scene.ring(); Art.toll(); });
  form('codeForm', () => { if ($('cd').value.trim()) send({ type: 'join', code: $('cd').value }); });
  form('grpForm', () => { if ($('gc').value.trim()) { send({ type: 'groupjoin', code: $('gc').value }); $('gc').value = ''; } });
  form('chatForm', () => { const t = $('msg').value.trim(); if (t) send({ type: 'chat', text: t }); $('msg').value = ''; });
  $('sideFind').addEventListener('input', () => S && draw());
  /* Erik mode: asked once at the very first visit, later in the name window. Back to English loads the page anew */
  const gate = n => { show('gate', !!n); show('gate1', n === 1); show('gate2', n === 2); }; let asked = !!mem.get('erik');
  addEventListener('click', e => { const b = e.target.closest('[data-erik]'); if (!b) return; const w = b.dataset.erik; if (w === 'ask') { if (Lang.on) { mem.set('erik', '0'); location.reload(); return; } gate(2); } else if (w === 'back') gate(asked ? 0 : 1); else { mem.set('erik', w === 'yes' ? '1' : '0'); asked = true; gate(0); if (w === 'yes') { Lang.start(); if (sheet === 'name' && me.name) openSheet(null); $('erikB').textContent = 'Erik-Modus ausschalten (Englisch)'; Art.toll(294, .4, 2.5); } } });
  if (!asked) { gate(1); War.paint($('gate'), Art.COL[me.crest]); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && me.name) openSheet(null); });
}
window.mwReady = true; { const b = document.getElementById('boot'); if (b) b.remove(); }
