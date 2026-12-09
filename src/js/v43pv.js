/* v44: экран дуэли.
   С живым соперником — «пополам»: снизу твоя игра и нужные кнопки, сверху игра соперника вживую.
   С ботом — по очереди: жребий решает, кто первый, на весь экран показывается поле того, кто сейчас ходит, потом второго. */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, toast = V.toast;
  var SUIT = ['♠', '♥', '♦', '♣'], RN = function (r) { return r === 1 || r === 14 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r); };
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var UPG = [1.5, 2, 3, 5, 10];
  var BBS = [[[0,0]],[[0,0],[0,1]],[[0,0],[1,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],[[0,0],[1,0],[1,1]],[[0,0],[0,1],[1,0]],[[0,0],[0,1],[0,2],[0,3]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[1,1]],[[0,1],[1,0],[1,1]],[[0,0],[1,0],[2,0],[2,1]],[[0,0],[0,1],[0,2],[1,0]]];
  var VERB = { slots: '\uD83C\uDFB0 Крутить барабаны', dice: '\uD83C\uDFB2 Бросить кубики', roulette: '\uD83C\uDFA1 Запустить шарик', wheel: '\uD83C\uDF81 Крутить колесо', plinko: '\uD83D\uDD2E Бросить шар', card: '\uD83C\uDFB4 Тянуть карту', upgrader: '⬆️ Крутить стрелку' };
  var HOW = { slots: 'Комбинация лучше, чем у соперника — раунд твой', dice: 'Сумма больше — раунд твой', roulette: 'Число больше — раунд твой', wheel: 'Приз больше — раунд твой', plinko: 'Множитель больше — раунд твой', card: 'Карта старше — раунд твой', flip: 'Угадал сторону, а соперник нет — раунд твой', rps: 'Камень бьёт ножницы, ножницы — бумагу, бумага — камень',
    upgrader: 'Стрелка в зелёном — попал. Попал с бо́льшим множителем — раунд твой',
    mines: 'Больше кристаллов — победа', hilo: 'Больше угаданных карт — победа', chicken: 'Больше полос — победа', blackjack: 'Набери больше, но не больше 21', crash: 'Забери позже соперника, но до взрыва', blockblast: 'Ставь фигуры на своё поле, собирай линии. Больше очков за 15 ходов — победа', sector: 'Жмите на курок по очереди. Кому выпадет патрон — проиграл' };
  var P = null, uid = 0;

  function card(c, cls) { var red = c.s === 1 || c.s === 2; return '<span class="pc43' + (red ? ' red' : '') + (cls ? ' ' + cls : '') + '"><b>' + RN(c.r) + '</b><i>' + SUIT[c.s] + '</i></span>'; }
  function die(n) { return '<span class="die43">' + Array.from({ length: 9 }, function (_, i) { return '<i' + (PIPS[n].indexOf(i) > -1 ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  function sym(s) { return window.__slotSticker ? window.__slotSticker(s) : s; }
  function rps(m) { return window.__rpsSvg && window.__rpsSvg[m] ? window.__rpsSvg[m] : { r: '✊', p: '✋', s: '✌️' }[m]; }
  function coin(face) { return '<span class="pcoin43 ' + face + '">' + (V.coinFace ? V.coinFace(face === 'heads', 'pvc' + (uid++)) : (face === 'heads' ? '♛' : '♠')) + '</span>'; }
  var SIDE = function (f) { return f === 'heads' ? 'Корона' : 'Пика'; };
  var chance = function (m) { return Math.round((100 - (cfg.edge == null ? 3 : cfg.edge)) / m * 10) / 10; };

  /* ---------- апгрейдер: круглый циферблат со стрелкой ---------- */
  function dial() {
    var t = '';
    for (var i = 0; i < 40; i++) t += '<line x1="60" y1="5" x2="60" y2="' + (i % 5 ? 9 : 12) + '" transform="rotate(' + i * 9 + ' 60 60)"/>';
    return '<div class="upd44"><svg viewBox="0 0 120 120"><g class="tk">' + t + '</g><circle class="bg" cx="60" cy="60" r="46"/><circle class="arc" cx="60" cy="60" r="46" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 60 60)"/>' +
      '<circle class="in" cx="60" cy="60" r="36"/><g class="ndl"><path d="M60 60L56.5 52 60 13 63.5 52z"/><circle cx="60" cy="60" r="6.5"/><circle class="hub" cx="60" cy="60" r="2.6"/></g></svg>' +
      '<div class="updc"><b>x2</b><small>шанс 48.5%</small></div></div>';
  }
  function dialSet(el, mult, ch, txt, sub) {
    if (!el) return; var arc = el.querySelector('.arc'); if (arc) arc.setAttribute('stroke-dasharray', (ch || 0) + ' ' + (100 - (ch || 0)));
    var c = el.querySelector('.updc'); if (c) c.innerHTML = '<b>' + (txt != null ? txt : 'x' + mult) + '</b><small>' + (sub != null ? sub : 'шанс ' + ch + '%') + '</small>';
  }
  function dialSpin(el, ang, ms) {
    var n = el && el.querySelector('.ndl'); if (!n) return Promise.resolve();
    var from = +n.dataset.a || 0, end = Math.ceil(from / 360) * 360 + 360 * 4 + ang; n.dataset.a = end % 360;
    n.style.transform = 'rotate(' + end + 'deg)';
    return anim(n, [{ transform: 'rotate(' + from + 'deg)' }, { transform: 'rotate(' + end + 'deg)' }], { duration: ms || 2200, easing: 'cubic-bezier(.12,.62,.1,1)' });
  }

  /* ---------- раунды: итог одного действия ---------- */
  function showD(g, d) {
    if (!d) return '<div class="rq43">?</div>';
    if (d.hidden) return '<div class="rq43 ready">✓<small>сделал выбор</small></div>';
    if (g === 'slots') return '<div class="rsl43 ' + d.kind + '">' + d.reels.map(function (s) { return '<span>' + sym(s) + '</span>'; }).join('') + '</div><small class="rcap44">' + (d.kind === 'triple' ? 'Три в ряд!' : d.kind === 'pair' ? 'Пара' : 'Без совпадений') + '</small>';
    if (g === 'dice') return '<div class="rdc43">' + die(d.d[0]) + die(d.d[1]) + '<b>' + (d.d[0] + d.d[1]) + '</b></div>';
    if (g === 'roulette') return '<div class="rrl43"><span class="ball43 ' + d.color + '">' + d.n + '</span></div>';
    if (g === 'wheel') return '<div class="rwh43"><b>' + fm(d.prize) + '</b><small>приз</small></div>';
    if (g === 'plinko') return '<div class="rpl43"><b>x' + d.mult + '</b><small>лунка ' + (d.slot + 1) + '</small></div>';
    if (g === 'card') return '<div class="rcd43">' + card({ r: d.r, s: d.s }, 'big') + '</div>';
    if (g === 'flip') return '<div class="rfl43">' + coin(d.coin) + '<small>ставил на «' + SIDE(d.side) + '» · ' + (d.side === d.coin ? '<b class="ok">угадал</b>' : '<b class="no">мимо</b>') + '</small></div>';
    if (g === 'rps') return '<div class="rrp43">' + rps(d.move) + '</div>';
    return '';
  }
  function rolling(g) {
    if (g === 'slots') return '<div class="rsl43 spin"><span>' + sym('\uD83C\uDF52') + '</span><span>' + sym('\uD83D\uDC8E') + '</span><span>' + sym('7️⃣') + '</span></div>';
    if (g === 'dice') return '<div class="rdc43 spin">' + die(3) + die(5) + '</div>';
    if (g === 'roulette') return '<div class="rrl43 spin"><span class="whl43"></span></div>';
    if (g === 'wheel') return '<div class="rwh43 spin"><span class="whl43 w2"></span></div>';
    if (g === 'plinko') return '<div class="rpl43 spin"><span class="pball43"></span></div>';
    if (g === 'card') return '<div class="rcd43 spin"><span class="pc43 back big"></span></div>';
    if (g === 'flip') return '<div class="rfl43 spin">' + coin('heads') + '</div>';
    if (g === 'rps') return '<div class="rrp43 spin">' + rps('r') + '</div>';
    return '<div class="rq43">…</div>';
  }
  function idle(g, mine) { return '<div class="idle44">' + rolling(g) + '<small>' + (mine ? 'Твой ход — жми кнопку ниже' : 'Ждём ход соперника') + '</small></div>'; }

  /* ---------- построение экрана ---------- */
  V.pvOpen = function (id) {
    if (P && P.id === id && document.getElementById('pv43')) return;
    V.pvClose(true);
    P = { id: id, v: null, rev: -1, off: 0, names: {}, shown: {}, spin: {}, timer: 0, raf: 0, resShown: false, busy: false, sel: { side: 'heads', move: 'r', mult: 2 }, focus: null, hold: 0, ft: 0, toss: false, bb: { sel: -1 }, seen: {}, upHold: {}, ut: {}, histN: null };
    var w = document.createElement('div'); w.id = 'pv43'; w.className = 'pv43 enter';
    w.innerHTML = '<div class="pvh43 op" id="pvop"><div class="pvbar43" id="pvbo"></div><div class="pvst43" id="pvso"><div class="pvload43">Загрузка…</div></div></div>' +
      '<div class="pvmid43" id="pvmid"></div>' +
      '<div class="pvh43 me" id="pvme"><div class="pvst43" id="pvsm"></div><div class="pvac43" id="pvac"></div><div class="pvbar43" id="pvbm"></div></div>' +
      '<div class="pvturn44" id="pvturn"></div>' +
      '<button class="pvfl43" id="pvfl" aria-label="Сдаться">\uD83C\uDFF3</button>';
    document.body.appendChild(w); document.body.classList.add('pvon43');
    try { tg.enableClosingConfirmation(); } catch (e) {}
    setTimeout(function () { w.classList.remove('enter'); }, 900);
    w.querySelector('#pvfl').onclick = function () {
      if (!P || !P.v || P.v.status !== 'active') return V.pvClose();
      tg.showConfirm('Сдаться? Ставка достанется сопернику.', function (ok) { if (ok) api('pv_resign', { id: P.id }).then(apply).catch(function (e) { toast(e.message); }); });
    };
    poll();
  };
  V.pvClose = function (silent) {
    if (!P) return; clearTimeout(P.timer); clearTimeout(P.ft); clearTimeout(P.ut.me); clearTimeout(P.ut.op); cancelAnimationFrame(P.raf); P = null;
    var t = document.getElementById('toss44'); if (t) t.remove();
    var w = document.getElementById('pv43'); if (w) { if (silent) w.remove(); else { w.classList.add('out'); setTimeout(function () { w.remove(); }, 380); } }
    document.body.classList.remove('pvon43'); try { tg.disableClosingConfirmation(); } catch (e) {}
  };
  function poll() {
    if (!P) return; clearTimeout(P.timer); var id = P.id;
    api('pv_state', { id: id, rev: P.rev }).then(function (r) { if (P && P.id === id) apply(r); }).catch(function (e) { if (P && P.id === id && /не найдена/.test(e.message)) { toast(e.message); V.pvClose(); } }).then(function () {
      if (!P || P.id !== id) return; var v = P.v, fast = v && v.status === 'active' && (v.game === 'crash' || v.kind === 'turn' || v.kind === 'rounds' || v.seq || (v.kind === 'run' && v.me && v.me.done));
      P.timer = setTimeout(poll, !v ? 900 : v.status !== 'active' ? 4000 : fast ? 650 : 900);
    });
  }
  function apply(r) {
    if (!P || !r) return;
    if (r.now) P.off = r.now - Date.now();
    if (r.me) try { setMe(r.me); } catch (e) {}
    if (r.same || !r.pv) return;
    if (r.names) P.names = r.names;
    var prev = P.v; P.v = r.pv; P.rev = r.pv.rev; render(prev);
  }
  var snow = function () { return Date.now() + (P ? P.off : 0); };
  function act(a, inp) {
    if (!P || P.busy) return; P.busy = true; var id = P.id;
    return api('pv_act', { id: id, act: a, inp: inp || {} }).then(function (r) { if (P && P.id === id) apply(r); }).catch(function (e) { toast(e.message); buzz('err'); if (P && P.v) { P.spin.me = 0; P.shown.me = null; var ac = document.getElementById('pvac'); if (ac) ac.dataset.sig = ''; render(P.v); } }).then(function () { if (P) P.busy = false; });
  }
  function oppName() { if (!P) return {}; var ks = Object.keys(P.names || {}), mid = String(me.id), k = ks.filter(function (x) { return x !== mid; })[0]; return (P.names || {})[k] || { n: 'Соперник', av: '\uD83D\uDC64' }; }

  /* ---------- жребий: кто ходит первым ---------- */
  function toss(v) {
    if (P.toss) return; P.toss = true;
    var left = v.t0 + v.toss - snow(); if (left < 900) return;
    var o = oppName(), meFirst = v.first === 'me';
    var d = document.createElement('div'); d.id = 'toss44'; d.className = 'toss44';
    d.innerHTML = '<div class="tsc44"><small>Жребий</small><h3>Кто ходит первым?</h3><div class="tsst44"><div class="tscn44"><div class="tsf44 a"><span>' + E(me.avatar || '\uD83D\uDE0E') + '</span><b>Ты</b></div><div class="tsf44 b"><span>' + E(o.av) + '</span><b>' + E(o.n) + '</b></div></div></div><p id="tsr44">Монетка в воздухе…</p></div>';
    document.body.appendChild(d);
    var c = d.querySelector('.tscn44'), spin = left > 2200 ? 1500 : Math.max(500, left - 800), end = 360 * 5 + (meFirst ? 0 : 180);
    anim(c, [{ transform: 'translateY(0) rotateY(0)' }, { transform: 'translateY(-60px) rotateY(' + end / 2 + 'deg)', offset: .5 }, { transform: 'translateY(0) rotateY(' + end + 'deg)' }], { duration: spin, easing: 'cubic-bezier(.3,.6,.4,1)' }).then(function () {
      c.style.transform = 'rotateY(' + (meFirst ? 0 : 180) + 'deg)';
      var t = d.querySelector('#tsr44'); if (t) t.innerHTML = 'Первым ходит: <b>' + (meFirst ? 'Ты' : E(o.n)) + '</b>' + (v.kind === 'rounds' ? '<small>дальше начинаете по очереди</small>' : '');
      d.classList.add('done'); buzz(meFirst ? 'ok' : 'medium');
    });
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 320); }, Math.max(1200, left - 250));
  }

  /* ---------- игра по очереди: показываем поле того, кто ходит ---------- */
  function focusTo(want, why) {
    var w = document.getElementById('pv43'); if (!w || !P) return;
    var now = Date.now();
    if (P.focus === want) return;
    if (now < P.hold && P.focus) { clearTimeout(P.ft); P.ft = setTimeout(function () { if (P && P.v) render(P.v); }, P.hold - now + 40); return; }
    var first = P.focus == null; P.focus = want;
    w.classList.toggle('fo', want === 'op'); w.classList.toggle('fm', want === 'me');
    if (!first || why) turnBanner(want === 'me' ? 'Твой ход' : 'Ходит ' + oppName().n, why || '');
    if (want === 'me' && !first) buzz('medium');
  }
  function turnBanner(t, sub) {
    var b = document.getElementById('pvturn'); if (!b) return;
    b.innerHTML = '<b>' + E(t) + '</b>' + (sub ? '<small>' + sub + '</small>' : '');
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  }
  var holdFor = function (ms) { if (P) P.hold = Math.max(P.hold, Date.now() + ms); };

  function render(prev) {
    var v = P.v, w = document.getElementById('pv43'); if (!w) return;
    w.dataset.g = v.game; w.dataset.k = v.kind; w.classList.toggle('seq43', !!v.seq);
    if ((v.seq || v.kind === 'turn') && v.status === 'active') toss(v);
    var o = oppName(), fee = Math.floor(v.bet * 2 * (cfg.duelFee || 0) / 100);
    var sc = v.kind === 'rounds' ? v.r.sc : null;
    var dots = function (who) { if (!sc) return ''; var n = v.r.need; return '<span class="dots43">' + Array.from({ length: n }, function (_, i) { return '<i' + (sc[who] > i ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; };
    var st = function (who) {
      if (v.kind === 'run') { var s = v[who]; if (!s) return ''; if (s.done) return s.v > 0 ? '<em class="ok">итог ' + runScore(v.game, s) + '</em>' : '<em class="no">' + (v.game === 'blackjack' ? 'перебор' : v.game === 'crash' ? 'не успел' : 'проиграл забег') + '</em>'; return v.seq && v.cur !== who ? '<em>ждёт</em>' : '<em class="hot">играет…</em>'; }
      if (v.kind === 'turn') return v.rv.turn === who && v.status === 'active' ? '<em class="hot">ход</em>' : '';
      if (v.seq && v.status === 'active') return v.r.turn === who ? '<em class="hot">ходит</em>' : '';
      return '';
    };
    w.querySelector('#pvbo').innerHTML = '<span class="av43">' + E(o.av) + '</span><b>' + E(o.n) + (o.bot ? ' <em class="bot43">бот</em>' : '') + '</b>' + dots('op') + st('op');
    w.querySelector('#pvbm').innerHTML = '<span class="av43">' + E(me.avatar || '\uD83D\uDE0E') + '</span><b>Ты</b>' + dots('me') + st('me');
    w.querySelector('#pvmid').innerHTML = '<span class="bank43">\uD83C\uDFC6 ' + fm(v.bet * 2 - fee) + ' \uD83E\uDE99</span><span class="pvg43">' + E(v.name) + (v.seq ? ' · по очереди' : '') + '</span><span class="tm43" id="pvtm"></span>';
    w.querySelector('#pvfl').hidden = v.status !== 'active';
    if (v.kind === 'rounds') renderRounds(prev);
    else if (v.kind === 'run') renderRun(prev);
    else renderTurn(prev);
    timerLoop();
    if (v.status === 'done' && !P.resShown) { P.resShown = true; setTimeout(showResult, v.kind === 'turn' ? 2600 : v.game === 'upgrader' ? 2700 : 1500); }
  }
  function runScore(g, s) { return g === 'mines' ? s.v + ' \uD83D\uDC8E' : g === 'blackjack' ? (s.v === 22 ? 'блэкджек' : s.v) : g === 'crash' ? 'x' + s.v : g === 'blockblast' ? s.v + ' очк.' : s.v + (g === 'chicken' ? ' пол.' : ' верн.'); }
  function timerLoop() {
    cancelAnimationFrame(P.raf);
    var step = function () {
      if (!P || !P.v) return; var v = P.v, el = document.getElementById('pvtm'), now = snow();
      if (el) {
        var mine = !v.seq || (v.kind === 'rounds' ? v.r.turn === 'me' : true);
        var dl = v.status !== 'active' || !mine ? 0 : v.kind === 'rounds' ? v.r.dl : v.kind === 'turn' ? v.rv.dl : 0, t = dl ? Math.max(0, Math.ceil((dl - now) / 1000)) : 0;
        el.textContent = t ? '⏱ ' + t + ' с' : ''; el.classList.toggle('low', t > 0 && t <= 5);
      }
      if (v.game === 'crash') crashFrame(now);
      P.raf = requestAnimationFrame(step);
    };
    P.raf = requestAnimationFrame(step);
  }

  /* ---------- раунды ---------- */
  function renderRounds(prev) {
    var v = P.v, g = v.game, R = v.r, w = document.getElementById('pv43');
    if (P.histN != null && R.hist.length > P.histN) { P.upHold.me = P.upHold.op = Date.now() + 2600; holdFor(2200); }
    P.histN = R.hist.length;
    ['me', 'op'].forEach(function (who) {
      var box = w.querySelector(who === 'me' ? '#pvsm' : '#pvso');
      if (!box.querySelector('.rnd43')) box.innerHTML = '<div class="rnd43"><div class="rshow43"></div><div class="rlog43"></div></div>';
      var last = R.hist[R.hist.length - 1], show = box.querySelector('.rshow43'), item = null, rn = 0, mark = '';
      if (R.cur[who]) { item = R.cur[who]; rn = R.n; }
      else if (last) { item = last[who]; rn = R.hist.length; mark = last.w === who ? '<span class="rw43 win">+1</span>' : last.w ? '<span class="rw43 lose">−1</span>' : '<span class="rw43 tie">ничья</span>'; }
      if (g === 'upgrader') upRound(who, show, R);
      else if (!item) {
        if (P.shown[who] !== 'w') { P.shown[who] = 'w'; show.innerHTML = idle(g, who === 'me'); }
      } else {
        var key = rn + (item.hidden ? 'h' : '');
        if (P.shown[who] !== key) {
          P.shown[who] = key; var html = showD(g, item) + mark;
          if (item.hidden) show.innerHTML = html;
          else {
            if (!P.spin[who]) { show.innerHTML = rolling(g); P.spin[who] = Date.now(); }
            var wait = Math.max(120, (g === 'rps' ? 700 : 1050) - (Date.now() - P.spin[who]));
            holdFor(wait + 1500);
            (function (k, h) { setTimeout(function () { if (!P || P.shown[who] !== k) return; P.spin[who] = 0; show.innerHTML = h; anim(show.firstChild, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); if (who === 'me') V.buzz('medium'); }, wait); })(key, html);
          }
        } else if (mark && !P.spin[who] && !show.querySelector('.rw43')) { show.insertAdjacentHTML('beforeend', mark); anim(show.lastChild, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380 }); }
      }
      box.querySelector('.rlog43').innerHTML = R.hist.map(function (h, i) { return '<i class="' + (h.w === who ? 'w' : h.w ? 'l' : 't') + '" title="Раунд ' + (i + 1) + '"></i>'; }).join('');
    });
    if (v.seq && v.status === 'active') focusTo(R.turn, R.turn === 'me' && R.cur.op ? 'Соперник уже сходил — теперь ты' : R.turn === 'op' && R.cur.me ? 'Ты сходил — теперь он' : R.n > 1 ? 'Раунд ' + R.n : '');
    var ac = w.querySelector('#pvac'), can = v.status === 'active' && !R.cur.me && (!v.seq || R.turn === 'me');
    var sig = g + ':' + can + ':' + R.n + ':' + v.status + ':' + (R.turn || '');
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    if (!can) { ac.innerHTML = '<div class="wait43">' + (v.seq && !R.cur.me ? 'Раунд ' + R.n + ' · сейчас ходит ' + E(oppName().n) + ', потом ты' : 'Раунд ' + R.n + ' · ждём соперника…') + '</div>'; return; }
    var head = '<div class="how43">Раунд ' + R.n + ' · ' + HOW[g] + '</div>';
    if (g === 'flip') ac.innerHTML = head + '<div class="ac2">' + '<button class="go go43" data-a="heads">' + coin('heads') + ' Корона</button><button class="go go43" data-a="tails">' + coin('tails') + ' Пика</button></div>';
    else if (g === 'rps') ac.innerHTML = head + '<div class="ac3">' + ['r', 'p', 's'].map(function (m) { return '<button class="go go43 hand43" data-a="' + m + '">' + rps(m) + '</button>'; }).join('') + '</div>';
    else if (g === 'upgrader') ac.innerHTML = '<div class="how43">Раунд ' + R.n + ' · 1) выбери множитель 2) крути 3) стрелка в зелёном = попал</div><div class="upc43">' + UPG.map(function (m) { return '<button data-m="' + m + '"' + (P.sel.mult === m ? ' class="on"' : '') + '>x' + m + '<small>' + chance(m) + '%</small></button>'; }).join('') + '</div><button class="go go43" data-a="go">' + VERB.upgrader + '</button>';
    else ac.innerHTML = head + '<button class="go go43" data-a="go">' + VERB[g] + '</button>';
    ac.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { P.sel.mult = +b.dataset.m; ac.querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === b); }); var d = document.querySelector('#pvsm .upd44'); if (d && !(P.v.r.cur.me)) dialSet(d, P.sel.mult, chance(P.sel.mult)); buzz(); }; });
    ac.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a, inp = g === 'flip' ? { side: a } : g === 'rps' ? { move: a } : g === 'upgrader' ? { mult: P.sel.mult } : {};
        ac.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        if (g !== 'upgrader') { var show = document.querySelector('#pvsm .rshow43'); if (show) show.innerHTML = rolling(g); P.spin.me = Date.now(); }
        buzz('medium'); act('roll', inp);
      };
    });
  }
  // апгрейдер в дуэли: свой циферблат всегда на экране, стрелка крутится и останавливается в зелёном или мимо
  function upMark(who, show, R) {
    var last = R.hist[R.hist.length - 1];
    if (!last || P.shown[who] !== 'u' + R.hist.length || show.querySelector('.rw43') || P.spin[who]) return;
    show.insertAdjacentHTML('beforeend', last.w === who ? '<span class="rw43 win">+1</span>' : last.w ? '<span class="rw43 lose">−1</span>' : '<span class="rw43 tie">ничья</span>');
    anim(show.lastChild, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380 });
  }
  function upRound(who, show, R) {
    var d = show.querySelector('.upd44');
    if (!d) { show.innerHTML = dial() + '<div class="uplab44"></div>'; d = show.querySelector('.upd44'); P.shown[who] = null; }
    var lab = show.querySelector('.uplab44'), mine = who === 'me', last = R.hist[R.hist.length - 1];
    var item = R.cur[who], rn = R.n;
    if (!item && last && P.seen[who] !== 'u' + R.hist.length && P.shown[who] !== 'u' + R.hist.length) { item = last[who]; rn = R.hist.length; }   // итог прошлого раунда ещё не показан
    if (!item) {
      if (P.spin[who]) return;
      var hold = (P.upHold[who] || 0) - Date.now();
      if (hold > 0) { upMark(who, show, R); clearTimeout(P.ut[who]); P.ut[who] = setTimeout(function () { if (P && P.v) render(P.v); }, hold + 30); return; }
      if (P.shown[who] === 'w') return; P.shown[who] = 'w'; d.classList.remove('hit', 'miss'); var om = show.querySelector('.rw43'); if (om) om.remove();
      if (P.v.status !== 'active') return;
      if (mine) { dialSet(d, P.sel.mult, chance(P.sel.mult)); lab.innerHTML = 'Выбери множитель внизу и жми «Крутить»'; }
      else { dialSet(d, 0, 0, '?', 'выбирает'); lab.innerHTML = 'Ждём ход соперника'; }
      return;
    }
    if (item.hidden) return;
    var key = 'u' + rn;
    if (P.shown[who] === key) { upMark(who, show, R); return; }
    P.shown[who] = key; var x = item.d; P.spin[who] = 1; d.classList.remove('hit', 'miss');
    var old = show.querySelector('.rw43'); if (old) old.remove();
    dialSet(d, x.mult, x.ch); lab.innerHTML = 'Стрелка крутится…'; holdFor(3800);
    var tick = setInterval(function () { try { snd('tick'); } catch (e) {} }, 260);
    dialSpin(d, x.ang, 2200).then(function () {
      clearInterval(tick); if (!P) return; P.spin[who] = 0; P.seen[who] = key; P.upHold[who] = Date.now() + 2600;
      d.classList.add(x.hit ? 'hit' : 'miss'); dialSet(d, x.mult, x.ch, x.hit ? 'x' + x.mult : '✕', x.hit ? 'попал!' : 'мимо');
      lab.innerHTML = x.hit ? '<b class="ok">Попал в зелёное с x' + x.mult + '</b>' : '<b class="no">Мимо (ставил x' + x.mult + ')</b>';
      if (mine) { buzz(x.hit ? 'ok' : 'err'); try { snd(x.hit ? 'win' : 'lose'); } catch (e) {} }
      if (P.v) render(P.v);
    });
  }

  /* ---------- забеги ---------- */
  function renderRun(prev) {
    var v = P.v, g = v.game, w = document.getElementById('pv43');
    ['me', 'op'].forEach(function (who) {
      var box = w.querySelector(who === 'me' ? '#pvsm' : '#pvso'), s = v[who], ps = prev && prev[who];
      RUN[g](box, s, ps, who === 'me', v);
    });
    if (v.seq && v.status === 'active') {
      var justOp = prev && prev.op && !prev.op.done && v.op.done, justMe = prev && prev.me && !prev.me.done && v.me.done;
      if (justOp || justMe) holdFor(2000);
      focusTo(v.cur, v.cur === 'me' && v.op.done ? 'Нужно больше, чем у соперника: ' + (v.op.v > 0 ? runScore(g, v.op) : '0') : v.cur === 'op' && v.me.done ? 'Твой итог: ' + (v.me.v > 0 ? runScore(g, v.me) : '0') + '. Смотри, как играет соперник' : '');
    }
    var ac = w.querySelector('#pvac'), s = v.me, myTurn = !v.seq || v.cur === 'me';
    var sig = g + JSON.stringify([s.done, s.steps, s.total, (s.open || []).length, v.status, s.card, s.mv, myTurn]);
    if (g === 'crash') sig = g + s.done + v.status + (v.cr.cp ? 1 : 0);
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    if (s.done) { ac.innerHTML = '<div class="wait43">' + (s.v > 0 ? 'Твой итог: <b>' + runScore(g, s) + '</b>' : 'Забег окончен') + ' · ' + (v.seq ? 'теперь играет соперник…' : 'ждём соперника…') + '</div>'; return; }
    if (!myTurn) { ac.innerHTML = '<div class="wait43">Сейчас играет <b>' + E(oppName().n) + '</b> — смотри его поле. Потом твоя очередь.</div>'; return; }
    var b = function (a, t, cls) { return '<button class="go go43 ' + (cls || '') + '" data-a="' + a + '">' + t + '</button>'; };
    var target = v.seq && v.op.done ? '<div class="tgt44">Соперник: <b>' + (v.op.v > 0 ? runScore(g, v.op) : '0') + '</b> — сделай больше</div>' : '';
    var head = target + '<div class="how43">' + (g === 'mines' ? 'Мин на поле: ' + (v.mc || 3) + ' · ' : '') + HOW[g] + '</div>';
    if (g === 'mines') ac.innerHTML = head + b('stop', s.open.length ? '\uD83D\uDCB0 Остановиться · ' + s.open.length + ' \uD83D\uDC8E' : 'Открой клетку на поле', 'gold');
    else if (g === 'hilo') ac.innerHTML = head + '<div class="ac2">' + b('hi', '▲ Выше или равно') + b('lo', '▼ Ниже или равно') + '</div>' + (s.steps ? b('stop', '✋ Хватит · ' + s.steps + ' верн.', 'sec') : '');
    else if (g === 'chicken') ac.innerHTML = head + '<div class="ac2">' + b('step', '\uD83D\uDC14 Шаг вперёд') + (s.steps ? b('stop', '✋ Стоп · ' + s.steps, 'sec') : '') + '</div>';
    else if (g === 'blackjack') ac.innerHTML = head + '<div class="ac2">' + b('hit', '➕ Ещё карту') + b('stand', '✋ Хватит · ' + s.total, 'sec') + '</div>';
    else if (g === 'crash') ac.innerHTML = '<button class="go go43 gold crb43" data-a="cash" id="crb43">Ждём взлёта…</button>';
    else if (g === 'blockblast') ac.innerHTML = head + b('stop', s.mv ? '\uD83C\uDFC1 Закончить · ' + s.sc + ' очк.' : 'Поставь фигуру: нажми на неё, потом на клетку', 'sec');
    var mb = ac.querySelector('[data-a="stop"]'); if ((g === 'mines' && mb && !s.open.length) || (g === 'blockblast' && mb && !s.mv)) mb.disabled = true;
    ac.querySelectorAll('[data-a]').forEach(function (x) { x.onclick = function () { buzz('medium'); act(x.dataset.a); }; });
  }
  var myRunTurn = function () { return P && P.v && P.v.status === 'active' && !P.v.me.done && (!P.v.seq || P.v.cur === 'me'); };
  var RUN = {
    mines: function (box, s, ps, mine, v) {
      if (!box.querySelector('.mg43')) {
        box.innerHTML = '<div class="mtop43"><span>\uD83D\uDC8E <b class="mo43">0</b></span><span>\uD83D\uDCA3 ' + (v.mc || 3) + '</span></div><div class="mg43">' + Array.from({ length: 25 }, function (_, i) { return '<button data-i="' + i + '"' + (mine ? '' : ' tabindex="-1"') + '></button>'; }).join('') + '</div>';
        if (mine) box.querySelector('.mg43').onclick = function (e) { var c = e.target.closest('[data-i]'); if (!c || !myRunTurn() || c.classList.contains('op')) return; c.classList.add('tap'); act('open', { i: +c.dataset.i }); };
      }
      var cells = box.querySelectorAll('.mg43 button'), was = ps ? ps.open : [];
      s.open.forEach(function (i) { var c = cells[i]; if (!c.classList.contains('op')) { c.classList.add('op'); c.classList.remove('tap'); c.innerHTML = '<span>\uD83D\uDC8E</span>'; if (was.indexOf(i) < 0) { anim(c, [{ transform: 'scale(.4) rotate(-20deg)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 360 }); try { snd('gem', s.open.length); } catch (e) {} } } });
      if (s.mines) s.mines.forEach(function (i) { var c = cells[i]; if (!c.classList.contains('mn')) { c.classList.add('mn'); c.innerHTML = '<span>\uD83D\uDCA3</span>'; if (i === s.boom) { c.classList.add('boom'); anim(box, [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 320 }); if (mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } } } });
      cells.forEach(function (c) { if (!s.open.length && !s.mines) { c.classList.remove('op', 'mn', 'boom'); c.innerHTML = ''; } c.classList.remove('tap'); });
      box.querySelector('.mo43').textContent = s.open.length + (s.done && s.v > 0 ? ' ✓' : '');
      box.classList.toggle('done43', s.done);
    },
    hilo: function (box, s, ps, mine) {
      if (!box.querySelector('.hl43')) box.innerHTML = '<div class="hl43"><div class="hlh43"></div><div class="hlc43"></div><div class="hls43"></div></div>';
      var c = box.querySelector('.hlc43'), key = s.hist.length + ':' + s.card;
      if (c.dataset.k !== key) { c.dataset.k = key; c.innerHTML = card({ r: s.card, s: (s.card * 7 + s.hist.length) % 4 }, 'big' + (s.bust ? ' bad' : '')); anim(c.firstChild, [{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 320 }); }
      box.querySelector('.hlh43').innerHTML = s.hist.slice(-6).map(function (r, i) { return card({ r: r, s: (r * 7 + i) % 4 }, 'mini'); }).join('');
      box.querySelector('.hls43').innerHTML = s.bust ? '<b class="no">Не угадал</b>' : 'Угадано: <b>' + s.steps + '</b>' + (s.done ? ' ✓' : '');
    },
    chicken: function (box, s, ps, mine) {
      if (!box.querySelector('.ck43')) box.innerHTML = '<div class="ck43"><div class="road43">' + Array.from({ length: 11 }, function (_, i) { return '<span class="ln43' + (i === 0 ? ' st' : '') + '">' + (i ? '<small>' + i + '</small>' : '') + '</span>'; }).join('') + '<i class="hen43">\uD83D\uDC14</i><i class="car43">\uD83D\uDE97</i></div><div class="cks43"></div></div>';
      var hen = box.querySelector('.hen43'), car = box.querySelector('.car43');
      hen.style.left = 'calc(' + (s.steps / 11 * 100 + 100 / 22) + '% - 14px)';
      if (s.hit && !box.dataset.hit) { box.dataset.hit = 1; car.style.left = hen.style.left; car.classList.add('go'); hen.classList.add('hit'); if (mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } }
      else if (ps && s.steps > ps.steps) anim(hen, [{ transform: 'translateY(0)' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], { duration: 300 });
      box.querySelector('.cks43').innerHTML = s.hit ? '<b class="no">Сбила машина</b>' : 'Полос: <b>' + s.steps + '</b>' + (s.done ? ' ✓' : '');
    },
    blackjack: function (box, s, ps, mine) {
      if (!box.querySelector('.bj43')) box.innerHTML = '<div class="bj43"><div class="bjh43"></div><div class="bjt43"></div></div>';
      var h = box.querySelector('.bjh43'), n = h.children.length;
      if (n > s.cards.length) { h.innerHTML = ''; n = 0; }
      s.cards.slice(n).forEach(function (c, i) { h.insertAdjacentHTML('beforeend', card(c, 'big')); anim(h.lastChild, [{ transform: 'translate(40px,-60px) rotate(18deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 140, fill: 'backwards' }); });
      box.querySelector('.bjt43').innerHTML = s.bust ? '<b class="no">' + s.total + ' · перебор</b>' : '<b>' + s.total + '</b>' + (s.v === 22 ? ' · блэкджек!' : s.done ? ' ✓' : '');
    },
    crash: function (box, s) {
      if (!box.querySelector('.cr43')) box.innerHTML = '<div class="cr43"><div class="sky43"><i class="rk43">\uD83D\uDE80</i><i class="bm43">\uD83D\uDCA5</i></div><b class="crm43">x1.00</b><small class="crs43"></small></div>';
      box.querySelector('.crs43').innerHTML = s.cash ? '<b class="ok">забрал x' + s.cash + '</b>' : s.done ? '<b class="no">не успел</b>' : '';
      box.classList.toggle('cashed43', !!s.cash);
    },
    blockblast: function (box, s, ps, mine) { bbRender(box, s, ps, mine); },
  };

  /* ---------- блок бласт: своё поле 8×8 ---------- */
  function piece(sh, cls, i) {
    var cells = BBS[sh], R = 0, C = 0; cells.forEach(function (x) { R = Math.max(R, x[0]); C = Math.max(C, x[1]); });
    var h = '<span class="bbp44 ' + (cls || '') + '" data-p="' + i + '" style="--r:' + (R + 1) + ';--c:' + (C + 1) + '">';
    for (var r = 0; r <= R; r++) for (var c = 0; c <= C; c++) h += '<i' + (cells.some(function (x) { return x[0] === r && x[1] === c; }) ? ' class="c' + (1 + sh % 6) + '"' : '') + '></i>';
    return h + '</span>';
  }
  var fits = function (bd, sh, x, y) { return BBS[sh].every(function (q) { var R = y + q[0], C = x + q[1]; return R >= 0 && R < 8 && C >= 0 && C < 8 && !bd[R * 8 + C]; }); };
  // куда поставить фигуру, если палец на клетке (cx, cy): клетка фигуры, ближайшая к её центру, ложится под палец
  function fitAt(bd, sh, cx, cy) {
    var cells = BBS[sh], ar = 0, ac = 0; cells.forEach(function (q) { ar += q[0]; ac += q[1]; }); ar /= cells.length; ac /= cells.length;
    var order = cells.slice().sort(function (a, b) { return (Math.abs(a[0] - ar) + Math.abs(a[1] - ac)) - (Math.abs(b[0] - ar) + Math.abs(b[1] - ac)); });
    for (var k = 0; k < order.length; k++) { var x = cx - order[k][1], y = cy - order[k][0]; if (fits(bd, sh, x, y)) return { x: x, y: y, ok: true }; }
    return { x: cx - order[0][1], y: cy - order[0][0], ok: false };
  }
  function bbRender(box, s, ps, mine) {
    if (!box.querySelector('.bb44')) {
      box.innerHTML = '<div class="bb44"><div class="bbtop44"><span>Очки <b class="bbsc44">0</b></span><span>Ход <b class="bbmv44">0/15</b></span></div><div class="bbg44">' + Array.from({ length: 64 }, function (_, i) { return '<i data-i="' + i + '"></i>'; }).join('') + '</div><div class="bbt44"></div></div>';
      if (mine) bbBind(box);
    }
    var g = box.querySelector('.bbg44'), cells = g.children, moved = ps && s.mv > ps.mv;
    for (var i = 0; i < 64; i++) { var c = cells[i], k = 'c' + (s.bd[i] || 0); if (c.dataset.k !== k) { c.className = s.bd[i] ? k : ''; c.dataset.k = k; } }
    if (moved) {
      (s.last || []).forEach(function (i) { if (s.bd[i]) anim(cells[i], [{ transform: 'scale(.3)', opacity: .2 }, { transform: 'scale(1.12)' }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' }); });
      if (s.clr && s.clr.length) {
        s.clr.forEach(function (l) { for (var j = 0; j < 8; j++) { var idx = l[0] === 'r' ? +l.slice(1) * 8 + j : j * 8 + +l.slice(1); var cc = cells[idx]; cc.classList.add('fl'); (function (x) { setTimeout(function () { x.classList.remove('fl'); }, 520); })(cc); } });
        try { snd('win'); } catch (e) {} if (mine) buzz('ok');
        var pop = document.createElement('b'); pop.className = 'bbpop44'; pop.textContent = s.clr.length > 1 ? 'Комбо ×' + s.clr.length + '!' : 'Линия!'; box.querySelector('.bb44').appendChild(pop); setTimeout(function () { pop.remove(); }, 1100);
      } else { try { snd('click'); } catch (e) {} }
    }
    box.querySelector('.bbsc44').textContent = s.sc; box.querySelector('.bbmv44').textContent = s.mv + '/' + s.max;
    var t = box.querySelector('.bbt44'), key = JSON.stringify(s.pcs) + (mine ? P.bb.sel : '') + s.done;
    if (t.dataset.k !== key) {
      t.dataset.k = key;
      if (mine && (P.bb.sel < 0 || s.pcs[P.bb.sel] == null)) { P.bb.sel = s.pcs.findIndex(function (x) { return x != null; }); t.dataset.k = ''; key = ''; }
      t.innerHTML = s.pcs.map(function (sh, i) { return '<span class="bbs44' + (mine && P.bb.sel === i ? ' on' : '') + '">' + (sh == null ? '' : piece(sh, '', i)) + '</span>'; }).join('');
    }
    box.classList.toggle('done43', s.done);
    var note = box.querySelector('.bbnote44');
    if (s.done && !note) { note = document.createElement('div'); note.className = 'bbnote44'; note.textContent = s.stuck ? 'Фигуры не помещаются — итог ' + s.sc : 'Итог: ' + s.sc + ' очков'; box.querySelector('.bb44').appendChild(note); }
  }
  function bbBind(box) {
    var g = box.querySelector('.bbg44'), t = box.querySelector('.bbt44'), drag = null;
    var clear = function () { g.querySelectorAll('.pv,.bad').forEach(function (x) { x.classList.remove('pv', 'bad'); }); };
    var cellAt = function (x, y) { var r = g.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null; return { cx: Math.min(7, Math.floor((x - r.left) / r.width * 8)), cy: Math.min(7, Math.floor((y - r.top) / r.height * 8)) }; };
    var preview = function (sh, at) { clear(); if (!at) return null; var f = fitAt(P.v.me.bd, sh, at.cx, at.cy); BBS[sh].forEach(function (q) { var R = f.y + q[0], C = f.x + q[1]; if (R >= 0 && R < 8 && C >= 0 && C < 8) g.children[R * 8 + C].classList.add(f.ok ? 'pv' : 'bad'); }); return f; };
    var place = function (i, f) { if (!f || !f.ok) { buzz('err'); toast('Сюда фигура не помещается'); return; } clear(); act('place', { i: i, x: f.x, y: f.y }); };
    t.addEventListener('pointerdown', function (e) {
      var p = e.target.closest('[data-p]'); if (!p || !myRunTurn()) return;
      var i = +p.dataset.p, sh = P.v.me.pcs[i]; if (sh == null) return;
      e.preventDefault(); P.bb.sel = i; t.querySelectorAll('.bbs44').forEach(function (x, k) { x.classList.toggle('on', k === i); }); buzz();
      var gh = p.cloneNode(true); gh.className = 'bbp44 ghost44'; var gr = g.getBoundingClientRect(); gh.style.setProperty('--u', (gr.width / 8) + 'px'); document.body.appendChild(gh);
      drag = { i: i, sh: sh, gh: gh, x0: e.clientX, y0: e.clientY, mv: false, f: null };
      var move = function (ev) {
        if (!drag) return; if (Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0) > 8) drag.mv = true;
        var lift = 56; drag.gh.style.transform = 'translate(' + (ev.clientX) + 'px,' + (ev.clientY - lift) + 'px) translate(-50%,-50%)';
        drag.f = drag.mv ? preview(drag.sh, cellAt(ev.clientX, ev.clientY - lift)) : null;
      };
      var up = function () {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (!drag) return; var d = drag; drag = null; d.gh.remove();
        if (d.mv && d.f) place(d.i, d.f); else clear();
      };
      move(e); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    g.addEventListener('click', function (e) {
      var c = e.target.closest('[data-i]'); if (!c || !myRunTurn()) return;
      var i = P.bb.sel, sh = P.v.me.pcs[i]; if (sh == null) return toast('Сначала выбери фигуру снизу');
      var n = +c.dataset.i; place(i, fitAt(P.v.me.bd, sh, n % 8, (n / 8) | 0));
    });
  }

  function crashFrame(now) {
    var v = P.v; if (!v || !v.cr) return; var cr = v.cr, w = document.getElementById('pv43'); if (!w) return;
    var t = now - cr.t0, over = cr.cp && now >= cr.tc, x = t < 0 ? 1 : over ? cr.cp : Math.floor(Math.exp(cr.k * t / 1000) * 100) / 100;
    ['#pvsm', '#pvso'].forEach(function (sel) {
      var box = w.querySelector(sel), m = box && box.querySelector('.crm43'), rk = box && box.querySelector('.rk43'); if (!m) return;
      m.textContent = t < 0 ? 'Старт через ' + Math.ceil(-t / 1000) : 'x' + x.toFixed(2);
      var pr = Math.min(1, Math.log(Math.max(1, x)) / Math.log(4));
      rk.style.transform = 'translate(' + (pr * 70) + '%,' + (-pr * 62) + '%) rotate(' + (-12 + pr * -18) + 'deg)';
      box.classList.toggle('boom43', !!over);
    });
    var b = document.getElementById('crb43');
    if (b && !P.v.me.done) { if (t < 0) { b.textContent = 'Старт через ' + Math.ceil(-t / 1000) + ' с'; b.disabled = true; } else if (over) { b.textContent = '\uD83D\uDCA5 Взрыв x' + cr.cp; b.disabled = true; } else { b.disabled = false; b.textContent = '\uD83D\uDCB0 Забрать x' + x.toFixed(2); } }
  }

  /* ---------- русская рулетка (общий револьвер) ---------- */
  function renderTurn(prev) {
    var v = P.v, R = v.rv, w = document.getElementById('pv43'), o = oppName();
    var mid = w.querySelector('#pvmid');
    if (!w.querySelector('.rvw43')) {
      w.querySelector('#pvso').innerHTML = '<div class="rvp43 op"><span class="face43">' + E(o.av) + '</span><small class="rvs43"></small></div>';
      w.querySelector('#pvsm').innerHTML = '<div class="rvp43 me"><span class="face43">' + E(me.avatar || '\uD83D\uDE0E') + '</span><small class="rvs43"></small></div>';
      var g = document.createElement('div'); g.className = 'rvw43'; g.innerHTML = '<div class="rvgun44">' + (V.revolverSvg ? V.revolverSvg('pv') : '\uD83D\uDD2B') + '</div><div class="rvdrum43">' + (V.drumSvg ? V.drumSvg('pvd') : '') + '</div><div class="rvbang43">БАХ!</div><div class="rvclick43">щёлк</div>';
      mid.after(g);
      var info = document.createElement('div'); info.className = 'rvinfo44'; info.id = 'rvinfo'; g.after(info);
    }
    var gun = w.querySelector('.rvw43'), my = R.turn === 'me' && v.status === 'active';
    var sp = R.spent == null ? R.pos : R.spent, base = R.pos - sp, left = 6 - sp;
    var news = prev ? R.shots.length - prev.rv.shots.length : 0, sh = R.shots[R.shots.length - 1];
    var paint = function () {
      if (!P || !w.isConnected) return; var VV = P.v.rv, spp = VV.spent == null ? VV.pos : VV.spent, b0 = VV.pos - spp;
      gun.classList.toggle('aim-me', VV.turn === 'me'); gun.classList.toggle('aim-op', VV.turn !== 'me');
      if (V.drumSet) V.drumSet(w.querySelector('.rvdrum43'), { spentList: Array.from({ length: spp }, function (_, k) { return (b0 + k) % 6; }), bullet: VV.bullet, at: VV.pos % 6 });
      var inf = document.getElementById('rvinfo'), lf = 6 - spp;
      if (inf) inf.innerHTML = P.v.status === 'active' ? '<b>' + (VV.turn === 'me' ? 'Твоя очередь' : 'Очередь: ' + E(o.n)) + '</b><span>Камора ' + (spp + 1) + ' из 6 · шанс выстрела <b>1 из ' + lf + '</b></span><i class="rvbar44">' + Array.from({ length: 6 }, function (_, k) { return '<u class="' + (k < spp ? 'sp' : k === spp ? 'now' : '') + '"></u>'; }).join('') + '</i>' : '';
    };
    if (prev && news > 0) {
      // сначала револьвер смотрит на того, кто стреляет, напряжение, потом выстрел или щелчок, затем передаём ход
      gun.classList.toggle('aim-me', sh.who === 'me'); gun.classList.toggle('aim-op', sh.who !== 'me');
      var tgt = w.querySelector(sh.who === 'me' ? '#pvme' : '#pvop'); w.classList.add('tense44'); holdFor(2600);
      var inf = document.getElementById('rvinfo'); if (inf) inf.innerHTML = '<b>' + (sh.who === 'me' ? 'Ты нажимаешь на курок…' : E(o.n) + ' нажимает на курок…') + '</b>' + (sh.spin ? '<span>барабан раскручен</span>' : '');
      if (sh.spin && sh.who !== 'me' && V.drumSpin) V.drumSpin(w.querySelector('.rvdrum43'));
      setTimeout(function () {
        if (!P) return; w.classList.remove('tense44');
        (V.shotFx ? V.shotFx(gun, sh.fired, tgt, sh.spin) : Promise.resolve()).then(function () {
          if (!P) return; var s2 = tgt && tgt.querySelector('.rvs43');
          if (s2) { s2.innerHTML = sh.fired ? '<b class="no">\uD83D\uDCA5 выстрел</b>' : '<b class="ok">щёлк — пусто</b>'; anim(s2, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360 }); }
          if (sh.who === 'me' || sh.fired) V.buzz(sh.fired ? 'err' : 'medium');
          setTimeout(paint, sh.fired ? 0 : 900);
        });
      }, 750);
    } else paint();
    var ac = w.querySelector('#pvac'), sig = [R.turn, R.pos, v.status, R.spun.me].join(':');
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    var delay = prev && news > 0 ? 2400 : 0;
    var fill = function () {
      if (!P || ac.dataset.sig !== sig) return;
      if (!my) { ac.innerHTML = '<div class="wait43">' + E(o.n) + ' держит револьвер… осталось камор: ' + left + '</div>'; return; }
      ac.innerHTML = '<div class="how43">Твоя очередь · шанс выстрела 1 из ' + left + '</div><button class="go go43 red43" data-a="pull">\uD83D\uDD2B Нажать на курок</button>' + (R.spun.me ? '' : '<button class="go go43 sec" data-a="spin">\uD83C\uDF00 Крутануть барабан и нажать (шанс снова 1 из 6)</button>');
      ac.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { ac.querySelectorAll('button').forEach(function (x) { x.disabled = true; }); var spin = b.dataset.a === 'spin'; if (spin && V.drumSpin) V.drumSpin(w.querySelector('.rvdrum43')); setTimeout(function () { act('pull', { spin: spin }); }, spin ? 900 : 200); }; });
    };
    ac.innerHTML = delay ? '<div class="wait43">…</div>' : ''; if (delay) setTimeout(fill, delay); else fill();
  }

  /* ---------- итог ---------- */
  function showResult() {
    if (!P || !P.v) return; var v = P.v, w = document.getElementById('pv43'); if (!w) return;
    var won = v.w === v.role, draw = v.w === 'draw', o = oppName();
    var sum = draw ? 'Ставка возвращена' : won ? '+' + fm(v.paid - v.bet) + ' \uD83E\uDE99' : '−' + fm(v.bet) + ' \uD83E\uDE99';
    var d = document.createElement('div'); d.className = 'pvres43 ' + (draw ? 'draw' : won ? 'win' : 'lose');
    d.innerHTML = '<div class="pvrc43"><small>' + E(v.name) + ' · против ' + E(o.n) + (v.bot ? ' (бот)' : '') + '</small><h2>' + (draw ? 'Ничья' : won ? 'Победа!' : 'Поражение') + '</h2><b class="pvsum43">' + sum + '</b>' + detail(v) +
      '<button class="go go43" id="pvre">\uD83D\uDD01 Реванш</button><button class="sec43" id="pvex">Выйти</button></div>';
    w.appendChild(d); try { won ? (boom(), snd('win')) : draw || snd('lose'); } catch (e) {}
    api('me').then(function (r) { if (r.me) setMe(r.me); }).catch(function () {});
    var g = v.game, bet = v.bet, wasBot = v.bot, mc = v.mc;
    d.querySelector('#pvex').onclick = function () { V.pvClose(); };
    var names = P.names || {};
    d.querySelector('#pvre').onclick = function () {
      V.pvClose(); var opp = Object.keys(names).filter(function (k) { return k !== String(me.id); })[0];
      if (wasBot) return V.challenge(g, { mode: 'bot', bet: bet });
      api('social').then(function (r) { var fid = (r.friends || []).filter(function (x) { return x === opp; })[0]; if (fid) V.challenge(g, { friend: fid, nick: o.n, bet: bet }); else V.challenge(g, { mode: 'online', bet: bet }); }).catch(function () { V.challenge(g, { mode: 'online', bet: bet }); });
      void mc;
    };
  }
  function detail(v) {
    if (v.kind === 'rounds') return '<div class="pvd43">Счёт по раундам <b>' + v.r.sc.me + ' : ' + v.r.sc.op + '</b></div>';
    if (v.kind === 'run') return '<div class="pvd43">Ты: <b>' + (v.me.v > 0 ? runScore(v.game, v.me) : '—') + '</b> · Соперник: <b>' + (v.op.v > 0 ? runScore(v.game, v.op) : '—') + '</b>' + (v.cr && v.cr.cp ? '<br>Ракета взорвалась на x' + v.cr.cp : '') + '</div>';
    var last = v.rv.shots[v.rv.shots.length - 1]; return '<div class="pvd43">' + (last && last.fired ? (last.who === 'me' ? 'Патрон достался тебе' : 'Патрон достался сопернику') + ' на ' + v.rv.shots.length + '-м выстреле' : 'Соперник сдался') + '</div>';
  }

  /* ---------- вернуться в незаконченную дуэль после перезапуска ---------- */
  setTimeout(function () { if (typeof me === 'undefined' || !me) return; api('pv_cur').then(function (r) { if (r.pv && !P) V.pvOpen(r.pv.id); }).catch(function () {}); }, 3200);
})();
