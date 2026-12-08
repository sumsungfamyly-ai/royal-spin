import crypto from 'crypto';
import { get, set, del, sadd, srem, smembers, mget, num, lock } from '../lib/db.js';
import { tg, verify } from '../lib/tg.js';
import { getSettings, saveSettings } from '../lib/settings.js';

const GS = ['slots', 'flip', 'dice', 'roulette', 'crash', 'mines', 'blackjack', 'rps', 'hilo', 'durak', 'duel', 'plinko', 'blockblast', 'checkers', 'connect4', 'coblast', 'comines', 'upgrader', 'chicken'];
const secret = () => (process.env.ADMIN_PASSWORD || '') + '|' + (process.env.BOT_TOKEN || '');
const sign = e => e + '.' + crypto.createHmac('sha256', secret()).update(String(e)).digest('hex');
const eq = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const valid = t => { const e = Number((t || '').split('.')[0]); return e > Date.now() && eq(sign(e), t); };
const sleep = ms => new Promise(z => setTimeout(z, ms));
// изменение профиля игрока под его блокировкой, чтобы не затереть его действия
async function withUser(id, fn) {
  const k = 'lock:' + id; let ok = false;
  for (let i = 0; i < 14 && !ok; i++) { ok = await lock(k, 6); if (!ok) await sleep(110); }
  if (!ok) throw new Error('Игрок сейчас занят, попробуй ещё раз');
  try { const u = await get('user:' + id); if (!u) return null; const r = await fn(u); await set('user:' + id, u); return r === undefined ? true : r; } finally { await del(k); }
}
const clip = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const allUsers = async () => {
  const ids = (await smembers('users')).slice(0, 1000);
  return (await mget(ids.map(i => 'user:' + i))).filter(Boolean);
};

