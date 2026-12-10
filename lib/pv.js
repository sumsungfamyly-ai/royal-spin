// Дуэли (v44): у каждого игрока своя игра, сервер ведёт обе и решает, кто победил.
//   rounds — серия раундов до 2 побед (слоты, кости, рулетка, колесо, плинко, старшая карта, монетка, КНБ, апгрейдер)
//   run    — у каждого свой забег, побеждает лучший итог (мины, хай-лоу, курица, блэкджек, краш, блок бласт)
//   turn   — общий револьвер, ходят по очереди (русская рулетка)
// С живым соперником экран делится пополам и оба играют одновременно.
// С ботом (seq) ходят по очереди: жребий решает, кто первый; на экране сначала поле того, кто ходит, потом второго.
import crypto from 'crypto';
import { BBS, bbTray } from './board.js';
const rnd = n => crypto.randomInt(n);
const between = (a, b) => a + rnd(b - a + 1);

export const PV_KIND = { slots: 'rounds', dice: 'rounds', roulette: 'rounds', wheel: 'rounds', plinko: 'rounds', card: 'rounds', flip: 'rounds', rps: 'rounds', upgrader: 'rounds',
  mines: 'run', hilo: 'run', chicken: 'run', blackjack: 'run', crash: 'run', blockblast: 'run', sector: 'turn' };
export const PV_NAME = { slots: 'Слоты', dice: 'Кости', roulette: 'Рулетка', wheel: 'Колесо', plinko: 'Плинко', card: 'Старшая карта', flip: 'Корона или Пика', rps: 'Камень-ножницы-бумага', upgrader: 'Апгрейдер',
  mines: 'Мины', hilo: 'Хай-Лоу', chicken: 'Курица', blackjack: 'Блэкджек', crash: 'Краш', blockblast: 'Блок Бласт', sector: 'Русская рулетка' };
const WIN_R = 2, MAX_R = 7, ROUND_MS = 25000, IDLE_MS = 40000, TURN_MS = 20000, CRASH_K = 0.11, CRASH_WAIT = 3500;
export const TOSS_MS = 5600;                       // столько клиент показывает жребий (монетка медленно падает), бот ждёт до первого хода
// сколько длится анимация одного хода в раундах на экране (крутятся барабаны, катится шарик…), бот ждёт, пока её досмотрят
export const ROLL_MS = { slots: 3500, dice: 2600, roulette: 4500, wheel: 4400, plinko: 3500, card: 1600, flip: 3300, rps: 2400, upgrader: 2400 };
const CHK_MAX = 10, CHK_P = 7200, HILO_MAX = 10, BB_MOVES = 15;
export const UPG = [1.5, 2, 3, 5, 10];
export const MINES_OPT = [1, 3, 5, 8, 12];
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const BEATS = { r: 's', s: 'p', p: 'r' };
const other = r => (r === 'a' ? 'b' : 'a');
// у кого итог лучше; одновременная игра: при равном итоге в минах, хай-лоу и курице побеждает тот, кто закончил раньше
// по очереди (с ботом) равный итог — ничья, иначе второй всегда проигрывал бы по времени
const runWinner = m => { const A = m.s.a, B = m.s.b; if (A.v !== B.v) return A.v > B.v ? 'a' : 'b'; if (!m.seq && A.v > 0 && ['mines', 'hilo', 'chicken'].includes(m.game) && A.fin !== B.fin) return (A.fin || 0) < (B.fin || 0) ? 'a' : 'b'; return 'draw'; };
const crashAt = (t0, cp) => t0 + Math.log(cp) / CRASH_K * 1000;
export const crashMult = ms => Math.floor(Math.exp(CRASH_K * Math.max(0, ms) / 1000) * 100) / 100;
const bjVal = h => { let t = 0, a = 0; for (const c of h) { t += c.r > 10 ? 10 : c.r === 1 ? 11 : c.r; if (c.r === 1) a++; } while (t > 21 && a) { t -= 10; a--; } return t; };
const card = () => ({ r: rnd(13) + 1, s: rnd(4) });
const pick = (sy) => { const t = sy.reduce((a, x) => a + x.w, 0); let r = rnd(Math.max(1, Math.floor(t * 1000))) / 1000; for (const x of sy) { if (r < x.w) return x; r -= x.w; } return sy[0]; };

