import {payouts as plPayouts} from '../lib/plinko51.js';
import { plTable as PL, paid, diceQuote } from '../lib/arcade48.js';
import crypto from 'crypto';
import { allProfiles, getWithRaw, setManyIf, saveMany, expire, saveAchievement, savePair, get, set, setex, del, sadd, srem, smembers, mget, incr, lock, once, zadd, zclean, zcard, lpushtrim, lrange } from '../lib/db.js';
import { verify, tg } from '../lib/tg.js';
import { getSettings } from '../lib/settings.js';
import { SHOP, SHOP_CATS } from '../lib/shop.js';
import { BG, bbTray, BBS } from '../lib/board.js';
import { BUILD } from '../lib/version.js';
import { START as ELO0, league, eloPair } from '../lib/elo.js';
import { botIdentity } from '../lib/names.js';
import { TGAMES, MIN_P, MAX_P, IDLE_MS, OPEN_TTL, shuffle, mkRound, roundLabel, winnerOf, roundDone, prizeOf } from '../lib/tour.js';
import { cleanText, botReply, botFinish, botGreet, KEEP } from '../lib/chat.js';
import { PV_KIND, PV_NAME, pvNew, pvAct, pvTick, pvView } from '../lib/pv.js';
const MMW = Number(process.env.MM_WAIT_MS) || 10000;

