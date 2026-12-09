// Дуэли «экран пополам» (v43): у каждого игрока своя половина и своя игра, сервер ведёт обе и решает, кто победил.
//   rounds — серия раундов до 2 побед (слоты, кости, рулетка, колесо, плинко, старшая карта, монетка, КНБ, апгрейдер)
//   run    — у каждого свой забег, побеждает лучший итог (мины, хай-лоу, курица, блэкджек, краш)
//   turn   — общий револьвер, ходят по очереди (русская рулетка)
import crypto from 'crypto';
const rnd = n => crypto.randomInt(n);
const between = (a, b) => a + rnd(b - a + 1);

export const PV_KIND = { slots: 'rounds', dice: 'rounds', roulette: 'rounds', wheel: 'rounds', plinko: 'rounds', card: 'rounds', flip: 'rounds', rps: 'rounds', upgrader: 'rounds',
  mines: 'run', hilo: 'run', chicken: 'run', blackjack: 'run', crash: 'run', sector: 'turn' };
export const PV_NAME = { slots: 'Слоты', dice: 'Кости', roulette: 'Рулетка', wheel: 'Колесо', plinko: 'Плинко', card: 'Старшая карта', flip: 'Монетка', rps: 'Камень-ножницы-бумага', upgrader: 'Апгрейдер',
  mines: 'Мины', hilo: 'Хай-Лоу', chicken: 'Курица', blackjack: 'Блэкджек', crash: 'Краш', sector: 'Русская рулетка' };
const WIN_R = 2, MAX_R = 7, ROUND_MS = 25000, IDLE_MS = 40000, TURN_MS = 20000, CRASH_K = 0.11, CRASH_WAIT = 3500;
const MINES = 3, CHK_MAX = 10, CHK_P = 7200, HILO_MAX = 10, UPG = [1.5, 2, 3, 5, 10];
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const BEATS = { r: 's', s: 'p', p: 'r' };
const other = r => (r === 'a' ? 'b' : 'a');
// у кого итог лучше; при равном итоге в минах, хай-лоу и курице побеждает тот, кто закончил раньше
const runWinner = m => { const A = m.s.a, B = m.s.b; if (A.v !== B.v) return A.v > B.v ? 'a' : 'b'; if (A.v > 0 && ['mines', 'hilo', 'chicken'].includes(m.game) && A.fin !== B.fin) return (A.fin || 0) < (B.fin || 0) ? 'a' : 'b'; return 'draw'; };
const crashAt = (t0, cp) => t0 + Math.log(cp) / CRASH_K * 1000;
export const crashMult = ms => Math.floor(Math.exp(CRASH_K * Math.max(0, ms) / 1000) * 100) / 100;
const bjVal = h => { let t = 0, a = 0; for (const c of h) { t += c.r > 10 ? 10 : c.r === 1 ? 11 : c.r; if (c.r === 1) a++; } while (t > 21 && a) { t -= 10; a--; } return t; };
const card = () => ({ r: rnd(13) + 1, s: rnd(4) });
const pick = (sy) => { const t = sy.reduce((a, x) => a + x.w, 0); let r = rnd(Math.max(1, Math.floor(t * 1000))) / 1000; for (const x of sy) { if (r < x.w) return x; r -= x.w; } return sy[0]; };

