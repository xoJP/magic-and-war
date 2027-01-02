/* Magic and War online server. No packages needed: node server.js */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const MW = require('./public/core.js'), { Hub } = MW;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp' };
const FILES = new Map(fs.readdirSync(PUB, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => f !== 'preview.js' && fs.statSync(path.join(PUB, f)).isFile()).map(f => {
  let b = fs.readFileSync(path.join(PUB, f));
  if (f === 'index.html') b = Buffer.from(b.toString().replace('<script src="preview.js"></script>', '').replace(/<meta name="claude:[^>]*>\n?/, ''));
  return ['/' + f, { b, z: f.endsWith('.webp') ? null : zlib.gzipSync(b, { level: 9 }), tag: '"' + crypto.createHash('sha1').update(b).digest('hex').slice(0, 16) + '"' }];
}));
// every version of the game has its own number. The page knows its number; after an update an open page is outdated and loads itself again
const VERSION = crypto.createHash('sha1').update([...FILES].map(([f, x]) => f + x.tag).join()).digest('hex').slice(0, 12);
{ const x = FILES.get('/index.html'); x.b = Buffer.from(x.b.toString().replace('<script src="battle.js">', `<script>window.MWV = '${VERSION}'</script>\n<script src="battle.js">`).replace(/<script src="([a-z]+\.js)">/g, `<script src="$1?${VERSION}">`)); x.z = zlib.gzipSync(x.b, { level: 9 }); x.tag = '"' + crypto.createHash('sha1').update(x.b).digest('hex').slice(0, 16) + '"'; }
// what a browser may do with this page: only our own files run as code, nobody can put the game into a foreign page
const inline = [...FILES.get('/index.html').b.toString().matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
const SAFE = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=31536000', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': `default-src 'none'; script-src 'self' ${inline}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` };
// limits per connection to the internet, wide enough for a school or a phone network where many players share one address
const LIMIT = { streams: 40, opens: 240, posts: 500, rooms: 12 }, nets = new Map(); // address -> { open, since, opens, posts }
const netOf = q => { let ip = String(q.headers['cf-connecting-ip'] || String(q.headers['x-forwarded-for'] || '').split(',')[0].trim() || q.socket.remoteAddress || '?').slice(0, 64); if (ip.includes(':') && !ip.includes('.')) ip = ip.split(':').slice(0, 4).join(':'); let n = nets.get(ip); if (!n) nets.set(ip, n = { ip, open: 0, since: Date.now(), opens: 0, posts: 0 }); if (Date.now() - n.since > 60000) { n.since = Date.now(); n.opens = n.posts = 0; } return n; };
setInterval(() => { for (const [k, n] of nets) if (!n.open && Date.now() - n.since > 60000) nets.delete(k); }, 60000);
const lines = new Map();   // public id -> open stream
const rate = new Map();    // public id -> [window start, count]
const hub = new Hub((id, m) => { const s = lines.get(id); if (!s) return; if (s.writableLength > 3e6) return s.destroy(); /* somebody who does not read must not fill the memory */ s.write('data: ' + JSON.stringify(m) + '\n\n'); });
hub.roomsPer = LIMIT.rooms;
// the order of taps that opens the secret crest: eight digits from 0 to 5, one per crest. Without it nobody can get it
const CARD = (process.env.CARD_CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), sha = t => crypto.createHash('sha256').update(t).digest(); same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
/* the code of one single card: its name and 6 signs that only who knows CARD_CODE can work out */
const cardCode = k => MW.War.CARDS[k].name.toUpperCase().replace(/[^A-Z]/g, '') + [...crypto.createHmac('sha256', CARD).update('card ' + k).digest().subarray(0, 6)].map(n => 'ABCDEFGHJKMNPQRSTUVWXYZ2345678'[n % 30]).join('');
/* and one for coins, which works as often as you like */
const goldCode = 'GOLD' + [...crypto.createHmac('sha256', CARD).update('coins').digest().subarray(0, 6)].map(n => 'ABCDEFGHJKMNPQRSTUVWXYZ2345678'[n % 30]).join('');
if (CARD.length >= 10) hub.cheat = key => same(key, CARD) || same(key, goldCode) && 'gold' || MW.Loot.ALL.find(k => same(key, cardCode(k))) || false;
const GOD = process.env.GOD_CODE || ''; if (/^[0-5]{8}$/.test(GOD)) hub.god = k => crypto.timingSafeEqual(Buffer.from(k), Buffer.from(GOD));
// card collections: the server has no memory of its own, so every browser keeps its collection, signed with SAVE_KEY. A changed one is not accepted
const SAVE = process.env.SAVE_KEY || ''; if (SAVE.length >= 32) { const sign = d => crypto.createHmac('sha256', SAVE).update(d).digest('base64url'); hub.seal = d => ({ d, s: sign(d) }); hub.unseal = m => { if (!m || typeof m.d !== 'string' || typeof m.s !== 'string' || m.d.length > 4000) return null; const a = Buffer.from(sign(m.d)), b = Buffer.from(m.s); return a.length === b.length && crypto.timingSafeEqual(a, b) ? m.d : null; };
  // the luck of a pack hangs on the collection and on how many it has opened: going back to an older copy and opening again brings the same cards
  hub.dice = (u, n, id) => { let i = 0; return () => crypto.createHmac('sha256', SAVE).update(['dice', u, n, id, i++].join('|')).digest().readUIntBE(0, 6) / 2 ** 48; };
} else console.log('SAVE_KEY is missing: collections are not protected');
// the browser keeps a secret key; other players only ever see this id made from it
const idOf = key => /^[a-z0-9]{24,64}$/.test(key || '') ? crypto.createHash('sha256').update(key).digest('hex').slice(0, 32) : null;

let up = false; // one broken request or move must never end the battles of everybody else
process.on('uncaughtException', e => { console.error('caught', e); if (!up) process.exit(1); }); process.on('unhandledRejection', e => console.error('caught', e));
const server = http.createServer((q, a) => { try { answer(q, a); } catch (e) { if (!a.headersSent) a.writeHead(400); a.end(); } });
server.headersTimeout = 10000; server.requestTimeout = 15000; server.maxHeadersCount = 100;
function answer(q, a) {
  for (const h in SAFE) a.setHeader(h, SAFE[h]); q.on('error', () => { }); a.on('error', () => { });
  if (q.method !== 'GET' && q.method !== 'HEAD' && q.method !== 'POST' || q.url.length > 600) { a.writeHead(405); return a.end(); }
  const u = new URL('http://x' + (q.url[0] === '/' ? q.url : '/')), net = netOf(q);
  if (q.method === 'GET' && u.pathname === '/health') return a.end('ok');
  if (q.method === 'GET' && u.pathname === '/events') {
    const id = idOf(u.searchParams.get('k')); if (!id) { a.writeHead(400); return a.end(); }
    if (++net.opens > LIMIT.opens || net.open >= LIMIT.streams) { a.writeHead(429); return a.end(); }
    if (!lines.has(id) && lines.size >= 500) { a.writeHead(503); return a.end(); }
    net.open++; q.on('close', () => { net.open--; });
    a.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
    const old = lines.get(id); lines.set(id, a); if (old) old.end();
    q.socket.setNoDelay(true); const v = u.searchParams.get('v'), hello = 'data: ' + JSON.stringify({ type: 'hello', v: VERSION }) + '\n\n'; a.write('retry: 1500\n' + (v == null ? 'data: {"type":"note","bad":true,"text":"The game was updated. Please reload the page."}\n\n' : hello)); if (v !== VERSION) { lines.delete(id); q.on('close', () => { if (!lines.has(id)) hub.disconnect(id); }); return; } hub.connect(id, net.ip);
    q.on('close', () => { if (lines.get(id) === a) { lines.delete(id); rate.delete(id); hub.disconnect(id); } });
    return;
  }
  if (q.method === 'POST' && u.pathname === '/do') {
    const id = idOf(q.headers['x-key']); if (!id || !lines.has(id)) { a.writeHead(409); return a.end(); }
    if (++net.posts > LIMIT.posts * 12) { a.writeHead(429); return a.end(); }
    const now = Date.now(); let r = rate.get(id); if (!r || now - r[0] > 5000) rate.set(id, r = [now, 0]);
    if (++r[1] > 40) { a.writeHead(429); return a.end(); }
    const body = []; let size = 0, big = false;
    q.on('data', d => { size += d.length; if (size > 9000) { big = true; q.destroy(); } else body.push(d); });
    q.on('end', () => {
      if (big) return;
      try { hub.handle(id, JSON.parse(Buffer.concat(body).toString())); a.writeHead(204); } catch (e) { console.error('refused', String(e && e.stack || e).slice(0, 400)); a.writeHead(400); }
      a.end();
    });
    return;
  }
  if (q.method === 'POST') { a.writeHead(405); return a.end(); }
  const f = u.pathname === '/' ? '/index.html' : u.pathname, x = FILES.get(f);
  if (!x) { a.writeHead(404); return a.end('Not found'); }
  const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: x.tag, Vary: 'Accept-Encoding' };
  if (q.headers['if-none-match'] === x.tag) { a.writeHead(304, h); return a.end(); }
  const zip = x.z && /\bgzip\b/.test(q.headers['accept-encoding'] || ''); if (zip) h['Content-Encoding'] = 'gzip'; a.writeHead(200, h); a.end(zip ? x.z : x.b);
}
server.listen(process.env.PORT || 3000, () => { up = true; console.log('Magic and War on ' + (process.env.PORT || 3000)); });
setInterval(() => lines.forEach(s => s.write('data: {"type":"beat"}\n\n')), 8000); // the browser notices a dead line when this stops coming
