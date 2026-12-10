// Локальный запуск для проверки: node dev/server.mjs   →  http://localhost:3000/?dev=ID
// Встроенная имитация Upstash Redis (только в памяти), Telegram не нужен: подпись initData считается тут же.
// Нужен только для разработки, на Vercel не загружается и не влияет на сайт.
import http from 'http'; import zlib from 'zlib'; import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath, pathToFileURL } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = Number(process.env.PORT) || 3000, RPORT = PORT + 1;
const TOKEN = 'dev:token';
process.env.BOT_TOKEN = TOKEN; process.env.KV_REST_API_URL = `http://127.0.0.1:${RPORT}`; process.env.KV_REST_API_TOKEN = 'x';
process.env.ADMIN_IDS ||= '1001'; process.env.MM_WAIT_MS ||= '4000';

/* ---- имитация Redis REST ---- */
const kv = new Map(), exp = new Map();
const alive = k => { const e = exp.get(k); if (e && e < Date.now()) { kv.delete(k); exp.delete(k); } return kv.has(k); };
function redis([c, ...a]) {
  c = String(c).toUpperCase();
  if(c==='EVAL' && a[0].includes("return redis.call('MSET', unpack(a))")) return redis(['GET',a[2]])===a[3] ? redis(['MSET',...a.slice(4)]) : 0;
  if(c==='MSET'){for(let i=0;i<a.length;i+=2)redis(['SET',a[i],a[i+1]]);return 'OK'}
  if (c === 'GET') return alive(a[0]) ? kv.get(a[0]) : null;
  if (c === 'SET') {
    const [k, v, ...o] = a; const nx = o.includes('NX'); if (nx && alive(k)) return null;
    kv.set(k, v); exp.delete(k); const i = o.indexOf('EX'); if (i >= 0) exp.set(k, Date.now() + Number(o[i + 1]) * 1000); return 'OK';
  }
  if (c === 'DEL') { const had = alive(a[0]); kv.delete(a[0]); exp.delete(a[0]); return had ? 1 : 0; }
  if (c === 'SADD') { if (!alive(a[0])) kv.set(a[0], new Set()); const s = kv.get(a[0]); const n = s.has(a[1]) ? 0 : 1; s.add(a[1]); return n; }
  if (c === 'SREM') { if (!alive(a[0])) return 0; return kv.get(a[0]).delete(a[1]) ? 1 : 0; }
  if (c === 'SMEMBERS') return alive(a[0]) ? [...kv.get(a[0])] : [];
  if (c === 'SCARD') return alive(a[0]) ? kv.get(a[0]).size : 0;
  if (c === 'INCRBY') { const n = (alive(a[0]) ? Number(kv.get(a[0])) : 0) + Number(a[1]); kv.set(a[0], String(n)); return n; }
  if (c === 'MGET') return a.map(k => (alive(k) ? kv.get(k) : null));
  if (c === 'EXPIRE') { if (alive(a[0])) exp.set(a[0], Date.now() + Number(a[1]) * 1000); return 1; }
  if (c === 'LPUSH') { if (!alive(a[0])) kv.set(a[0], []); const l = kv.get(a[0]); l.unshift(...a.slice(1)); return l.length; }
  if (c === 'LTRIM') { if (alive(a[0])) { const l = kv.get(a[0]); kv.set(a[0], l.slice(Number(a[1]), Number(a[2]) + 1)); } return 'OK'; }
  if (c === 'LRANGE') { if (!alive(a[0])) return []; const l = kv.get(a[0]); const e = Number(a[2]); return l.slice(Number(a[1]), e < 0 ? undefined : e + 1); }
  if (c === 'ZADD') { if (!alive(a[0])) kv.set(a[0], new Map()); kv.get(a[0]).set(a[2], Number(a[1])); return 1; }
  if (c === 'ZREMRANGEBYSCORE') { if (!alive(a[0])) return 0; const z = kv.get(a[0]); let n = 0; for (const [m, s] of z) if (s >= Number(a[1]) && s <= Number(a[2])) { z.delete(m); n++; } return n; }
  if (c === 'ZCARD') return alive(a[0]) ? kv.get(a[0]).size : 0;
  if (c === 'ZRANGE') return alive(a[0]) ? [...kv.get(a[0]).entries()].sort((x, y) => x[1] - y[1]).map(x => x[0]) : [];
  if (c === 'SCAN' || c === 'KEYS') return c === 'KEYS' ? [...kv.keys()] : ['0', [...kv.keys()]];
  throw new Error('unsupported ' + c);
}
http.createServer((q, s) => { let d = ''; q.on('data', x => (d += x)); q.on('end', () => { try { s.end(JSON.stringify({ result: redis(JSON.parse(d)) })); } catch (e) { s.end(JSON.stringify({ error: e.message })); } }); }).listen(RPORT);