/* ---------- блок бласт (своё поле 8×8) ---------- */
const bbFits = (bd, s, x, y) => BBS[s].every(([r, c]) => { const R = y + r, C = x + c; return R >= 0 && R < 8 && C >= 0 && C < 8 && !bd[R * 8 + C]; });
const bbAnyFit = (bd, pcs) => pcs.some(s => s !== null && s !== undefined && bd.some((_, i) => bbFits(bd, s, i % 8, (i / 8) | 0)));
function bbPlace(bd, s, x, y) {
  const nb = bd.slice(); BBS[s].forEach(([r, c]) => { nb[(y + r) * 8 + x + c] = 1 + (s % 6); });
  const rows = [], cols = [];
  for (let n = 0; n < 8; n++) { if (nb.slice(n * 8, n * 8 + 8).every(Boolean)) rows.push(n); if ([0, 1, 2, 3, 4, 5, 6, 7].every(r => nb[r * 8 + n])) cols.push(n); }
  rows.forEach(r => { for (let c = 0; c < 8; c++) nb[r * 8 + c] = 0; }); cols.forEach(c => { for (let r = 0; r < 8; r++) nb[r * 8 + c] = 0; });
  const ln = rows.length + cols.length; return { bd: nb, pts: BBS[s].length + 10 * ln * ln, rows, cols };
}
// ход бота в блок бласте: больше линий, плотнее к стенкам и соседям
function bbBest(st) {
  let best = null;
  st.pcs.forEach((s, i) => {
    if (s === null || s === undefined) return;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      if (!bbFits(st.bd, s, x, y)) continue;
      const r = bbPlace(st.bd, s, x, y); let touch = 0;
      BBS[s].forEach(([dr, dc]) => { const R = y + dr, C = x + dc; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const rr = R + a, cc = C + b; if (rr < 0 || rr > 7 || cc < 0 || cc > 7 || st.bd[rr * 8 + cc]) touch++; }); });
      const sc = r.pts * 10 + touch + rnd(3);
      if (!best || sc > best.sc) best = { sc, i, x, y };
    }
  });
  return best;
}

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
const botInput = game => (game === 'flip' ? { side: rnd(2) ? 'heads' : 'tails' } : game === 'rps' ? { move: ['r', 'p', 's'][rnd(3)] } : game === 'upgrader' ? { mult: [1.5, 2, 2, 3, 5][rnd(5)] } : {});
function roundWinner(game, A, B) {
  if (game === 'rps') { const x = A.d.move, y = B.d.move; return x === y ? null : BEATS[x] === y ? 'a' : 'b'; }
  return A.v === B.v ? null : A.v > B.v ? 'a' : 'b';
}
// кто начинает раунд n при игре по очереди: первый по жребию в нечётных раундах, второй — в чётных
export const starter = (m, n) => (n % 2 === 1 ? m.first : other(m.first));
function roundsAct(m, role, inp, ctx, now) {
  const R = m.r; if (R.cur[role]) throw new Error('Ты уже сходил, ждём соперника');
  if (m.seq) { const st = starter(m, R.n); if (role !== st && !R.cur[st]) throw new Error('Сейчас ходит соперник — смотри его поле'); }
  R.cur[role] = { ...roll(m.game, inp || {}, ctx), at: now };
  if (m.seq && !(R.cur.a && R.cur.b)) {
    const nx = other(role);
    if (nx === 'b' && m.b === 'bot') R.bAt = now + (ROLL_MS[m.game] || 2500) + between(1700, 2300);   // бот ходит вторым: даём досмотреть твой результат
    R.dl = now + ROUND_MS + (ROLL_MS[m.game] || 2500) + 1500;
  }
  if (R.cur.a && R.cur.b) {
    const w = roundWinner(m.game, R.cur.a, R.cur.b); R.hist.push({ a: R.cur.a, b: R.cur.b, w });
    if (w) R.sc[w]++;
    const show = (ROLL_MS[m.game] || 2500) * (m.seq ? 1 : 0) + (m.seq ? 4200 : 0);   // анимация второго хода + итог раунда на экране
    R.cur = { a: null, b: null }; R.n++; R.dl = now + ROUND_MS + show;
    R.bAt = now + (m.seq ? show + between(600, 1100) : between(1600, 3200) + (ROLL_MS[m.game] || 0));
    if (R.sc.a >= WIN_R || R.sc.b >= WIN_R || R.hist.length >= MAX_R) m.res = R.sc.a === R.sc.b ? 'draw' : R.sc.a > R.sc.b ? 'a' : 'b';
  }
}

