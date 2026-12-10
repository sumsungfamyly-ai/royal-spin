// node --test tests/v43.test.mjs — рефералы, вызовы со встречной ставкой, дуэли «экран пополам», шахматы онлайн, револьвер
import test from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { once } from 'node:events';
import { allMoves } from '../lib/chess.js';
const port = 20386; let proc;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const call = async (id, action, data = {}, ref = '') => {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: 'U' + id }) }); if (ref) p.set('start_param', 'ref_' + ref);
  const key = crypto.createHmac('sha256', 'WebAppData').update('dev:token').digest();
  p.set('hash', crypto.createHmac('sha256', key).update([...p].map(([k, v]) => k + '=' + v).sort().join('\n')).digest('hex'));
  for (let i = 0; i < 5; i++) { const r = await (await fetch(`http://localhost:${port}/api/game`, { method: 'POST', body: JSON.stringify({ action, initData: p.toString(), ...data }) })).json(); if (r.error && /секунду|занят/.test(r.error)) { await sleep(300); continue; } return r; }
};
test.before(async () => { proc = spawn(process.execPath, ['--require', './tests/clock.cjs', 'dev/server.mjs'], { cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: String(port), MM_WAIT_MS: '6500', BOT_USERNAME: 'RoyalSpinTestBot' }, stdio: ['ignore', 'pipe', 'inherit'] }); await once(proc.stdout, 'data'); });
test.after(() => proc.kill());

test('Реферальная ссылка: имя бота есть, приглашённый виден в списке', async () => {
  const a = await call(301, 'me'); assert.equal(a.cfg.bot, 'RoyalSpinTestBot');
  const b = await call(302, 'me', {}, 301); assert.equal(b.me.balance, 1000 + a.cfg.refBonus);
  const l = await call(301, 'ref_list'); assert.equal(l.refs.length, 1); assert.equal(l.refs[0].id, '302'); assert.equal(l.earn, a.cfg.refBonus); assert.equal(l.bot, 'RoyalSpinTestBot');
  assert.equal((await call(301, 'me')).me.refs, 1);
});

test('Вызов другу: встречная ставка меньше, согласие, старт мин «экран пополам»', async () => {
  // 301 и 302 друзья после реферала
  const t0 = (await call(302, 'of_poll')).now; assert((await call(302, 'of_poll', { since: t0 })).same, 'лёгкий опрос без изменений');
  let r = await call(301, 'of_send', { game: 'mines', bet: 800, friend: '302' }); assert.equal(r.offer.status, 'open');
  assert(!(await call(302, 'of_poll', { since: t0 })).same, 'после вызова опрос видит изменения');
  const id = r.offer.id;
  let p2 = await call(302, 'of_poll'); const inc = p2.offers.find(o => o.id === id); assert(inc && inc.myTurn);
  assert((await call(302, 'of_counter', { id, bet: 900 })).error, 'больше нельзя');
  r = await call(302, 'of_counter', { id, bet: 300 }); assert.equal(r.offer.bet, 300); assert.equal(r.offer.myTurn, false);
  assert((await call(302, 'of_accept', { id })).error, 'сам себе не принимает');
  const before = (await call(301, 'me')).me.balance;
  r = await call(301, 'of_accept', { id }); assert.equal(r.offer.status, 'started'); assert.equal(r.offer.start.kind, 'pv');
  assert.equal(r.me.balance, before - 300);
  const pid = r.offer.start.id;
  // играют оба: открывают клетки и останавливаются
  for (const u of [301, 302]) {
    let v = (await call(u, 'pv_state', { id: pid })).pv; assert.equal(v.kind, 'run');
    for (let i = 0; i < 25 && !v.me.done; i++) { if (v.me.open.length >= 2) { v = (await call(u, 'pv_act', { id: pid, act: 'stop' })).pv; break; } v = (await call(u, 'pv_act', { id: pid, act: 'open', inp: { i } })).pv; }
    assert(v.me.done);
  }
  const fin = (await call(301, 'pv_state', { id: pid })).pv; assert.equal(fin.status, 'done'); assert(['a', 'b', 'draw'].includes(fin.w));
  const s1 = (await call(301, 'me')).me.balance, s2 = (await call(302, 'me')).me.balance;
  assert(s1 + s2 <= 2 * 2500 && s1 + s2 >= 2 * 2500 - 300 * 2, 'сумма с учётом комиссии');
});

test('Онлайн-поиск: никого нет — бот, дуэль раундами до конца', async () => {
  await call(310, 'me');
  let r = await call(310, 'of_find', { game: 'dice', bet: 50 }); assert(r.queued);
  let st = null; for (let i = 0; i < 20 && !st; i++) { await sleep(400); const p = await call(310, 'of_poll'); st = p.offers.find(o => o.status === 'started'); }
  assert(st && st.opp.bot); const id = st.start.id;
  let v; for (let i = 0; i < 40; i++) { v = (await call(310, 'pv_state', { id })).pv; if (v.status === 'done') break; if (!v.r.cur.me) await call(310, 'pv_act', { id, act: 'roll' }); await sleep(700); }
  assert.equal(v.status, 'done');
});

