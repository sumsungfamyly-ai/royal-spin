// node --test tests/v44.test.mjs — любая ставка, дуэли с ботом по очереди (жребий), число мин, Блок Бласт у каждого на своём поле
import test from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { once } from 'node:events';
import { pvNew, pvView } from '../lib/pv.js';
import { BBS } from '../lib/board.js';
const port = 20388; let proc;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const call = async (id, action, data = {}, ref = '') => {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: 'U' + id }) }); if (ref) p.set('start_param', 'ref_' + ref);
  const key = crypto.createHmac('sha256', 'WebAppData').update('dev:token').digest();
  p.set('hash', crypto.createHmac('sha256', key).update([...p].map(([k, v]) => k + '=' + v).sort().join('\n')).digest('hex'));
  for (let i = 0; i < 6; i++) { const r = await (await fetch(`http://localhost:${port}/api/game`, { method: 'POST', body: JSON.stringify({ action, initData: p.toString(), ...data }) })).json(); if (r.error && /секунду|занят/.test(r.error)) { await sleep(300); continue; } return r; }
};
const fits = (bd, s, x, y) => BBS[s].every(([r, c]) => { const R = y + r, C = x + c; return R >= 0 && R < 8 && C >= 0 && C < 8 && !bd[R * 8 + C]; });
const anyMove = st => { for (let i = 0; i < 3; i++) { const s = st.pcs[i]; if (s == null) continue; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (fits(st.bd, s, x, y)) return { i, x, y }; } return null; };
const startBot = async (uid, game, bet, opt) => { const r = await call(uid, 'of_bot', { game, bet, opt }); assert(r.offer, JSON.stringify(r)); assert.equal(r.offer.status, 'started'); assert.equal(r.offer.start.kind, 'pv'); return r.offer.start.id; };

test.before(async () => { proc = spawn(process.execPath, ['--require', './tests/clock.cjs', 'dev/server.mjs'], { cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: String(port), MM_WAIT_MS: '6500', BOT_USERNAME: 'RoyalSpinTestBot' }, stdio: ['ignore', 'pipe', 'inherit'] }); await once(proc.stdout, 'data'); });
test.after(() => proc.kill());

test('Любая ставка: больше прежнего потолка 1000, предел — баланс', async () => {
  await call(401, 'me'); const b = await call(402, 'me', {}, 401); assert(b.me.balance > 2000);
  assert(b.cfg.maxBet >= 1e9, 'потолок ставки снят');
  const r = await call(402, 'mines_start', { bet: 2000, count: 3 }); assert(!r.error, r.error);
  const big = await call(401, 'slots', { bet: 999999 }); assert.match(big.error, /Недостаточно/);
});

test('С ботом по очереди: жребий, раунды — нельзя ходить, пока ходит первый', async () => {
  const uid = 410; await call(uid, 'me');
  let sawSeq = false, sawBlock = false, sawFirst = new Set();
  for (let k = 0; k < 4; k++) {
    const id = await startBot(uid, 'dice', 20); let v = (await call(uid, 'pv_state', { id })).pv;
    assert.equal(v.seq, true); assert(['me', 'op'].includes(v.first)); sawFirst.add(v.first); sawSeq = true;
    if (v.first === 'op') { const e = await call(uid, 'pv_act', { id, act: 'roll' }); assert.match(e.error, /ходит соперник/); sawBlock = true; }
    for (let i = 0; i < 80 && v.status !== 'done'; i++) {
      if (v.r.turn === 'me' && !v.r.cur.me) { const r = await call(uid, 'pv_act', { id, act: 'roll' }); assert(!r.error, r.error); }
      await sleep(400); v = (await call(uid, 'pv_state', { id })).pv;
    }
    assert.equal(v.status, 'done');
    if (sawFirst.size === 2 && sawBlock) break;
  }
  assert(sawSeq);
});

