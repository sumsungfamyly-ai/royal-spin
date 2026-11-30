// Турниры игроков: чистая логика сетки (без базы и сети), чтобы её можно было проверить отдельно.
export const TGAMES = { checkers: '♟️ Шашки', connect4: '🔴 Четыре в ряд', durak: '🃏 Дурак' };
export const MIN_P = 2, MAX_P = 8, IDLE_MS = 8 * 60 * 1000, OPEN_TTL = 12 * 36e5;

export function shuffle(a, rnd) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = rnd(i + 1); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
// Раунд из списка игроков: пары идут подряд, при нечётном числе один получает «автопроход»
// (тот, у кого его ещё не было). Возвращает { matches, n, bye }.
export function mkRound(ids, byes = [], rnd) {
  const list = [...ids], n = list.length; let bye = null;
  if (n % 2) {
    const cand = list.filter(x => !byes.includes(x));
    bye = (cand.length ? cand : list)[rnd((cand.length ? cand : list).length)];
    list.splice(list.indexOf(bye), 1);
  }
  const matches = [];
  for (let i = 0; i < list.length; i += 2) matches.push({ a: list[i], b: list[i + 1], gid: null, w: null, rep: 0 });
  if (bye) matches.push({ a: bye, b: null, gid: null, w: 'a', bye: 1, rep: 0 });
  return { matches, n, bye };
}
export const roundLabel = (n, i) => (n <= 2 ? 'Финал' : n <= 4 ? 'Полуфинал' : n <= 8 ? 'Четвертьфинал' : 'Раунд ' + (i + 1));
export const winnerOf = mt => (mt.w === 'a' ? mt.a : mt.w === 'b' ? mt.b : null);
export const roundDone = r => r.matches.every(m => m.w);
// Сколько раундов будет у n игроков (для подсказки при создании)
export function roundsFor(n) { let c = 0; while (n > 1) { n = Math.ceil(n / 2); c++; } return c; }
// Призовой фонд и выплата победителю после комиссии
export function prizeOf(fee, n, feePct) { const pool = fee * n, cut = Math.floor(pool * feePct / 100); return { pool, cut, prize: pool - cut }; }