/* ---------- раунды ---------- */
function roll(game, inp, ctx) {
  const S = ctx.S;
  if (game === 'slots') {
    const r = [pick(S.symbols), pick(S.symbols), pick(S.symbols)]; let v, kind = 'none';
    if (r[0].s === r[1].s && r[1].s === r[2].s) { v = 10000 * r[0].m; kind = 'triple'; }
    else { const pr = [[0, 1], [1, 2], [0, 2]].find(([i, j]) => r[i].s === r[j].s); if (pr) { v = 100 * r[pr[0]].m; kind = 'pair'; } else v = Math.max(...r.map(x => x.m)); }
    return { v, d: { reels: r.map(x => x.s), kind } };
  }
  if (game === 'dice') { const d = [rnd(6) + 1, rnd(6) + 1]; return { v: d[0] + d[1], d: { d } }; }
  if (game === 'roulette') { const n = rnd(37); return { v: n, d: { n, color: n === 0 ? 'green' : RED.has(n) ? 'red' : 'black' } }; }
  if (game === 'wheel') { let r = rnd(ctx.WT.reduce((x, y) => x + y, 0)), i = 0; while (r >= ctx.WT[i]) { r -= ctx.WT[i]; i++; } return { v: ctx.WHEEL[i], d: { idx: i, prize: ctx.WHEEL[i] } }; }
  if (game === 'plinko') { const path = Array.from({ length: 12 }, () => rnd(2)), slot = path.reduce((x, y) => x + y, 0), mult = ctx.PL('mid', S.edge)[slot]; return { v: mult, d: { path, slot, mult } }; }
  if (game === 'card') { const r = rnd(13) + 2, s = rnd(4); return { v: r, d: { r, s } }; }
  if (game === 'flip') { const side = inp.side === 'tails' ? 'tails' : 'heads', coin = rnd(2) ? 'heads' : 'tails'; return { v: coin === side ? 1 : 0, d: { side, coin } }; }
  if (game === 'rps') { const mv = ['r', 'p', 's'].includes(inp.move) ? inp.move : ['r', 'p', 's'][rnd(3)]; return { v: 0, d: { move: mv } }; }
  if (game === 'upgrader') {
    const mult = UPG.includes(Number(inp.mult)) ? Number(inp.mult) : 2, ch = (100 - S.edge) / mult, hit = rnd(10000) < ch * 100;
    const arc = ch * 3.6, ang = hit ? rnd(Math.max(1, Math.floor(arc * 10))) / 10 : arc + rnd(Math.max(1, Math.floor((360 - arc) * 10))) / 10;
    return { v: hit ? mult : 0, d: { mult, hit, ch: Math.round(ch * 10) / 10, ang } };
  }
  throw new Error('Неизвестная игра');
}
const botInput = game => (game === 'flip' ? { side: rnd(2) ? 'heads' : 'tails' } : game === 'rps' ? { move: ['r', 'p', 's'][rnd(3)] } : game === 'upgrader' ? { mult: [1.5, 2, 2, 3][rnd(4)] } : {});
function roundWinner(game, A, B) {
  if (game === 'rps') { const x = A.d.move, y = B.d.move; return x === y ? null : BEATS[x] === y ? 'a' : 'b'; }
  return A.v === B.v ? null : A.v > B.v ? 'a' : 'b';
}
function roundsAct(m, role, inp, ctx, now) {
  const R = m.r; if (R.cur[role]) throw new Error('Ты уже сходил, ждём соперника');
  R.cur[role] = { ...roll(m.game, inp || {}, ctx), at: now };
  if (R.cur.a && R.cur.b) {
    const w = roundWinner(m.game, R.cur.a, R.cur.b); R.hist.push({ a: R.cur.a, b: R.cur.b, w });
    if (w) R.sc[w]++;
    R.cur = { a: null, b: null }; R.n++; R.dl = now + ROUND_MS; R.bAt = now + between(1600, 3200);
    if (R.sc.a >= WIN_R || R.sc.b >= WIN_R || R.hist.length >= MAX_R) m.res = R.sc.a === R.sc.b ? 'draw' : R.sc.a > R.sc.b ? 'a' : 'b';
  }
}