test('С ботом по очереди: мины с выбранным числом мин, сначала одно поле, потом другое', async () => {
  const uid = 420; await call(uid, 'me');
  const id = await startBot(uid, 'mines', 20, 5); let v = (await call(uid, 'pv_state', { id })).pv;
  assert.equal(v.mc, 5); assert.equal(v.seq, true);
  for (let i = 0; i < 120 && v.status !== 'done'; i++) {
    if (v.cur === 'op') assert(!v.me.done || v.first === 'me', 'пока бот ходит, твоё поле ждёт');
    if (v.cur === 'me' && !v.me.done) {
      const r = v.me.open.length >= 1 ? await call(uid, 'pv_act', { id, act: 'stop' }) : await call(uid, 'pv_act', { id, act: 'open', inp: { i: [0, 1, 2, 3, 4, 5, 6].find(x => !v.me.open.includes(x)) } });
      assert(!r.error, r.error);
    }
    await sleep(350); v = (await call(uid, 'pv_state', { id })).pv;
  }
  assert.equal(v.status, 'done'); assert(v.me.mines.length === 5 && v.op.mines.length === 5);
});

test('Блок Бласт дуэль с ботом: у каждого своё поле 8×8, побеждает больше очков', async () => {
  const uid = 430; await call(uid, 'me');
  const id = await startBot(uid, 'blockblast', 20); let v = (await call(uid, 'pv_state', { id })).pv;
  assert.equal(v.kind, 'run'); assert.equal(v.me.bd.length, 64); assert.equal(v.me.pcs.length, 3);
  for (let i = 0; i < 200 && v.status !== 'done'; i++) {
    if (v.cur === 'me' && !v.me.done) { const mv = anyMove(v.me); const r = mv ? await call(uid, 'pv_act', { id, act: 'place', inp: mv }) : await call(uid, 'pv_act', { id, act: 'stop' }); assert(!r.error, r.error); v = r.pv; continue; }
    await sleep(400); v = (await call(uid, 'pv_state', { id })).pv;
  }
  assert.equal(v.status, 'done'); assert(v.me.sc > 0 && v.op.sc > 0); assert(v.me.mv <= 15 && v.op.mv <= 15);
  const e = await call(uid, 'pv_act', { id, act: 'place', inp: { i: 0, x: 0, y: 0 } }); assert.equal(e.pv.me.sc, v.me.sc, 'после конца ход ничего не меняет');
});

test('Блок Бласт с другом: оба играют одновременно на своих полях', async () => {
  await call(440, 'me'); await call(441, 'me', {}, 440);
  const o = (await call(440, 'of_send', { game: 'blockblast', bet: 50, friend: '441' })).offer;
  const s = (await call(441, 'of_accept', { id: o.id })).offer; assert.equal(s.status, 'started'); const id = s.start.id;
  let v = (await call(440, 'pv_state', { id })).pv; assert.equal(v.seq, false);
  for (const u of [440, 441]) { let w = (await call(u, 'pv_state', { id })).pv; for (let i = 0; i < 3; i++) { const mv = anyMove(w.me); w = (await call(u, 'pv_act', { id, act: 'place', inp: mv })).pv; } w = (await call(u, 'pv_act', { id, act: 'stop' })).pv; assert(w.me.done); }
  v = (await call(440, 'pv_state', { id })).pv; assert.equal(v.status, 'done');
});

test('Русская рулетка с ботом: первый ход по жребию', async () => {
  const uid=450;await call(uid,'me');const id=await startBot(uid,'sector',10);
  const v=(await call(uid,'pv_state',{id})).pv;assert.equal(v.rv.turn,v.first);await call(uid,'pv_resign',{id});
  // Check both draws deliberately; six independent draws are not obliged to differ.
  const orig=crypto.randomInt;try{const seen=new Set();for(const bit of [0,1]){
    crypto.randomInt=n=>n===2?bit:orig(n);
    const m=pvNew('fixture','sector','450','bot',10,1000),view=pvView(m,'a',1000);
    assert.equal(view.rv.turn,view.first);seen.add(view.first);
  }assert.equal(seen.size,2);}finally{crypto.randomInt=orig;}

});

test('Краш с ботом остаётся одновременным (общая ракета)', async () => {
  const uid = 460; await call(uid, 'me'); const id = await startBot(uid, 'crash', 10);
  const v = (await call(uid, 'pv_state', { id })).pv; assert.equal(v.seq, false); await call(uid, 'pv_resign', { id });
});
