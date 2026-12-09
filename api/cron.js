import { smembers, mget, setex, set, once } from '../lib/db.js';
import { tg } from '../lib/tg.js';
import { pickMessage } from '../lib/notify.js';
export const config = { maxDuration: 30 };
export default async function handler(req, res) {
  const sec = process.env.CRON_SECRET, auth = req.headers.authorization || '';
  if (sec ? auth !== `Bearer ${sec}` : !String(req.headers['user-agent'] || '').startsWith('vercel-cron')) return res.status(401).json({ error: 'forbidden' });
  const base = process.env.APP_URL || `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host}`;
  const ids = await smembers('users'), t0 = Date.now(); let sent = 0;
  for (let i = 0; i < ids.length && Date.now() - t0 < 24000; i += 25) {
    const chunk = ids.slice(i, i + 25), us = await mget(chunk.map(x => 'user:' + x));
    await Promise.all(us.map(async (p, j) => {
      if (!p) return; const id=chunk[j];
      const [receipt, blocked]=await mget(['notify:last:'+id,'notify:blocked:'+id]);
      const m = !blocked && pickMessage({...p,notif:{...p.notif,last:Math.max(receipt || 0,p.notif?.last || 0)}},Date.now());
      if (!m || !(await once('notify:sending:'+id,120))) return;
      try {
        const r = await tg('sendMessage', { chat_id: chunk[j], text: m.text, reply_markup: { inline_keyboard: [[{ text: '🎰 Открыть', web_app: { url: base } }]] } });
        if (r.ok) { await setex('notify:last:'+id, Date.now(), 8*86400); sent++; }
        else if (r.error_code === 403) await set('notify:blocked:'+id,true);
      } catch {}
    }));
  }
  res.json({ ok: true, users: ids.length, sent });
}