test('Онлайн-поиск двух людей с разными ставками: меньшая ставка уходит на согласование', async () => {
  await call(321, 'me'); await call(322, 'me');
  assert((await call(321, 'of_find', { game: 'rps', bet: 500 })).queued);
  const r = await call(322, 'of_find', { game: 'rps', bet: 100 }); assert.equal(r.offer.status, 'open'); assert.equal(r.offer.bet, 100); assert.equal(r.offer.myTurn, false);
  const p1 = await call(321, 'of_poll'); const o = p1.offers.find(x => x.id === r.offer.id); assert(o.myTurn);
  const a = await call(321, 'of_accept', { id: o.id }); assert.equal(a.offer.start.kind, 'pv');
  const id = a.offer.start.id; let v;
  for (let i = 0; i < 30; i++) { for (const u of [321, 322]) { const s = (await call(u, 'pv_state', { id })).pv; v = s; if (s.status === 'done') break; if (!s.r.cur.me) await call(u, 'pv_act', { id, inp: { move: u === 321 ? 'r' : ['r', 'p', 's'][i % 3] } }); } if (v.status === 'done') break; }
  assert.equal(v.status, 'done');
});

test('Все игры «экран пополам» с ботом доходят до конца', async () => {
  const uid = 330; await call(uid, 'me');
  for (const g of ['slots', 'roulette', 'wheel', 'plinko', 'card', 'flip', 'upgrader', 'hilo', 'chicken', 'blackjack', 'crash', 'sector']) {
    await call(uid, 'of_cancel'); const q = await call(uid, 'of_find', { game: g, bet: 10 }); assert(q.queued, g + ' ' + JSON.stringify(q));
    let st = null; for (let i = 0; i < 20 && !st; i++) { await sleep(300); st = (await call(uid, 'of_poll')).offers.find(o => o.status === 'started' && o.game === g); }
    assert(st, 'нет старта ' + g); const id = st.start.id; let v;
    for (let i = 0; i < 80; i++) {
      v = (await call(uid, 'pv_state', { id })).pv || v; if (v.status === 'done') break;
      if (v.kind === 'rounds' && !v.r.cur.me) await call(uid, 'pv_act', { id, inp: { side: 'heads', move: 'p', mult: 2 } });
      else if (v.kind === 'run' && !v.me.done) {
        const act = g === 'hilo' ? (v.me.steps >= 1 ? 'stop' : v.me.card <= 7 ? 'hi' : 'lo') : g === 'chicken' ? (v.me.steps >= 1 ? 'stop' : 'step') : g === 'blackjack' ? (v.me.total < 15 ? 'hit' : 'stand') : g === 'crash' ? (v.cr.t0==null?'ready':'cash') : 'stop';
        await call(uid, 'pv_act', { id, act });
      } else if (v.kind === 'turn' && v.rv.turn === 'me') await call(uid, 'pv_act', { id, act: 'pull' });
      await sleep(350);
    }
    assert.equal(v.status, 'done', g);
  }
  const me = (await call(uid, 'me')).me; assert(Number.isInteger(me.balance) && me.balance >= 0);
});

test('Шахматы онлайн: с ботом через сервер, ход проверяется', async () => {
  const uid = 340; await call(uid, 'me');
  let r = await call(uid, 'bg_bot', { game: 'chess', bet: 10 }); assert.equal(r.bg.game, 'chess'); assert.equal(r.bg.st.b.length, 64);
  const id = r.bg.id; assert((await call(uid, 'bg_move', { id, mv: { f: 52, t: 20 } })).error, 'нелегальный ход');
  r = await call(uid, 'bg_move', { id, mv: { f: 52, t: 36 } }); assert.equal(r.bg.turn, 'a'); assert.equal(r.bg.st.w, true, 'бот ответил');
  // ещё несколько ходов
  for (let i = 0; i < 6 && r.bg.status === 'active'; i++) { const lg = r.bg.legal; const mv = lg[Math.floor(Math.random() * lg.length)]; r = await call(uid, 'bg_move', { id, mv: { f: Math.floor(mv / 64), t: mv % 64 } }); assert(!r.error, r.error); }
  // поиск соперника онлайн и с другом работают через общий механизм
  const q = await call(uid, 'of_find', { game: 'chess', bet: 10 }); assert(q.queued); await call(uid, 'of_cancel');
  assert.equal(allMoves({ b: [...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'], w: true, rights: 'KQkq', ep: -1, clock: 0 }).length, 20);
});

test('Русская рулетка соло: патроны 1–5, множитель растёт', async () => {
  const uid = 350; await call(uid, 'me');
  const r1 = await call(uid, 'sector', { bet: 10, bullets: 1 }), r5 = await call(uid, 'sector', { bet: 10, bullets: 5 });
  assert.equal(r1.loaded.length, 1); assert.equal(r5.loaded.length, 5); assert(r5.mult > r1.mult); assert.equal(r1.fired, r1.loaded.includes(r1.chamber));
});

test('Дурак: вызов через встречную ставку стартует партию', async () => {
  await call(360, 'me'); await call(361, 'me', {}, 360);
  const o = (await call(360, 'of_send', { game: 'durak', bet: 100, friend: '361' })).offer;
  const a = await call(361, 'of_accept', { id: o.id }); assert.equal(a.offer.start.kind, 'durak');
  const d = await call(361, 'durak_state', { id: a.offer.start.id }); assert.equal(d.durak.status, 'active');
});