export default async function handler(req, res) {
  try {
    const { action, ...d } = req.body || {};
    if (action === 'login') {
      if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'ADMIN_PASSWORD не задан' });
      const ok = eq(d.login, process.env.ADMIN_LOGIN || 'admin') & eq(d.password, process.env.ADMIN_PASSWORD);
      if (!ok) { await new Promise(r => setTimeout(r, 800)); return res.status(401).json({ error: 'Неверный логин или пароль' }); }
      return res.json({ token: sign(Date.now() + 12 * 3600000) });
    }
    if (action === 'tglogin') {
      const ids = (process.env.ADMIN_IDS || process.env.ADMIN_CHAT_ID || '').split(',').map(s => s.trim()).filter(Boolean), u = verify(d.initData);
      if (!u) return res.status(403).json({ error: 'Не удалось проверить Telegram. Открой админку из бота' });
      if (!ids.includes(String(u.id))) return res.status(403).json({ error: 'Нет доступа', id: String(u.id) });
      return res.json({ token: sign(Date.now() + 7 * 864e5), id: String(u.id), name: u.first_name || u.username || '' });
    }
    if (!valid(req.headers['x-token'])) return res.status(401).json({ error: 'auth' });

    if (action === 'stats') {
      const [users, per] = await Promise.all([allUsers(),
        Promise.all(GS.map(async g => ({ g, bets: await num(`g:${g}:bets`), payouts: await num(`g:${g}:payouts`), n: await num(`g:${g}:n`) })))]);
      const bets = per.reduce((s, x) => s + x.bets, 0), payouts = per.reduce((s, x) => s + x.payouts, 0), games = per.reduce((s, x) => s + x.n, 0);
      const day = Date.now() - 864e5;
      return res.json({ users: users.length, online: users.filter(u => (u.lastSeen || 0) > Date.now() - 300000).length,
        new24: users.filter(u => u.created > day).length, chips: users.reduce((s, u) => s + u.balance, 0),
        bets, payouts, games, profit: bets - payouts, rtp: bets ? +((payouts / bets) * 100).toFixed(1) : 0, per });
    }
    if (action === 'users') {
      const us = await allUsers();
      return res.json({ users: us.sort((a, b) => b.balance - a.balance).slice(0, 500).map(u => ({
        id: u.id, name: u.nick || u.name, tg: u.name, avatar: u.avatar || '😎', balance: u.balance, games: u.games, wins: u.wins,
        xp: u.xp || 0, friends: (u.friends || []).length, banned: !!u.banned, lastSeen: u.lastSeen || 0, created: u.created })) });
    }
    if (action === 'setBalance' || action === 'ban') {
      const r = await withUser(d.id, u => { if (action === 'setBalance') u.balance = Math.max(0, Math.round(Number(d.balance)) || 0); else u.banned = !!d.banned; });
      if (!r) return res.status(404).json({ error: 'Игрок не найден' }); return res.json({ ok: true });
    }
    if (action === 'lbList') {
      const us = await allUsers(), S = await getSettings(), manual = (await get('lb:manual')) || [];
      const row = u => ({ id: u.id, nick: u.nick || u.name, avatar: u.avatar || '😎', balance: u.balance, level: 1 + Math.floor(Math.sqrt((u.xp || 0) / 500)), games: u.games || 0, t: (u.lb && u.lb.t) || 0, note: (u.lb && u.lb.note) || '' });
      return res.json({ open: !!S.lbOpen, manual, pending: us.filter(u => u.lb && u.lb.s === 'pending').map(row).sort((x, y) => x.t - y.t), approved: us.filter(u => u.lb && u.lb.s === 'approved').map(row).sort((x, y) => y.balance - x.balance) });
    }
    if (action === 'lbDecide' || action === 'lbRemove') {
      const ok = action === 'lbDecide' ? !!d.ok : false, note = String(d.note || '').slice(0, 200);
      const r = await withUser(d.id, u => {
        if (action === 'lbDecide' && !(u.lb && u.lb.s === 'pending')) throw new Error('Заявка уже обработана');
        u.lb = action === 'lbRemove' ? { s: 'none', t: Date.now(), note } : { s: ok ? 'approved' : 'rejected', t: Date.now(), note };
      });
      if (!r) return res.status(404).json({ error: 'Игрок не найден' });
      const text = action === 'lbRemove' ? '🏆 Ты удалён из рейтинга.' + (note ? ' ' + note : '') : ok ? '🏆 Заявка одобрена! Ты теперь в рейтинге.' : '🏆 Заявка в рейтинг отклонена.' + (note ? ' Причина: ' + note : '');
      try { await tg('sendMessage', { chat_id: d.id, text }); } catch {}
      return res.json({ ok: true });
    }
    if (action === 'lbManualSave') {
      const nick = String(d.nick || '').trim().slice(0, 24); if (!nick) return res.status(400).json({ error: 'Укажи ник' });
      const list = (await get('lb:manual')) || [], balance = clip(d.balance, 0, 1e12, 0);
      const e = { id: d.id || crypto.randomBytes(4).toString('hex'), nick, avatar: String(d.avatar || '🏆').slice(0, 4), balance, level: clip(d.level, 1, 999, 1), biggest: clip(d.biggest, 0, 1e12, balance) };
      const i = list.findIndex(x => x.id === e.id); if (i >= 0) list[i] = e; else { if (list.length >= 200) return res.status(400).json({ error: 'Слишком много записей' }); list.push(e); }
      await set('lb:manual', list); return res.json({ ok: true, manual: list });
    }
    if (action === 'lbManualDelete') { const list = ((await get('lb:manual')) || []).filter(x => x.id !== d.id); await set('lb:manual', list); return res.json({ ok: true, manual: list }); }
    if (action === 'lbMode') { const S = await getSettings(); S.lbOpen = !!d.open; await saveSettings(S); return res.json({ ok: true, open: S.lbOpen }); }
    if (action === 'giveAll') {
      const amt = Math.round(Number(d.amount)); if (!amt) return res.status(400).json({ error: 'Укажи сумму' });
      const us = await allUsers();
      let done = 0, busy = 0;
      for (let i = 0; i < us.length; i += 10)
        await Promise.all(us.slice(i, i + 10).map(async u => { try { if (await withUser(u.id, x => { x.balance = Math.max(0, x.balance + amt); })) done++; } catch { busy++; } }));
      return res.json({ count: done, busy });
    }
    if (action === 'getSettings') return res.json(await getSettings());
    if (action === 'saveSettings') { await saveSettings(d.settings); return res.json(await getSettings()); }
    if (action === 'promoList') {
      const codes = await smembers('promos');
      const list = (await mget(codes.map(c => 'promo:' + c))).map((p, i) => p && { code: codes[i], amount: p.amount, max: p.max, used: p.usedBy.length }).filter(Boolean);
      return res.json({ promos: list });
    }
    if (action === 'promoCreate') {
      const code = String(d.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30), amount = Math.round(Number(d.amount));
      if (!code || !(amount > 0)) return res.status(400).json({ error: 'Нужны код (латиница/цифры) и сумма' });
      await set('promo:' + code, { amount, max: Math.max(0, Math.round(Number(d.max)) || 0), usedBy: [] }); await sadd('promos', code);
      return res.json({ ok: true });
    }
    if (action === 'promoDelete') { await del('promo:' + d.code); await srem('promos', d.code); return res.json({ ok: true }); }
    if (action === 'broadcast') {
      const text = String(d.text || '').slice(0, 3000);
      if (!text) return res.status(400).json({ error: 'Пустой текст' });
      const ids = (await smembers('users')).slice(0, 1000); let sent = 0;
      for (let i = 0; i < ids.length; i += 25)
        sent += (await Promise.all(ids.slice(i, i + 25).map(id => tg('sendMessage', { chat_id: id, text })))).filter(r => r.ok).length;
      return res.json({ sent, total: ids.length });
    }
    res.status(400).json({ error: 'unknown action' });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
