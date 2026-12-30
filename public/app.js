/* Magic and War: screens. Talks to the server, or to the in-browser preview if preview.js is loaded. */
{
  const War = MWWar, { MODES, TIMES, LEVELS, THEMES, CRESTS, PARTY_MAX } = MW, $ = i => document.getElementById(i), PC = matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches, MK = Object.keys(MODES).filter(k => !MODES[k].alone && (PC || !MODES[k].gm || k !== 'master')); // watching two or three works on every screen, watching four decks at once only on a computer
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mem = { get(k) { try { return localStorage.getItem('mw_' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('mw_' + k, v); } catch (e) { } } };
  const seen = {}, put = (id, h) => { if (seen[id] !== h) { seen[id] = h; $(id).innerHTML = h; return true; } return false; };
  const show = (id, on) => { $(id).hidden = !on; };
  let S = null, me = { name: mem.get('name') || '', crest: CRESTS.includes(mem.get('crest')) || mem.get('crest') === 'god' && mem.get('god') ? mem.get('crest') : CRESTS[Math.random() * 6 | 0] }; if (mem.get('god')) me.god = mem.get('god'); let taps = []; // the last crests tapped, see do_god in core.js
  me.deck = (() => { try { const d = JSON.parse(mem.get('deck')); /* a card that left the game makes room for another one, the rest of the deck stays */ if (Array.isArray(d)) d.forEach((k, i) => { if (!Object.hasOwn(MWB.CARDS, k)) d[i] = ['tesla', 'bowtower', 'archer', 'knight', 'miner', 'shield', 'wolf', 'bandit', 'mage'].find(z => !d.includes(z)); }); return MWB.okDeck(d) ? d : MWB.DECK.slice(); } catch (e) { return MWB.DECK.slice(); } })(); let draft = me.deck.slice();
  /* a deck under construction is kept too, with its empty places */
  const unfinished = () => { try { const d = JSON.parse(mem.get('draft')), l = d.filter(Boolean); return d.length === 8 && l.length < 8 && new Set(l).size === l.length && l.every(k => Object.hasOwn(MWB.CARDS, k) && !MWB.CARDS[k].token) ? d : null; } catch (e) { return null; } };
  /* five decks to keep. decks[slot] is the one being edited and played; each holds 8 places, empty ones are null. The older single deck becomes the first */
  const SLOTS = 5, blank = () => Array(8).fill(null); let slot = /^[0-4]$/.test(mem.get('slot') || '') ? +mem.get('slot') : 0, came = 0;
  const decks = (() => { let l = null; try { l = JSON.parse(mem.get('decks')); } catch (e) { } if (!Array.isArray(l)) { slot = 0; l = [unfinished() || me.deck.slice()]; } return Array.from({ length: SLOTS }, (_, i) => { const d = Array.isArray(l[i]) && l[i].length === 8 ? l[i].map(k => typeof k === 'string' && Object.hasOwn(MWB.CARDS, k) && !MWB.CARDS[k].token ? k : null) : blank(); return d.map((k, j) => d.indexOf(k) === j ? k : null); }); })();
  const tabGet = () => { try { return sessionStorage.mwOpen; } catch (e) { return null; } }, tabSet = v => { try { sessionStorage.mwOpen = v; } catch (e) { } };
  let online = false, sheet = null, pick = me.crest, cMode = 'duel', cOpen = true, cLevel = Object.hasOwn(LEVELS, mem.get('level') || '') ? mem.get('level') : 'easy', cMap = /^[0-3]$/.test(mem.get('map') || '') ? mem.get('map') : 'random', cTime = Object.hasOwn(TIMES, mem.get('time') || '') ? mem.get('time') : '10', lastReady = {}, lastLeft = 0, wasPhase = '';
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
    const wake = () => { if (!document.hidden && Date.now() - beat > 9000) { up = false; open(); } }; document.addEventListener('visibilitychange', wake); addEventListener('online', () => { up = false; open(); }); addEventListener('offline', () => { up = false; lost(); });
  }
  function got(m) {
    if (m.type === 'hello') { online = true; if (me.name) { send({ type: 'profile', ...me }); if (!sheet && !S && tabGet() === 'deck') openSheet('deck'); } else openSheet('name'); return; }
    if (m.type === 'note') return toast(m.text, m.bad);
    if (m.type === 'god') { me = { ...me, god: m.key, crest: 'god' }; mem.set('god', m.key); mem.set('crest', 'god'); taps = []; if (sheet === 'name') openSheet(null); scene.set(scene.kind, 'god'); return God.enter(me.name, 'The world kneels before', true); }
    if (m.type === 'state') { online = true; if (me.crest === 'god' && m.me.name && m.me.crest !== 'god' && !m.me.god) { delete me.god; me.crest = m.me.crest; mem.set('god', ''); mem.set('crest', me.crest); } // the server no longer knows this key
      if (!m.me.name && me.name) send({ type: 'profile', ...me }); S = { ...S, ...m }; draw(); }
  }
  function toast(text, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = text; $('toasts').append(d); setTimeout(() => d.remove(), 3600); }

  /* sheets */
  function openSheet(id) {
    if (sheet) show(sheet, false); sheet = id; tabSet(id === 'deck' ? 'deck' : ''); if (!id) return; show(id, true);
    if (id === 'name') { $('nm').value = me.name; pick = me.crest; taps = []; $('nameT').textContent = me.name ? 'Name and crest' : 'Choose your name'; $('nameGo').textContent = me.name ? 'Save' : 'Enter'; $('name').querySelector('[data-close]').hidden = !me.name; crests(); }
    if (id === 'create') { $('rn').value = me.name + "'s room"; if (S && S.party && S.party.members.length > 2 && cMode === 'duel') cMode = S.party.members.length === 3 ? 'three' : 'teams'; creator(); }
    if (id === 'siege') { maps('gMap', cMap); const l = [['Solo', ''], ['duo', 2], ['trio', 3]].map(([t, k]) => { let n = 0; try { n = +localStorage.getItem('mw_siege' + k) || 0; } catch (e) { } return n ? `${t} ${n}` : ''; }).filter(Boolean); $('siegeR').textContent = l.length ? `Your records in rounds: ${l.join(', ')}` : 'No record yet'; }
    if (id === 'solo') { picker('sTime', cTime); levels(); maps('sMap', cMap); } if (id === 'side') $('sideFind').value = ''; if (id === 'deck') { draft = decks[slot].slice(); swap = null; look = innerWidth > innerHeight ? draft[0] : null; tab = 'all'; deck(); $('all').scrollTop = 0; }
    if (S) draw(); if (matchMedia('(hover:hover)').matches) { const i = $(id).querySelector('input'); if (i) i.focus(); }
  }
  const crests = () => { $('crests').innerHTML = CRESTS.concat(me.god ? 'god' : []).map(c => `<button type="button" data-crest="${c}" aria-pressed="${c === pick}">${Art.badge(c)}</button>`).join(''); };
  const arrows = (m, live) => (live ? '<button type="button" data-step="-1" aria-label="Previous mode">&#9664;</button>' : '') + `<div><b>${MODES[m].name}</b><span>${MODES[m].text}</span></div>` + (live ? '<button type="button" data-step="1" aria-label="Next mode">&#9654;</button>' : '');
  const step = (m, d) => MK[(MK.indexOf(m) + d + MK.length) % MK.length];
  const clockText = t => TIMES[t].min ? `Like in chess: everyone gets ${TIMES[t].min} minutes for the whole battle. Your clock only runs on your turn. At 0:00 you are out. With more than two players, breaking a bell gives you ${TIMES[t].prize < 60 ? TIMES[t].prize + ' seconds' : TIMES[t].prize / 60 + ' minute' + (TIMES[t].prize > 60 ? 's' : '')} more.` : 'No clock for the battle. You have 90 seconds for every turn, then it ends by itself. With more than two players, breaking a bell gives you 30 seconds more for that turn.';
  const LK = Object.keys(LEVELS), levels = () => put('sLevel', `<b>Computer players</b><div class="times lv">${Object.keys(LEVELS).map(k => `<button type="button" data-level="${k}" aria-pressed="${k === cLevel}"><b>${LEVELS[k].name}</b></button>`).join('')}</div>`);
  const maps = (id, m) => put(id, `<b>Map: ${mapName(m)}</b><div class="maps">${['random', '0', '1', '2', '3'].map(k => `<button type="button" data-map="${k}" aria-label="${mapName(k)}" aria-pressed="${k === m}">${k === 'random' ? '<i class="rnd4">' + [0, 1, 2, 3].map(i => `<img src="maps/t${i}.webp" alt="">`).join('') + '</i>' : `<img src="maps/t${k}.webp" alt="">`}<span>${mapName(k)}</span></button>`).join('')}</div>`), mapName = k => k === 'random' ? 'Random' : THEMES[k];
  const picker = (id, t) => { put(id, `<b>Thinking time</b><div class="times">${Object.keys(TIMES).map(k => `<button type="button" data-time="${k}" aria-pressed="${k === t}">${TIMES[k].min ? `<b>${TIMES[k].min}</b>min` : '<b>90 s</b>a turn'}</button>`).join('')}</div><p>${clockText(t)}</p>`); };
  function creator() { picker('cTime', cTime); maps('cMap', cMap); $('cMode').innerHTML = arrows(cMode, true); for (const b of $('cOpen').children) b.setAttribute('aria-pressed', (b.dataset.open === '1') === cOpen); }

  /* deck: your eight cards on top, the collection below. Cards are dragged or tapped into place; a full deck saves itself */
  let look = null, swap = null, tab = 'all'; const TABS = { all: ['All', () => true], troop: ['Troops', c => c.kind === 'troop' && !c.siege], siege: ['Siege', c => c.siege], building: ['Buildings', c => c.kind === 'building'], spell: ['Spells', c => c.kind === 'spell'] };
  const inDeck = k => draft.indexOf(k), holes = () => draft.filter(k => !k).length;
  function deck() {
    const C = MWB.CARDS, n = 8 - holes(), avg = n ? draft.reduce((s, k) => s + (k ? C[k].cost : 0), 0) / n : 0;
    $('deckN').textContent = n < 8 ? `${n} of 8 cards` : `Average cost ${avg.toFixed(1)}`; $('deckN').className = n < 8 ? 'warn' : ''; $('deck').classList.toggle('swap', !!swap);
    put('slots', decks.map((d, i) => { const m = d.filter(Boolean).length; return `<button type="button" data-ds="${i}" aria-pressed="${i === slot}" aria-label="Deck ${i + 1}${m < 8 ? m ? `, ${m} of 8 cards` : ', empty' : ''}"><b>${i + 1}</b>${m === 8 ? `<canvas data-k="${d[0]}"></canvas>` : `<i>${m ? m + '/8' : '+'}</i>`}</button>`; }).join(''));
    put('mine', draft.map((k, i) => k ? War.card(k, `data-card="${k}" data-slot="${i}"`, (i ? '' : 'first ') + (k === look ? 'look' : '')) : `<button type="button" class="hole${i ? '' : ' first'}" data-slot="${i}" aria-label="${i ? 'Empty place' : 'Empty start place'}">+</button>`).join(''));
    put('tabs', Object.keys(TABS).map(t => `<button type="button" data-tab="${t}" aria-pressed="${t === tab}">${TABS[t][0]}</button>`).join(''));
    const l = Object.keys(C).filter(k => !C[k].token && inDeck(k) < 0 && TABS[tab][1](C[k])).sort((a, b) => C[a].cost - C[b].cost); put('all', l.length ? l.map(k => War.card(k, `data-card="${k}"`, k === look ? 'look' : '')).join('') : '<p class="hint">All of these are in your deck.</p>');
    const B = (w, t, c) => `<button type="button" class="btn ${c || ''}" data-dk="${w}">${t}</button>`, i = look ? inDeck(look) : -1;
    put('deckInfo', swap ? `<div><b>Swap in ${C[swap].name}</b><p>Tap the card in your deck that should go.</p></div>${B('no', 'Cancel')}` : look ? `<canvas class="pic" data-k="${look}"></canvas><div>${i ? '' : '<p class="fst">Always in your first hand.</p>'}${War.about(look)}</div>${i < 0 ? B('use', 'Use', 'red') : `<span class="bts">${i ? B('first', 'Start card', 'gold') : ''}${B('out', 'Take out')}</span>`}` : !n && decks[came].some(Boolean) ? `<div><b>Deck ${slot + 1} is empty</b><p>Add 8 cards below, or start with a copy.</p></div>${B('copy', `Copy deck ${came + 1}`, 'gold')}` : `<div><p>${n < 8 ? `${8 - n} place${n < 7 ? 's' : ''} free. These cards are kept. Until you have 8, you play with your last full deck.` : 'The card in the golden place is always in your first hand. Drag cards into your deck, or tap them. Blue cards only attack buildings, yellow cards are spells.'}</p></div>`);
    War.paint($('deck'), Art.COL[me.crest]);
  }
  function saveDeck() { decks[slot] = draft.slice(); mem.set('decks', JSON.stringify(decks)); mem.set('slot', slot); mem.set('draft', JSON.stringify(draft)); if (!holes() && draft.join() !== me.deck.join()) { me.deck = draft.slice(); mem.set('deck', JSON.stringify(draft)); send({ type: 'profile', ...me }); } deck(); }
  function setCard(k, to) { // put card k into place `to`; the card that was there changes places or goes back
    const from = inDeck(k); if (to < 0) to = draft.indexOf(null); if (to < 0) { swap = look = k; return deck(); } const old = draft[to]; draft[to] = k; if (from >= 0 && from !== to) draft[from] = old; swap = null; look = k; Art.toll(392, .16, .5); saveDeck(); }
  function useSlot(i) { if (i === slot) return; if (draft.some(Boolean)) came = slot; slot = i; draft = decks[i].slice(); swap = null; look = null; Art.toll(330, .16, .5); saveDeck(); }
  function takeOut(k) { const i = inDeck(k); if (i >= 0) { draft[i] = null; look = k; swap = null; saveDeck(); } }
  function tapDeck(b) { const d = b.dataset; if (d.tab) { tab = d.tab; $('all').scrollTop = 0; return deck(); } if (d.ds) return useSlot(+d.ds); if (d.dk) return d.dk === 'copy' ? (draft = decks[came].slice(), saveDeck()) : d.dk === 'use' ? setCard(look, -1) : d.dk === 'first' ? setCard(look, 0) : d.dk === 'out' ? takeOut(look) : (swap = null, deck()); if (d.slot && swap) return setCard(swap, +d.slot); if (d.card) { look = look === d.card && !swap ? null : d.card; swap = null; deck(); } }
  { // dragging: at once in the deck, after a short press in the list so that the list still scrolls
    const box = $('deck'); let d = null, hot = null; const ghost = document.createElement('div'); ghost.id = 'dghost'; ghost.hidden = true; document.body.append(ghost);
    const light = e => { const o = document.elementFromPoint(e.clientX, e.clientY), t = o && (o.closest('#mine [data-slot]') || (d.from >= 0 && o.closest('#all'))); if (t !== hot) { if (hot) hot.classList.remove('hot'); hot = t || null; if (hot) hot.classList.add('hot'); } return o; };
    const start = e => { d.on = true; clearTimeout(d.z); try { box.setPointerCapture(d.id); } catch (x) { } const r = d.b.getBoundingClientRect(), c = d.b.cloneNode(true), w = Math.max(84, r.width); c.style.cssText = `width:${w}px;height:${r.height * w / r.width}px`; ghost.style.width = w + 'px'; ghost.replaceChildren(c); const a = d.b.querySelector('canvas'), q = c.querySelector('canvas'); q.width = a.width; q.height = a.height; q.getContext('2d').drawImage(a, 0, 0); ghost.hidden = false; d.b.classList.add('lift'); box.classList.add('drag'); move(e); };
    const move = e => { ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-62%) rotate(-3deg)`; light(e); };
    box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-card]'); if (!b || d || e.button) return; d = { b, k: b.dataset.card, from: b.dataset.slot ? +b.dataset.slot : -1, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; { const v = d; for (const k of ['touchend', 'touchcancel']) b.addEventListener(k, () => setTimeout(() => { if (d === v) drop(); }, 60), { once: true }); } if (d.from < 0 && e.pointerType !== 'mouse') { const p = { clientX: e.clientX, clientY: e.clientY }; d.z = setTimeout(() => d && !d.on && start(p), 230); } });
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
    put('meBtn', me.name ? Art.badge(my.name ? my.crest : me.crest) + `<span>${esc(my.name || me.name)}</span>` : '');
    $('dot').className = 'dot' + (online ? '' : ' off'); $('onTxt').textContent = online ? S.online.length + ' online' : 'Reconnecting';
    show('home', !r); show('party', !r && !!me.name); show('room', !!r);
    scene.set(r ? 'room' : 'home', me.crest);
    // group strip
    const mem_ = g ? g.members : [{ id: my.id, name: my.name, crest: me.crest, live: true }];
    put('party', `<div class="who"><b>Group</b><small>${mem_.length} of ${PARTY_MAX}</small></div>` + mem_.map(p => `<button class="seat${g && g.leader === p.id ? ' lead' : ''}${p.live ? '' : ' off'}" data-sheet="grp" aria-label="${esc(p.name)}">${Art.badge(p.crest)}</button>`).join('') + Array(PARTY_MAX - mem_.length).fill('<button class="seat free" data-sheet="grp" aria-label="Add a player">+</button>').join(''));
    // room list
    if (sheet === 'join') put('rooms', S.rooms.length ? S.rooms.map(q => { const n = q.slots.filter(Boolean).length, full = n === q.slots.length; return `<div class="row"><div><b>${esc(q.name)}</b><span>${MODES[q.mode].name}, ${TIMES[q.time].name}, ${q.map === 'random' ? 'random map' : mapName(q.map)}, hosted by ${esc(q.host)}</span></div><div class="pips" role="img" aria-label="${n} of ${q.slots.length} players">${q.slots.map(c => c ? Art.badge(c) : '<i></i>').join('')}</div><button class="btn ${full || q.phase !== 'waiting' ? '' : 'red'}" data-join="${q.code}" ${full || q.phase !== 'waiting' ? 'disabled' : ''}>${q.phase === 'battle' ? 'In battle' : full ? 'Full' : 'Join'}</button></div>`; }).join('') : '<div class="none"><b>No open rooms yet</b><p>Create one and it shows up here for everyone.</p><button class="btn red" data-go="create">Create room</button></div>');
    // players online
    if (sheet === 'side') {
      const f = $('sideFind').value.trim().toLowerCase(), l = S.online.filter(p => p.id !== my.id && p.name.toLowerCase().includes(f));
      put('people', l.length ? l.map(p => { const inn = r ? r.slots.some(s => s && s.id === p.id) : g && g.members.some(m => m.id === p.id); return `<div class="pl">${Art.badge(p.crest)}<div><b>${esc(p.name)}</b><span>${AT[p.at]}</span></div>${inn ? `<span>${r ? 'In your room' : 'In your group'}</span>` : `<button class="btn" data-invite="${esc(p.id)}">Invite</button>`}</div>`; }).join('') : `<div class="none"><b>${f ? 'Nobody by that name' : 'You are the first one here'}</b><p>${f ? 'Check the spelling.' : 'Send your friends the link to the game.'}</p></div>`);
    }
    if (sheet === 'grp') put('grpBody', mem_.map(p => `<div class="pl">${Art.badge(p.crest)}<div><b>${esc(p.name)}</b><span>${!p.live ? 'Reconnecting' : g && g.leader === p.id ? 'Group leader, picks the room' : p.id === my.id ? 'You' : 'Online'}</span></div></div>`).join('') + `<div class="two" style="margin-top:16px">${g ? `<button type="button" data-copy="${g.code}"><b style="letter-spacing:.12em;color:var(--ess)">${g.code}</b><span>Tap to copy the group code</span></button>` : '<button type="button" data-do="group"><b>Get a group code</b><span>Friends enter it to join you</span></button>'}<button type="button" data-sheet="side"><b>Invite players</b><span>From everyone online</span></button></div>` + (g ? '<button type="button" class="btn full" style="margin-top:10px" data-do="groupleave">Leave group</button>' : ''));
    // invites
    let box = $('invs'); if (!box) { box = document.createElement('div'); box.id = 'invs'; box.style.cssText = 'display:grid;gap:8px'; $('toasts').prepend(box); }
    put('invs', S.invites.map(v => `<div class="toast inv">${Art.badge(v.crest)}<p>${esc(v.from)} invites you to their ${v.kind}</p><button class="btn red" data-yes="${v.code}">Join</button><button class="btn no" data-no="${v.code}">No</button></div>`).join(''));
    if (r) room(r, my); else { War.show(null); show('count', false); show('battle', false); wasPhase = ''; lastReady = {}; }
  }
  const thumb = m => m === 'random' ? '<b class="q">?</b>' : `<img src="maps/t${m}.webp" alt="">`;
  const CLOCK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="13" r="8.500"/><path d="M12 8v5l3.500 2M9 2h6"/></svg>';
  function room(r, my) {
    if (sheet === 'create' || sheet === 'solo' || sheet === 'siege' || sheet === 'join' || sheet === 'grp' || (r.war && sheet)) openSheet(null);
    const host = r.host === my.id, wait = r.phase === 'waiting', mine = r.slots.find(s => s && s.id === my.id);
    $('rName').textContent = r.name; $('rMode').className = 'arrow' + (host ? '' : ' ro'); put('rMode', arrows(r.mode, host));
    if (sheet === 'map') { if (host) maps('rMap', r.map); else openSheet(null); } if (sheet === 'time') { if (host) picker('rTime', r.time); else openSheet(null); } put('rKeys', (r.gm ? `<span class="pill gmp">${Art.badge(r.gm.crest)}<span>${r.gm.id === my.id ? 'You are the Game Master' : 'Game Master ' + esc(r.gm.name)}</span></span>` : '') + (host ? `<button class="pill mp" data-sheet="map" aria-label="Map ${mapName(r.map)}, change">${thumb(r.map)}<span>${mapName(r.map)}</span></button>` : `<span class="pill mp">${thumb(r.map)}<span>${mapName(r.map)}</span></span>`) + (host ? `<button class="pill clock" data-sheet="time" aria-label="Thinking time ${TIMES[r.time].name}, change">${CLOCK}${TIMES[r.time].name}</button>` : `<span class="pill clock">${CLOCK}${TIMES[r.time].name}</span>`) + `<button class="pill" data-copy="${r.code}" aria-label="Copy room code ${r.code}"><span class="cw">Code</span> <span class="code">${r.code}</span></button>` + (host ? `<button class="pill pub" data-open="${r.open ? 0 : 1}" aria-label="Switch to ${r.open ? 'private' : 'public'}">${r.open ? 'Public' : 'Private'}</button>` : `<span class="pill pub">${r.open ? 'Public' : 'Private'}</span>`));
    const n = r.slots.length; $('field').className = 'field f' + n;
    put('field', r.slots.map((s, i) => (i === n / 2 && (MODES[r.mode].duel || r.mode === 'teams') ? '<div class="vs got">vs</div>' : '') + (s ? `<div class="slot"><canvas data-c="${s.crest}" data-on="${s.ready ? 1 : ''}" aria-hidden="true"></canvas>${host && s.id !== my.id ? `<button class="kick" data-kick="${esc(s.id)}" aria-label="Remove ${esc(s.name)}">&times;</button>` : ''}<div class="plate${s.ready ? ' on' : ''}"><b>${esc(s.name)}</b> <span>${s.bot ? (l => host ? `<button type="button" class="lvb" data-botlv="${i}" data-to="${LK[(LK.indexOf(l) + 1) % LK.length]}" aria-label="${esc(s.name)}: ${LEVELS[l].name}, change">Bot: <b>${LEVELS[l].name}</b><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg></button>` : 'Bot, ' + LEVELS[l].name)(s.level || 'normal') : s.live === false ? 'Reconnecting' : s.ready ? 'Ready' : s.id === r.host ? 'Host, not ready' : 'Not ready'}</span></div></div>`
      : `<div class="slot free"><div class="pad"><button class="btn" data-sheet="side">Invite</button>${host ? `<button class="btn" data-bot="${i}">Add bot</button>` : ''}${r.mode === 'teams' ? `<button class="btn" data-move="${i}">Move here</button>` : ''}</div><div class="plate"><b>Open spot</b></div></div>`)).join(''));
    const log = $('log'), end = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    if (put('log', r.chat.map(c => c.who ? `<div><b>${esc(c.who)}</b> ${esc(c.text)}</div>` : `<div><i>${esc(c.text)}</i></div>`).join('')) && end) log.scrollTop = log.scrollHeight;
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
    if ('close' in d) openSheet(null);
    else if (d.go) { if (d.go !== 'deck' && S && S.party && S.party.leader !== S.me.id) return toast('Your group leader picks the room.', true); if (!sheet) { scene.ring(.7); Art.toll(146, .4, 3); } openSheet(d.go); }
    else if (d.sheet) openSheet(d.sheet);
    else if (b.closest('#deck')) tapDeck(b);
    else if (d.crest) { pick = d.crest; if (pick !== 'god' && !me.god && me.name) { taps.push(CRESTS.indexOf(pick)); taps = taps.slice(-8); if (taps.length === 8) send({ type: 'god', key: taps.join('') }); } crests(); $('crests').querySelector(`[data-crest=${pick}]`).focus(); }
    else if (d.step) { if (b.closest('#cMode')) { cMode = step(cMode, +d.step); creator(); $('cMode').querySelector(`[data-step="${d.step}"]`).focus(); } else send({ type: 'mode', mode: step(S.room.mode, +d.step) }); }
    else if (d.open) { if (b.closest('#cOpen')) { cOpen = d.open === '1'; creator(); } else send({ type: 'open', open: d.open === '1' }); }
    else if (d.join) send({ type: 'join', code: d.join });
    else if (d.invite) send({ type: 'invite', id: d.invite });
    else if (d.copy) copy(d.copy);
    else if (d.room) { openSheet(null); send({ type: 'create', mode: d.room, time: cTime, map: cMap, open: true, name: me.name + "'s room" }); }
    else if (d.solo) { openSheet(null); send({ type: 'solo', mode: d.solo, time: cTime, level: cLevel, map: cMap }); }
    else if (d.level) { cLevel = d.level; mem.set('level', cLevel); levels(); $('sLevel').querySelector(`[data-level=${cLevel}]`).focus(); }
    else if (d.time) { cTime = d.time; mem.set('time', cTime); if (sheet === 'time') { send({ type: 'time', time: d.time }); openSheet(null); } else { creator(); picker('sTime', cTime); $(sheet).querySelector(`[data-time="${cTime}"]`).focus(); } }
    else if (d.map) { cMap = d.map; mem.set('map', cMap); if (sheet === 'map') { send({ type: 'map', map: cMap }); openSheet(null); } else { maps(sheet === 'solo' ? 'sMap' : sheet === 'siege' ? 'gMap' : 'cMap', cMap); $(sheet).querySelector(`[data-map="${cMap}"]`).focus({ preventScroll: true }); } }
    else if (d.do) send({ type: d.do });
    else if (d.yes) send({ type: 'answer', code: d.yes, yes: true });
    else if (d.no) send({ type: 'answer', code: d.no });
    else if (d.botlv) send({ type: 'level', slot: +d.botlv, level: d.to });
    else if (d.kick) send({ type: 'kick', id: d.kick });
    else if (d.bot) send({ type: 'bot', slot: +d.bot });
    else if (d.move) send({ type: 'move', slot: +d.move });
    else if (b.id === 'meBtn') openSheet('name');
    else if (b.id === 'onBtn') openSheet('side');
    else if (b.id === 'sndBtn') { Art.sound.on = !Art.sound.on; mem.set('mute', Art.sound.on ? '0' : '1'); soundIcon(); if (Art.sound.on) { scene.ring(); Art.toll(); } }
    else if (b.id === 'quick') send({ type: 'quick' });
    else if (b.id === 'rdy') send({ type: 'ready' });
    else if (b.id === 'out') send({ type: 'leave' });
    else if (b.id === 'back') send({ type: 'back' });
  });
  War.init({ send, toast, fast: !window.MWPreview });
  const form = (id, fn) => $(id).addEventListener('submit', e => { e.preventDefault(); fn(); });
  form('nameForm', () => { const n = $('nm').value.trim(); if (n.length < 2) return toast('Your name needs at least 2 characters.', true); me = { ...me, name: n, crest: pick }; mem.set('name', n); mem.set('crest', pick); send({ type: 'profile', ...me }); openSheet(null); scene.set(scene.kind, pick); scene.ring(); Art.toll(); });
  form('createForm', () => send({ type: 'create', name: $('rn').value, mode: cMode, time: cTime, map: cMap, open: cOpen }));
  form('codeForm', () => { if ($('cd').value.trim()) send({ type: 'join', code: $('cd').value }); });
  form('grpForm', () => { if ($('gc').value.trim()) { send({ type: 'groupjoin', code: $('gc').value }); $('gc').value = ''; } });
  form('chatForm', () => { const t = $('msg').value.trim(); if (t) send({ type: 'chat', text: t }); $('msg').value = ''; });
  $('sideFind').addEventListener('input', () => S && draw());
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && me.name) openSheet(null); });
}
window.mwReady = true; { const b = document.getElementById('boot'); if (b) b.remove(); }