/* ---------- забеги ---------- */
const minesMult = (k, edge) => { let x = 1 - edge / 100; for (let j = 0; j < k; j++) x *= (25 - j) / (25 - MINES - j); return Math.floor(x * 100) / 100; };
function runInit(game, now) {
  if (game === 'mines') { const all = Array.from({ length: 25 }, (_, i) => i); for (let i = 24; i > 0; i--) { const j = rnd(i + 1); [all[i], all[j]] = [all[j], all[i]]; } return { mines: all.slice(0, MINES), open: [], boom: null, done: false, v: 0, la: now }; }
  if (game === 'hilo') return { card: rnd(13) + 1, hist: [], steps: 0, bust: false, done: false, v: 0, la: now };
  if (game === 'chicken') return { steps: 0, hit: false, done: false, v: 0, la: now };
  if (game === 'blackjack') { const h = [card(), card()], t = bjVal(h); return { cards: h, total: t, bust: false, done: t === 21, v: t === 21 ? 22 : 0, la: now }; }
  if (game === 'crash') return { cash: null, done: false, v: 0, la: now };
  throw new Error('Неизвестная игра');
}
function runAct(m, role, act, inp, ctx, now) {
  const s = m.s[role]; if (s.done) throw new Error('Твой забег уже закончен, ждём соперника');
  s.la = now;
  if (m.game === 'mines') {
    if (act === 'stop') { if (!s.open.length) throw new Error('Открой хотя бы одну клетку'); s.done = true; s.v = s.open.length; }
    else {
    const i = Math.floor(Number(inp.i)); if (!(i >= 0 && i < 25) || s.open.includes(i)) throw new Error('Эту клетку уже открыли');
    if (s.mines.includes(i)) { s.boom = i; s.done = true; s.v = 0; }
    else { s.open.push(i); if (s.open.length >= 25 - MINES) { s.done = true; s.v = s.open.length; } } }
  } else if (m.game === 'hilo') {
    if (act === 'stop') { if (!s.steps) throw new Error('Угадай хотя бы одну карту'); s.done = true; s.v = s.steps; }
    else { if (act !== 'hi' && act !== 'lo') throw new Error('Выбери: выше или ниже');
    const nx = rnd(13) + 1, ok = act === 'hi' ? nx >= s.card : nx <= s.card; s.hist.push(s.card); s.card = nx;
    if (!ok) { s.bust = true; s.done = true; s.v = 0; } else { s.steps++; if (s.steps >= HILO_MAX) { s.done = true; s.v = s.steps; } } }
  } else if (m.game === 'chicken') {
    if (act === 'stop') { if (!s.steps) throw new Error('Сделай хотя бы один шаг'); s.done = true; s.v = s.steps; }
    else if (rnd(10000) < CHK_P) { s.steps++; if (s.steps >= CHK_MAX) { s.done = true; s.v = s.steps; } } else { s.hit = true; s.done = true; s.v = 0; }
  } else if (m.game === 'blackjack') {
    if (act === 'stand') { s.done = true; s.v = s.total; }
    else { s.cards.push(card()); s.total = bjVal(s.cards);
    if (s.total > 21) { s.bust = true; s.done = true; s.v = 0; } else if (s.total === 21) { s.done = true; s.v = 21; } }
  } else if (m.game === 'crash') {
    if (now < m.cr.t0) throw new Error('Ракета ещё не взлетела');
    const x = crashMult(now - m.cr.t0);
    if (x >= m.cr.cp) { s.done = true; s.v = 0; } else { s.cash = x; s.done = true; s.v = x; }
  }
  if (s.done && !s.fin) s.fin = now;
  if (m.s.a.done && m.s.b.done) m.res = runWinner(m);
}
function botRun(m, now) {
  const s = m.s.b, plan = m.plan || {}; if (s.done) return;
  if (m.game === 'crash') {
    const tc = crashAt(m.cr.t0, m.cr.cp), tt = crashAt(m.cr.t0, plan.x);
    if (plan.x < m.cr.cp && now >= tt) { s.cash = plan.x; s.done = true; s.v = plan.x; }
    else if (now >= tc) { s.done = true; s.v = 0; }
    return;
  }
  let guard = 0;
  while (!s.done && now >= (m.bAt || 0) && guard++ < 30) {
    let act = 'stop', inp = {};
    if (m.game === 'mines') { if (s.open.length < plan.k) { act = 'open'; const left = Array.from({ length: 25 }, (_, i) => i).filter(i => !s.open.includes(i)); inp = { i: left[rnd(left.length)] }; } }
    else if (m.game === 'hilo') { if (s.steps < plan.k) act = s.card <= 7 ? 'hi' : 'lo'; }
    else if (m.game === 'chicken') { if (s.steps < plan.k) act = 'step'; }
    else if (m.game === 'blackjack') act = s.total < 17 ? 'hit' : 'stand';
    try { runAct(m, 'b', act, inp, null, m.bAt || now); } catch { s.done = true; s.v = s.v || 0; }
    m.bAt = (m.bAt || now) + between(1100, 1900);
  }
}