const rnd = n => crypto.randomInt(n);
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const AV = ['😎', '🤠', '👑', '🦁', '🐺', '🦊', '🐲', '👽', '🤖', '🎩', '💎', '🔥'];
const lvl = xp => 1 + Math.floor(Math.sqrt((xp || 0) / 500));
const sleep = ms => new Promise(z => setTimeout(z, ms));
const crashM = t => Math.exp(0.25 * t);
const day = () => new Date().toISOString().slice(0, 10);
const yday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const nextDay = () => { const n = new Date(); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1) - Date.now(); };
const STREAK = [1, 1.5, 2, 2.5, 3, 4, 5];
const BONUS_CD = 22 * 36e5, STREAK_WIN = 46 * 36e5;
const effStreak = (p, now) => (p.bonusAt && now - p.bonusAt <= STREAK_WIN ? p.streak : 0);
/* ---- ежедневные задания: каждый день новый набор из 5 (2 лёгких, 2 средних, 1 сложное) + сундук за все ---- */
const sumK = (o, ks) => ks.reduce((t, k) => t + ((o && o[k]) || 0), 0);
const PVP = ['duel', 'durak', 'checkers', 'connect4', 'coblast', 'comines'];
const QPOOL = [
  { id: 'g5', f: 'games', tier: 0, t: '🎲 Сыграй 5 раундов', n: 5, r: 120, v: q => q.games },
  { id: 'b500', f: 'bet', tier: 0, t: '🪙 Поставь суммарно 500 фишек', n: 500, r: 120, v: q => q.bet },
  { id: 'w1', f: 'wins', tier: 0, t: '🏆 Выиграй хотя бы раз', n: 1, r: 100, v: q => q.wins },
  { id: 'sl5', f: 'slots', g: 'slots', tier: 0, t: '🎰 Слоты: 5 вращений', n: 5, r: 130, v: q => q.pg.slots || 0 },
  { id: 'dc3', f: 'dice', g: 'dice', tier: 0, t: '🎲 Кости: 3 броска', n: 3, r: 120, v: q => q.pg.dice || 0 },
  { id: 'fl3', f: 'flip', g: 'flip', tier: 0, t: '🪙 Монетка: 3 подбрасывания', n: 3, r: 120, v: q => q.pg.flip || 0 },
  { id: 'rl3', f: 'roulette', g: 'roulette', tier: 0, t: '🎡 Рулетка: 3 ставки', n: 3, r: 130, v: q => q.pg.roulette || 0 },
  { id: 'g15', f: 'games', tier: 1, t: '🎲 Сыграй 15 раундов', n: 15, r: 250, v: q => q.games },
  { id: 'w3', f: 'wins', tier: 1, t: '🏆 Выиграй 3 раза', n: 3, r: 250, v: q => q.wins },
  { id: 'b2000', f: 'bet', tier: 1, t: '🪙 Поставь суммарно 2000 фишек', n: 2000, r: 250, v: q => q.bet },
  { id: 'dk1', f: 'durak', g: 'durak', tier: 1, t: '🃏 Сыграй партию в Дурака', n: 1, r: 220, v: q => q.pg.durak || 0 },
  { id: 'bd1', f: 'board', g: 'checkers', tier: 1, t: '♟️ Сыграй в шашки или «4 в ряд»', n: 1, r: 220, v: q => sumK(q.pg, ['checkers', 'connect4']) },
  { id: 'mx300', f: 'max', tier: 1, t: '💥 Выиграй за раунд от 300 фишек', n: 300, r: 260, v: q => q.max },
  { id: 'bj3', f: 'bj', g: 'blackjack', tier: 1, t: '🃏 Блэкджек: 3 раздачи', n: 3, r: 220, v: q => q.pg.blackjack || 0 },
  { id: 'w6', f: 'wins', tier: 2, t: '🏆 Выиграй 6 раз', n: 6, r: 450, v: q => q.wins },
  { id: 'g30', f: 'games', tier: 2, t: '🎲 Сыграй 30 раундов', n: 30, r: 450, v: q => q.games },
  { id: 'b6000', f: 'bet', tier: 2, t: '🪙 Поставь суммарно 6000 фишек', n: 6000, r: 480, v: q => q.bet },
  { id: 'mx2000', f: 'max', tier: 2, t: '💎 Один выигрыш от 2000 фишек', n: 2000, r: 500, v: q => q.max },
  { id: 'kind4', f: 'kinds', tier: 2, t: '🎮 Сыграй в 4 разные игры', n: 4, r: 420, v: q => Object.keys(q.pg).length },
  { id: 'pvp3', f: 'pvp', tier: 2, t: '⚔️ Выиграй 3 раза против людей или бота в играх на двоих', n: 3, r: 500, v: q => sumK(q.pw, PVP) },
];
const QCHEST = { id: 'chest', t: '🎁 Сундук дня: забери все награды', r: 400 };
const seedOf = x => { let h = 2166136261; for (const c of x) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const prng = a0 => { let a = a0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const dailyTasks = (d, games = {}) => {
  const r = prng(seedOf('q' + d)), used = new Set(), out = [];
  for (const [tier, k] of [[0, 2], [1, 2], [2, 1]]) {
    const pool = QPOOL.filter(x => x.tier === tier && (!x.g || games[x.g] !== false)).map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    for (const x of pool) { if (out.filter(y => y.tier === tier).length >= k) break; if (used.has(x.f)) continue; used.add(x.f); out.push(x); }
  }
  return out;
};
const newQ = d => ({ d, games: 0, wins: 0, bet: 0, done: [], pg: {}, pw: {}, max: 0 });
const qfix = q => { q.pg ??= {}; q.pw ??= {}; q.max ??= 0; q.done ??= []; return q; };
const ACH = [
  { id: 'first', t: '🏆 Первая победа', d: 'Выиграй раунд', n: 1, r: 100, k: p => p.wins },
  { id: 'g100', t: '🎲 Завсегдатай', d: 'Сыграй 100 раундов', n: 100, r: 500, k: p => p.games },
  { id: 'g1000', t: '🎰 Ветеран', d: 'Сыграй 1000 раундов', n: 1000, r: 3000, k: p => p.games },
  { id: 'big', t: '💰 Крупный куш', d: 'Выиграй 5 000 за раунд', n: 5000, r: 1000, k: p => p.biggest },
  { id: 'jack', t: '💎 Джекпот', d: 'Выиграй 50 000 за раунд', n: 50000, r: 5000, k: p => p.biggest },
  { id: 'fr3', t: '👥 Душа компании', d: 'Добавь 3 друзей', n: 3, r: 300, k: p => p.friends.length },
  { id: 'duel5', t: '⚔️ Дуэлянт', d: 'Выиграй 5 дуэлей', n: 5, r: 500, k: p => p.duelWins || 0 },
  { id: 'lv5', t: '⭐ Пятый уровень', d: 'Достигни 5 уровня', n: 5, r: 700, k: p => lvl(p.xp) },
  { id: 'st7', t: '🔥 Неделя подряд', d: 'Серия входов 7 дней', n: 7, r: 1000, k: p => p.bestStreak || p.streak || 0 },
  { id: 'tour1', t: '🏅 Чемпион турнира', d: 'Выиграй турнир игроков', n: 1, r: 800, k: p => p.tw || 0 },
  { id: 'tour5', t: '👑 Король турниров', d: 'Выиграй 5 турниров', n: 5, r: 3000, k: p => p.tw || 0 },
  { id: 'ref3', t: '📣 Амбассадор', d: 'Пригласи 3 друзей', n: 3, r: 1500, k: p => p.refs || 0 },
];
/* ---- ДУРАК (подкидной, 2 игрока, 36 карт): карта = масть*9 + (ранг-6) ---- */
const rk = c => c % 9 + 6, st = c => Math.floor(c / 9), other = r => (r === 'a' ? 'b' : 'a');
const dBeats = (d, a, tr) => (st(d) === st(a) ? rk(d) > rk(a) : st(d) === tr && st(a) !== tr);
const dRanks = m => { const s = new Set(); for (const [x, y] of m.table) { s.add(rk(x)); if (y != null) s.add(rk(y)); } return s; };
const dCanAdd = m => { const h = m.hands[m.att], rs = dRanks(m); return m.table.length < m.limit && h.some(c => rs.has(rk(c))); };
const dFill = m => { for (const r of [m.att, other(m.att)]) while (m.hands[r].length < 6 && m.deck.length) m.hands[r].push(m.deck.pop()); };
function dTransfer(m, who, c) {
  return m.variant === 'transfer' && m.phase === 'defend' && !m.taking && who !== m.att && m.turn === who &&
    m.hands[who].includes(c) && m.table.length > 0 && m.table.every(([a,d]) => d == null && rk(a) === rk(c)) &&
    m.table.length < Math.min(6, m.hands[m.att].length);
}
function dNew(id, a, b, bet, opt) {
  const deck = Array.from({ length: 36 }, (_, i) => i);
  for (let i = 35; i > 0; i--) { const j = rnd(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hands = { a: [], b: [] }; for (let i = 0; i < 6; i++) { hands.a.push(deck.pop()); hands.b.push(deck.pop()); }
  const trump = st(deck[0]), lt = h => Math.min(99, ...h.filter(c => st(c) === trump).map(rk));
  const la = lt(hands.a), lb = lt(hands.b), att = la < lb ? 'a' : lb < la ? 'b' : (rnd(2) ? 'a' : 'b');
  const now = Date.now();
  return { id, a, b, bet, status: 'active', variant:Number(opt)===1?'transfer':'throw', deck, hands, trump, table: [], att, turn: att, phase: 'attack', taking: false,
    limit: Math.min(6, hands[other(att)].length), w: null, rev: 1, last: 'Игра началась', t: now, mv: now };
}
function dEnd(m, nextAttacker) {   // после раунда: добор, проверка победы; возвращает 'a' | 'b' | 'draw' | null
  dFill(m); m.att = m.turn = nextAttacker; m.botAt = 0; m.table = []; m.taking = false;
  if (!m.deck.length) { const ea = !m.hands.a.length, eb = !m.hands.b.length; if (ea && eb) return 'draw'; if (ea) return 'a'; if (eb) return 'b'; }
  m.limit = Math.min(6, m.hands[other(m.att)].length); m.phase = 'attack'; m.turn = m.att; return null;
}
function dBito(m) { m.lastPair=m.table[m.table.length-1]?.slice(); m.last = 'Бито'; return dEnd(m, other(m.att)); }
function dTake(m) { const d = other(m.att); for (const [x, y] of m.table) { m.hands[d].push(x); if (y != null) m.hands[d].push(y); } m.last = 'Взятие'; return dEnd(m, m.att); }
function dMove(m, who, mv) {
  if (m.status !== 'active') throw new E('Игра окончена');
  if (m.turn !== who) throw new E('Сейчас не твой ход');
  const hand = m.hands[who], def = other(m.att), c = Number(mv.c); let res = null;
  const mine = () => { const i = hand.indexOf(c); if (i < 0) throw new E('У тебя нет этой карты'); hand.splice(i, 1); };
  if (mv.k === 'attack') {
    if (who !== m.att || m.phase !== 'attack') throw new E('Сейчас нельзя ходить');
    if (!hand.includes(c)) throw new E('У тебя нет этой карты');
    if (m.table.length && !dRanks(m).has(rk(c))) throw new E('Нужна карта того же ранга, что уже на столе');
    if (m.table.length >= m.limit) throw new E('Больше карт подкидывать нельзя');
    mine(); m.table.push([c, null]); m.last = m.taking ? 'Подкинули ещё карту' : 'Атака';
    if (m.taking) { if (!dCanAdd(m)) res = dTake(m); } else { m.phase = 'defend'; m.turn = def; }
  } else if (mv.k === 'transfer') {
    if (!dTransfer(m,who,c)) throw new E('Этой картой нельзя перевести');
    mine(); m.table.push([c,null]); m.turn=m.att; m.att=who; m.limit=Math.min(6,m.hands[m.turn].length); m.last='Перевод';
  } else if (mv.k === 'defend') {
    if (who !== def || m.phase !== 'defend') throw new E('Сейчас нельзя отбиваться');
    const i = Number(mv.i), pr = m.table[i]; if (!pr || pr[1] != null) throw new E('Эту карту уже отбили');
    if (!hand.includes(c)) throw new E('У тебя нет этой карты');
    if (!dBeats(c, pr[0], m.trump)) throw new E('Эта карта не бьёт');
    mine(); pr[1] = c; m.last = 'Отбито';
    if (m.table.every(x => x[1] != null)) { m.phase = 'attack'; m.turn = m.att; if (!dCanAdd(m) || !hand.length) res = dBito(m); }
  } else if (mv.k === 'take') {
    if (who !== def || m.phase !== 'defend') throw new E('Сейчас нельзя взять');
    m.taking = true; m.phase = 'attack'; m.turn = m.att; m.last = 'Соперник берёт, можно подкинуть';
    if (!dCanAdd(m)) res = dTake(m);
  } else if (mv.k === 'pass') {
    if (who !== m.att || m.phase !== 'attack' || !m.table.length) throw new E('Нечего завершать');
    if (m.taking) res = dTake(m); else { if (m.table.some(x => x[1] == null)) throw new E('Не все карты отбиты'); res = dBito(m); }
  } else throw new E('Неизвестный ход');
  m.rev++; m.mv = Date.now(); return res;
}
function dView(m, role) {
  const opp = other(role), hand = [...m.hands[role]].sort((x, y) => x - y), legal = { atk: [], def: {}, transfer:m.status==='active'?hand.filter(c=>dTransfer(m,role,c)):[] };
  if (m.status === 'active' && m.turn === role) {
    if (role === m.att) legal.atk = hand.filter(c => (!m.table.length || dRanks(m).has(rk(c))) && m.table.length < m.limit);
    else for (const c of hand) { const ix = []; m.table.forEach((pr, i) => { if (pr[1] == null && dBeats(c, pr[0], m.trump)) ix.push(i); }); if (ix.length) legal.def[c] = ix; }
  }
  return { id: m.id, status: m.status, bet: m.bet, role, oppId: m[opp], oppN: m.hands ? m.hands[opp].length : 0, hand, table: m.table, deckN: m.deck ? m.deck.length : 0,
    lastPair:m.last==='Бито'?m.lastPair:null, variant:m.variant || 'throw', trump: m.trump, trumpCard: m.deck && m.deck.length ? m.deck[0] : null, att: m.att, turn: m.turn, phase: m.phase, taking: m.taking, limit: m.limit,
    w: m.w, last: m.last, rev: m.rev, mv: m.mv, legal, bot: m.b === 'bot', bw: m.b === 'bot' && m.status === 'active' && m.turn === 'b' ? Math.max(0, (m.botAt || 0) - Date.now()) : 0 };
}
class E extends Error { constructor(m, c = 400) { super(m); this.code = c; } }
const norm = p => { p.lb ??= { s: 'none' }; if (p.lastDay) { const t = Date.parse(p.lastDay + 'T12:00:00Z'); if (!p.bonusAt || t > p.bonusAt) p.bonusAt = t; delete p.lastDay; } p.bestStreak ??= p.streak || 0; p.dq ??= []; p.shop ??= { own: [], eq: {} }; p.bgq ??= []; p.notif ??= { on: true, last: 0 }; p.lvl ??= lvl(p.xp); p.q ??= { d: '', games: 0, wins: 0, bet: 0, done: [] }; p.ach ??= {}; p.hist ??= []; p.streak ??= 0; p.refs ??= 0; p.duelWins ??= 0; p.avatar ??= '😎'; p.bio ??= ''; p.xp ??= 0; p.biggest ??= 0; p.friends ??= []; p.reqIn ??= []; p.mq ??= []; p.tq ??= []; p.tw ??= 0; p.ofq ??= []; p.refList ??= []; return p; };
const pub = (p, up) => {
  const l = lvl(p.xp);
  return { id: String(p.id), nick: p.nick || p.name, avatar: p.avatar, bio: p.bio, balance: p.balance, level: l, xp: p.xp,
    xpFrom: 500 * (l - 1) ** 2, xpTo: 500 * l * l, wins: p.wins, games: p.games, biggest: p.biggest,
    friends: p.friends.length, requests: p.reqIn.length, bonusIn: p.bonusAt ? Math.max(0, p.bonusAt + BONUS_CD - Date.now()) : 0, streak: effStreak(p, Date.now()), refs: p.refs, refEarn: p.refEarn || 0, lvlUp: up || 0, tw: p.tw || 0, eq: p.shop?.eq || {}, elo: p.elo || {}, eg: p.eg || {}, notif: p.notif?.on !== false, admin: ADMINS.includes(String(p.id)), lb: p.lb.s, lbNote: p.lb.note || '', lbAt: p.lb.t || 0, crash: !!p.crash, wheelIn: Math.max(0, (p.wheelAt || 0) + 864e5 - Date.now()) };
};
const lite = (x, now) => ({ id: String(x.id), nick: x.nick || x.name, avatar: x.avatar || '😎', level: lvl(x.xp), online: now - (x.lastSeen || 0) < 120000 });
const pickSym = sy => {
  const t = sy.reduce((a, x) => a + x.w, 0);
  let r = rnd(Math.floor(t * 1000)) / 1000;
  for (const x of sy) { if (r < x.w) return x; r -= x.w; }
  return sy[0];
};
const beats = { r: 's', s: 'p', p: 'r' };
const WHEEL = [100, 50, 250, 100, 500, 50, 2500, 150], WT = [22, 28, 10, 18, 6, 28, 1, 12];
const WHEEL2 = [1000, 2000, 3000, 5000, 10000, 25000, 50000, 100000], WT2 = [520, 250, 110, 70, 32, 12, 5, 1];
const draw = () => ({ r: rnd(13) + 1, s: rnd(4) });
const val = h => { let t = 0, a = 0; for (const c of h) { t += c.r > 10 ? 10 : c.r === 1 ? 11 : c.r; if (c.r === 1) a++; } while (t > 21 && a) { t -= 10; a--; } return t; };
const bjView = g => ({ bet: g.bet, player: g.player, dealer: [g.dealer[0]], pv: val(g.player) });
/* ---- ДУЭЛИ НА УДАЧУ: в любой игре у каждого игрока свой бросок, побеждает лучший результат ---- */
const CHK_LANES = 7, CHK_P = { easy: 0.75, mid: 0.60, hard: 0.45, insane: 0.30 };
const chkMult = (d, st, edge) => Math.floor(Math.pow(1 / (CHK_P[d] || 0.75), st) * (1 - edge / 100) * 100) / 100;
const chkSteps = (d, edge) => Array.from({ length: CHK_LANES }, (_, i) => chkMult(d, i + 1, edge));
const LUCK = ['slots', 'flip', 'roulette', 'plinko', 'crash', 'wheel', 'mines', 'hilo', 'blackjack', 'upgrader', 'chicken'];
const DUEL_TYPES = ['dice', 'card', 'rps', ...LUCK];
const DUEL_NAME = { dice: 'Кости', card: 'Старшая карта', rps: 'Камень-ножницы-бумага', slots: 'Слоты', flip: 'Монетка', roulette: 'Рулетка', plinko: 'Плинко', crash: 'Краш', wheel: 'Колесо', mines: 'Мины', hilo: 'Хай-Лоу', blackjack: 'Блэкджек', upgrader: 'Апгрейдер', chicken: 'Курица' };
const luckRoll = (type, S) => {
  if (type === 'slots') {
    const r = [pickSym(S.symbols), pickSym(S.symbols), pickSym(S.symbols)]; let v = 0;
    if (r[0].s === r[1].s && r[1].s === r[2].s) v = r[0].m;
    else for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) if (r[i].s === r[j].s) { v = r[i].p || 0; break; }
    return { v, reels: r.map(x => x.s) };
  }
  if (type === 'roulette') { const n = rnd(37); return { v: n, n, color: n === 0 ? 'green' : RED.has(n) ? 'red' : 'black' }; }
  if (type === 'plinko') { const slot = Array.from({ length: 12 }, () => rnd(2)).reduce((x, y) => x + y, 0), mult = PL('mid', S.edge)[slot]; return { v: mult, mult }; }
  if (type === 'crash') { const uu = rnd(1000000) / 1000000, cp = Math.max(1, Math.min(500, Math.floor(((1 - S.edge / 100) / (1 - uu)) * 100) / 100)); return { v: cp, cp }; }
  if (type === 'wheel') { let r = rnd(WT.reduce((x, y) => x + y, 0)), idx = 0; while (r >= WT[idx]) { r -= WT[idx]; idx++; } return { v: WHEEL[idx], prize: WHEEL[idx] }; }
  if (type === 'mines') { let safe = 0; while (safe < 20 && rnd(25 - safe) >= 5) safe++; return { v: safe, safe }; }
  if (type === 'hilo') {
    let c = rnd(13) + 1, steps = 0;
    while (steps < 10) { const hi = c <= 7, nx = rnd(13) + 1; if (hi ? nx > c : nx < c) { steps++; c = nx; } else break; }
    return { v: steps, steps };
  }
  if (type === 'upgrader') { const m = [1.5, 2, 3, 5][rnd(4)], hit = rnd(10000) < (100 - S.edge) / m * 100; return { v: hit ? m : 0, mult: m, hit }; }
  if (type === 'chicken') { let steps = 0; while (steps < CHK_LANES && rnd(10000) < 6200) steps++; const mult = steps ? chkMult('mid', steps, S.edge) : 0; return { v: mult, steps, mult }; }
  if (type === 'blackjack') {
    const h = [draw(), draw()]; if (val(h) === 21) return { v: 22, total: 21, bj: true };
    while (val(h) < 17) h.push(draw());
    const t = val(h); return { v: t > 21 ? 0 : t, total: t, bust: t > 21 };
  }
  return { v: 0 };
};
const minesMult = (c, k, edge) => { let m = 1 - edge / 100; for (let j = 0; j < k; j++) m *= (25 - j) / (25 - c - j); return Math.floor(m * 100) / 100; };

/* ---- бот для Дурака ---- */
const bCost = (c, tr) => rk(c) + (st(c) === tr ? 100 : 0);
function botNext(m) {
  const h = [...m.hands.b], tr = m.trump;
  if (m.phase === 'attack') {
    const rs = dRanks(m), ok = h.filter(c => (!m.table.length || rs.has(rk(c))) && m.table.length < m.limit).sort((x, y) => bCost(x, tr) - bCost(y, tr));
    if (!m.table.length) return { k: 'attack', c: ok[0] };
    const cheap = ok.filter(c => st(c) !== tr && (m.taking || rk(c) <= 10));
    return cheap.length ? { k: 'attack', c: cheap[0] } : { k: 'pass' };
  }
  const shift=h.find(c=>dTransfer(m,'b',c)); if(shift!=null) return {k:'transfer',c:shift};
  const open = m.table.map((x, i) => [x[0], i]).filter((_, i) => m.table[i][1] == null), left = [...h]; let trumps = 0;
  for (const [a, i] of open) {
    const opts = left.filter(c => dBeats(c, a, tr)).sort((x, y) => bCost(x, tr) - bCost(y, tr));
    if (!opts.length) return { k: 'take' };
    if (st(opts[0]) === tr) trumps++;
    left.splice(left.indexOf(opts[0]), 1); if (i === open[0][1]) var first = { k: 'defend', c: opts[0], i };
  }
  if (trumps && m.deck.length > 6 && !m.table.some(x => x[1] != null) && open.every(([a]) => st(a) !== tr && rk(a) <= 9)) return { k: 'take' };
  return first;
}
// Бот ходит по одному ходу с паузой (как живой игрок): следующий ход делается по запросу durak_bot_tick, когда пришло время m.botAt
const botDelay = () => 1500 + rnd(1700);
function botStep(m) {
  if (m.status !== 'active' || m.turn !== 'b') return null;
  let r; try { r = dMove(m, 'b', botNext(m)); } catch { try { r = dMove(m, 'b', { k: m.phase === 'defend' ? 'take' : 'pass' }); } catch { return null; } }
  if (!r && m.status === 'active' && m.turn === 'b') m.botAt = Date.now() + botDelay(); else m.botAt = 0;
  return r;
}
const ADMINS = (process.env.ADMIN_IDS || process.env.ADMIN_CHAT_ID || '').split(',').map(s => s.trim()).filter(Boolean);
const BGN = { chess: '♞ Шахматы', checkers: '♟️ Шашки', connect4: '🔴 Четыре в ряд', coblast: '🧩 Блок Бласт вдвоём', comines: '💣 Мины вдвоём' };
const botOpp = m => ({ id: 'bot', nick: (m.bn && m.bn.nick) || 'Бот', avatar: (m.bn && m.bn.avatar) || '🤖', bot: true });
const withGreet = (m) => { const g = botGreet(m.bn && m.bn.p); if (g) m.chat = [{ r: 'b', t: g.t, at: Date.now() + g.delay }]; return m; };
const oppInfo = (o, game) => (o ? { id: String(o.id), nick: o.nick || o.name, avatar: o.avatar || '😎', bot: !!o.bot, r: o.bot ? null : (o.elo && o.elo[game]) || ELO0 } : null);
const chatOf = (m, role, now = Date.now()) => { const all = m.chat || [], vis = all.filter(x => x.at <= now); return { list: vis.slice(-40).map(x => ({ me: x.r === role, t: x.t, at: x.at })), n: vis.length, ty: all.some(x => x.at > now && x.at - now < 3000) }; };
const bgView = (m, role) => {
  const E_ = BG[m.game], my = m.status === 'active' && m.turn === role, st = m.st || {}, ch = chatOf(m, role);
  return { chat: ch.list, cn: ch.n, ty: ch.ty, id: m.id, game: m.game, status: m.status, bet: m.bet, role, w: m.w, rev: m.rev, turn: m.turn, mv: m.mv, pay: m.pay, mult: m.mult, rx: m.rx || null, elo: m.eloD || null, mm: !!m.mm, coop: !!E_.coop, free: !!E_.free, opt: m.opt, oppId: role === 'a' ? m.b : m.a, st: E_.coop ? (m.st ? E_.pub(m.st, m.status === 'done') : null) : m.game === 'checkers' ? { bd: st.bd, last: st.last, q: st.q } : m.game === 'chess' ? (m.st ? E_.pub(st) : null) : { g: st.g, last: st.last }, legal: my && !E_.coop ? (m.game === 'checkers' ? E_.legal(st, role).map(x => ({ p: x.p, c: x.c })) : E_.legal(st, role)) : [] };
};

const bbFits = (bd, s, x, y) => BBS[s].every(([r, c]) => { const R = y + r, C = x + c; return R >= 0 && R < 8 && C >= 0 && C < 8 && !bd[R * 8 + C]; });
const bbAny = (bd, pcs) => pcs.some(s => s !== null && bd.some((_, i) => bbFits(bd, s, i % 8, (i / 8) | 0)));
const bbMult = (sc, e) => Math.min(25, Math.floor(sc / 150 * (1 - e / 100) * 100) / 100);
/* ---- имя бота для реферальной ссылки: из /api/setup, переменной BOT_USERNAME или прямо у Telegram ---- */
let BOTNAME = null;
async function botName() {
  const configured = (process.env.BOT_USERNAME || '').trim().replace(/^@/, '');
  if (/^[a-zA-Z0-9_]+$/.test(configured)) return configured;
  if (BOTNAME) return BOTNAME;
  try { const v = await get('bot:username'); if (v) return (BOTNAME = v); } catch {}
  try { const r = await Promise.race([tg('getMe', {}), sleep(2500).then(() => null)]); if (r && r.ok && r.result.username) { BOTNAME = r.result.username; await set('bot:username', BOTNAME); return BOTNAME; } } catch {}
  return null;
}
// Named Mini App opens directly with a Telegram-signed start_param; bot chat is the fallback.
const miniApp = () => /^[A-Za-z0-9_]{1,64}$/.test(process.env.MINI_APP_SHORT_NAME || '') ? process.env.MINI_APP_SHORT_NAME : '';
/* ---- вызовы со ставкой (v43): друг или онлайн, ставку можно снизить встречным предложением ---- */
const OF_BOARD = ['checkers', 'connect4', 'chess'], OF_COOP = ['coblast', 'comines'];
const OF_GAMES = [...OF_BOARD, ...OF_COOP, 'durak', ...Object.keys(PV_KIND)];
const OF_NAME = { ...PV_NAME, checkers: 'Шашки', connect4: 'Четыре в ряд', chess: 'Шахматы', coblast: 'Блок Бласт вдвоём', comines: 'Мины вдвоём', durak: 'Дурак' };
const OF_FRIEND_TTL = 10 * 60000, OF_ONLINE_TTL = 35000;
const cfgKey = g => (g === 'card' ? 'duel' : g);
const betRange = S => (S.maxBet >= 1e9 ? `Минимальная ставка ${S.minBet}` : `Ставка от ${S.minBet} до ${S.maxBet}`);
export default async function handler(req, res) {
  let lk = null, mlk = null; const pend = [], held = [];
  const relAll = async () => { const ks = [lk, mlk, ...held].filter(Boolean); lk = mlk = null; held.length = 0; await Promise.allSettled(ks.map(k => del(k))); };
  try {
    const b = req.body || {}, a = b.action;
    const u = verify(b.initData);
    if (!u) throw new E('Открой приложение через Telegram-бота', 401);
    if (b.action === 'durak_state') {
      const me0 = String(u.id), m = await get('durak:' + b.id);
      if (!m || (m.a !== me0 && m.b !== me0)) throw new E('Игра не найдена', 404);
      if (b.rev === m.rev && b.st === m.status) return res.json({ same: true });
      const role = m.a === me0 ? 'a' : 'b', out0 = { durak: m.hands ? dView(m, role) : { id: m.id, status: m.status, bet: m.bet, role, oppId: m[other(role)], w: m.w, rev: m.rev } };
      if (b.rev === undefined) { const oid = m[other(role)], o = oid === 'bot' ? { id: 'bot', nick: 'Бот', avatar: '🤖', xp: 2000 } : await get('user:' + oid); if (o) out0.opp = { id: String(o.id), nick: o.nick || o.name, avatar: o.avatar || '😎', level: lvl(o.xp) }; }
      return res.json(out0);
    }
    if (b.action === 'of_poll' && Number(b.since) > 0 && !b.q) {   // лёгкий опрос: 1 запрос к базе, если ничего не менялось
      const v = Number(await get('ofp:' + u.id)) || 0;
      if (v <= Number(b.since)) return res.json({ same: true, now: Date.now() });
    }
    // Normal flight polling is read-only. Only settle an expired flight under the player's lock.
    if (b.action === 'crash_poll') {
      const current = await get('user:'+u.id);
      if (!current) throw new E('Сначала открой главный экран',409);
      if (current.banned) throw new E('Аккаунт заблокирован',403);
      const flight=current.crash;
      if (!flight) return res.json({idle:true});
      const t=(Date.now()-flight.start)/1000, m=crashM(t);
      if (m<flight.cp) return res.json({m:Math.floor(m*100)/100,t,bet:flight.bet});
    }
    if (b.action === 'pv_state') {
      const me0 = String(u.id), m = await get('pv:' + b.id);
      if (!m || (m.a !== me0 && m.b !== me0)) throw new E('Дуэль не найдена', 404);
      const role = m.a === me0 ? 'a' : 'b', now = Date.now(), c = JSON.parse(JSON.stringify(m));
      const S0 = await getSettings(), changed = pvTick(c, { S: S0, WHEEL, WT, PL }, now);
      if (!changed && !(c.res && c.status === 'active')) {
        if (Number(b.rev) === m.rev) return res.json({ same: true, now });
        return res.json({ pv: pvView(m, role, now), names: m.names });
      }
      b.action = 'pv_sync';
    }
    const NOLOCK = ['top', 'social', 'resume', 'history', 'online'], need = !NOLOCK.includes(b.action);
    if (need) { for (let i = 0; i < 14 && !lk; i++) { if (await lock('lock:' + u.id, 6)) lk = 'lock:' + u.id; else await sleep(110); } if (!lk) throw new E('Сервер занят, попробуй ещё раз', 429); }
    const [S, raw] = await Promise.all([getSettings(), get('user:' + u.id)]);
    const dirty = {};
    if (raw) dirty[String(u.id)] = norm(raw);
    const load = async id => { id = String(id); if (dirty[id]) return dirty[id]; const x = await get('user:' + id); if (x) dirty[id] = norm(x); return x ? dirty[id] : null; };
    const xload = async id => {
      id = String(id); if (id === 'bot') return norm({ id: 'bot', name: 'Бот', nick: 'Бот', avatar: '🤖', balance: 0, wins: 0, games: 0, xp: 2000 }); if (dirty[id]) return dirty[id];
      for (let i = 0; i < 6; i++) {
        if (await lock('lock:' + id, 6)) { held.push('lock:' + id); const x = await get('user:' + id); if (x) dirty[id] = norm(x); return x ? dirty[id] : null; }
        await sleep(120);
      }
      throw new E('Игрок сейчас занят, попробуй ещё раз', 429);
    };
    let p = await load(u.id);
    if (!p && !need) throw new E('Сначала открой главный экран',409);
    if (!p) {
      p = norm({ id: u.id, name: u.first_name || u.username || 'Игрок', balance: S.startBalance, banned: false, created: Date.now(), bonusAt: 0, wins: 0, games: 0 });
      dirty[String(u.id)] = p; await sadd('users', String(u.id));
      const rf = await get('ref:' + u.id) || /^ref_(\d+)$/.exec(new URLSearchParams(b.initData).get('start_param') || '')?.[1];
      if (rf && String(rf) !== String(u.id)) {
        const R = await xload(rf);
        if (R && !R.banned) {
          p.balance += S.refBonus; R.balance += S.refBonus; R.refs += 1; p.friends.push(String(rf)); R.friends.push(String(u.id)); p.refBy = String(rf);
          R.refEarn = (R.refEarn || 0) + S.refBonus; R.refList = [...(R.refList || []), { id: String(u.id), n: u.first_name || u.username || 'Игрок', t: Date.now(), b: S.refBonus }].slice(-100);
          await savePair(p,R); delete dirty[String(rf)];
          if (R.notif?.on !== false) pend.push(tg('sendMessage', { chat_id: String(rf), text: `\uD83C\uDF89 ${u.first_name || u.username || 'Друг'} зашёл по твоей ссылке!\n+${S.refBonus} фишек тебе и ему. Он уже у тебя в друзьях — можно звать в игру.`, reply_markup: { inline_keyboard: [[{ text: '\uD83C\uDFB0 Открыть', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }).catch(() => {}));

        }
        await del('ref:' + u.id);
      }
    }
    if (p.banned) throw new E('Аккаунт заблокирован', 403);
    p.name = u.first_name || u.username || p.name || 'Игрок'; p.lastSeen = Date.now();
    const me = String(p.id);
    const tzo = Math.max(-840, Math.min(840, Math.round(Number(b.tz)) || 0)), today = () => new Date(Date.now() - tzo * 60000).toISOString().slice(0, 10);
    let save = need, healed = false;
    let out = {};

    const on = g => { if (!S.games[g]) throw new E('Игра отключена'); };
    const stake = v => {
      v = Number(v);
      if (!Number.isSafeInteger(v)) throw new E('Ставка должна быть целым числом фишек');
      if (!(v >= S.minBet && v <= S.maxBet)) throw new E(betRange(S));
      if (v > p.balance) throw new E('Недостаточно фишек');
      return v;
    };
    let lvlUp = 0;
    const track = (P, g, bet, win, label) => {
      const d = P === p ? today() : (P.q.d || today()); if (P.q.d !== d) P.q = newQ(d); qfix(P.q);
      P.q.games++; P.q.bet += bet; P.q.pg[g] = (P.q.pg[g] || 0) + 1; if (win > bet) { P.q.wins++; P.q.pw[g] = (P.q.pw[g] || 0) + 1; P.q.max = Math.max(P.q.max, win); }
      P.hist = [{ g: label || g, b: bet, w: win, t: Date.now() }, ...P.hist].slice(0, 20);
      const L = lvl(P.xp); if (L > P.lvl) { P.balance += 100 * L; P.lvl = L; if (P === p) lvlUp = L; }
    };
    const info = () => {
      const now = Date.now(), eff = effStreak(p, now), qd = p.q.d === today() ? qfix(p.q) : newQ(today()), tasks = dailyTasks(today(), S.games), left = p.bonusAt ? Math.max(0, p.bonusAt + BONUS_CD - now) : 0;
      return {
        bonus: { streak: eff, can: left === 0, left, breaks: eff && p.bonusAt ? Math.max(0, p.bonusAt + STREAK_WIN - now) : 0, mults: STREAK, base: S.dailyBonus, next: Math.round(S.dailyBonus * STREAK[eff % 7]), best: p.bestStreak },
        quests: [...tasks.map(q => ({ id: q.id, t: q.t, n: q.n, r: q.r, have: Math.min(q.v(qd), q.n), claimed: qd.done.includes(q.id) })), { id: 'chest', t: QCHEST.t, n: tasks.length, r: QCHEST.r, have: tasks.filter(x => qd.done.includes(x.id)).length, claimed: qd.done.includes('chest') }],
        ach: ACH.map(x => ({ id: x.id, t: x.t, d: x.d, n: x.n, r: x.r, have: Math.min(x.k(p), x.n), claimed: !!p.ach[x.id] })),
      };
    };
    /* ---- ТУРНИРЫ игроков (2-8 человек, олимпийская система) ---- */
    const tKey = id => 'tour:' + id;
    const terminalUsers = new Map();
    const tSave = async T => {
      const players = terminalUsers.get(T);
      if(players){await saveMany([[tKey(T.id),T], ...players.map(U=>['user:'+U.id,U])]); terminalUsers.delete(T); await expire(tKey(T.id),7*86400);return;}
      return (T.status === 'done' || T.status === 'cancel' ? setex(tKey(T.id), T, 7 * 86400) : set(tKey(T.id), T)); };
    const tLock = async id => { for (let i = 0; i < 10; i++) { if (await lock('tlock:' + id, 8)) { held.push('tlock:' + id); return; } await sleep(120); } throw new E('Турнир сейчас обновляется, попробуй ещё раз', 429); };
    const tNotify = async items => {
      const list = items.filter(x => x[0] && x[0] !== me); if (!list.length) return;
      const us = await mget(list.map(x => 'user:' + x[0]));
      await Promise.allSettled(list.map((x, i) => (us[i] && us[i].notif?.on !== false ? tg('sendMessage', { chat_id: x[0], text: x[1], reply_markup: { inline_keyboard: [[{ text: '🏆 Открыть турнир', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }) : null)));
    };
    const tNm = (T, id) => (T.names[id] && T.names[id].n) || 'Игрок';
    const tGame = async (T, mt) => {
      const id = crypto.randomBytes(4).toString('hex'), now = Date.now();
      if (T.game === 'durak') { const g = dNew(id, mt.a, mt.b, 0); g.tid = T.id; await set('durak:' + id, g); }
      else { const E_ = BG[T.game]; await set('bg:' + id, { id, game: T.game, a: mt.a, b: mt.b, bet: 0, status: 'active', turn: 'a', w: null, rev: 1, t: now, mv: now, st: E_.init(S.edge, 0), tid: T.id }); }
      mt.gid = id;
    };
    const tLaunch = async T => {
      const ri = T.rounds.length - 1, r = T.rounds[ri], lab = roundLabel(r.n, ri), msgs = [];
      for (const mt of r.matches) {
        if (mt.bye || mt.w || mt.gid) continue;
        await tGame(T, mt);
        msgs.push([mt.a, `🏆 «${T.name}», ${lab}: твой матч готов! Соперник: ${tNm(T, mt.b)}. Начни партию в течение 8 минут.`], [mt.b, `🏆 «${T.name}», ${lab}: твой матч готов! Соперник: ${tNm(T, mt.a)}. Начни партию в течение 8 минут.`]);
      }
      if (r.bye) msgs.push([r.bye, `🏆 «${T.name}», ${lab}: тебе повезло, проходишь дальше без игры!`]);
      T.mv = Date.now(); try { await tNotify(msgs); } catch {}
    };
    const tNextRound = async (T, ids) => { const r = mkRound(shuffle(ids, rnd), T.byes, rnd); if (r.bye) T.byes.push(r.bye); T.rounds.push(r); await tLaunch(T); };
    const tStart = async T => { T.status = 'active'; T.startedAt = Date.now(); T.size = T.players.length; T.byes = []; T.rounds = []; await tNextRound(T, T.players); };
    const tPay = async T => {
      if (T.paid || !T.winner) return;
      try {
        const W = await xload(T.winner); if (!W) return; const { prize } = prizeOf(T.fee, T.players.length, S.duelFee);
        W.balance += prize; W.tw = (W.tw || 0) + 1; T.prize = prize; T.paid = true; terminalUsers.set(T,[W]);
        try { await tNotify([[T.winner, `🏆 Ты выиграл турнир «${T.name}»!` + (prize ? ` Приз: ${prize} 🪙` : '')]]); } catch {}
      } catch {}
    };
    const tFinish = async (T, wid) => { T.status = 'done'; T.winner = wid; T.fin = Date.now(); await tPay(T); };
    const tCancel = async (T, why) => {
      if (T.fee > 0) { const us=[]; for (const id of T.players) {const U=await xload(id);if (!U) throw new E('Участник не найден'); us.push(U);} for(const U of us) U.balance+=T.fee; terminalUsers.set(T,us); }
      T.status = 'cancel'; T.why = why; T.fin = Date.now(); T.mv = Date.now();
    };
    // Итог одного матча. w: 'a' | 'b' | иное (ничья): переигровка со сменой цветов, после трёх ничьих решает жребий
    const tResolve = async (T, mt, w) => {
      if (mt.w) return;
      if (w !== 'a' && w !== 'b') {
        mt.rep = (mt.rep || 0) + 1;
        if (mt.rep < 3) { [mt.a, mt.b] = [mt.b, mt.a]; mt.gid = null; await tGame(T, mt); T.mv = Date.now(); try { await tNotify([[mt.a, `🤝 «${T.name}»: ничья, назначена переигровка`], [mt.b, `🤝 «${T.name}»: ничья, назначена переигровка`]]); } catch {} return; }
        w = rnd(2) ? 'a' : 'b'; mt.coin = 1;
      }
      mt.w = w; T.mv = Date.now();
      const r = T.rounds[T.rounds.length - 1]; if (!roundDone(r)) return;
      const wins = r.matches.map(winnerOf);
      if (wins.length === 1) await tFinish(T, wins[0]); else await tNextRound(T, wins);
    };
    // Вызывается, когда закончилась партия турнира
    const tAdvance = async m => {
      await tLock(m.tid); const T = await get(tKey(m.tid)); if (!T || T.status !== 'active') return;
      const r = T.rounds[T.rounds.length - 1], mt = r.matches.find(x => x.gid === m.id); if (!mt || mt.w) return;
      await tResolve(T, mt, m.w); await tSave(T);
    };
    // Самолечение: подтягивает результаты завершённых партий, засчитывает поражение тому, кто не ходит 8 минут, повторяет выплату приза
    const tMaint = async T => {
      const now = Date.now();
      if (T.status === 'open' && now - T.created > OPEN_TTL) { await tCancel(T, 'Не набралось игроков за 12 часов'); return; }
      if (T.status === 'active') {
        for (let guard = 0; guard < 12 && T.status === 'active'; guard++) {
          const r = T.rounds[T.rounds.length - 1]; let moved = false;
          for (const mt of r.matches) {
            if (mt.w || !mt.gid) continue;
            const key = (T.game === 'durak' ? 'durak:' : 'bg:') + mt.gid, g = await get(key); if (!g) continue;
            if (g.status === 'done') { await tResolve(T, mt, g.w); moved = true; break; }
            if (now - g.mv > IDLE_MS) {
              const lk2 = 'mlock:' + mt.gid; if (!(await lock(lk2, 6))) continue;
              try {
                const g2 = await get(key);
                if (g2 && g2.status === 'active' && Date.now() - g2.mv > IDLE_MS) { g2.status = 'done'; g2.w = g2.turn === 'a' ? 'b' : 'a'; g2.ff = 1; g2.rev++; g2.mv = Date.now(); await set(key, g2); await tResolve(T, mt, g2.w); moved = true; }
              } finally { await del(lk2); }
              if (moved) break;
            }
          }
          if (!moved) break;
        }
      }
      if (T.status === 'done' && !T.paid) await tPay(T);
    };
    const tTouch = async id => { await tLock(id); const T = await get(tKey(id)); if (!T) return null; const s0 = JSON.stringify(T); await tMaint(T); if (JSON.stringify(T) !== s0) await tSave(T); return T; };
    const tLite = T => ({ id: T.id, name: T.name, game: T.game, gn: TGAMES[T.game], size: T.size, n: T.players.length, fee: T.fee, status: T.status, vis: T.vis, owner: T.owner, on: tNm(T, T.owner), mine: T.players.includes(me), winner: T.winner ? tNm(T, T.winner) : '', win: T.winner === me, rl: T.status === 'active' && T.rounds.length ? roundLabel(T.rounds[T.rounds.length - 1].n, T.rounds.length - 1) : '', prize: prizeOf(T.fee, T.players.length, S.duelFee).prize });
    const tView = T => {
      const cur = T.rounds && T.rounds[T.rounds.length - 1], nm = id => (id ? { id, n: tNm(T, id), av: (T.names[id] && T.names[id].av) || '👤' } : null);
      let my = null;
      if (T.status === 'active' && cur) { const mt = cur.matches.find(x => !x.w && !x.bye && x.gid && (x.a === me || x.b === me)); if (mt) my = { gid: mt.gid, opp: nm(mt.a === me ? mt.b : mt.a), r: roundLabel(cur.n, T.rounds.length - 1), rep: mt.rep || 0 }; }
      const pr = prizeOf(T.fee, T.players.length, S.duelFee);
      return { id: T.id, name: T.name, game: T.game, gn: TGAMES[T.game], size: T.size, fee: T.fee, vis: T.vis, owner: T.owner, status: T.status, why: T.why || '', n: T.players.length, pool: pr.pool, prize: T.paid ? T.prize : pr.prize, paid: !!T.paid, winner: nm(T.winner), idleMin: Math.round(IDLE_MS / 60000), joined: T.players.includes(me), players: T.players.map(nm),
        rounds: (T.rounds || []).map((r, i) => ({ lab: roundLabel(r.n, i), ms: r.matches.map(x => ({ a: nm(x.a), b: nm(x.b), w: x.w, bye: !!x.bye, live: !x.w && !!x.gid, coin: !!x.coin })) })), my };
    };
    const tBusy = async () => (await mget(p.tq.map(tKey))).filter(T => T && (T.status === 'open' || T.status === 'active') && T.players.includes(me));
    const hv = h => { const c = h.card, f = pr => (pr > 0 ? Math.floor(h.mult * (1 - S.edge / 100) / pr * 100) / 100 : null); return { card: c, mult: h.mult, steps: h.steps, bet: h.bet, mh: f((13 - c) / 13), ml: f((c - 1) / 13) }; };
    const settle = async (g, bet, win) => {
      p.games++; p.xp += Math.min(bet, 500); track(p, g, bet, win);
      if (win > bet) { p.wins++; if (win > p.biggest) p.biggest = win; }
      if (win >= 500 && win >= bet * 5) pend.push(lpushtrim('feed', { n: p.nick || p.name, a: p.avatar, g, w: win, x: +(win / bet).toFixed(1), t: Date.now() }, 30).catch(() => {}));
      pend.push(Promise.all([incr(`g:${g}:bets`, bet), incr(`g:${g}:payouts`, win), incr(`g:${g}:n`, 1)]));
    };
    const bjFinish = async x => {
      const pv = val(x.player); while (pv <= 21 && val(x.dealer) < 17) x.dealer.push(draw());
      const dv = val(x.dealer), nat = x.player.length === 2 && pv === 21 && !x.doubled; let win = 0, rs = 'lose';
      if (pv > 21) rs = 'lose';
      else if (nat && !(dv === 21 && x.dealer.length === 2)) { win = Math.floor(x.bet * 2.5); rs = 'blackjack'; }
      else if (dv === 21 && x.dealer.length === 2 && !nat) rs = 'lose';
      else if (dv > 21 || pv > dv) { win = x.bet * 2; rs = 'win'; }
      else if (pv === dv) { win = x.bet; rs = 'push'; }
      p.balance += win; await settle('blackjack', x.bet, win); p.bj = null;
      return { bj: { player: x.player, dealer: x.dealer, pv, dv, done: true, win, res: rs } };
    };
    const duelOut = (m, role) => ({ id: m.id, type: m.type, name: DUEL_NAME[m.type] || 'Дуэль', bet: m.bet, role, w: m.w, res: m.res || null, paid: m.paid || 0, bot: !!m.bot });
    const finishDuel = async m => {
      const A = await xload(m.a), B = await xload(m.b);
      let sa, sb;
      if (m.type === 'rps') {
        m.res = { a: m.moves.a, b: m.moves.b };
        sa = beats[m.moves.a] === m.moves.b ? 1 : 0; sb = beats[m.moves.b] === m.moves.a ? 1 : 0;
      } else if (m.type === 'flip') {
        const c = rnd(2); m.res = { a: { v: c }, b: { v: 1 - c }, coin: c ? 'heads' : 'tails' }; sa = c; sb = 1 - c;
      } else if (LUCK.includes(m.type)) {
        const ra = luckRoll(m.type, S), rb = luckRoll(m.type, S); m.res = { a: ra, b: rb }; sa = ra.v; sb = rb.v;
      } else {
        const n = m.type === 'dice' ? 2 : 1;
        const roll = () => Array.from({ length: n }, () => (m.type === 'dice' ? rnd(6) + 1 : rnd(13) + 2));
        m.res = { a: roll(), b: roll() };
        sa = m.res.a.reduce((x, y) => x + y, 0); sb = m.res.b.reduce((x, y) => x + y, 0);
      }
      const pot = m.bet * 2, fee = Math.floor(pot * S.duelFee / 100);
      m.w = sa > sb ? 'a' : sb > sa ? 'b' : null; m.status = 'done';
      let paid = pot;
      if (!m.w) { A.balance += m.bet; B.balance += m.bet; }
      else { const W = m.w === 'a' ? A : B; paid = pot - fee; W.balance += paid; W.wins++; W.biggest = Math.max(W.biggest, paid); }
      A.games++; B.games++; A.xp += Math.min(m.bet, 500); B.xp += Math.min(m.bet, 500);
      m.paid = m.w ? paid : m.bet; track(A, 'duel', m.bet, m.w === 'a' ? paid : !m.w ? m.bet : 0, 'd_' + m.type); track(B, 'duel', m.bet, m.w === 'b' ? paid : !m.w ? m.bet : 0, 'd_' + m.type);
      if (m.w) { const W2 = m.w === 'a' ? A : B; W2.duelWins = (W2.duelWins || 0) + 1; }
      await Promise.all([m.bot ? null : set('match:' + m.id, m), incr('g:duel:bets', pot), incr('g:duel:payouts', paid), incr('g:duel:n', 1)]);
    };

    // ---- подбор соперника: живые игроки в первую очередь ----
    /* ---- подбор соперника для дуэлей на удачу: очередь по игре и ставке ---- */
    const dmLock = async key => { for (let i = 0; i < 8 && !mlk; i++) { if (await lock('dmlock:' + key, 6)) mlk = 'dmlock:' + key; else await sleep(120); } if (!mlk) throw new E('Подожди секунду…', 429); };
    const dmFind = async key => {
      for (const id of await smembers(key)) {
        if (id === me) continue; const q = await get('dm:' + id);
        if (!q || q.k !== key) { await srem(key, id); continue; }
        if (Date.now() - q.t > 4 * MMW || !(await get('dmh:' + id))) continue;   // ушёл из приложения
        return { id, q };
      }
      return null;
    };
    const dmPair = async (best, type, bt, key, move) => {   // ставка «me» уже списана; ждавший = a, пришедший = b
      await srem(key, best.id); await del('dm:' + best.id); await del('dmh:' + best.id);
      const m = { id: crypto.randomBytes(4).toString('hex'), type, bet: bt, a: best.id, b: me, status: 'active', moves: type === 'rps' ? { a: best.q.move, b: move } : {}, t: Date.now() };
      await finishDuel(m); await setex('dmr:' + best.id, duelOut(m, 'a'), 3600);
      return duelOut(m, 'b');
    };
    const mmFind = async (key, gm) => {   // вызывается под замком очереди; ищет живого игрока с ближайшим рейтингом
      const mine = (p.elo && p.elo[gm]) || ELO0; let best = null, bd = 1e9;
      for (const id of await smembers(key)) {
        if (id === me) continue; const q = await get('mm:' + id);
        if (!q || q.k !== key) { await srem(key, id); continue; }
        if (Date.now() - q.t > 4 * MMW || !(await get('mmh:' + id))) continue;   // ушёл из приложения: пропускаем
        const u = await get('user:' + id), d = Math.abs(((u && u.elo && u.elo[gm]) || ELO0) - mine); if (d < bd) { bd = d; best = id; }
      }
      return best;
    };
    const mmPair = async (best, gm, bt, key) => {   // ставка «me» уже списана
      await srem(key, best); await del('mm:' + best); await srem(key, me); await del('mm:' + me); await del('mmh:' + best); await del('mmh:' + me);
      const first = Math.random() < .5, m = { id: crypto.randomBytes(4).toString('hex'), game: gm, a: first ? best : me, b: first ? me : best, bet: bt, status: 'active', turn: 'a', w: null, rev: 1, t: Date.now(), mv: Date.now(), st: BG[gm].init(S.edge), mm: true };
      await set('bg:' + m.id, m); p.bgq = [...p.bgq, m.id].slice(-20);
      const o = await xload(best); o.bgq = [...(o.bgq || []), m.id].slice(-20);
      await set('mmr:' + best, { id: m.id, game: gm, o: { nick: p.nick || p.name, avatar: p.avatar, r: (p.elo && p.elo[gm]) || ELO0 } });
      return { matched: m.id, game: gm, opp: { nick: o.nick || o.name, avatar: o.avatar, r: (o.elo && o.elo[gm]) || ELO0 } };
    };
    if (a === 'me') {
      if (p.crash && crashM((Date.now() - p.crash.start) / 1000) >= p.crash.cp) { await settle('crash', p.crash.bet, 0); p.crash = null; }
      out = { cfg: { symbols: S.symbols, minBet: S.minBet, maxBet: S.maxBet, games: S.games, edge: S.edge, duelFee: S.duelFee, dailyBonus: S.dailyBonus, avatars: AV, wheel: WHEEL, wheel2: WHEEL2, wheelCost: S.wheelCost, faq: S.faq, refBonus: S.refBonus, streak: STREAK, miniApp: miniApp(), bot: await botName() } };
    } else if (a === 'bonus') {
      const now = Date.now();
      if (p.bonusAt && now - p.bonusAt < BONUS_CD) throw new E('Бонус ещё не готов');
      if (!(await once('claim:bonus:' + me + ':' + (p.bonusAt || 0), 259200))) throw new E('Бонус уже получен');
      const eff = effStreak(p, now); p.streak = eff + 1; p.bestStreak = Math.max(p.bestStreak, p.streak); p.bonusAt = now;
      const r = Math.round(S.dailyBonus * STREAK[(p.streak - 1) % 7]); p.balance += r;
      out = { msg: `+${r} фишек! Серия: ${p.streak} дн.`, reward: r, info: info() };
    } else if (a === 'bonus_info') {
      // лечим рассинхрон: награда за достижение уже выдана (есть метка claim:a), а в профиле флага нет — раньше кнопка «+100» висела вечно
      const need2 = ACH.filter(x => !p.ach[x.id] && x.k(p) >= x.n);
      if (need2.length) { const fl = await mget(need2.map(x => 'claim:a:' + me + ':' + x.id)); need2.forEach((x, i) => { if (fl[i]) { p.ach[x.id] = 1; healed = true; } }); }
      out = info();
    } else if (a === 'quest_claim') {
      if (p.q.d !== today()) p.q = newQ(today()); qfix(p.q);
      const tasks = dailyTasks(today(), S.games), id = String(b.id), q = id === 'chest' ? QCHEST : tasks.find(x => x.id === id); if (!q) throw new E('Задание не найдено');
      if (p.q.done.includes(q.id)) throw new E('Награда уже получена');
      if (id === 'chest') { if (!tasks.every(x => p.q.done.includes(x.id))) throw new E('Сначала забери награды за все задания'); } else if (q.v(p.q) < q.n) throw new E('Задание ещё не выполнено');
      if (!(await once('claim:q:' + me + ':' + today() + ':' + q.id, 172800))) { p.q.done.push(q.id); healed = true; out = { msg: 'Награда уже получена ✓', reward: 0, already: true, info: info() }; }
      else { p.q.done.push(q.id); p.balance += q.r; out = { msg: `+${q.r} фишек!`, reward: q.r, info: info() }; }
    } else if (a === 'ach_claim') {
      const x = ACH.find(y => y.id === b.id); if (!x) throw new E('Достижение не найдено');
      const already = () => { p.ach[x.id] = 1; healed = true; out = { msg: 'Награда уже получена ✓', reward: 0, already: true, info: info() }; };
      if (p.ach[x.id]) already();
      else {
        if (x.k(p) < x.n) throw new E('Достижение ещё не получено');
        const marker = 'claim:a:' + me + ':' + x.id;
        if (await get(marker)) already();
        else { p.ach[x.id] = 1; p.balance += x.r; await saveAchievement(p, marker); out = { msg: `+${x.r} фишек!`, reward: x.r, info: info() }; }
      }
    } else if (a === 'online') {
      const now = Date.now(); await zadd('online', now, me); await zclean('online', now - 70000);
      const [n, feed] = await Promise.all([zcard('online'), lrange('feed', 12)]);
      out = { online: n, feed };
    } else if (a === 'history') {
      out = { hist: p.hist };
    } else if (a === 'hilo_start') {
      on('hilo'); if (p.hilo) throw new E('Сначала закончи текущий раунд Хай-Лоу', 409);
      const bt = stake(b.bet); p.balance -= bt; p.hilo = { bet: bt, card: rnd(13) + 1, mult: 1, steps: 0 }; out = { hilo: hv(p.hilo) };
    } else if (a === 'hilo_guess') {
      const h = p.hilo; if (!h) throw new E('Раунд не начат');
      const hi = b.dir !== 'lo', c = h.card, pr = hi ? (13 - c) / 13 : (c - 1) / 13;
      if (pr <= 0) throw new E('Так ставить нельзя');
      const nx = rnd(13) + 1, ok = hi ? nx > c : nx < c;
      if (!ok) { await settle('hilo', h.bet, 0); p.hilo = null; out = { hilo: { lost: true, card: nx, prev: c } }; }
      else { h.mult = Math.floor(h.mult * (1 - S.edge / 100) / pr * 100) / 100; h.card = nx; h.steps++; out = { hilo: hv(h), prev: c }; }
    } else if (a === 'hilo_cash') {
      const h = p.hilo; if (!h || !h.steps) throw new E('Сделай хотя бы один ход');
      const win = Math.floor(h.bet * h.mult); p.balance += win; await settle('hilo', h.bet, win); p.hilo = null; out = { cashed: true, win, mult: h.mult };
    } else if (a === 'promo') {
      const code = String(b.code || '').trim().toUpperCase().slice(0, 30);
      const key = 'promo:'+code, marker = 'claim:promo:'+code+':'+me;
      if(await get(marker)) throw new E('Ты уже использовал этот промокод');
      for(let attempt=0;;attempt++) {
        const {value:pr,raw}=await getWithRaw(key);
        if(!pr) throw new E('Промокод не найден');
        if(pr.usedBy.includes(me)) throw new E('Ты уже использовал этот промокод');
        if(pr.max && pr.usedBy.length>=pr.max) throw new E('Промокод закончился');
        const balance=p.balance+pr.amount;
        if(await setManyIf(key,raw,[[key,{...pr,usedBy:[...pr.usedBy,me]}],[marker,1],['user:'+me,{...p,balance}]])) {
          p.balance=balance;out={msg:`Промокод активирован: +${pr.amount} фишек!`};break;
        }
        if(attempt>=5) throw new E('Промокод сейчас занят, повтори попытку',429);
      }
    } else if (a === 'profile') {
      p.nick = String(b.nick || '').trim().slice(0, 20) || undefined;
      if (AV.includes(b.avatar)) p.avatar = b.avatar;
      p.bio = String(b.bio || '').slice(0, 60);
      out = { msg: 'Профиль сохранён' };
    } else if (a === 'top') {
      const by = ['balance', 'xp', 'biggest'].includes(b.by) ? b.by : 'balance';
      const ids = await smembers('users');
      const [all, manual] = await Promise.all([allProfiles(ids), get('lb:manual')]);
      const real = all.filter(Boolean).filter(x => S.lbOpen || (x.lb && x.lb.s === 'approved'))
        .map(x => ({ nick: x.nick || x.name, avatar: x.avatar || '😎', level: lvl(x.xp), value: by === 'xp' ? lvl(x.xp) : x[by] || 0, me: String(x.id) === me }));
      const man = (manual || []).map(m => ({ nick: m.nick, avatar: m.avatar || '🏆', level: m.level || 1, value: by === 'xp' ? m.level || 1 : by === 'biggest' ? m.biggest || 0 : m.balance || 0 }));
      const rows = real.concat(man).sort((x, y) => y.value - x.value), mi = rows.findIndex(r => r.me);
      out = { by, open: !!S.lbOpen, rank: mi >= 0 ? mi + 1 : 0, top: rows.slice(0, 20), total: rows.length };
    } else if (a === 'lb_apply') {
      if (S.lbOpen) throw new E('Рейтинг открыт для всех, заявка не нужна');
      const st = p.lb.s;
      if (st === 'pending') throw new E('Заявка уже на рассмотрении');
      if (st === 'approved') throw new E('Ты уже в рейтинге');
      if (st === 'rejected' && Date.now() - (p.lb.t || 0) < 864e5) throw new E('Повторно подать заявку можно через сутки после отказа');
      p.lb = { s: 'pending', t: Date.now() };
      if (process.env.ADMIN_CHAT_ID) { try { await tg('sendMessage', { chat_id: process.env.ADMIN_CHAT_ID, text: `🏆 Новая заявка в рейтинг: ${p.nick || p.name} (ID ${p.id}), уровень ${lvl(p.xp)}, фишек ${p.balance}` }); } catch {} }
      out = { msg: 'Заявка отправлена администратору' };
    } else if (a === 'lb_leave') {
      p.lb = { s: 'none', t: Date.now() }; out = { msg: 'Ты вышел из рейтинга' };
    } else if (a === 'slots') {
      on('slots'); const bt = stake(b.bet); p.balance -= bt;
      const r = [pickSym(S.symbols), pickSym(S.symbols), pickSym(S.symbols)];
      let win = 0, kind = 'none', hit = [];
      if (r[0].s === r[1].s && r[1].s === r[2].s) { win = Math.round(bt * r[0].m); kind = 'triple'; hit = [0, 1, 2]; }
      else for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) if (r[i].s === r[j].s) { win = Math.floor(bt * (r[i].p || 0)); if (win > 0) { kind = 'pair'; hit = [i, j]; } break; }
      p.balance += win; await settle('slots', bt, win); out = { reels: r.map(x => x.s), win, kind, hit };
    } else if (a === 'sector') {
      on('sector'); const bt = stake(b.bet), k = Math.max(1, Math.min(5, Math.floor(Number(b.bullets)) || 1)), cyl = Array.from({ length: 6 }, (_, i) => i);
      for (let i = 5; i > 0; i--) { const j = rnd(i + 1); [cyl[i], cyl[j]] = [cyl[j], cyl[i]]; }
      const loaded = cyl.slice(0, k).sort((x, y) => x - y), chamber = rnd(6), fired = loaded.includes(chamber), mult = Math.floor(6 / (6 - k) * (1 - S.edge / 100) * 100) / 100, win = fired ? 0 : Math.floor(bt * mult);
      p.balance += win - bt; await settle('sector', bt, win); out = { slot: fired ? 0 : 1 + (chamber % 5), fired, chamber, loaded, bullets: k, win, mult };
    } else if (a === 'flip') {
      on('flip'); const bt = stake(b.bet); p.balance -= bt;
      if (!['heads','tails'].includes(b.side)) throw new E('Выбери сторону монеты');
      const won = rnd(10000) < S.flipChance * 100, win = won ? bt * 2 : 0;
      p.balance += win; await settle('flip', bt, win);
      out = { result: won ? b.side : b.side === 'heads' ? 'tails' : 'heads', win };
    } else if (a === 'plinko') {
      on('plinko'); const risk=b.risk??'mid'; if(!['low','mid','high'].includes(risk)) throw new E('Неизвестный риск');
      const bt=stake(b.bet);if(b.table!=='fair51')throw new E('Таблица Плинко обновилась. Обнови приложение — ставка не списана.',409);
      const table=plPayouts(risk,bt),path=Array.from({length:12},()=>rnd(2)),slot=path.reduce((a,b)=>a+b,0),win=table[slot];
      p.balance+=win-bt;await settle('plinko',bt,win);out={path,slot,win,mult:win/bt,bet:bt,risk};
    } else if (a === 'bb_state') {
      out = { bb: p.bb ? { bd: p.bb.bd, pcs: p.bb.pcs, sc: p.bb.sc, bet: p.bb.bet, mult: bbMult(p.bb.sc, S.edge) } : null };
    } else if (a === 'bb_start') {
      on('blockblast'); if (!p.bb) { const bt = stake(b.bet); p.balance -= bt; p.bb = { bet: bt, bd: Array(64).fill(0), pcs: bbTray(Array(64).fill(0)), sc: 0 }; }
      out = { bb: { bd: p.bb.bd, pcs: p.bb.pcs, sc: p.bb.sc, bet: p.bb.bet, mult: bbMult(p.bb.sc, S.edge) } };
    } else if (a === 'bb_move' || a === 'bb_cash') {
      on('blockblast'); const g = p.bb; if (!g) throw new E('Нет активной игры'); let over = a === 'bb_cash';
      if (!over) {
        const {i:k,x,y}=b,s=g.pcs[k];
        if (![k,x,y].every(Number.isInteger)||!(k >= 0 && k < 3) || s === null || s === undefined || !bbFits(g.bd, s, x, y)) throw new E('Сюда нельзя');
        BBS[s].forEach(([r, c]) => { g.bd[(y + r) * 8 + x + c] = 1 + (s % 6); }); g.sc += BBS[s].length; g.pcs[k] = null;
        const rows = [], cols = []; for (let n = 0; n < 8; n++) { if (g.bd.slice(n * 8, n * 8 + 8).every(Boolean)) rows.push(n); if ([0,1,2,3,4,5,6,7].every(r => g.bd[r * 8 + n])) cols.push(n); }
        const ln = rows.length + cols.length; rows.forEach(r => { for (let c = 0; c < 8; c++) g.bd[r * 8 + c] = 0; }); cols.forEach(c => { for (let r = 0; r < 8; r++) g.bd[r * 8 + c] = 0; }); g.sc += 10 * ln * ln;
        if (g.pcs.every(v => v === null)) g.pcs = bbTray(g.bd);
        over = !bbAny(g.bd, g.pcs) || bbMult(g.sc, S.edge) >= 25;
      }
      const mult = bbMult(g.sc, S.edge);
      if (over) { const win = Math.floor(g.bet * mult); p.balance += win; await settle('blockblast', g.bet, win); p.bb = null; out = { over: true, win, mult, bb: { bd: g.bd, pcs: g.pcs, sc: g.sc } }; }
      else out = { bb: { bd: g.bd, pcs: g.pcs, sc: g.sc, bet: g.bet, mult } };
    } else if (a === 'dice') {
      on('dice'); const bt = stake(b.bet);
      const mode=b.mode, t=Number(b.target);
      if(!['under','over','exact'].includes(mode)||!Number.isInteger(t)||t<2||t>12) throw new E('Выбери условие и сумму от 2 до 12');
      const {ways:cnt,mult,ok}=diceQuote(mode,t,S.edge);if(!ok)throw new E('Так ставить нельзя, выбери другое число');
      p.balance -= bt; const d1 = rnd(6) + 1, d2 = rnd(6) + 1, sum = d1 + d2;
      const won = mode === 'under' ? sum < t : mode === 'over' ? sum > t : sum === t, win = won ? paid(bt,mult) : 0;
      p.balance += win; await settle('dice', bt, win); out = { d1, d2, sum, win, mult: +mult.toFixed(2), chance: +(cnt / 36 * 100).toFixed(1) };
    } else if (a === 'roulette') {
      on('roulette'); const bt = stake(b.bet); const k = b.kind, num = Math.floor(Number(b.num));
      if (!['red', 'black', 'even', 'odd', 'low', 'high', 'num'].includes(k) || (k === 'num' && !(num >= 0 && num <= 36))) throw new E('Неверная ставка');
      p.balance -= bt; const n = rnd(37);
      const ok = { red: RED.has(n), black: n > 0 && !RED.has(n), even: n > 0 && n % 2 === 0, odd: n % 2 === 1, low: n >= 1 && n <= 18, high: n >= 19, num: n === num }[k];
      const win = ok ? bt * (k === 'num' ? 36 : 2) : 0;
      p.balance += win; await settle('roulette', bt, win); out = { n, color: n === 0 ? 'green' : RED.has(n) ? 'red' : 'black', win };
    } else if (a === 'crash_start') {
      on('crash');
      if (p.crash && crashM((Date.now()-p.crash.start)/1000)<p.crash.cp) throw new E('Ракета уже в полёте',409);
      const bt = stake(b.bet);
      if (p.crash) { await settle('crash', p.crash.bet, 0); p.crash = null; } p.balance -= bt;
      const uu = rnd(1000000) / 1000000;
      const cp = Math.max(1, Math.min(500, Math.floor(((1 - S.edge / 100) / (1 - uu)) * 100) / 100));
      p.crash = { bet: bt, cp, start: Date.now() }; out = { started: true };
    } else if (a === 'crash_poll') {
      const c = p.crash;
      if (!c) out = { idle: true };
      else {
        const t = (Date.now() - c.start) / 1000, m = crashM(t);
        if (m >= c.cp) { p.crash=null; await settle('crash',c.bet,0); out={crashed:true,cp:c.cp}; }
        else out = { m: Math.floor(m * 100) / 100, t, bet:c.bet };
      }
    } else if (a === 'crash_cash') {
      const c = p.crash; if (!c) throw new E('Раунд уже закончен');
      const m = crashM((Date.now() - c.start) / 1000); p.crash = null;
      if (m >= c.cp) { await settle('crash', c.bet, 0); out = { crashed: true, cp: c.cp, win: 0 }; }
      else { const mm = Math.floor(m * 100) / 100, win = Math.floor(c.bet * mm); p.balance += win; await settle('crash', c.bet, win); out = { cashed: true, m: mm, win, bet:c.bet }; }
    } else if (a === 'mines_start') {
      on('mines'); if (p.mines) throw new E('Сначала закончи текущее поле', 409);
      const bt = stake(b.bet), cnt = Math.min(24, Math.max(1, Math.floor(Number(b.count)) || 3));
      p.balance -= bt; const ms = new Set(); while (ms.size < cnt) ms.add(rnd(25));
      p.mines = { bet: bt, cnt, mines: [...ms], open: [] }; out = { started: true };
    } else if (a === 'mines_open') {
      const x = p.mines, i = b.i; if (!x) throw new E('Раунд не начат');
      if (!Number.isInteger(i)||!(i >= 0 && i < 25) || x.open.includes(i)) throw new E('Нельзя открыть');
      if (x.mines.includes(i)) { await settle('mines', x.bet, 0); p.mines = null; out = { boom: true, mines: x.mines }; }
      else {
        x.open.push(i); const mult = minesMult(x.cnt, x.open.length, S.edge);
        if (x.open.length === 25 - x.cnt) { const win = Math.floor(x.bet * mult); p.balance += win; await settle('mines', x.bet, win); p.mines = null; out = { cashed: true, win, mult, mines: x.mines }; }
        else out = { safe: true, mult };
      }
    } else if (a === 'mines_cash') {
      const x = p.mines; if (!x || !x.open.length) throw new E('Сначала открой клетку');
      const mult = minesMult(x.cnt, x.open.length, S.edge), win = Math.floor(x.bet * mult);
      p.balance += win; await settle('mines', x.bet, win); p.mines = null; out = { cashed: true, win, mult, mines: x.mines };
    } else if (a === 'bj_start') {
      on('blackjack'); if (p.bj) throw new E('Сначала закончи текущую раздачу', 409);
      const bt = stake(b.bet); p.balance -= bt;
      const x = { bet: bt, player: [draw(), draw()], dealer: [draw(), draw()] };
      if (val(x.player) === 21 || val(x.dealer) === 21) out = await bjFinish(x); else { p.bj = x; out = { bj: bjView(x) }; }
    } else if (a === 'bj_hit' || a === 'bj_stand' || a === 'bj_double') {
      const x = p.bj; if (!x) throw new E('Раунд не начат');
      if (a === 'bj_double') {
        if (x.player.length !== 2) throw new E('Удвоить можно только первым ходом');
        if (x.bet > p.balance) throw new E('Недостаточно фишек');
        p.balance -= x.bet; x.bet *= 2; x.doubled = true; x.player.push(draw()); out = await bjFinish(x);
      } else if (a === 'bj_hit') { x.player.push(draw()); out = val(x.player) >= 21 ? await bjFinish(x) : { bj: bjView(x) }; }
      else out = await bjFinish(x);
    } else if (a === 'wheel_paid') {
      on('wheel'); if (p.balance < S.wheelCost) throw new E('Недостаточно фишек');
      p.balance -= S.wheelCost; let r = rnd(WT2.reduce((x, y) => x + y, 0)), idx = 0; while (r >= WT2[idx]) { r -= WT2[idx]; idx++; }
      const win = WHEEL2[idx]; p.balance += win; await settle('wheel', S.wheelCost, win); out = { idx, prize: win };
    } else if (a === 'upgrade') {
      on('upgrader'); const bt = stake(b.bet), mult = Math.round(Number(b.mult) * 100) / 100;
      if (!(mult >= 1.2 && mult <= 100)) throw new E('Множитель от x1.2 до x100');
      const chance = Math.min(95, (100 - S.edge) / mult); if (chance < 0.5) throw new E('Слишком маленький шанс, выбери множитель поменьше');
      p.balance -= bt; const roll = rnd(1000000) / 10000, won = roll < chance, win = won ? paid(bt,mult) : 0;
      p.balance += win; await settle('upgrader', bt, win); out = { roll: +roll.toFixed(2), chance: +chance.toFixed(2), mult, won, win };
    } else if (a === 'chicken_start') {
      on('chicken'); if (p.chicken) throw new E('Сначала закончи текущий забег', 409);
      const bt = stake(b.bet), diff = ['easy', 'mid', 'hard', 'insane'].includes(b.diff) ? b.diff : 'easy';
      p.balance -= bt; p.chicken = { bet: bt, diff, step: 0, mult: 1 };
      out = { chicken: { bet: bt, diff, step: 0, mult: 1, steps: chkSteps(diff, S.edge) } };
    } else if (a === 'chicken_step') {
      on('chicken'); const c = p.chicken; if (!c) throw new E('Раунд не начат');
      const ok = rnd(10000) < Math.round((CHK_P[c.diff] || 0.75) * 10000);
      if (!ok) {
        const lane = c.step + 1, car = rnd(5);
        await settle('chicken', c.bet, 0); p.chicken = null;
        out = { boom: true, step: lane, car };
      } else {
        c.step++; c.mult = chkMult(c.diff, c.step, S.edge);
        if (c.step >= CHK_LANES) {
          const win = Math.floor(c.bet * c.mult); p.balance += win; await settle('chicken', c.bet, win); p.chicken = null;
          out = { cashed: true, finish: true, step: c.step, mult: c.mult, win };
        } else {
          out = { safe: true, step: c.step, mult: c.mult, nextMult: chkMult(c.diff, c.step + 1, S.edge), win: Math.floor(c.bet * c.mult) };
        }
      }
    } else if (a === 'chicken_cash') {
      const c = p.chicken; if (!c || !c.step) throw new E('Сделай хотя бы один шаг');
      const mult = c.mult, step = c.step, win = Math.floor(c.bet * mult);
      p.balance += win; await settle('chicken', c.bet, win); p.chicken = null;
      out = { cashed: true, step, mult, win };
    } else if (a === 'rps') {
      on('rps'); const bt = stake(b.bet); if (!['r', 'p', 's'].includes(b.move)) throw new E('Выбери ход');
      p.balance -= bt; const bot = ['r', 'p', 's'][rnd(3)];
      const rs = b.move === bot ? 'draw' : beats[b.move] === bot ? 'win' : 'lose';
      const win = rs === 'win' ? Math.floor(bt * 2 * (1 - S.edge / 100)) : rs === 'draw' ? bt : 0;
      p.balance += win; await settle('rps', bt, win); out = { bot, res: rs, win };
    } else if (a === 'wheel') {
      on('wheel'); const w = pub(p).wheelIn; if (w > 0) throw new E(`Колесо будет доступно через ${Math.ceil(w / 3600000)} ч.`);
      if (!(await once('cd:wheel:' + me, 86400))) throw new E('Колесо уже крутили сегодня');
      let r = rnd(WT.reduce((x, y) => x + y, 0)), idx = 0; while (r >= WT[idx]) { r -= WT[idx]; idx++; }
      p.balance += WHEEL[idx]; p.wheelAt = Date.now(); out = { idx, prize: WHEEL[idx] };
    } else if (a === 'resume') {
      out = { hilo: p.hilo ? hv(p.hilo) : null, bj: p.bj ? bjView(p.bj) : null, mines: p.mines ? { bet: p.mines.bet, cnt: p.mines.cnt, open: p.mines.open, mult: p.mines.open.length ? minesMult(p.mines.cnt, p.mines.open.length, S.edge) : 1 } : null, chicken: p.chicken ? { bet: p.chicken.bet, diff: p.chicken.diff, step: p.chicken.step, mult: p.chicken.mult, steps: chkSteps(p.chicken.diff, S.edge) } : null };
    } else if (a === 'social') {
      const ms = (await mget(p.mq.slice(-12).map(i => 'match:' + i))).filter(Boolean);
      const dms = (await mget(p.dq.slice(-8).map(i => 'durak:' + i))).filter(Boolean).reverse();
      const ids = new Set([...p.friends, ...p.reqIn, ...ms.flatMap(m => [m.a, m.b]), ...dms.flatMap(m => [m.a, m.b])]); ids.delete(me);
      const now = Date.now();
      const us = (await mget([...ids].map(i => 'user:' + i))).filter(Boolean);
      out = { durak: dms.map(m => ({ id: m.id, a: m.a, b: m.b, bet: m.bet, status: m.status, w: m.w, t: m.t })), people: us.map(x => lite(x, now)), friends: p.friends, requests: p.reqIn,
        matches: ms.reverse().map(m => ({ ...m, moves: { a: !!m.moves?.a, b: !!m.moves?.b } })) };
    } else if (a === 'friend_add') {
      const id = String(b.id || '').trim();
      if (id === me) throw new E('Это твой собственный ID');
      const t = /^\d+$/.test(id) && await xload(id);
      if (!t) throw new E('Игрок не найден. Он должен хотя бы раз открыть приложение');
      if (p.friends.includes(id)) throw new E('Уже в друзьях');
      if (p.reqIn.includes(id)) { p.reqIn = p.reqIn.filter(x => x !== id); p.friends.push(id); t.friends.push(me); out = { msg: 'Вы теперь друзья!' }; }
      else { if (!t.reqIn.includes(me)) t.reqIn.push(me); out = { msg: 'Заявка отправлена' }; }
    } else if (a === 'friend_accept' || a === 'friend_decline') {
      const id = String(b.id);
      if (!p.reqIn.includes(id)) throw new E('Заявка не найдена');
      p.reqIn = p.reqIn.filter(x => x !== id);
      if (a === 'friend_accept') { const t = await xload(id); p.friends.push(id); if (t && !t.friends.includes(me)) t.friends.push(me); }
    } else if (a === 'friend_remove') {
      const id = String(b.id); p.friends = p.friends.filter(x => x !== id);
      const t = await xload(id); if (t) t.friends = t.friends.filter(x => x !== me);
    } else if (a === 'durak_bot') {
      on('durak'); const bt = stake(b.bet); p.balance -= bt;
      const m = dNew(crypto.randomBytes(4).toString('hex'), me, 'bot', bt, b.opt); if (m.turn === 'b') m.botAt = Date.now() + 2000 + rnd(1200);
      p.dq = [...p.dq, m.id].slice(-20); await set('durak:' + m.id, m); out = { durakId: m.id };
    } else if (a === 'duel_create' && b.type === 'durak') {
      on('durak'); const id = String(b.friend);
      if (!p.friends.includes(id)) throw new E('Играть можно только с друзьями');
      const bt = stake(b.bet), t = await xload(id); if (!t) throw new E('Игрок не найден');
      p.balance -= bt;
      const m = { id: crypto.randomBytes(4).toString('hex'), a: me, b: id, bet: bt, opt:Number(b.opt)===1?1:0, status: 'pending', w: null, rev: 1, t: Date.now(), mv: Date.now() };
      await set('durak:' + m.id, m); p.dq = [...p.dq, m.id].slice(-20); t.dq = [...t.dq, m.id].slice(-20);
      try { await tg('sendMessage', { chat_id: id, text: `🃏 ${p.nick || p.name} зовёт тебя сыграть в Дурака! Ставка: ${bt} 🪙`, reply_markup: { inline_keyboard: [[{ text: '🃏 Открыть', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }); } catch {}
      out = { msg: 'Вызов в Дурака отправлен', durakId: m.id };
    } else if (a === 'durak_accept' || a === 'durak_decline' || a === 'durak_move' || a === 'durak_resign' || a === 'durak_claim' || a === 'durak_bot_tick') {
      for (let i = 0; i < 25 && !mlk; i++) { if (await lock('mlock:' + b.id, 6)) mlk = 'mlock:' + b.id; else await sleep(100); }
      if (!mlk) throw new E('Подожди секунду…', 429);
      const m = await get('durak:' + b.id); if (!m || (m.a !== me && m.b !== me)) throw new E('Игра не найдена');
      const role = m.a === me ? 'a' : 'b', prevRev = m.rev, prevSt = m.status;
      const finish = async w => {
        const A = await xload(m.a), B = await xload(m.b), pot = m.bet * 2, fee = Math.floor(pot * S.duelFee / 100); m.status = 'done'; m.w = w; m.rev++;
        let paid = pot;
        if (w === 'draw') { A.balance += m.bet; B.balance += m.bet; } else if (w === 'x') { A.balance += m.bet; } else { const W = w === 'a' ? A : B; paid = pot - fee; W.balance += paid; W.wins++; W.duelWins = (W.duelWins || 0) + 1; W.biggest = Math.max(W.biggest, paid); }
        if (w !== 'x') {
          A.games++; B.games++; A.xp += Math.min(m.bet, 500); B.xp += Math.min(m.bet, 500);
          track(A, 'durak', m.bet, w === 'a' ? paid : w === 'draw' ? m.bet : 0); track(B, 'durak', m.bet, w === 'b' ? paid : w === 'draw' ? m.bet : 0);
          pend.push(Promise.all([incr('g:durak:bets', pot), incr('g:durak:payouts', w === 'draw' ? pot : paid), incr('g:durak:n', 1)]));
        }
      };
      if (a === 'durak_decline') {
        if (m.status !== 'pending') throw new E('Уже нельзя отменить');
        await finish('x');
      } else if (a === 'durak_accept') {
        if (m.status !== 'pending' || m.b !== me) throw new E('Нельзя принять');
        if (m.bet > p.balance) throw new E('Недостаточно фишек');
        p.balance -= m.bet; Object.assign(m, dNew(m.id, m.a, m.b, m.bet, m.opt));
      } else if (a === 'durak_move') {
        const r = dMove(m, role, b.mv || {}); if (r) await finish(r); else if (m.b === 'bot' && m.turn === 'b') m.botAt = Date.now() + botDelay();
      } else if (a === 'durak_bot_tick') {
        if (m.b !== 'bot' || m.a !== me) throw new E('Нельзя');
        if (m.status === 'active' && m.turn === 'b' && Date.now() >= (m.botAt || 0) - 200) { const r = botStep(m); if (r) await finish(r); }
      } else if (a === 'durak_resign') {
        if (m.status !== 'active') throw new E('Игра окончена'); await finish(other(role));
      } else {
        if (m.status !== 'active' || m.turn === role || m.b === 'bot') throw new E('Нельзя'); if (Date.now() - m.mv < 120000) throw new E('Подожди: у соперника ещё есть время на ход');
        await finish(role);
      }
      if (a === 'durak_accept') { m.rev = prevRev + 1; m.mv = Date.now(); }
      await set('durak:' + m.id, m); if (m.tid && m.status === 'done' && prevSt !== 'done') { try { await tAdvance(m); } catch {} }
      out = { durak: m.hands ? dView(m, role) : { id: m.id, status: m.status, bet: m.bet, role, w: m.w, rev: m.rev } };
    } else if (a === 'dk_join' || a === 'dk_state' || a === 'dk_cancel') {
      // быстрый подбор живого соперника в Дурака (если за время ожидания никого нет, играем с ботом)
      on('durak');
      const dkLock = async key => { for (let i = 0; i < 8 && !mlk; i++) { if (await lock('dklock:' + key, 6)) mlk = 'dklock:' + key; else await sleep(120); } if (!mlk) throw new E('Подожди секунду…', 429); };
      const dkFind = async key => { for (const id of await smembers(key)) { if (id === me) continue; const q = await get('dk:' + id); if (!q || q.k !== key) { await srem(key, id); continue; } if (Date.now() - q.t > 4 * MMW || !(await get('dkh:' + id))) continue; return { id, q }; } return null; };
      const dkClear = async (key, id) => { await srem(key, id); await del('dk:' + id); await del('dkh:' + id); };
      const dkBot = q => { const m = dNew(crypto.randomBytes(4).toString('hex'), me, 'bot', q.bet); if (m.turn === 'b') m.botAt = Date.now() + 2000 + rnd(1200); return m; };
      if (a === 'dk_join') {
        const bt = stake(b.bet), old = await get('dk:' + me);
        if (old) { if (await get('dkh:' + me)) throw new E('Ты уже ищешь соперника'); await dkClear(old.k, me); p.balance += old.bet; }
        const key = 'dkq:' + bt; await dkLock(key); const best = await dkFind(key); p.balance -= bt;
        if (best) {
          const o = await xload(best.id), m = dNew(crypto.randomBytes(4).toString('hex'), best.id, me, bt);
          await dkClear(key, best.id); await set('durak:' + m.id, m); p.dq = [...p.dq, m.id].slice(-20); o.dq = [...(o.dq || []), m.id].slice(-20);
          await setex('dkr:' + best.id, { id: m.id }, 3600); out = { durakId: m.id, opp: { nick: o.nick || o.name, avatar: o.avatar } };
        } else { const w = Math.round(MMW * (0.75 + Math.random() * 0.5)); await Promise.all([set('dk:' + me, { k: key, t: Date.now(), bet: bt, w }), sadd(key, me), setex('dkh:' + me, 1, 8)]); out = { queued: true, wait: Math.round(w / 1000) }; }
      } else if (a === 'dk_state') {
        const r = await get('dkr:' + me);
        if (r) { await del('dkr:' + me); out = { durakId: r.id }; }
        else {
          const q = await get('dk:' + me);
          if (!q) out = { idle: true };
          else if (Date.now() - q.t < q.w) { await setex('dkh:' + me, 1, 8); out = { queued: true, left: Math.ceil((q.w - (Date.now() - q.t)) / 1000) }; }
          else {
            await dkLock(q.k); const r2 = await get('dkr:' + me), q2 = await get('dk:' + me);
            if (r2) { await del('dkr:' + me); out = { durakId: r2.id }; }
            else if (!q2) out = { idle: true };
            else {
              const best = await dkFind(q2.k);
              if (best) { const o = await xload(best.id), m = dNew(crypto.randomBytes(4).toString('hex'), best.id, me, q2.bet); await dkClear(q2.k, best.id); await dkClear(q2.k, me); await set('durak:' + m.id, m); p.dq = [...p.dq, m.id].slice(-20); o.dq = [...(o.dq || []), m.id].slice(-20); await setex('dkr:' + best.id, { id: m.id }, 3600); out = { durakId: m.id }; }
              else { await dkClear(q2.k, me); const m = dkBot(q2); p.dq = [...p.dq, m.id].slice(-20); await set('durak:' + m.id, m); out = { durakId: m.id, bot: true }; }
            }
          }
        }
      } else {
        const q = await get('dk:' + me); if (q) await dkLock(q.k);
        const r = await get('dkr:' + me), q3 = await get('dk:' + me);
        if (r) { await del('dkr:' + me); out = { durakId: r.id }; }
        else if (q3) { await dkClear(q3.k, me); p.balance += q3.bet; out = { cancelled: true }; }
        else out = { idle: true };
      }
    } else if (a === 'duel_bot') {
      const type = String(b.type);
      if (!DUEL_TYPES.includes(type)) throw new E('Неизвестная игра'); on(type === 'card' ? 'duel' : type);
      if (type === 'rps' && !['r', 'p', 's'].includes(b.move)) throw new E('Выбери ход');
      const bt = stake(b.bet); p.balance -= bt;
      const m = { id: crypto.randomBytes(4).toString('hex'), type, bet: bt, a: me, b: 'bot', bot: true, status: 'active', moves: type === 'rps' ? { a: b.move, b: ['r', 'p', 's'][rnd(3)] } : {}, t: Date.now() };
      await finishDuel(m);
      out = { duel: duelOut(m, 'a') };
    } else if (a === 'dm_join') {
      const type = String(b.type); if (!DUEL_TYPES.includes(type)) throw new E('Неизвестная игра'); on(type === 'card' ? 'duel' : type);
      if (type === 'rps' && !['r', 'p', 's'].includes(b.move)) throw new E('Выбери ход');
      const bt = stake(b.bet); const old0 = await get('dm:' + me);
      if (old0) { if (await get('dmh:' + me)) throw new E('Ты уже ищешь соперника'); await srem(old0.k, me); await del('dm:' + me); p.balance += old0.bet; }   // прошлый поиск брошен: возвращаем ставку
      const key = `dmq:${type}:${bt}`; await dmLock(key);
      const best = await dmFind(key); p.balance -= bt;
      if (best) out = { duel: await dmPair(best, type, bt, key, b.move) };
      else { const w = Math.round(MMW * (0.75 + Math.random() * 0.5)); await Promise.all([set('dm:' + me, { k: key, t: Date.now(), type, bet: bt, move: b.move, w }), sadd(key, me), setex('dmh:' + me, 1, 8)]); out = { queued: true, wait: Math.round(w / 1000) }; }
    } else if (a === 'dm_state') {
      const r = await get('dmr:' + me);
      if (r) { await del('dmr:' + me); out = { duel: r }; }
      else {
        const q = await get('dm:' + me);
        if (!q) out = { idle: true };
        else if (Date.now() - q.t < q.w) { await setex('dmh:' + me, 1, 8); out = { queued: true, left: Math.ceil((q.w - (Date.now() - q.t)) / 1000) }; }
        else {
          await dmLock(q.k);
          const r2 = await get('dmr:' + me), q2 = await get('dm:' + me);
          if (r2) { await del('dmr:' + me); out = { duel: r2 }; }
          else if (!q2) out = { idle: true };
          else {
            const best = await dmFind(q2.k);   // перед ботом ещё раз ищем живого игрока
            if (best) out = { duel: await dmPair(best, q2.type, q2.bet, q2.k, q2.move) };
            else {
              await srem(q2.k, me); await del('dm:' + me); await del('dmh:' + me);
              const m = { id: crypto.randomBytes(4).toString('hex'), type: q2.type, bet: q2.bet, a: me, b: 'bot', bot: true, status: 'active', moves: q2.type === 'rps' ? { a: q2.move, b: ['r', 'p', 's'][rnd(3)] } : {}, t: Date.now() };
              await finishDuel(m); out = { duel: duelOut(m, 'a') };
            }
          }
        }
      }
    } else if (a === 'dm_cancel') {
      const q = await get('dm:' + me); if (q) await dmLock(q.k);
      const r = await get('dmr:' + me), q3 = await get('dm:' + me);
      if (r) { await del('dmr:' + me); out = { duel: r }; }
      else if (q3) { await srem(q3.k, me); await del('dm:' + me); await del('dmh:' + me); p.balance += q3.bet; out = { cancelled: true }; }
      else out = { idle: true };
    } else if (a === 'duel_create') {
      on('duel'); const id = String(b.friend);
      if (!p.friends.includes(id)) throw new E('Играть можно только с друзьями');
      if (!DUEL_TYPES.includes(b.type)) throw new E('Неизвестная игра');
      const bt = stake(b.bet), t = await xload(id); if (!t) throw new E('Игрок не найден');
      p.balance -= bt;
      const m = { id: crypto.randomBytes(4).toString('hex'), type: b.type, bet: bt, a: me, b: id, status: 'pending', moves: {}, t: Date.now() };
      await set('match:' + m.id, m);
      p.mq = [...p.mq, m.id].slice(-20); t.mq = [...t.mq, m.id].slice(-20);
      try { await tg('sendMessage', { chat_id: id, text: `⚔️ ${p.nick || p.name} вызывает тебя на дуэль (${DUEL_NAME[b.type]})! Ставка: ${bt} 🪙`, reply_markup: { inline_keyboard: [[{ text: '⚔️ Открыть', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }); } catch {}
      out = { msg: 'Вызов отправлен' };
    } else if (['duel_accept', 'duel_decline', 'duel_move'].includes(a)) {
      for (let i = 0; i < 25 && !mlk; i++) { if (await lock('mlock:' + b.id, 6)) mlk = 'mlock:' + b.id; else await sleep(100); }
      if (!mlk) throw new E('Подожди секунду…', 429);
      const m = await get('match:' + b.id);
      if (!m || (m.a !== me && m.b !== me)) throw new E('Дуэль не найдена');
      if (a === 'duel_decline') {
        if (m.status !== 'pending') throw new E('Уже нельзя отменить');
        const A = await xload(m.a); A.balance += m.bet; m.status = 'done'; m.w = 'x'; await set('match:' + m.id, m);
      } else if (a === 'duel_accept') {
        if (m.status !== 'pending' || m.b !== me) throw new E('Нельзя принять');
        if (m.bet > p.balance) throw new E('Недостаточно фишек');
        p.balance -= m.bet;
        if (m.type === 'rps') { m.status = 'active'; await set('match:' + m.id, m); } else { await finishDuel(m); out = { duel: duelOut(m, 'b') }; }
      } else {
        const role = m.a === me ? 'a' : 'b';
        if (m.status !== 'active' || m.type !== 'rps' || !['r', 'p', 's'].includes(b.move) || m.moves[role]) throw new E('Ход недоступен');
        m.moves[role] = b.move;
        if (m.moves.a && m.moves.b) { await finishDuel(m); out = { duel: duelOut(m, role) }; } else await set('match:' + m.id, m);
      }
    } else if (a === 'shop') {
      out = { shop: { items: SHOP, own: p.shop.own, eq: p.shop.eq } };
    } else if (a === 'shop_buy') {
      const it = SHOP.find(x => x.id === String(b.id)); if (!it) throw new E('Товар не найден');
      if (p.shop.own.includes(it.id)) throw new E('Уже куплено');
      if (p.balance < it.price) throw new E('Не хватает фишек');
      p.balance -= it.price; p.shop.own.push(it.id); p.shop.eq[it.cat] = it.id;
      out = { shop: { items: SHOP, own: p.shop.own, eq: p.shop.eq } };
    } else if (a === 'shop_eq') {
      const id = String(b.id || ''), cat = String(b.cat || '');
      if (!id) { if (!SHOP_CATS.includes(cat)) throw new E('Неверная категория'); delete p.shop.eq[cat]; }
      else { const it = SHOP.find(x => x.id === id); if (!it || !p.shop.own.includes(id)) throw new E('Сначала купи этот товар'); p.shop.eq[it.cat] = id; }
      out = { shop: { items: SHOP, own: p.shop.own, eq: p.shop.eq } };
    } else if (a === 'bg_bot') {
      const gm = String(b.game); if (!BG[gm] || BG[gm].coop) throw new E('Эта игра только с другом'); on(gm); const bt = stake(b.bet); p.balance -= bt;
      const m = { id: crypto.randomBytes(4).toString('hex'), game: gm, a: me, b: 'bot', bet: bt, status: 'active', turn: 'a', w: null, rev: 1, t: Date.now(), mv: Date.now(), st: BG[gm].init(), bn: botIdentity(p.nick || p.name, AV) }; withGreet(m);
      p.bgq = [...p.bgq, m.id].slice(-20); await set('bg:' + m.id, m); out = { bg: bgView(m, 'a') };
    } else if (a === 'bg_invite') {
      const gm = String(b.game); if (!BG[gm]) throw new E('Неизвестная игра'); on(gm); const id = String(b.friend);
      if (!p.friends.includes(id)) throw new E('Играть можно только с друзьями');
      const bt = stake(b.bet), t = await xload(id); if (!t) throw new E('Игрок не найден'); p.balance -= bt;
      const m = { id: crypto.randomBytes(4).toString('hex'), game: gm, a: me, b: id, bet: bt, status: 'pending', turn: 'a', w: null, rev: 1, t: Date.now(), mv: Date.now(), st: null, opt: Number(b.opt) || 0 };
      await set('bg:' + m.id, m); p.bgq = [...p.bgq, m.id].slice(-20); t.bgq = [...(t.bgq || []), m.id].slice(-20);
      if (t.notif?.on !== false) { try { await tg('sendMessage', { chat_id: id, text: `${BGN[gm]}: ${p.nick || p.name} зовёт тебя сыграть! Ставка: ${bt} 🪙`, reply_markup: { inline_keyboard: [[{ text: 'Открыть', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }); } catch {} }
      out = { msg: 'Приглашение отправлено', bg: bgView(m, 'a') };
    } else if (a === 'bg_list') {
      const ms = (await mget(p.bgq.slice(-14).map(i => 'bg:' + i))).filter(m => m && (m.status !== 'done' || Date.now() - m.mv < 36e5)).reverse();
      const ids = [...new Set(ms.map(m => (m.a === me ? m.b : m.a)).filter(x => x !== 'bot'))], us = (await mget(ids.map(i => 'user:' + i))).filter(Boolean), nm = {}; us.forEach(u => { nm[u.id] = { id: u.id, nick: u.nick || u.name, avatar: u.avatar }; });
      out = { list: ms.map(m => { const role = m.a === me ? 'a' : 'b', oid = role === 'a' ? m.b : m.a; return { id: m.id, game: m.game, status: m.status, bet: m.bet, role, w: m.w, turn: m.turn, opp: oid === 'bot' ? botOpp(m) : nm[oid] || { id: oid, nick: 'Игрок', avatar: '👤' } }; }) };
    } else if (a === 'bg_state') {
      const m = await get('bg:' + b.id); if (!m || (m.a !== me && m.b !== me)) throw new E('Игра не найдена');
      const c0 = chatOf(m, 'a');
      if (b.rev && Number(b.rev) === m.rev && Number(b.cn || 0) === c0.n && !c0.ty) { out = { same: true }; } else {
      const role = m.a === me ? 'a' : 'b', oid = role === 'a' ? m.b : m.a, o = oid === 'bot' ? botOpp(m) : await get('user:' + oid);
      out = { bg: bgView(m, role), opp: oppInfo(o, m.game) || { id: oid, nick: 'Игрок', avatar: '👤' } };
      }
    } else if (a === 'bg_accept' || a === 'bg_decline' || a === 'bg_move' || a === 'bg_resign' || a === 'bg_claim' || a === 'bg_cash' || a === 'bg_react' || a === 'bg_chat') {
      for (let i = 0; i < 25 && !mlk; i++) { if (await lock('mlock:' + b.id, 6)) mlk = 'mlock:' + b.id; else await sleep(100); }
      if (!mlk) throw new E('Подожди секунду…', 429);
      const m = await get('bg:' + b.id); if (!m || (m.a !== me && m.b !== me)) throw new E('Игра не найдена');
      const role = m.a === me ? 'a' : 'b', E_ = BG[m.game], prevSt = m.status;
      const finish = async w => {
        const A = await xload(m.a), B = await xload(m.b), pot = m.bet * 2, fee = Math.floor(pot * S.duelFee / 100);
        if (w && typeof w === 'object') {
          const pay = Math.floor(m.bet * w.mult); m.status = 'done'; m.w = 'coop'; m.pay = pay; m.mult = w.mult; m.rev++; m.mv = Date.now();
          [A, B].forEach(P => { P.balance += pay; P.games++; P.xp += Math.min(m.bet, 500); if (pay > m.bet) { P.wins++; P.biggest = Math.max(P.biggest, pay); } track(P, m.game, m.bet, pay); });
          pend.push(Promise.all([incr('g:' + m.game + ':bets', pot), incr('g:' + m.game + ':payouts', pay * 2), incr('g:' + m.game + ':n', 1)])); return;
        }
        m.status = 'done'; m.w = w; m.rev++; m.mv = Date.now();
        if (m.b === 'bot' && (w === 'a' || w === 'b')) { const bw = botFinish(w === 'b', m.bn && m.bn.p); if (bw) m.chat = [...(m.chat || []), { r: 'b', t: bw.t, at: Date.now() + bw.delay }].slice(-KEEP); }
        let paid = pot;
        if (w === 'draw') { A.balance += m.bet; B.balance += m.bet; } else if (w === 'x') { A.balance += m.bet; } else { const W = w === 'a' ? A : B; paid = pot - fee; W.balance += paid; W.wins++; W.duelWins = (W.duelWins || 0) + 1; W.biggest = Math.max(W.biggest, paid); }
        if (w !== 'x') {
          A.games++; B.games++; A.xp += Math.min(m.bet, 500); B.xp += Math.min(m.bet, 500);
          track(A, m.game, m.bet, w === 'a' ? paid : w === 'draw' ? m.bet : 0); track(B, m.game, m.bet, w === 'b' ? paid : w === 'draw' ? m.bet : 0);
          pend.push(Promise.all([incr('g:' + m.game + ':bets', pot), incr('g:' + m.game + ':payouts', w === 'draw' ? pot : paid), incr('g:' + m.game + ':n', 1)]));
          if (m.b !== 'bot' && m.a !== 'bot' && !BG[m.game].coop) {
            const ra = (A.elo && A.elo[m.game]) || ELO0, rb = (B.elo && B.elo[m.game]) || ELO0, [na, nb] = eloPair(ra, rb, w === 'a' ? 1 : w === 'draw' ? .5 : 0);
            A.elo = { ...(A.elo || {}), [m.game]: na }; B.elo = { ...(B.elo || {}), [m.game]: nb };
            A.eg = { ...(A.eg || {}), [m.game]: ((A.eg && A.eg[m.game]) || 0) + 1 }; B.eg = { ...(B.eg || {}), [m.game]: ((B.eg && B.eg[m.game]) || 0) + 1 };
            m.eloD = { a: na - ra, b: nb - rb, ra: na, rb: nb };
          }
        }
      };
      const flip = r => (r === 'a' ? 'b' : 'a');
      if (a === 'bg_accept') {
        if (m.status !== 'pending' || m.b !== me) throw new E('Нельзя принять'); if (m.bet > p.balance) throw new E('Недостаточно фишек');
        p.balance -= m.bet; m.status = 'active'; m.turn = 'a'; m.st = E_.init(S.edge, m.opt); m.rev++; m.mv = Date.now();
      } else if (a === 'bg_decline') {
        if (m.status !== 'pending' || m.b !== me) throw new E('Нельзя отклонить'); await finish('x');
      } else if (a === 'bg_move') {
        if (m.status !== 'active') throw new E('Игра окончена'); if (m.turn !== role && !E_.free) throw new E('Сейчас не твой ход');
        let o; try { o = E_.apply(m.st, role, b.mv || {}); } catch (e) { throw new E(e.message || 'Нельзя так сходить'); }
        m.st = o.st; m.rev++; m.mv = Date.now();
        if (o.res) await finish(o.res);
        else if (m.b === 'bot') { const o2 = E_.apply(m.st, 'b', E_.bot(m.st, 'b')); m.st = o2.st; m.rev++; if (o2.res) await finish(o2.res); else m.turn = 'a'; }
        else {
          m.turn = flip(role); const oid = m[m.turn];
          if (!E_.free && Date.now() - (m.nt || 0) > 180000) try { const T = await get('user:' + oid); if (T && T.notif?.on !== false && Date.now() - (T.seen || 0) > 90000) { m.nt = Date.now(); await tg('sendMessage', { chat_id: oid, text: `⏳ Твой ход в игре «${BGN[m.game]}» против ${p.nick || p.name}`, reply_markup: { inline_keyboard: [[{ text: 'Сходить', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }); } } catch {}
        }
      } else if (a === 'bg_react') {
        const em = ['👍', '😂', '😮', '😡', '🔥', '🤝'].includes(b.e) ? b.e : null;
        if (!em || m.b === 'bot' || m.status === 'pending') throw new E('Нельзя'); if (Date.now() - ((m.rx && m.rx.t) || 0) < 1500) throw new E('Не так быстро');
        m.rx = { r: role, e: em, t: Date.now() }; m.rev++;
      } else if (a === 'bg_chat') {
        if (m.status === 'pending') throw new E('Чат откроется, когда партия начнётся');
        const txt = cleanText(b.t); if (!txt) throw new E('Напиши сообщение');
        const now = Date.now(), mineC = (m.chat || []).filter(x => x.r === role);
        if (mineC.length && now - mineC[mineC.length - 1].at < 700) throw new E('Не так быстро', 429);
        if (mineC.filter(x => now - x.at < 60000).length >= 12) throw new E('Слишком много сообщений, подожди минуту', 429);
        const oRole = flip(role), oppId = m[oRole]; m.chat = [...(m.chat || []), { r: role, t: txt, at: now }];
        if (oppId === 'bot') { if (!m.chat.some(x => x.r === oRole && x.at > now)) for (const br of botReply(txt, m.bn && m.bn.p, m.chat.slice(0, -1), { game: m.game, bot: m.bn && m.bn.nick, nick: p.nick || p.name })) m.chat.push({ r: oRole, t: br.t, at: now + br.delay }); }
        else if (now - (m.ct || 0) > 180000) {
          try { const T = await get('user:' + oppId); if (T && T.notif?.on !== false && now - (T.seen || 0) > 90000) { m.ct = now; await tg('sendMessage', { chat_id: oppId, text: `💬 ${p.nick || p.name} (${BGN[m.game]}): ${txt.slice(0, 120)}`, reply_markup: { inline_keyboard: [[{ text: 'Ответить', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }); } } catch {}
        }
        m.chat = m.chat.slice(-KEEP);
      } else if (a === 'bg_cash') {
        if (!E_.coop || m.status !== 'active') throw new E('Нельзя'); await finish({ t: 'coop', mult: E_.cash(m.st).mult });
      } else if (a === 'bg_resign') {
        if (m.status === 'active' && E_.coop) await finish({ t: 'coop', mult: E_.cash(m.st).mult });
        else if (m.status === 'active') await finish(flip(role)); else if (m.status === 'pending' && role === 'a') await finish('x'); else throw new E('Игра окончена');
      } else if (a === 'bg_claim') {
        if (m.status !== 'active' || m.turn === role || m.b === 'bot') throw new E('Нельзя'); if (Date.now() - m.mv < 10 * 60 * 1000) throw new E('Соперник ещё может ходить');
        await finish(E_.coop ? { t: 'coop', mult: E_.cash(m.st).mult } : role);
      }
      await set('bg:' + m.id, m); if (m.tid && m.status === 'done' && prevSt !== 'done') { try { await tAdvance(m); } catch {} }
      const oid2 = role === 'a' ? m.b : m.a, o2 = b.o ? null : oid2 === 'bot' ? botOpp(m) : await get('user:' + oid2);
      out = { bg: bgView(m, role), opp: oppInfo(o2, m.game) };
    } else if (a === 'mm_join') {
      const gm = String(b.game); if (!BG[gm] || BG[gm].coop) throw new E('Для этой игры нет подбора'); on(gm); const bt = stake(b.bet);
      if (await get('mm:' + me)) throw new E('Ты уже ищешь соперника');
      const key = `mmq:${gm}:${bt}`;
      for (let i = 0; i < 8 && !mlk; i++) { if (await lock('mmlock:' + key, 6)) mlk = 'mmlock:' + key; else await sleep(120); }
      if (!mlk) throw new E('Подожди секунду…', 429);
      const best = await mmFind(key, gm); p.balance -= bt;
      if (best) out = await mmPair(best, gm, bt, key);
      else {
        const w = Math.round(MMW * (0.75 + Math.random() * 0.5));
        await Promise.all([set('mm:' + me, { k: key, t: Date.now(), game: gm, bet: bt, w }), sadd(key, me), setex('mmh:' + me, 1, 8)]); out = { queued: true, wait: Math.round(w / 1000) };
      }
    } else if (a === 'mm_state') {
      const r = await get('mmr:' + me);
      if (r) { await del('mmr:' + me); out = { matched: r.id, game: r.game, opp: r.o || null }; }
      else {
        const q = await get('mm:' + me);
        if (!q) out = { idle: true };
        else if (Date.now() - q.t < (q.w || MMW)) { await setex('mmh:' + me, 1, 8); out = { queued: true, game: q.game, bet: q.bet, left: Math.ceil(((q.w || MMW) - (Date.now() - q.t)) / 1000) }; }
        else {
          for (let i = 0; i < 8 && !mlk; i++) { if (await lock('mmlock:' + q.k, 6)) mlk = 'mmlock:' + q.k; else await sleep(120); }
          if (!mlk) throw new E('Подожди секунду…', 429);
          const q2 = await get('mm:' + me), r2 = await get('mmr:' + me);
          if (r2) { await del('mmr:' + me); out = { matched: r2.id, game: r2.game, opp: r2.o || null }; }
          else if (!q2) out = { idle: true };
          else {
            await setex('mmh:' + me, 1, 8);
            const best = await mmFind(q2.k, q2.game);   // перед ботом ещё раз ищем живого игрока
            if (best) out = await mmPair(best, q2.game, q2.bet, q2.k);
            else {
              await srem(q2.k, me); await del('mm:' + me); await del('mmh:' + me);
              const bn = botIdentity(p.nick || p.name, AV), m = { id: crypto.randomBytes(4).toString('hex'), game: q2.game, a: me, b: 'bot', bet: q2.bet, status: 'active', turn: 'a', w: null, rev: 1, t: Date.now(), mv: Date.now(), st: BG[q2.game].init(S.edge), bn }; withGreet(m);
              await set('bg:' + m.id, m); p.bgq = [...p.bgq, m.id].slice(-20); out = { matched: m.id, game: q2.game, bot: true, opp: { nick: bn.nick, avatar: bn.avatar, bot: true } };
            }
          }
        }
      }
    } else if (a === 'mm_cancel') {
      const q = await get('mm:' + me);
      if (q) { for (let i = 0; i < 8 && !mlk; i++) { if (await lock('mmlock:' + q.k, 6)) mlk = 'mmlock:' + q.k; else await sleep(120); } }
      const r = await get('mmr:' + me), q3 = await get('mm:' + me);
      if (r) { await del('mmr:' + me); out = { matched: r.id, game: r.game, opp: r.o || null }; }
      else if (q3) { await srem(q3.k, me); await del('mm:' + me); await del('mmh:' + me); p.balance += q3.bet; out = { cancelled: true }; }
      else out = { idle: true };
    } else if (a === 'elo_top') {
      const gm = String(b.game); if (!BG[gm] || BG[gm].coop) throw new E('Нет рейтинга для этой игры');
      const us = (await allProfiles()).filter(u => u && u.eg && u.eg[gm]).sort((x, y) => y.elo[gm] - x.elo[gm]);
      const my = (p.elo && p.elo[gm]) || ELO0;
      out = { top: us.slice(0, 20).map(u => ({ id: u.id, nick: u.nick || u.name, avatar: u.avatar, r: u.elo[gm], g: u.eg[gm], lg: league(u.elo[gm]) })), rating: { r: my, g: (p.eg && p.eg[gm]) || 0, lg: league(my), rank: us.findIndex(u => String(u.id) === String(me)) + 1 || null } };
    } else if (a === 't_list') {
      const ids = (await smembers('tours')).slice(-150), Ts = await mget(ids.map(tKey)), now = Date.now(), open = [], mine = [];
      let touched = 0;
      for (let i = 0; i < Ts.length && touched < 3; i++) { const T = Ts[i]; if (T && ((T.status === 'open' && now - T.created > OPEN_TTL) || (T.status === 'active' && T.players.includes(me)) || (T.status === 'done' && !T.paid))) { touched++; try { Ts[i] = (await tTouch(ids[i])) || T; } catch {} } }
      Ts.forEach((T, i) => {
        if (!T) { pend.push(srem('tours', ids[i])); return; }
        if ((T.status === 'done' || T.status === 'cancel') && now - (T.fin || T.mv) > 6 * 36e5) { pend.push(srem('tours', T.id)); return; }
        if (T.players.includes(me)) mine.push(T); else if (T.status === 'open' && (T.vis !== 'fr' || p.friends.includes(T.owner))) open.push(T);
      });
      const ord = { active: 0, open: 1, done: 2, cancel: 3 };
      mine.sort((x, y) => ord[x.status] - ord[y.status] || y.mv - x.mv); open.sort((x, y) => y.created - x.created);
      out = { tl: { mine: mine.slice(0, 12).map(tLite), open: open.slice(0, 30).map(tLite) } };
    } else if (a === 't_state') {
      const T = await tTouch(String(b.id)); if (!T || (!T.players.includes(me) && (T.status !== 'open' || (T.vis === 'fr' && !p.friends.includes(T.owner))))) throw new E('Турнир не найден', 404);
      out = { t: tView(T) };
    } else if (a === 't_create') {
      if (!S.games[b.game] || !TGAMES[b.game]) throw new E('Эта игра сейчас недоступна для турниров');
      const size = Math.floor(Number(b.size)), fee = Math.floor(Number(b.fee)) || 0, vis = b.vis === 'fr' ? 'fr' : 'pub';
      if (!(size >= MIN_P && size <= MAX_P)) throw new E(`В турнире от ${MIN_P} до ${MAX_P} игроков`);
      if (fee !== 0 && !(fee >= S.minBet && fee <= S.maxBet)) throw new E(`Взнос: 0 или от ${S.minBet} до ${S.maxBet}`);
      if (fee > p.balance) throw new E('Недостаточно фишек для взноса');
      const busy = await tBusy(); if (busy.length >= 5) throw new E('Ты уже участвуешь в пяти турнирах, дождись окончания'); if (busy.filter(T => T.owner === me && T.status === 'open').length >= 2) throw new E('Можно держать не больше двух открытых турниров');
      const nick = p.nick || p.name || 'Игрок', name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 28) || `Турнир ${nick}`;
      const T = { id: crypto.randomBytes(4).toString('hex'), name, game: b.game, size, cap: size, fee, vis, owner: me, players: [me], names: { [me]: { n: nick, av: p.avatar || '😎' } }, status: 'open', created: Date.now(), mv: Date.now(), rounds: [], byes: [], winner: null, paid: false };
      p.balance -= fee; await Promise.all([set(tKey(T.id), T), sadd('tours', T.id)]); p.tq = [...p.tq, T.id].slice(-15);
      out = { t: tView(T), msg: 'Турнир создан' };
    } else if (a === 't_join' || a === 't_leave' || a === 't_cancel' || a === 't_start') {
      const id = String(b.id); await tLock(id); const T = await get(tKey(id)); if (!T) throw new E('Турнир не найден', 404);
      if(T.status==='open' && Date.now()-T.created>OPEN_TTL){await tCancel(T,'Не набралось игроков за 12 часов');await tSave(T); throw new E('Набор игроков уже закончен');}
      const inT = T.players.includes(me);
      if (a === 't_join') {
        if (T.status !== 'open') throw new E('Набор игроков уже закончен'); if (inT) throw new E('Ты уже в этом турнире'); if (T.players.length >= T.size) throw new E('Мест нет');
        if (T.vis === 'fr' && !p.friends.includes(T.owner)) throw new E('Этот турнир только для друзей организатора');
        if (T.fee > p.balance) throw new E('Недостаточно фишек для взноса');
        if ((await tBusy()).length >= 5) throw new E('Ты уже участвуешь в пяти турнирах, дождись окончания');
        p.balance -= T.fee; T.players.push(me); T.names[me] = { n: p.nick || p.name || 'Игрок', av: p.avatar || '😎' }; p.tq = [...p.tq, T.id].slice(-15);
        try { await tNotify([[T.owner, `🏆 «${T.name}»: к турниру присоединился ${tNm(T, me)} (${T.players.length}/${T.size})`]]); } catch {}
        if (T.players.length >= T.size) await tStart(T); T.mv = Date.now();
        out = { t: tView(T), msg: T.status === 'active' ? 'Турнир начался!' : 'Ты в турнире' };
      } else if (a === 't_leave') {
        if (T.status !== 'open' || !inT) throw new E('Выйти уже нельзя'); if (T.owner === me) throw new E('Организатор может только отменить турнир');
        T.players = T.players.filter(x => x !== me); delete T.names[me]; p.balance += T.fee; T.mv = Date.now(); out = { left: true, msg: 'Ты вышел, взнос возвращён' };
      } else if (a === 't_cancel') {
        if (T.owner !== me) throw new E('Отменить может только организатор'); if (T.status !== 'open') throw new E('Идущий турнир отменить нельзя');
        await tCancel(T, 'Отменён организатором'); out = { t: tView(T), msg: 'Турнир отменён, взносы возвращены' };
      } else {
        if (T.owner !== me) throw new E('Начать может только организатор'); if (T.status !== 'open') throw new E('Турнир уже начался'); if (T.players.length < MIN_P) throw new E('Нужно минимум 2 игрока');
        await tStart(T); out = { t: tView(T), msg: 'Турнир начался!' };
      }
      await tSave(T);
    } else if (a === 'ref_list') {
      const list = (p.refList || []).slice().reverse(), us = await mget(list.map(x => 'user:' + x.id)), now = Date.now();
      out = { refs: list.map((x, i) => ({ id: x.id, nick: (us[i] && (us[i].nick || us[i].name)) || x.n, avatar: (us[i] && us[i].avatar) || '😎', t: x.t, b: x.b, online: !!(us[i] && now - (us[i].lastSeen || 0) < 120000), games: (us[i] && us[i].games) || 0 })), refs_n: p.refs, earn: p.refEarn || 0, bonus: S.refBonus, miniApp: miniApp(), bot: await botName() };
    } else if (a === 'of_send' || a === 'of_find' || a === 'of_bot' || a === 'of_poll' || a === 'of_accept' || a === 'of_counter' || a === 'of_decline' || a === 'of_cancel') {
      const now = Date.now();
      const ofLock = async k => { for (let i = 0; i < 12; i++) { if (await lock('oflock:' + k, 6)) { held.push('oflock:' + k); return; } await sleep(110); } throw new E('Подожди секунду…', 429); };
      const nameOf = P => ({ n: P.nick || P.name || 'Игрок', av: P.avatar || '😎' });
      const ofView = o => {
        const mine = o.from === me ? 'from' : 'to', oid = mine === 'from' ? o.to : o.from, nm = (o.names && o.names[oid]) || { n: 'Игрок', av: '👤' };
        return { id: o.id, game: o.game, name: OF_NAME[o.game] || o.game, bet: o.bet, first: o.first, mode: o.mode, side: mine, status: o.status, myTurn: o.status === 'open' && o.by !== me, byMe: o.by === me,
          opp: { id: oid, nick: nm.n, avatar: nm.av, bot: oid === 'bot' }, hist: o.hist || [], exp: o.exp, now, start: o.start || null, why: o.why || '', opt: o.opt || 0, declinedByMe: o.dby === me };
      };
      const checkGame = g => { if (!OF_GAMES.includes(g)) throw new E('Неизвестная игра'); on(cfgKey(g)); };
      const betOk = v => { v = Number(v); if (!Number.isSafeInteger(v) || !(v >= S.minBet && v <= S.maxBet)) throw new E(betRange(S)); return v; };
      // старт партии: ставки списываются у обоих только сейчас
      const startMatch = async (o, A, B) => {
        if (A.balance < o.bet) throw new E((A === p ? 'У тебя' : 'У соперника') + ' не хватает фишек на ставку ' + o.bet);
        if (B && B.balance < o.bet) throw new E((B === p ? 'У тебя' : 'У соперника') + ' не хватает фишек на ставку ' + o.bet);
        A.balance -= o.bet; if (B) B.balance -= o.bet;
        const id = crypto.randomBytes(4).toString('hex'), aId = String(A.id), bId = B ? String(B.id) : 'bot', g = o.game, bot = !B;
        const bn = bot ? botIdentity(A.nick || A.name, AV) : null;
        if (OF_BOARD.includes(g) || OF_COOP.includes(g)) {
          const first = bot || Math.random() < .5, m = { id, game: g, a: first ? aId : bId, b: first ? bId : aId, bet: o.bet, status: 'active', turn: 'a', w: null, rev: 1, t: now, mv: now, st: BG[g].init(S.edge, o.opt), mm: o.mode === 'online', opt: Number(o.opt) || 0 };
          if (bot) { m.a = aId; m.b = 'bot'; m.bn = bn; withGreet(m); }
          await set('bg:' + id, m); A.bgq = [...(A.bgq || []), id].slice(-20); if (B) B.bgq = [...(B.bgq || []), id].slice(-20);
          o.start = { kind: 'bg', game: g, id };
        } else if (g === 'durak') {
          const m = dNew(id, aId, bId, o.bet, o.opt); if (bot && m.turn === 'b') m.botAt = now + 2000 + rnd(1200);
          await set('durak:' + id, m); A.dq = [...(A.dq || []), id].slice(-20); if (B) B.dq = [...(B.dq || []), id].slice(-20);
          o.start = { kind: 'durak', game: g, id };
        } else {
          const m = pvNew(id, g, aId, bId, o.bet, now, o.opt); m.names = { [aId]: nameOf(A), [bId]: bot ? { n: bn.nick, av: bn.avatar, bot: true } : nameOf(B) }; if (bot) m.bn = bn;
          await set('pv:' + id, m); A.pvc = id; if (B) B.pvc = id;
          o.start = { kind: 'pv', game: g, id };
        }
        o.status = 'started'; o.upd = now;
      };
      const ping = (...ids) => Promise.all(ids.filter(x => x && x !== 'bot').map(x => setex('ofp:' + x, now, 86400)));
      const saveOf = async o => { await setex('of:' + o.id, o, 86400); await ping(o.from, o.to); };
      const linkOf = (P, id) => { P.ofq = [...(P.ofq || []).filter(x => x !== id), id].slice(-20); };
      const qKey = g => 'oq:' + g;
      const qClear = async (g, id) => { await srem(qKey(g), id); await del('oqe:' + id); await del('oqh:' + id); };
      const qFind = async (g,opt) => { for (const id of await smembers(qKey(g))) { if (id === me) continue; const q = await get('oqe:' + id); if (!q || q.game !== g) { await srem(qKey(g), id); continue; } if (g==='durak' && Number(q.opt||0)!==Number(opt||0)) continue; if (now - q.t > 6 * MMW || !(await get('oqh:' + id))) continue; return { id, q }; } return null; };
      if (a === 'of_send') {
        const g = String(b.game); checkGame(g); const bt = betOk(b.bet), fid = String(b.friend);
        if (!p.friends.includes(fid)) throw new E('Играть можно только с друзьями');
        if (bt > p.balance) throw new E('Недостаточно фишек: у тебя ' + p.balance);
        const F = await xload(fid); if (!F) throw new E('Игрок не найден');
        const o = { id: crypto.randomBytes(5).toString('hex'), game: g, mode: 'friend', from: me, to: fid, bet: bt, first: bt, by: me, status: 'open', t: now, upd: now, exp: now + OF_FRIEND_TTL, hist: [{ by: 'from', bet: bt }], names: { [me]: nameOf(p), [fid]: nameOf(F) }, opt: Number(b.opt) || 0 };
        linkOf(p, o.id); linkOf(F, o.id); await saveOf(o);
        if (F.notif?.on !== false) pend.push(tg('sendMessage', { chat_id: fid, text: `⚔️ ${p.nick || p.name} вызывает тебя: ${OF_NAME[g]}, ставка ${bt} 🪙\nМожно принять, отказаться или предложить ставку меньше.`, reply_markup: { inline_keyboard: [[{ text: '⚔️ Ответить', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }).catch(() => {}));
        out = { offer: ofView(o) };
      } else if (a === 'of_find') {
        const g = String(b.game); checkGame(g); if (OF_COOP.includes(g)) throw new E('В эту игру можно играть только с другом');
        const bt = betOk(b.bet); if (bt > p.balance) throw new E('Недостаточно фишек: у тебя ' + p.balance);
        const old = await get('oqe:' + me); if (old) await qClear(old.game, me);
        await ofLock('q:' + g); const best = await qFind(g, b.opt);
        if (best) {
          const W = await xload(best.id); await qClear(g, best.id);
          if (!W) throw new E('Соперник ушёл, попробуй ещё раз');
          const wb = best.q.bet, o = { id: crypto.randomBytes(5).toString('hex'), game: g, mode: 'online', t: now, upd: now, exp: now + OF_ONLINE_TTL, names: { [me]: nameOf(p), [best.id]: nameOf(W) }, opt: best.q.opt || 0 };
          if (wb === bt) { Object.assign(o, { from: best.id, to: me, bet: bt, first: bt, by: best.id, hist: [{ by: 'from', bet: bt }] }); try { await startMatch(o, W, p); } catch (e) { o.status = 'declined'; o.why = e.message; } }
          else if (bt > wb) Object.assign(o, { from: best.id, to: me, bet: wb, first: wb, by: best.id, status: 'open', hist: [{ by: 'from', bet: wb }], why: 'Соперник ставит меньше, чем ты хотел' });
          else Object.assign(o, { from: me, to: best.id, bet: bt, first: bt, by: me, status: 'open', hist: [{ by: 'from', bet: bt }], why: 'Ты ставишь меньше, чем хотел соперник' });
          linkOf(p, o.id); linkOf(W, o.id); await saveOf(o); out = { offer: ofView(o) };
        } else {
          const w = Math.round(MMW * (0.75 + Math.random() * 0.5));
          await Promise.all([set('oqe:' + me, { game: g, opt:g==='durak'&&Number(b.opt)===1?1:0, bet: bt, t: now, w }), sadd(qKey(g), me), setex('oqh:' + me, 1, 8)]); out = { queued: { game: g, bet: bt, left: Math.ceil(w / 1000) } };
        }
      } else if (a === 'of_bot') {
        const g = String(b.game); checkGame(g); if (OF_COOP.includes(g)) throw new E('В эту игру можно играть только с другом');
        const bt = betOk(b.bet); if (bt > p.balance) throw new E('Недостаточно фишек: у тебя ' + p.balance);
        const old = await get('oqe:' + me); if (old) { await ofLock('q:' + old.game); await qClear(old.game, me); }
        const bn = botIdentity(p.nick || p.name, AV), o = { id: crypto.randomBytes(5).toString('hex'), game: g, mode: 'bot', from: 'bot', to: me, bet: bt, first: bt, by: 'bot', t: now, upd: now, exp: now, hist: [{ by: 'from', bet: bt }], names: { [me]: nameOf(p), bot: { n: bn.nick, av: bn.avatar } }, opt: Number(b.opt) || 0 };
        await startMatch(o, p, null);
        linkOf(p, o.id); await saveOf(o); out = { offer: ofView(o) };
      } else if (a === 'of_cancel') {
        const q = await get('oqe:' + me); if (q) { await ofLock('q:' + q.game); await qClear(q.game, me); } out = { cancelled: true };
      } else if (a === 'of_poll') {
        const list = (await mget(p.ofq.map(i => 'of:' + i))).filter(Boolean), keep = [];
        for (const o of list) {
          if (o.status === 'open' && now > o.exp) { o.status = 'expired'; o.upd = now; o.why = 'Время на ответ вышло'; await saveOf(o); }
          if (o.status === 'open' || now - (o.upd || o.t) < 60000) keep.push(o);
        }
        let q = await get('oqe:' + me), queued = null;
        if (q) {
          if (now - q.t < q.w) { await setex('oqh:' + me, 1, 8); queued = { game: q.game, bet: q.bet, left: Math.ceil((q.w - (now - q.t)) / 1000) }; }
          else {
            await ofLock('q:' + q.game); q = await get('oqe:' + me);
            if (q) {
              const best = await qFind(q.game, q.opt);
              await qClear(q.game, me);
              if (best) {
                const W = await xload(best.id); await qClear(q.game, best.id);
                const o = { id: crypto.randomBytes(5).toString('hex'), game: q.game, mode: 'online', t: now, upd: now, exp: now + OF_ONLINE_TTL, names: { [me]: nameOf(p), [best.id]: nameOf(W) }, opt: best.q.opt || 0 };
                if (best.q.bet === q.bet) { Object.assign(o, { from: best.id, to: me, bet: q.bet, first: q.bet, by: best.id, hist: [{ by: 'from', bet: q.bet }] }); try { await startMatch(o, W, p); } catch (e) { o.status = 'declined'; o.why = e.message; } }
                else if (q.bet > best.q.bet) Object.assign(o, { from: best.id, to: me, bet: best.q.bet, first: best.q.bet, by: best.id, status: 'open', hist: [{ by: 'from', bet: best.q.bet }], why: 'Соперник ставит меньше, чем ты хотел' });
                else Object.assign(o, { from: me, to: best.id, bet: q.bet, first: q.bet, by: me, status: 'open', hist: [{ by: 'from', bet: q.bet }], why: 'Ты ставишь меньше, чем хотел соперник' });
                linkOf(p, o.id); linkOf(W, o.id); await saveOf(o); keep.push(o);
              } else {
                const bn = botIdentity(p.nick || p.name, AV), o = { id: crypto.randomBytes(5).toString('hex'), game: q.game, mode: 'online', from: 'bot', to: me, bet: q.bet, first: q.bet, by: 'bot', t: now, upd: now, exp: now, hist: [{ by: 'from', bet: q.bet }], names: { [me]: nameOf(p), bot: { n: bn.nick, av: bn.avatar } }, opt: q.opt || 0 };
                try { await startMatch(o, p, null); } catch (e) { o.status = 'declined'; o.why = e.message; }
                linkOf(p, o.id); await saveOf(o); keep.push(o);
              }
            }
          }
        }
        p.ofq = [...new Set(keep.map(o => o.id))].slice(-20);
        out = { offers: keep.map(ofView), queued, now };
      } else {
        await ofLock(String(b.id)); const o = await get('of:' + b.id);
        if (!o || (o.from !== me && o.to !== me)) throw new E('Вызов не найден');
        if (o.status !== 'open') throw new E(o.status === 'started' ? 'Игра уже началась' : 'Вызов уже неактуален');
        if (now > o.exp) { o.status = 'expired'; o.why = 'Время на ответ вышло'; o.upd = now; await saveOf(o); throw new E('Время на ответ вышло'); }
        const oid = o.from === me ? o.to : o.from;
        if (a === 'of_decline') { o.status = 'declined'; o.upd = now; o.why = (o.by === me ? 'Вызов отменён' : 'Соперник отказался'); o.dby = me; }
        else if (o.by === me) throw new E('Ждём ответа соперника');
        else if (a === 'of_counter') {
          const nb = betOk(b.bet); if (nb >= o.bet) throw new E('Встречная ставка должна быть меньше ' + o.bet);
          if (nb > p.balance) throw new E('У тебя только ' + p.balance + ' фишек');
          o.bet = nb; o.by = me; o.upd = now; o.exp = now + (o.mode === 'online' ? OF_ONLINE_TTL : OF_FRIEND_TTL); o.hist = [...(o.hist || []), { by: o.from === me ? 'from' : 'to', bet: nb }].slice(-10); o.why = '';
          if (o.mode === 'friend') { const F = await get('user:' + oid); if (F && F.notif?.on !== false) pend.push(tg('sendMessage', { chat_id: oid, text: `💬 ${p.nick || p.name} предлагает ставку ${nb} 🪙 вместо прежней (${OF_NAME[o.game]}). Согласен?`, reply_markup: { inline_keyboard: [[{ text: 'Ответить', web_app: { url: process.env.APP_URL || `https://${req.headers.host}` } }]] } }).catch(() => {})); }
        } else {
          if (o.bet > p.balance) throw new E('У тебя только ' + p.balance + ' фишек. Предложи ставку меньше');
          const O = await xload(oid); if (!O) throw new E('Соперник не найден');
          const A = o.from === me ? p : O, B = o.from === me ? O : p;
          try { await startMatch(o, A, B); } catch (e) { if (!/соперника/.test(e.message)) throw e; o.status = 'declined'; o.why = e.message; o.upd = now; }
        }
        await saveOf(o); out = { offer: ofView(o) };
      }
    } else if (a === 'pv_state' || a === 'pv_sync' || a === 'pv_act' || a === 'pv_resign' || a === 'pv_cur') {
      if (a === 'pv_cur') {
        const m = p.pvc ? await get('pv:' + p.pvc) : null;
        out = { pv: m && m.status === 'active' ? { id: m.id, game: m.game } : null }; if (!out.pv) p.pvc = null;
      } else {
        for (let i = 0; i < 12 && !mlk; i++) { if (await lock('pvlock:' + b.id, 6)) mlk = 'pvlock:' + b.id; else await sleep(100); }
        if (!mlk) throw new E('Подожди секунду…', 429);
        const m = await get('pv:' + b.id); if (!m || (m.a !== me && m.b !== me)) throw new E('Дуэль не найдена');
        const role = m.a === me ? 'a' : 'b', now = Date.now(), ctx = { S, WHEEL, WT, PL };
        pvTick(m, ctx, now);
        if (a === 'pv_act' && !m.res && b.round != null && m.kind === 'rounds' && b.round !== m.r.n) throw new E('Раунд уже завершён');
        if (a === 'pv_act' && !m.res) { try { pvAct(m, role, String(b.act || ''), b.inp || {}, ctx, now); } catch (e) { throw new E(e.message || 'Нельзя'); } }
        if (a === 'pv_resign' && m.status === 'active' && !m.res) { m.res = role === 'a' ? 'b' : 'a'; m.resigned = role; m.rev++; }
        if (m.res && m.status === 'active') {
          const A = await xload(m.a), B = m.b === 'bot' ? null : await xload(m.b), pot = m.bet * 2, fee = m.fee ?? Math.floor(pot * S.duelFee / 100), w = m.res; let paid = 0;
          m.status = 'done'; m.w = w; m.rev++; m.mv = now;
          if (w === 'draw') { A.balance += m.bet; if (B) B.balance += m.bet; paid = m.bet; }
          else { paid = pot - fee; const W = w === 'a' ? A : B; if (W) { W.balance += paid; W.wins++; W.duelWins = (W.duelWins || 0) + 1; W.biggest = Math.max(W.biggest, paid); } }
          m.paid = paid;
          for (const [P, r] of [[A, 'a'], [B, 'b']]) { if (!P) continue; P.games++; P.xp += Math.min(m.bet, 500); track(P, 'duel', m.bet, w === r ? paid : w === 'draw' ? m.bet : 0); if (P.pvc === m.id) P.pvc = null; }
          pend.push(Promise.all([incr('g:duel:bets', pot), incr('g:duel:payouts', w === 'draw' ? pot : paid), incr('g:duel:n', 1)]).catch(() => {}));
        }
        await setex('pv:' + m.id, m, 7 * 86400);
        out = { pv: pvView(m, role, now), names: m.names };
      }
    } else if (a === 'notif_set') {
      p.notif.on = !!b.on; if(p.notif.on) await del('notify:blocked:'+me); out = {};
    } else throw new E('unknown action');

    if (out.rating) out.me = { ...pub(p, lvlUp), ...out.rating }; // also supports older clients reading me.lg
    p.seen = Date.now();
    await Promise.all([...pend, ...(save || healed ? Object.entries(dirty).map(([id, x]) => set('user:' + id, x)) : [])]);
    await relAll();
    res.json({ build: BUILD, me: pub(p, lvlUp), act: { mines: !!p.mines, hilo: !!p.hilo, bj: !!p.bj, bb: !!p.bb, chicken: !!p.chicken, crash: !!(p.crash && crashM((Date.now() - p.crash.start) / 1000) < p.crash.cp) }, ...out });
  } catch (e) {
    await relAll();
    res.status(e instanceof E ? e.code : 500).json({ error: e.message });
  }
}