/* ---- подпись initData как у Telegram ---- */
function initData(id, name = 'Dev' + id) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: Number(id), first_name: name }) });
  const str = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  p.set('hash', crypto.createHmac('sha256', key).update(str).digest('hex')); return p.toString();
}
const MIME = { '.svg':'image/svg+xml', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };
const mods = {};
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'); let p = decodeURIComponent(u.pathname);
  if (p.startsWith('/api/')) {
    let d = ''; for await (const c of q) d += c;
    const name = p.slice(5).replace(/[^a-z]/g, ''), file = path.join(root, 'api', name + '.js');
    if (!fs.existsSync(file)) { s.statusCode = 404; return s.end('{}'); }
    const m = await import(pathToFileURL(file).href + '?t=' + (process.env.DEV_HOT ? Date.now() : 0));
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { s.setHeader(k, v); }, status(c) { s.statusCode = c; return res; }, json(o) { s.setHeader('content-type', 'application/json'); s.end(JSON.stringify(o)); }, end(x) { s.end(x); }, send(x) { s.end(x); } };
    let body = {}; try { body = d ? JSON.parse(d) : {}; } catch {}
    return m.default({ method: q.method, body, query: Object.fromEntries(u.searchParams), headers: q.headers }, res);
  }
  if (p === '/') p = '/index.html';
  const f = path.join(root, 'public', p);
  if (!f.startsWith(path.join(root, 'public')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.statusCode = 404; return s.end('not found'); }
  let buf = fs.readFileSync(f);
  if (p === '/index.html') {   // подмена Telegram: ?dev=ID даёт готовую подпись
    const id = u.searchParams.get('dev') || '1001';
    buf = Buffer.from(String(buf).replace('<script src="https://telegram.org/js/telegram-web-app.js"></script>', `<script>window.Telegram={WebApp:{initData:${JSON.stringify(initData(id))},ready(){},expand(){},showAlert(m){window.__alerts=(window.__alerts||[]).concat(m)},showConfirm(m,cb){cb(true)},HapticFeedback:{notificationOccurred(){},impactOccurred(){}},disableVerticalSwipes(){},enableClosingConfirmation(){},setHeaderColor(){},setBackgroundColor(){},onEvent(){},offEvent(){},colorScheme:'dark',themeParams:{},initDataUnsafe:{user:{id:${Number(id)}}},platform:'android',version:'7.0',isVersionAtLeast(){return true},MainButton:{hide(){},show(){}},BackButton:{hide(){},show(){},onClick(){}},openTelegramLink(){}}}</script>`));
  }
  s.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream');
  if (/\.(html|js|css)$/.test(f) && /br/.test(q.headers['accept-encoding'] || '')) { s.setHeader('content-encoding', 'br'); buf = zlib.brotliCompressSync(buf); }   // как на Vercel
  if (/^\/app\.(js|css)$/.test(p)) s.setHeader('cache-control', 'public, max-age=31536000, immutable');
  s.end(buf);
}).listen(PORT, () => console.log(`Royal Spin dev: http://localhost:${PORT}/?dev=1001`));