/* ---------- русская рулетка: общий барабан ---------- */
function turnAct(m, role, act, inp, now) {
  const V = m.rv; if (V.turn !== role) throw new Error('Сейчас ход соперника');
  if (inp && inp.spin) { if (V.spun[role]) throw new Error('Барабан можно крутить один раз за игру'); V.spun[role] = true; V.bullet = V.pos + rnd(6); V.base = V.pos; }
  const fired = V.pos === V.bullet; V.shots.push({ r: role, fired, spin: !!(inp && inp.spin), at: now });
  if (fired) { m.res = other(role); return; }
  V.pos++; V.turn = other(role); V.dl = now + TURN_MS; m.bAt = now + between(1700, 3000);
}

/* ---------- общий интерфейс ---------- */
export function pvNew(id, game, a, b, bet, now) {
  const kind = PV_KIND[game]; if (!kind) throw new Error('Для этой игры нет дуэли');
  const m = { id, game, kind, a, b, bet, status: 'active', w: null, rev: 1, t: now, mv: now, res: null };
  if (kind === 'rounds') m.r = { n: 1, sc: { a: 0, b: 0 }, cur: { a: null, b: null }, hist: [], dl: now + ROUND_MS + 2500, bAt: now + between(2600, 4200) };
  else if (kind === 'run') {
    m.s = { a: runInit(game, now), b: runInit(game, now) }; m.bAt = now + between(2600, 3600);
    if (game === 'crash') { const u = rnd(1000000) / 1000000; m.cr = { t0: now + CRASH_WAIT, cp: Math.max(1.01, Math.min(60, Math.floor((0.97 / (1 - u)) * 100) / 100)) }; m.plan = { x: [1.25, 1.4, 1.6, 1.8, 2, 2.4, 3][rnd(7)] }; }
    else m.plan = { k: game === 'mines' ? between(3, 7) : game === 'hilo' ? between(2, 6) : game === 'chicken' ? between(2, 5) : 0 };
  } else { m.rv = { bullet: rnd(6), pos: 0, base: 0, turn: rnd(2) ? 'a' : 'b', shots: [], spun: { a: false, b: false }, dl: now + TURN_MS + 2500 }; m.bAt = now + between(2600, 3600); }
  return m;
}
export function pvAct(m, role, act, inp, ctx, now) {
  if (m.status !== 'active') throw new Error('Дуэль окончена');
  if (m.kind === 'rounds') roundsAct(m, role, inp, ctx, now);
  else if (m.kind === 'run') runAct(m, role, act, inp || {}, ctx, now);
  else turnAct(m, role, act, inp || {}, now);
  m.rev++; m.mv = now;
}
// Ход бота и таймауты (если игрок долго не ходит, ход делается за него). Возвращает true, если что-то изменилось.
export function pvTick(m, ctx, now) {
  if (m.status !== 'active' || m.res) return false; const r0 = m.rev, bot = m.b === 'bot';
  if (m.kind === 'rounds') {
    let guard = 0;
    while (!m.res && guard++ < 10) {
      const R = m.r;
      if (bot && !R.cur.b && now >= R.bAt) { roundsAct(m, 'b', botInput(m.game), ctx, R.bAt); m.rev++; continue; }
      if (now >= R.dl) { for (const r of ['a', 'b']) if (!R.cur[r] && !m.res) { roundsAct(m, r, botInput(m.game), ctx, R.dl); m.rev++; } continue; }
      break;
    }
  } else if (m.kind === 'run') {
    if (bot) { const before = JSON.stringify(m.s.b); botRun(m, now); if (JSON.stringify(m.s.b) !== before) m.rev++; }
    for (const r of ['a', 'b']) {
      const s = m.s[r]; if (s.done || (bot && r === 'b')) continue;
      if (m.game === 'crash') { if (now >= crashAt(m.cr.t0, m.cr.cp)) { s.done = true; s.v = 0; m.rev++; } }
      else if (now - s.la > IDLE_MS) { s.done = true; s.v = m.game === 'blackjack' ? s.total : m.game === 'mines' ? s.open.length : s.steps || 0; s.auto = true; m.rev++; }
    }
    for (const r of ['a', 'b']) if (m.s[r].done && !m.s[r].fin) m.s[r].fin = now;
    if (m.s.a.done && m.s.b.done && !m.res) m.res = runWinner(m);
  } else {
    let guard = 0;
    while (!m.res && guard++ < 8) {
      const V = m.rv;
      if (bot && V.turn === 'b' && now >= m.bAt) { const left = 6 - (V.pos - (V.base || 0)); turnAct(m, 'b', 'pull', { spin: !V.spun.b && left <= 3 && rnd(2) === 0 }, m.bAt); m.rev++; continue; }
      if (now >= V.dl && !(bot && V.turn === 'b')) { turnAct(m, V.turn, 'pull', {}, V.dl); m.rev++; continue; }
      break;
    }
  }
  return m.rev !== r0;
}
const hideRps = (m, x, mine, R) => (m.game === 'rps' && x && !mine ? { hidden: true, at: x.at } : x);
function sideView(m, r, mine, now) {
  if (m.kind !== 'run') return null; const s = m.s[r], fin = m.status === 'done';
  if (m.game === 'mines') return { open: s.open, boom: s.boom, done: s.done, v: s.v, mult: minesMult(s.open.length, 3), mines: s.done || fin ? s.mines : undefined, auto: !!s.auto };
  if (m.game === 'hilo') return { card: s.card, hist: s.hist.slice(-8), steps: s.steps, bust: s.bust, done: s.done, v: s.v, auto: !!s.auto };
  if (m.game === 'chicken') return { steps: s.steps, hit: s.hit, done: s.done, v: s.v, max: CHK_MAX, auto: !!s.auto };
  if (m.game === 'blackjack') return { cards: s.cards, total: s.total, bust: s.bust, done: s.done, v: s.v, auto: !!s.auto };
  if (m.game === 'crash') return { cash: s.cash, done: s.done, v: s.v };
  return null;
}
export function pvView(m, role, now) {
  const op = other(role), v = { id: m.id, game: m.game, kind: m.kind, bet: m.bet, status: m.status, w: m.w, paid: m.paid || 0, role, rev: m.rev, now, bot: m.b === 'bot', name: PV_NAME[m.game] };
  if (m.kind === 'rounds') {
    const R = m.r, both = false;
    v.r = { n: R.n, sc: { me: R.sc[role], op: R.sc[op] }, dl: R.dl, need: WIN_R, max: MAX_R,
      cur: { me: R.cur[role], op: hideRps(m, R.cur[op], false, R) },
      hist: R.hist.map(h => ({ me: h[role], op: h[op], w: h.w ? (h.w === role ? 'me' : 'op') : null })) };
    void both;
  } else if (m.kind === 'run') {
    v.me = sideView(m, role, true, now); v.op = sideView(m, op, false, now);
    if (m.game === 'crash') { const tc = crashAt(m.cr.t0, m.cr.cp), over = now >= tc || m.status === 'done'; v.cr = { t0: m.cr.t0, k: CRASH_K, cp: over ? m.cr.cp : null, tc: over ? tc : null }; }
  } else {
    const V = m.rv; v.rv = { pos: V.pos, spent: V.pos - (V.base || 0), turn: V.turn === role ? 'me' : 'op', dl: V.dl, spun: { me: V.spun[role], op: V.spun[op] }, shots: V.shots.map(x => ({ who: x.r === role ? 'me' : 'op', fired: x.fired, spin: x.spin, at: x.at })), bullet: m.status === 'done' ? V.bullet % 6 : null };
  }
  return v;
}
