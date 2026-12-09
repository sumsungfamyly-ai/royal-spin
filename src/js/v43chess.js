/* v43: шахматы — онлайн-поиск, игра с другом (со встречной ставкой), с ботом и вдвоём на одном телефоне.
   Доска на всю ширину экрана, векторные фигуры, контрастные клетки. Все онлайн-ходы проверяет сервер (lib/chess.js). */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, toast = V.toast;
  var C = typeof Chess42 !== 'undefined' ? Chess42 : null;
  var BASE = '<path d="M24 87h52a4 4 0 0 0 4-4v-3a5 5 0 0 0-5-5H25a5 5 0 0 0-5 5v3a4 4 0 0 0 4 4z"/>';
  var PATH = {
    p: '<circle cx="50" cy="28" r="12"/><path d="M41 42h18l-4 6H45z"/><path d="M35 75c0-12 6-21 15-27 9 6 15 15 15 27z"/>' + BASE,
    r: '<path d="M31 75l3-31h32l3 31z"/><path d="M28 44h44l2-7H26z"/><path d="M27 37V19h10v7h7v-7h12v7h7v-7h10v18z"/><path class="hl" d="M36 55h28M35 65h30"/>' + BASE,
    b: '<circle cx="50" cy="13" r="5.5"/><path d="M50 19c-13 10-17 21-15 31 2 7 7 11 15 11s13-4 15-11c2-10-2-21-15-31z"/><path class="hl" d="M56 31l-10 13M44 37h12"/><path d="M36 61h28l-2 7H38z"/><path d="M37 68h26l6 7H31z"/>' + BASE,
    n: '<path d="M30 75c0-14 7-22 16-28-7 1-12 4-17 2-5-4-1-11 5-16 6-7 11-14 15-20l3-7 5 9c12 4 20 17 20 33 0 11-4 19-5 27z"/><circle class="eye" cx="45" cy="29" r="2.8"/><path class="hl" d="M63 25c4 8 5 17 4 27M33 44l5-3"/>' + BASE,
    q: '<path d="M27 73l-5-38 14 15 6-24 8 22 8-22 6 24 14-15-5 38z"/><circle cx="22" cy="32" r="4.6"/><circle cx="36" cy="24" r="4.6"/><circle cx="50" cy="20" r="4.6"/><circle cx="64" cy="24" r="4.6"/><circle cx="78" cy="32" r="4.6"/><path class="hl" d="M30 64h40"/>' + BASE,
    k: '<path d="M46 5h8v8h8v7h-8v9h-8v-9h-8v-7h8z"/><path d="M50 30c-14 0-25 6-25 16 0 12 9 18 11 29h28c2-11 11-17 11-29 0-10-11-16-25-16z"/><path class="hl" d="M36 62h28M50 30v12"/>' + BASE
  };
  var NAMES = { q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь' };
  var piece = function (p) { if (!p || p === '.') return ''; var w = p === p.toUpperCase(); return '<svg viewBox="0 0 100 100" class="pz43 ' + (w ? 'w' : 'b') + '">' + PATH[p.toLowerCase()] + '</svg>'; };
  var coord = function (i) { return 'abcdefgh'[i % 8] + (8 - (i >> 3)); };
  V.chessPiece = piece;

  /* ---------- доска ---------- */
  function Board(el, onPick) {
    this.el = el; this.flip = false; this.onPick = onPick;
    el.className = 'cb43'; var self = this;
    el.onclick = function (e) { var b = e.target.closest('[data-sq]'); if (b) self.onPick(+b.dataset.sq); };
  }
  Board.prototype.draw = function (o) {
    // o: { b:[64], last:[f,t], sel, targets:[], chk:bool, w:bool, anim:[f,t] }
    var self = this, html = '';
    var kingSq = o.chk ? o.b.indexOf(o.w ? 'K' : 'k') : -1;
    for (var n = 0; n < 64; n++) {
      var i = this.flip ? 63 - n : n, p = o.b[i], dark = ((i >> 3) + i % 8) % 2 === 1, cls = 'sq43' + (dark ? ' d' : ' l');
      if (o.last && o.last.indexOf(i) > -1) cls += ' lm';
      if (i === o.sel) cls += ' sel';
      if (o.targets && o.targets.indexOf(i) > -1) cls += p !== '.' ? ' cap' : ' tg';
      if (i === kingSq) cls += ' chk';
      var lab = '';
      if (n % 8 === 0) lab += '<em class="rk">' + (8 - (i >> 3)) + '</em>';
      if (n >= 56) lab += '<em class="fl">' + 'abcdefgh'[i % 8] + '</em>';
      html += '<button class="' + cls + '" data-sq="' + i + '" aria-label="' + coord(i) + '">' + piece(p) + lab + '</button>';
    }
    var from = null;
    if (o.anim) { var s = this.el.querySelector('[data-sq="' + o.anim[0] + '"]'); from = s && s.getBoundingClientRect(); }
    this.el.innerHTML = html;
    if (o.anim && from) {
      var t = this.el.querySelector('[data-sq="' + o.anim[1] + '"]'), pz = t && t.querySelector('.pz43');
      if (pz) { var r = t.getBoundingClientRect(); t.style.zIndex = 5; anim(pz, [{ transform: 'translate(' + (from.left - r.left) + 'px,' + (from.top - r.top) + 'px) scale(1.08)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }).then(function () { t.style.zIndex = ''; }); }
    }
    void self;
  };
  var parse = function (st) { return { b: (typeof st.b === 'string' ? st.b.split('') : st.b.slice()), w: st.w, rights: st.rights || '', ep: st.ep == null ? -1 : st.ep, clock: st.clock || 0 }; };
  var promoPick = function (white, cb) {
    var w = V.sheet('<h3 class="sht43">Превратить пешку в</h3><div class="prm43">' + ['q', 'r', 'b', 'n'].map(function (k) { return '<button data-p="' + k + '">' + piece(white ? k.toUpperCase() : k) + '<small>' + NAMES[k] + '</small></button>'; }).join('') + '</div>');
    w.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { w.close(); cb(b.dataset.p); }; });
  };

  /* ---------- лобби ---------- */
  var openId = null, localMode = false;
  V.chessOpen = function (id) { openId = id; localMode = false; nav('games'); openGame('chess'); };
  G.chess = G.chess || { t: 'Шахматы', i: '♞', d: '' };
  G.chess.t = 'Шахматы'; G.chess.i = '♞'; G.chess.d = 'онлайн · с другом · с ботом';
  G.chess.r = function () {
    if (openId) { var id = openId; openId = null; return match(id); }
    if (localMode) { localMode = false; return local(); }
    try { RS.set('bg', false); } catch (e) {}
    var root = $('#gbody');
    root.innerHTML = '<div class="card chl43"><div class="chhd43"><span class="chic43">' + piece('N') + '</span><div><h2>Шахматы</h2><small>Классические правила · все ходы проверяет сервер</small></div></div>' +
      '<button class="go go43" id="chon">⚡ Онлайн — найти соперника</button>' +
      '<button class="go go43 sec" id="chfr">👥 Играть с другом</button>' +
      '<div class="ac2"><button class="go go43 sec" id="chbot">🤖 С ботом</button><button class="go go43 sec" id="chloc">📱 Вдвоём на телефоне</button></div>' +
      '<div class="rule43">Онлайн и с другом — на фишки: ты ставишь сумму, соперник соглашается или предлагает меньше. Победа — банк минус ' + (cfg.duelFee || 0) + '%, ничья — ставки возвращаются.</div>' +
      '<h4 class="chh4">Мои партии</h4><div id="chls"><small>Загрузка…</small></div></div>';
    $('#chon').onclick = function () { V.challenge('chess', { mode: 'online' }); };
    $('#chfr').onclick = function () { V.challenge('chess', { mode: 'friend' }); };
    $('#chloc').onclick = function () { localMode = true; G.chess.r(); };
    $('#chbot').onclick = function () {
      V.betSheet('🤖 Шахматы с ботом', 'Ты играешь белыми. Бот ходит сразу после тебя.', 50, null, function (bt, w) {
        w.querySelector('#bok43').disabled = true;
        api('bg_bot', { game: 'chess', bet: bt }).then(function (r) { w.close(); V.chessOpen(r.bg.id); }).catch(function (e) { w.querySelector('#bok43').disabled = false; toast(e.message); });
      });
    };
    api('bg_list').then(function (r) {
      var el = $('#chls'); if (!el) return;
      var list = (r.list || []).filter(function (x) { return x.game === 'chess'; });
      el.innerHTML = list.length ? list.map(function (x) {
        var st = x.status === 'active' ? (x.turn === x.role ? '<b class="ok">твой ход</b>' : 'ход соперника') : x.status === 'pending' ? 'ждёт ответа' : x.w === 'draw' ? 'ничья' : x.w === x.role ? '<b class="ok">победа</b>' : x.w === 'x' ? 'отменена' : '<b class="no">поражение</b>';
        return '<button class="chrow43" data-id="' + x.id + '"><span class="av43">' + E(x.opp.avatar) + '</span><span><b>' + E(x.opp.nick) + (x.opp.bot ? ' <em class="bot43">бот</em>' : '') + '</b><small>' + fm(x.bet) + ' 🪙 · ' + st + '</small></span><i>›</i></button>';
      }).join('') : '<small>Партий пока нет</small>';
      el.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { V.chessOpen(b.dataset.id); }; });
    }).catch(function () { var el = $('#chls'); if (el) el.innerHTML = ''; });
  };

  /* ---------- онлайн-партия ---------- */
  function match(id) {
    var root = $('#gbody'), M = null, O = null, S = null, sel = -1, tg_ = [], busy = false, tok = {}, timer = 0, shownDone = false;
    V.__chessTok = tok;
    root.innerHTML = '<div class="chm43"><div class="chp43 op" id="chpo"></div><div class="cbw43"><div id="chb"></div></div><div class="chp43 me" id="chpm"></div><div class="chst43" id="chs"></div><div class="chbt43" id="chbt"></div></div>';
    var board = new Board($('#chb'), pick);
    var alive = function () { return V.__chessTok === tok && document.getElementById('chb'); };
    function legalFrom(i) { if (!M || M.status !== 'active' || M.turn !== M.role) return []; return (M.legal || []).filter(function (x) { return Math.floor(x / 64) === i; }).map(function (x) { return x % 64; }); }
    function bars() {
      var mine = M.role === 'a', my = M.status === 'active' && M.turn === M.role;
      var o = O || { nick: 'Соперник', avatar: '👤' };
      $('#chpo').innerHTML = '<span class="av43">' + E(o.avatar) + '</span><b>' + E(o.nick) + (o.bot ? ' <em class="bot43">бот</em>' : '') + '</b><small>' + (mine ? 'чёрные' : 'белые') + (o.r ? ' · ' + o.r : '') + '</small>' + (M.status === 'active' && !my ? '<i class="think43"><b></b><b></b><b></b></i>' : '');
      $('#chpm').innerHTML = '<span class="av43">' + E(me.avatar || '😎') + '</span><b>Ты</b><small>' + (mine ? 'белые' : 'чёрные') + ' · банк ' + fm(M.bet * 2) + ' 🪙</small>' + (my ? '<em class="hot">твой ход</em>' : '');
      var s = '';
      if (M.status === 'pending') s = 'Ждём, когда соперник примет вызов';
      else if (M.status === 'done') { var won = M.w === M.role; s = M.w === 'draw' ? '½ Ничья · ставки возвращены' : M.w === 'x' ? 'Партия отменена' : won ? '🏆 Победа! +' + fm(M.bet * 2 - Math.floor(M.bet * 2 * (cfg.duelFee || 0) / 100) - M.bet) + ' 🪙' : 'Поражение · −' + fm(M.bet) + ' 🪙'; }
      else s = (my ? 'Твой ход' : 'Ход соперника') + (S && S.chk ? ' · <b class="no">шах!</b>' : '') + (M.st && M.st.last ? ' · ' + coord(M.st.last[0]) + '→' + coord(M.st.last[1]) : '');
      $('#chs').innerHTML = s;
      var bt = '';
      if (M.status === 'active') { bt = '<button class="sec43" id="chr">🏳 Сдаться</button>'; if (!my && !(O && O.bot) && Date.now() - (M.mv || Date.now()) > 600000) bt += '<button class="sec43" id="chc">Соперник пропал — забрать победу</button>'; }
      else if (M.status === 'done') bt = '<button class="go go43" id="chre">🔁 Реванш</button><button class="sec43" id="chx">К лобби</button>';
      $('#chbt').innerHTML = bt;
      var on = function (q, f) { var e = $(q); if (e) e.onclick = f; };
      on('#chr', function () { tg.showConfirm('Сдаться? Ставка достанется сопернику.', function (ok) { if (ok) send('bg_resign', {}); }); });
      on('#chc', function () { send('bg_claim', {}); });
      on('#chx', function () { G.chess.r(); });
      on('#chre', function () { if ((O && O.bot)) { api('bg_bot', { game: 'chess', bet: M.bet }).then(function (r) { V.chessOpen(r.bg.id); }).catch(function (e) { toast(e.message); }); } else { var oid = O && O.id; V.challenge('chess', oid ? { friend: oid, nick: O.nick, bet: M.bet } : { mode: 'online', bet: M.bet }); } });
      try { RS.set('bg', M.status === 'active'); } catch (e) {}
    }
    function draw(animMv) { board.flip = M.role === 'b'; board.draw({ b: S.b, last: M.st && M.st.last, sel: sel, targets: tg_, chk: S.chk, w: S.w, anim: animMv }); }
    function take(r, animMv) {
      if (!r || !r.bg) return; var prevLast = M && M.st && M.st.last ? M.st.last.join() : '';
      M = r.bg; if (r.opp) O = r.opp; S = M.st ? Object.assign(parse(M.st), { chk: M.st.chk }) : { b: Array(64).fill('.'), w: true, chk: false };
      sel = -1; tg_ = [];
      var nl = M.st && M.st.last ? M.st.last.join() : '';
      draw(animMv || (nl && nl !== prevLast ? M.st.last : null)); bars();
      if (nl && nl !== prevLast && !animMv) { try { snd('tick'); } catch (e) {} if (M.turn === M.role) buzz('medium'); }
      if (M.status === 'done' && !shownDone) { shownDone = true; var won = M.w === M.role; try { won ? (boom(), snd('win')) : M.w !== 'draw' && snd('lose'); } catch (e) {} api('me').then(function (x) { setMe(x.me); }).catch(function () {}); }
    }
    function send(action, extra) {
      if (busy) return Promise.resolve(); busy = true;
      return api(action, Object.assign({ id: id }, extra)).then(function (r) { if (alive()) take(r); }).catch(function (e) { toast(e.message); if (alive()) refresh(); }).then(function () { busy = false; });
    }
    function pick(i) {
      if (!M || M.status !== 'active' || M.turn !== M.role || busy) { if (M && M.status === 'active' && M.turn !== M.role) toast('Сейчас ход соперника'); return; }
      if (tg_.indexOf(i) > -1) {
        var f = sel, p = S.b[f], last = (i >> 3) === 0 || (i >> 3) === 7;
        var go = function (pr) {
          // мгновенно показываем свой ход, сервер подтверждает
          if (C) { var ns = C.apply(S, f, i, pr || 'q'); S = Object.assign(ns, { chk: C.check(ns) }); }
          var mv = [f, i]; sel = -1; tg_ = []; M.turn = M.role === 'a' ? 'b' : 'a'; M.st = Object.assign({}, M.st, { last: mv });
          draw(mv); bars(); try { snd('tick'); } catch (e) {}
          busy = true; var t0 = Date.now();
          api('bg_move', { id: id, mv: { f: f, t: i, p: pr || 'q' } }).then(function (r) {
            var wait = Math.max(0, (O && O.bot ? 650 : 0) - (Date.now() - t0));
            setTimeout(function () { busy = false; if (alive()) take(r); schedule(); }, wait);
          }).catch(function (e) { busy = false; toast(e.message); buzz('err'); refresh(); });
        };
        if (p && p.toLowerCase() === 'p' && last) promoPick(p === 'P', go); else go();
        return;
      }
      var t = legalFrom(i);
      if (t.length) { sel = i; tg_ = t; buzz(); } else { sel = -1; tg_ = []; if (S.b[i] !== '.') { var w = S.b[i] === S.b[i].toUpperCase(); if (w !== (M.role === 'a')) toast('Это фигура соперника'); else toast('Этой фигурой ходить некуда'); } }
      draw();
    }
    function refresh() { return api('bg_state', { id: id }).then(function (r) { if (alive()) take(r); }); }
    function schedule() {
      clearTimeout(timer); if (!alive() || !M) return;
      var my = M.status === 'active' && M.turn === M.role, wait = M.status === 'done' ? 0 : my ? 4000 : 1300;
      if (!wait) return;
      timer = setTimeout(function () {
        if (!alive()) return; if (busy || document.hidden) return schedule();
        api('bg_state', { id: id, rev: M.rev, cn: 0 }).then(function (r) { if (alive() && !r.same) take(r); }).catch(function () {}).then(schedule);
      }, wait);
    }
    refresh().then(schedule).catch(function (e) { root.innerHTML = '<div class="card"><div class="msg lose">' + E(e.message) + '</div></div>'; });
  }

  /* ---------- вдвоём на одном телефоне ---------- */
  function local() {
    if (!C) return;
    var key = 'rs.chess42.' + me.id, s = C.start(), last = [], hist = [], sel = -1, tg_ = [], flip = false, over = false;
    try { var v = JSON.parse(localStorage.getItem(key)); if (v && v.s && v.s.b && v.s.b.length === 64) { s = v.s; last = v.last || []; hist = v.history || []; } } catch (e) {}
    var pos = function () { return s.b.join('') + s.w + s.rights + s.ep; };
    if (!hist.length) hist = [pos()];
    var root = $('#gbody');
    root.innerHTML = '<div class="chm43"><div class="chst43" id="chs"></div><div class="cbw43"><div id="chb"></div></div><div class="chbt43"><button class="sec43" id="chf">↻ Развернуть</button><button class="sec43" id="chn">Новая партия</button><button class="sec43" id="chx">К лобби</button></div></div>';
    var board = new Board($('#chb'), pick);
    function status() {
      var any = s.b.some(function (_, i) { return C.legal(s, i).length; }), chk = C.check(s), pcs = s.b.filter(function (x) { return x !== '.' && x.toLowerCase() !== 'k'; });
      var dr = s.clock >= 100 || hist.filter(function (x) { return x === pos(); }).length >= 3 || !pcs.length || (pcs.length === 1 && /[nb]/i.test(pcs[0]));
      over = !any || dr;
      $('#chs').innerHTML = !any ? (chk ? '🏆 Мат · победили ' + (s.w ? 'чёрные' : 'белые') : '½ Пат · ничья') : dr ? '½ Ничья' : (s.w ? '⚪ Ход белых' : '⚫ Ход чёрных') + (chk ? ' · <b class="no">шах!</b>' : '');
      return chk;
    }
    function draw(a) { var chk = status(); board.flip = flip; board.draw({ b: s.b, last: last, sel: sel, targets: tg_, chk: chk, w: s.w, anim: a }); }
    function pick(i) {
      if (over) return;
      if (tg_.indexOf(i) > -1) {
        var f = sel, p = s.b[f], go = function (pr) { s = C.apply(s, f, i, pr || 'q'); last = [f, i]; sel = -1; tg_ = []; hist.push(pos()); try { localStorage.setItem(key, JSON.stringify({ s: s, last: last, history: hist })); } catch (e) {} draw(last); try { snd('tick'); } catch (e) {} };
        if (p.toLowerCase() === 'p' && ((i >> 3) === 0 || (i >> 3) === 7)) promoPick(p === 'P', go); else go(); return;
      }
      var t = C.legal(s, i); sel = t.length ? i : -1; tg_ = t; draw();
    }
    $('#chf').onclick = function () { flip = !flip; draw(); };
    $('#chx').onclick = function () { G.chess.r(); };
    $('#chn').onclick = function () { tg.showConfirm('Начать новую партию?', function (ok) { if (!ok) return; s = C.start(); last = []; hist = [pos()]; sel = -1; tg_ = []; try { localStorage.removeItem(key); } catch (e) {} draw(); }); };
    draw();
  }
})();