/* ---------- забеги ---------- */
const minesMult = (k, cnt, edge) => { let x = 1 - edge / 100; for (let j = 0; j < k; j++) x *= (25 - j) / (25 - cnt - j); return Math.floor(x * 100) / 100; };
function runInit(game, now, m) {
  if (game === 'mines') { const all = Array.from({ length: 25 }, (_, i) => i); for (let i = 24; i > 0; i--) { const j = rnd(i + 1); [all[i], all[j]] = [all[j], all[i]]; } return { mines: all.slice(0, m.mc), open: [], boom: null, done: false, v: 0, la: now }; }
  if (game === 'hilo') return { card: rnd(13) + 1, hist: [], steps: 0, bust: false, done: false, v: 0, la: now };
  if (game === 'chicken') return { steps: 0, hit: false, done: false, v: 0, la: now };
  if (game === 'blackjack') { const h = [card(), card()], t = bjVal(h); return { cards: h, total: t, bust: false, done: t === 21, v: t === 21 ? 22 : 0, la: now }; }
  if (game === 'crash') return { cash: null, done: false, v: 0, la: now };
  if (game === 'blockblast') { const bd = Array(64).fill(0); return { bd, pcs: bbTray(bd), sc: 0, mv: 0, last: [], clr: [], done: false, v: 0, la: now }; }
  throw new Error('Неизвестная игра');
}
// чья очередь в забеге при игре по очереди
export const runCur = m => (m.s[m.first].done ? other(m.first) : m.first);
function runAct(m, role, act, inp, ctx, now) {
  const s = m.s[role]; if (s.done) throw new Error('Твой забег уже закончен, ждём соперника');
  if (m.seq && runCur(m) !== role) throw new Error('Сейчас играет соперник — смотри его поле');
  s.la = now;
  if (m.game === 'mines') {
    if (act === 'stop') { if (!s.open.length) throw new Error('Открой хотя бы одну клетку'); s.done = true; s.v = s.open.length; }
    else {
    const i = inp.i; if (act!=='open'||!Number.isInteger(i)||!(i >= 0 && i < 25) || s.open.includes(i)) throw new Error('Эту клетку уже открыли');
    if (s.mines.includes(i)) { s.boom = i; s.done = true; s.v = 0; }
    else { s.open.push(i); if (s.open.length >= 25 - m.mc) { s.done = true; s.v = s.open.length; } } }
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
    if (act !== 'cash' || m.cr.t0 == null) throw new Error('Сначала подтвердите готовность');
    if (now < m.cr.t0) throw new Error('Ракета ещё не взлетела');
    const x = crashMult(now - m.cr.t0);
    if (x >= m.cr.cp) { s.done = true; s.v = 0; } else { s.cash = x; s.done = true; s.v = x; }
  } else if (m.game === 'blockblast') {
    if (act === 'stop') { if (!s.mv) throw new Error('Поставь хотя бы одну фигуру'); s.done = true; s.v = s.sc; }
    else {
      const k = Math.floor(Number(inp.i)), x = Math.floor(Number(inp.x)), y = Math.floor(Number(inp.y)), sh = s.pcs[k];
      if (!(k >= 0 && k < 3) || sh === null || sh === undefined || !bbFits(s.bd, sh, x, y)) throw new Error('Сюда фигура не помещается');
      const r = bbPlace(s.bd, sh, x, y); s.bd = r.bd; s.sc += r.pts; s.mv++; s.pcs = s.pcs.slice(); s.pcs[k] = null;
      s.last = BBS[sh].map(([dr, dc]) => (y + dr) * 8 + x + dc); s.clr = [...r.rows.map(n => 'r' + n), ...r.cols.map(n => 'c' + n)];
      if (s.pcs.every(v => v === null)) s.pcs = bbTray(s.bd);
      if (s.mv >= BB_MOVES || !bbAnyFit(s.bd, s.pcs)) { s.done = true; s.v = s.sc; s.stuck = s.mv < BB_MOVES; }
    }
  }
  if (s.done && !s.fin) s.fin = now;
  if (m.seq && s.done && role === m.first && m.b === 'bot' && role === 'a') { m.bAt = now + between(1900, 2500); botPlanSecond(m); }
  if (m.s.a.done && m.s.b.done) m.res = runWinner(m);
}
// бот ходит вторым: знает итог игрока и старается его превзойти
function botPlanSecond(m) {
  const A = m.s.a, plan = m.plan || (m.plan = {});
  if (m.game === 'mines') plan.k = Math.min(25 - m.mc, A.v > 0 ? A.v + 1 : 1);
  else if (m.game === 'hilo') plan.k = Math.min(HILO_MAX, A.v > 0 ? A.v + 1 : 1);
  else if (m.game === 'chicken') plan.k = Math.min(CHK_MAX, A.v > 0 ? A.v + 1 : 1);
  else if (m.game === 'blackjack') plan.t = A.v;
  else if (m.game === 'blockblast') plan.t = A.v;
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
    else if (m.game === 'blackjack') {
      if (plan.t == null) act = s.total < 17 ? 'hit' : 'stand';
      else if (plan.t === 0) act = 'stand';                                  // игрок перебрал — бот не рискует
      else act = s.total < Math.min(21, plan.t) || (s.total === plan.t && s.total <= 16) ? 'hit' : 'stand';
    } else if (m.game === 'blockblast') {
      const bb = plan.t != null && s.sc > plan.t ? null : bbBest(s);
      if (bb) { act = 'place'; inp = { i: bb.i, x: bb.x, y: bb.y }; }
    }
    try { runAct(m, 'b', act, inp, null, m.bAt || now); } catch { s.done = true; s.v = m.game === 'blockblast' ? s.sc : s.v || 0; if (!s.fin) s.fin = now; }
    m.bAt = (m.bAt || now) + (m.game === 'blockblast' ? between(1500, 2100) : between(1300, 2000));
  }
}

