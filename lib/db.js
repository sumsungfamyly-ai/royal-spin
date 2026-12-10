const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function cmd(...a) {
  if (!URL_) throw new Error('База не подключена (Upstash Redis)');
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(a) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
const parse = v => (v ? JSON.parse(v) : null);
export const get = async k => parse(await cmd('GET', k));
export const set = (k, v) => cmd('SET', k, JSON.stringify(v));
export const setex = (k, v, sec) => cmd('SET', k, JSON.stringify(v), 'EX', sec);
export const sadd = (k, m) => cmd('SADD', k, m);
export const smembers = k => cmd('SMEMBERS', k);
export const incr = (k, n) => cmd('INCRBY', k, Math.round(n));
export const num = async k => Number(await cmd('GET', k)) || 0;
export const mget = async keys => (keys.length ? (await cmd('MGET', ...keys)).map(parse) : []);
export const del = k => cmd('DEL', k);
export const srem = (k, m) => cmd('SREM', k, m);

export const lock = async (k, sec) => (await cmd('SET', k, '1', 'NX', 'EX', sec)) === 'OK';
export const once = async (k, sec) => (await cmd('SET', k, '1', 'NX', ...(sec ? ['EX', sec] : []))) === 'OK';

// ---- онлайн: кто сейчас в игре и лента крупных выигрышей ----
export const zadd = (k, score, m) => cmd('ZADD', k, Math.round(score), m);
export const zclean = (k, max) => cmd('ZREMRANGEBYSCORE', k, 0, Math.round(max));
export const zcard = k => cmd('ZCARD', k);
export const lpushtrim = async (k, v, n) => { await cmd('LPUSH', k, JSON.stringify(v)); await cmd('LTRIM', k, 0, n - 1); };
export const lrange = async (k, n) => ((await cmd('LRANGE', k, 0, n - 1)) || []).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);

export const savePair = (a,b) => cmd('MSET','user:'+a.id,JSON.stringify(a),'user:'+b.id,JSON.stringify(b));
export const refFirst = (id, from) => cmd('SET','ref:'+id, JSON.stringify(from),'NX','EX',2592000);
