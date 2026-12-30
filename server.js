/* Magic and War online server. No packages needed: node server.js */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const { Hub } = require('./public/core.js');
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp' };
const FILES = new Map(fs.readdirSync(PUB, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => f !== 'preview.js' && fs.statSync(path.join(PUB, f)).isFile()).map(f => {
  let b = fs.readFileSync(path.join(PUB, f));
  if (f === 'index.html') b = Buffer.from(b.toString().replace('<script src="preview.js"></script>', ''));
  return ['/' + f, { b, z: f.endsWith('.webp') ? null : zlib.gzipSync(b, { level: 9 }), tag: '"' + crypto.createHash('sha1').update(b).digest('hex').slice(0, 16) + '"' }];
}));
// every version of the game has its own number. The page knows its number; after an update an open page is outdated and loads itself again
const VERSION = crypto.createHash('sha1').update([...FILES].map(([f, x]) => f + x.tag).join()).digest('hex').slice(0, 12);
{ const x = FILES.get('/index.html'); x.b = Buffer.from(x.b.toString().replace('<script src="battle.js">', `<script>window.MWV = '${VERSION}'</script>\n<script src="battle.js">`).replace(/<script src="([a-z]+\.js)">/g, `<script src="$1?${VERSION}">`)); x.z = zlib.gzipSync(x.b, { level: 9 }); x.tag = '"' + crypto.createHash('sha1').update(x.b).digest('hex').slice(0, 16) + '"'; }
const lines = new Map();   // public id -> open stream
const rate = new Map();    // public id -> [window start, count]
const hub = new Hub((id, m) => { const s = lines.get(id); if (s) s.write('data: ' + JSON.stringify(m) + '\n\n'); });
// the order of taps that opens the secret crest: eight digits from 0 to 5, one per crest. Without it nobody can get it
const GOD = process.env.GOD_CODE || ''; if (/^[0-5]{8}$/.test(GOD)) hub.god = k => crypto.timingSafeEqual(Buffer.from(k), Buffer.from(GOD));
// card collections: the server has no memory of its own, so every browser keeps its collection, signed with SAVE_KEY. A changed one is not accepted
const SAVE = process.env.SAVE_KEY || ''; if (SAVE.length >= 32) { const sign = d => crypto.createHmac('sha256', SAVE).update(d).digest('base64url'); hub.seal = d => ({ d, s: sign(d) }); hub.unseal = m => { if (!m || typeof m.d !== 'string' || typeof m.s !== 'string' || m.d.length > 4000) return null; const a = Buffer.from(sign(m.d)), b = Buffer.from(m.s); return a.length === b.length && crypto.timingSafeEqual(a, b) ? m.d : null; }; } else console.log('SAVE_KEY is missing: collections are not protected');
// the browser keeps a secret key; other players only ever see this id made from it
const idOf = key => /^[a-z0-9]{24,64}$/.test(key || '') ? crypto.createHash('sha256').update(key).digest('hex').slice(0, 12) : null;

http.createServer((q, a) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'GET' && u.pathname === '/health') return a.end('ok');
  if (q.method === 'GET' && u.pathname === '/events') {
    const id = idOf(u.searchParams.get('k')); if (!id) { a.writeHead(400); return a.end(); }
    if (!lines.has(id) && lines.size >= 500) { a.writeHead(503); return a.end(); }
    a.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
    const old = lines.get(id); lines.set(id, a); if (old) old.end();
    q.socket.setNoDelay(true); const v = u.searchParams.get('v'), hello = 'data: ' + JSON.stringify({ type: 'hello', v: VERSION }) + '\n\n'; a.write('retry: 1500\n' + (v == null ? 'data: {"type":"note","bad":true,"text":"The game was updated. Please reload the page."}\n\n' : hello)); if (v !== VERSION) { lines.delete(id); q.on('close', () => { if (!lines.has(id)) hub.disconnect(id); }); return; } hub.connect(id);
    q.on('close', () => { if (lines.get(id) === a) { lines.delete(id); rate.delete(id); hub.disconnect(id); } });
    return;
  }
  if (q.method === 'POST' && u.pathname === '/do') {
    const id = idOf(q.headers['x-key']); if (!id || !lines.has(id)) { a.writeHead(409); return a.end(); }
    const now = Date.now(); let r = rate.get(id); if (!r || now - r[0] > 5000) rate.set(id, r = [now, 0]);
    if (++r[1] > 40) { a.writeHead(429); return a.end(); }
    let body = '', big = false;
    q.on('data', d => { body += d; if (body.length > 6000) { big = true; q.destroy(); } });
    q.on('end', () => {
      if (big) return;
      try { hub.handle(id, JSON.parse(body)); a.writeHead(204); } catch (e) { console.error(e); a.writeHead(400); }
      a.end();
    });
    return;
  }
  const f = u.pathname === '/' ? '/index.html' : u.pathname, x = FILES.get(f);
  if (!x) { a.writeHead(404); return a.end('Not found'); }
  const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', ETag: x.tag, Vary: 'Accept-Encoding' };
  if (q.headers['if-none-match'] === x.tag) { a.writeHead(304, h); return a.end(); }
  const zip = x.z && /\bgzip\b/.test(q.headers['accept-encoding'] || ''); if (zip) h['Content-Encoding'] = 'gzip'; a.writeHead(200, h); a.end(zip ? x.z : x.b);
}).listen(process.env.PORT || 3000, () => console.log('Magic and War on ' + (process.env.PORT || 3000)));
setInterval(() => lines.forEach(s => s.write('data: {"type":"beat"}\n\n')), 8000); // the browser notices a dead line when this stops coming