/* ---------- русская рулетка: общий барабан ---------- */
function turnAct(m, role, act, inp, now) {
  const V = m.rv; if (V.turn !== role) throw new Error('Сейчас ход соперника');
  if (inp && inp.spin) { if (V.spun[role]) throw new Error('Барабан можно крутить один раз за игру'); V.spun[role] = true; V.bullet = V.pos + rnd(6); V.base = V.pos; }
  const fired = V.pos === V.bullet; V.shots.push({ r: role, fired, spin: !!(inp && inp.spin), at: now });
  if (fired) { m.res = other(role); return; }
  V.pos++; V.turn = other(role); V.dl = now + TURN_MS + 3300; m.bAt = now + between(4200, 5200);
}

/* ---------- общий интерфейс ---------- */
export function pvNew(id, game, a, b, bet, now, opt) {
  const kind = PV_KIND[game]; if (!kind) throw new Error('Для этой игры нет дуэли');
  const first = rnd(2) ? 'a' : 'b';
  const m = { id, game, kind, a, b, bet, fee: 0, status: 'active', w: null, rev: 1, t: now, mv: now, res: null, first, seq: (b === 'bot' || game === 'upgrader') && kind !== 'turn' && game !== 'crash' };
  if (game === 'mines') m.mc = MINES_OPT.includes(Number(opt)) ? Number(opt) : 3;
  const T = TOSS_MS;
  if (kind === 'rounds') m.r = { n: 1, sc: { a: 0, b: 0 }, cur: { a: null, b: null }, hist: [], dl: now + ROUND_MS + T, bAt: now + T + between(m.seq ? 500 : 0, m.seq ? 900 : 1200) };
  else if (kind === 'run') {
    m.s = { a: runInit(game, now + T, m), b: runInit(game, now + T, m) }; m.bAt = now + T + between(500, 900);
    if (game === 'crash') { const u = rnd(1000000) / 1000000; m.cr = { t0: null, ready: {a:false,b:b==='bot'}, until:now+120000, cp: Math.max(1.01, Math.min(60, Math.floor((0.97 / (1 - u)) * 100) / 100)) }; m.plan = { x: [1.25, 1.4, 1.6, 1.8, 2, 2.4, 3][rnd(7)] }; }
    else if (game === 'mines') m.plan = { k: m.mc >= 8 ? between(1, 2) : m.mc >= 5 ? between(2, 4) : m.mc === 1 ? between(5, 12) : between(3, 7) };
    else m.plan = { k: game === 'hilo' ? between(2, 6) : game === 'chicken' ? between(2, 5) : 0 };
  } else { m.rv = { bullet: rnd(6), pos: 0, base: 0, turn: first, shots: [], spun: { a: false, b: false }, dl: now + TURN_MS + T }; m.bAt = now + T + between(1200, 2000); }
  return m;
}
export function pvAct(m, role, act, inp, ctx, now) {
  if (m.status !== 'active') throw new Error('Дуэль окончена');
  if (m.game === 'crash' && act === 'ready') {
    if (!m.cr.ready || m.cr.ready[role]) return;
    m.cr.ready[role] = true;
    if (m.cr.ready.a && m.cr.ready.b) m.cr.t0 = now + CRASH_WAIT;
    m.rev++; m.mv = now; return;
  }
  if (m.kind === 'rounds') roundsAct(m, role, inp, ctx, now);
  else if (m.kind === 'run') runAct(m, role, act, inp || {}, ctx, now);
  else turnAct(m, role, act, inp || {}, now);
  m.rev++; m.mv = now;
}
// Ход бота и таймауты (если игрок долго не ходит, ход делается за него). Возвращает true, если что-то изменилось.
export function pvTick(m, ctx, now) {
  if (m.status !== 'active' || m.res) return false; const r0 = m.rev, bot = m.b === 'bot';
  if (m.game === 'crash' && m.cr.t0 == null) {
    if (now < m.cr.until) return false;
    m.res='draw'; m.rev++; return true;
  }
  if (m.kind === 'rounds') {
    let guard = 0;
    while (!m.res && guard++ < 10) {
      const R = m.r;
      const botMay = bot && !R.cur.b && (!m.seq || starter(m, R.n) === 'b' || R.cur.a);
      if (botMay && now >= R.bAt) { roundsAct(m, 'b', botInput(m.game), ctx, R.bAt); m.rev++; continue; }
      if (now >= R.dl) {
        let did = false;
        for (const r of ['a', 'b']) {
          if (R.cur[r] || m.res || (bot && r === 'b')) continue;
          if (m.seq) { const st = starter(m, R.n); if (r !== st && !R.cur[st]) continue; }
          roundsAct(m, r, botInput(m.game), ctx, R.dl); m.rev++; did = true; break;
        }
        if (did) continue;
      }
      break;
    }
  } else if (m.kind === 'run') {
    const botTurn = !m.seq || runCur(m) === 'b';
    if (bot && botTurn) {
      const before = JSON.stringify(m.s.b); botRun(m, now); if (JSON.stringify(m.s.b) !== before) m.rev++;
      if (m.seq && m.s.b.done && m.first === 'b' && !m.s.a.go) { m.s.a.go = true; m.s.a.la = now + 1800; m.rev++; }   // теперь ход игрока
    }
    for (const r of ['a', 'b']) {
      const s = m.s[r]; if (s.done || (bot && r === 'b')) continue;
      if (m.seq && runCur(m) !== r) continue;
      if (m.game === 'crash') { if (now >= crashAt(m.cr.t0, m.cr.cp)) { s.done = true; s.v = 0; m.rev++; } }
      else if (now - s.la > IDLE_MS) { s.done = true; s.v = m.game === 'blackjack' ? s.total : m.game === 'mines' ? s.open.length : m.game === 'blockblast' ? s.sc : s.steps || 0; s.auto = true; m.rev++;
        if (m.seq && r === 'a' && m.first === 'a' && bot) { m.bAt = now + 1500; botPlanSecond(m); } }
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
const hideRps = (m, x, mine) => (m.game === 'rps' && x && !mine ? { hidden: true, at: x.at } : x);
function sideView(m, r, mine, now) {
  if (m.kind !== 'run') return null; const s = m.s[r], fin = m.status === 'done';
  if (m.game === 'mines') return { open: s.open, boom: s.boom, done: s.done, v: s.v, mult: minesMult(s.open.length, m.mc, 3), mines: s.done || fin ? s.mines : undefined, auto: !!s.auto };
  if (m.game === 'hilo') return { card: s.card, hist: s.hist.slice(-8), steps: s.steps, bust: s.bust, done: s.done, v: s.v, auto: !!s.auto };
  if (m.game === 'chicken') return { steps: s.steps, hit: s.hit, done: s.done, v: s.v, max: CHK_MAX, auto: !!s.auto };
  if (m.game === 'blackjack') return { cards: s.cards, total: s.total, bust: s.bust, done: s.done, v: s.v, auto: !!s.auto };
  if (m.game === 'crash') return { cash: s.cash, done: s.done, v: s.v };
  if (m.game === 'blockblast') return { bd: s.bd, pcs: s.pcs, sc: s.sc, mv: s.mv, max: BB_MOVES, last: s.last || [], clr: s.clr || [], done: s.done, v: s.v, stuck: !!s.stuck, auto: !!s.auto };
  return null;
}
export function pvView(m, role, now) {
  const op = other(role), v = { id: m.id, game: m.game, kind: m.kind, bet: m.bet, fee: m.fee, status: m.status, w: m.w, paid: m.paid || 0, role, rev: m.rev, now, bot: m.b === 'bot', name: PV_NAME[m.game],
    t0: m.t, toss: TOSS_MS, first: (m.first || 'a') === role ? 'me' : 'op', seq: !!m.seq, mc: m.mc || 0 };
  if (m.kind === 'rounds') {
    const R = m.r;
    v.r = { n: R.n, sc: { me: R.sc[role], op: R.sc[op] }, dl: R.dl, need: WIN_R, max: MAX_R,
      cur: { me: R.cur[role], op: hideRps(m, R.cur[op], false) },
      hist: R.hist.map(h => ({ me: h[role], op: h[op], w: h.w ? (h.w === role ? 'me' : 'op') : null })) };
    if (m.seq) { const st = starter(m, R.n); v.r.st = st === role ? 'me' : 'op'; v.r.turn = R.cur[st] ? (st === role ? 'op' : 'me') : (st === role ? 'me' : 'op'); }
  } else if (m.kind === 'run') {
    v.me = sideView(m, role, true, now); v.op = sideView(m, op, false, now);
    if (m.seq) v.cur = runCur(m) === role ? 'me' : 'op';
    if (m.game === 'crash') { const tc = m.cr.t0 == null ? null : crashAt(m.cr.t0, m.cr.cp), over = tc != null && now >= tc; v.cr = { ready:m.cr.ready ? {me:m.cr.ready[role],op:m.cr.ready[op]} : null, until:m.cr.until, t0: m.cr.t0, k: CRASH_K, cp: over ? m.cr.cp : null, tc: over ? tc : null }; }
  } else {
    const V = m.rv; v.rv = { pos: V.pos, spent: V.pos - (V.base || 0), turn: V.turn === role ? 'me' : 'op', dl: V.dl, spun: { me: V.spun[role], op: V.spun[op] }, shots: V.shots.map(x => ({ who: x.r === role ? 'me' : 'op', fired: x.fired, spin: x.spin, at: x.at })), bullet: m.status === 'done' ? V.bullet % 6 : null };
  }
  return v;
}
