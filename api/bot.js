import { tg } from '../lib/tg.js';
import { getSettings } from '../lib/settings.js';
import { get, refFirst } from '../lib/db.js';
import { isAdmin, adminCommand, adminCallback } from '../lib/botadmin.js';
export default async function handler(req, res) {
  if (!process.env.WEBHOOK_SECRET || req.headers['x-telegram-bot-api-secret-token'] !== process.env.WEBHOOK_SECRET) return res.status(401).end();
  const base = process.env.APP_URL || `https://${req.headers.host}`;
  try {
    if (req.body?.callback_query) { await adminCallback(req.body.callback_query, base); return res.status(200).json({ ok: true }); }
    const a = req.body?.message;
    if (a?.text && a.chat?.type === 'private' && isAdmin(a.from?.id) && a.text.startsWith('/') && !a.text.startsWith('/start') && (await adminCommand(a, base))) return res.status(200).json({ ok: true });
  } catch (e) { console.error('admin bot error', e); return res.status(200).json({ ok: true }); }
  const m = req.body?.message;
  if (m?.chat?.type === 'private' && /^\/start(?:@\w+)?(?:\s|$)/i.test(m.text || '')) {
    const S = await getSettings();
    const rf = (m.text.trim().split(/\s+/)[1] || '').match(/^ref_(\d+)$/);
    let text = S.welcome;
    if (rf && String(m.from.id) !== rf[1] && !(await get('user:' + m.from.id))) {
      const candidate = await get('user:' + rf[1]);
      if (candidate && !candidate.banned) await refFirst(m.from.id, rf[1]);
      const first = await get('ref:' + m.from.id);
      const R = first && await get('user:' + first);
      if (R && !R.banned) text += `\n\n🎁 Тебя пригласил ${R ? (R.nick || R.name) : 'друг'}. Открой приложение кнопкой ниже — вы оба сразу получите по ${S.refBonus} фишек.`;
    }
    const sent = await tg('sendMessage', {
      chat_id: m.chat.id, text,
      reply_markup: { inline_keyboard: [[{ text: '🎰 Открыть приложение', web_app: { url: base } }]] },
    });
    if (!sent.ok) return res.status(502).json({ ok: false });
  }
  res.status(200).json({ ok: true });
}
