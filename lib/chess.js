// Шахматы на сервере: те же правила, что в src/js/chess42.js (клиент), плюс бот и проверка ничьих.
// Доска: массив из 64 клеток, индекс 0 = a8. Заглавные буквы — белые. Роль 'a' = белые, 'b' = чёрные.
const side = p => p !== '.' && p === p.toUpperCase();
const diag = [[1, 1], [-1, 1], [1, -1], [-1, -1]], straight = [[1, 0], [0, 1], [-1, 0], [0, -1]], knights = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]];
const step = (i, x, y) => { const a = i % 8 + x, b = (i >> 3) + y; return a >= 0 && a < 8 && b >= 0 && b < 8 ? a + 8 * b : -1; };
export const start = () => ({ b: [...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'], w: true, rights: 'KQkq', ep: -1, clock: 0 });
function moves(s, i, attack = false) {
  const p = s.b[i], w = side(p), k = p.toLowerCase(), out = [], dir = w ? -1 : 1;
  if (k === 'p') {
    for (const x of [-1, 1]) { const j = step(i, x, dir); if (j >= 0 && (attack || j === s.ep || (s.b[j] !== '.' && side(s.b[j]) !== w))) out.push(j); }
    if (!attack) { const j = step(i, 0, dir); if (j >= 0 && s.b[j] === '.') { out.push(j); if ((i >> 3) === (w ? 6 : 1) && s.b[j + 8 * dir] === '.') out.push(j + 8 * dir); } }
    return out;
  }
  const dirs = k === 'n' ? knights : k === 'b' ? diag : k === 'r' ? straight : [...straight, ...diag];
  for (const [x, y] of dirs) { let j = i; while ((j = step(j, x, y)) >= 0) { if (attack || s.b[j] === '.' || side(s.b[j]) !== w) out.push(j); if (s.b[j] !== '.' || k === 'k' || k === 'n') break; } }
  if (!attack && k === 'k' && i === (w ? 60 : 4) && !threat(s, i, !w)) {
    for (const dx of [-1, 1]) {
      const r = i + (dx === 1 ? 3 : -4), tag = dx === 1 ? 'K' : 'Q';
      if (s.rights.includes(w ? tag : tag.toLowerCase()) && s.b[r] === (w ? 'R' : 'r') && s.b[i + dx] === '.' && s.b[i + 2 * dx] === '.' && (dx === 1 || s.b[i - 3] === '.') && !threat(s, i + dx, !w)) out.push(i + 2 * dx);
    }
  }
  return out;
}
function threat(s, i, w) { for (let j = 0; j < 64; j++) { const p = s.b[j]; if (p !== '.' && side(p) === w && moves(s, j, true).includes(i)) return true; } return false; }
export function apply(s, i, j, prom = 'q') {
  const p = s.b[i], k = p.toLowerCase(), b = s.b.slice(), w = s.w; let rights = s.rights;
  if (k === 'k') rights = rights.replace(w ? /[KQ]/g : /[kq]/g, '');
  for (const [n, c] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (i === n || j === n) rights = rights.replace(c, '');
  if (k === 'k' && Math.abs(j - i) === 2) { const rook = j > i ? i + 3 : i - 4; b[(i + j) / 2] = b[rook]; b[rook] = '.'; }
  if (k === 'p' && j === s.ep) b[j + (w ? 8 : -8)] = '.';
  b[i] = '.'; b[j] = k === 'p' && (j < 8 || j >= 56) ? (w ? prom.toUpperCase() : prom) : p;
  return { b, w: !w, rights, ep: k === 'p' && Math.abs(i - j) === 16 ? (i + j) / 2 : -1, clock: k === 'p' || s.b[j] !== '.' ? 0 : s.clock + 1 };
}
export const check = (s, w = s.w) => threat(s, s.b.indexOf(w ? 'K' : 'k'), !w);
export const legal = (s, i) => (s.b[i] === '.' || side(s.b[i]) !== s.w ? [] : moves(s, i).filter(j => !check(apply(s, i, j), s.w)));
export const allMoves = s => { const out = []; for (let i = 0; i < 64; i++) for (const j of legal(s, i)) out.push([i, j]); return out; };
const key = s => s.b.join('') + (s.w ? 'w' : 'b') + s.rights + s.ep;
const insufficient = s => { const pcs = s.b.filter(x => x !== '.' && x.toLowerCase() !== 'k'); return !pcs.length || (pcs.length === 1 && /[nb]/i.test(pcs[0])); };

/* ---- бот: альфа-бета на 2 полухода + взятия, оценка по материалу и позиции ---- */
const VAL = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 0 };
const center = i => { const x = i % 8, y = i >> 3; return 14 - (Math.abs(3.5 - x) + Math.abs(3.5 - y)) * 4; };
function evalW(s) {
  let v = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]; if (p === '.') continue; const k = p.toLowerCase(), w = side(p);
    let x = VAL[k] + (k === 'n' || k === 'b' ? center(i) : k === 'p' ? (w ? 6 - (i >> 3) : (i >> 3) - 1) * 6 + center(i) / 3 : 0);
    v += w ? x : -x;
  }
  return v;
}
function search(s, depth, alpha, beta) {
  if (depth <= 0) return (s.w ? 1 : -1) * evalW(s);
  const ms = allMoves(s);
  if (!ms.length) return check(s) ? -100000 - depth : 0;
  ms.sort((m1, m2) => (s.b[m2[1]] !== '.' ? VAL[s.b[m2[1]].toLowerCase()] : 0) - (s.b[m1[1]] !== '.' ? VAL[s.b[m1[1]].toLowerCase()] : 0));
  for (const [i, j] of ms) {
    const v = -search(apply(s, i, j), depth - 1, -beta, -alpha);
    if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return alpha;
}
export function botMove(s, level = 2) {
  const ms = allMoves(s); if (!ms.length) return null;
  let best = null, bv = -1e9;
  for (const [i, j] of ms) {
    const v = -search(apply(s, i, j), level - 1, -1e9, 1e9) + Math.random() * 18;
    if (v > bv) { bv = v; best = [i, j]; }
  }
  return best;
}

/* ---- интерфейс для lib/board.js (BG.chess) ---- */
export const CHESS = {
  init: () => { const s = start(); return { ...s, last: null, h: [key(s)], chk: false }; },
  legal: (st, role) => { const s = st; if ((role === 'a') !== s.w) return []; return allMoves(s).map(([i, j]) => i * 64 + j); },
  apply(st, role, mv) {
    if ((role === 'a') !== st.w) throw new Error('Сейчас не твой ход');
    const i = Math.floor(Number(mv.f)), j = Math.floor(Number(mv.t)), prom = ['q', 'r', 'b', 'n'].includes(mv.p) ? mv.p : 'q';
    if (!(i >= 0 && i < 64 && j >= 0 && j < 64) || !legal(st, i).includes(j)) throw new Error('Так ходить нельзя');
    const n = apply(st, i, j, prom), h = [...(st.h || []), key(n)].slice(-120), chk = check(n), any = allMoves(n).length > 0;
    const ns = { ...n, last: [i, j], h, chk };
    let res = null;
    if (!any) res = chk ? role : 'draw';
    else if (n.clock >= 100 || insufficient(n) || h.filter(x => x === key(n)).length >= 3) res = 'draw';
    return { st: ns, res };
  },
  bot(st) { const m = botMove(st, allMoves(st).length > 32 ? 2 : 3); return m ? { f: m[0], t: m[1], p: 'q' } : { f: -1, t: -1 }; },
  pub: st => ({ b: st.b.join(''), w: st.w, last: st.last, chk: !!st.chk, rights: st.rights, ep: st.ep, clock: st.clock }),
};
