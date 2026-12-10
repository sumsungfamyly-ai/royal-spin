/* v44: экран дуэли.
   С живым соперником — «пополам»: снизу твоя игра и нужные кнопки, сверху игра соперника вживую.
   С ботом — по очереди: жребий решает, кто первый, на весь экран показывается поле того, кто сейчас ходит, потом второго. */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, toast = V.toast;
  var SUIT = ['♠', '♥', '♦', '♣'], RN = function (r) { return r === 1 || r === 14 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r); };
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var UPG = [1.5, 2, 3, 5, 10];
  var BBS = window.__blocks51;
  V.bbShapes = BBS;
  var VERB = { slots: '\uD83C\uDFB0 Крутить барабаны', dice: '\uD83C\uDFB2 Бросить кубики', roulette: '\uD83C\uDFA1 Запустить шарик', wheel: '\uD83C\uDF81 Крутить колесо', plinko: '\uD83D\uDD2E Бросить шар', card: '\uD83C\uDFB4 Тянуть карту', upgrader: '⬆️ Крутить стрелку' };
  var HOW = { slots: 'Комбинация лучше, чем у соперника — раунд твой', dice: 'Сумма больше — раунд твой', roulette: 'Число больше — раунд твой', wheel: 'Приз больше — раунд твой', plinko: 'Множитель больше — раунд твой', card: 'Карта старше — раунд твой', flip: 'Угадал сторону, а соперник нет — раунд твой', rps: 'Камень бьёт ножницы, ножницы — бумагу, бумага — камень',
    upgrader: 'Стрелка в зелёном — попал. Попал с бо́льшим множителем — раунд твой',
    mines: 'Больше кристаллов — победа', hilo: 'Больше угаданных карт — победа', chicken: 'Больше полос — победа', blackjack: 'Набери больше, но не больше 21', crash: 'Забери позже соперника, но до взрыва', blockblast: 'Ставь фигуры на своё поле, собирай линии. Больше очков за 15 ходов — победа', sector: 'Жмите на курок по очереди. Кому выпадет патрон — проиграл' };
  var P = null, uid = 0;

  function card(c, cls) { var red = c.s === 1 || c.s === 2; return '<span class="pc43' + (red ? ' red' : '') + (cls ? ' ' + cls : '') + '"><b>' + RN(c.r) + '</b><i>' + SUIT[c.s] + '</i></span>'; }
  function die(n) { return '<span class="die43">' + Array.from({ length: 9 }, function (_, i) { return '<i' + (PIPS[n].indexOf(i) > -1 ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  function sym(s) { return window.__slotSticker ? window.__slotSticker(s) : s; }
  function rps(m) { return V.S45 ? V.S45.hand(m) : window.__rpsSvg && window.__rpsSvg[m] ? window.__rpsSvg[m] : { r: '✊', p: '✋', s: '✌️' }[m]; }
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

  /* ---------- v45: у каждой игры свой большой анимированный стол ---------- */
  var S45 = V.S45;
  var ST = {
    slots: { ms: 3500, b: function (el) { S45.slotsBuild(el); }, pre: function (el) { S45.slotsPre(el); }, play: function (el, d) { return S45.slotsSpin(el, d.reels, d.kind); } },
    dice: { ms: 2600, b: function (el) { el.innerHTML = '<div class="dt45 duel"><div class="dtpair45">' + S45.die(3, 'a') + S45.die(5, 'b') + '</div></div>'; },
      pre: function (el) { el.querySelectorAll('.dc45').forEach(function (x) { x.classList.add('pre45'); }); },
      play: function (el, d) { var x = el.querySelectorAll('.dc45'); if (x.length < 2) { ST.dice.b(el); x = el.querySelectorAll('.dc45'); } x.forEach(function (c) { c.classList.remove('pre45'); }); return Promise.all([S45.roll(x[0], d.d[0], 2200, 0), S45.roll(x[1], d.d[1], 2450, 1)]); } },
    roulette: { ms: 4500, b: function (el) { S45.rouletteBuild(el); }, pre: function (el) { S45.roulettePre(el); }, play: function (el, d) { return S45.rouletteSpin(el, d.n, 4300); } },
    wheel: { ms: 4400, b: function (el) { S45.wheelBuild(el); }, pre: function (el) { S45.wheelPre(el); }, play: function (el, d) { return S45.wheelSpin(el, d.idx, d.prize, 4200); } },
    plinko: { ms: 3500, b: function (el) { S45.plinkoBuild(el); }, pre: function (el) { S45.plinkoPre(el); }, play: function (el, d) { return S45.plinkoDrop(el, d.path, d.slot, d.mult, 3300); } },
    card: { ms: 1600, b: function (el) { el.innerHTML = '<div class="hc45">' + S45.cardBack('big') + '</div>'; }, pre: function (el) { var c = el.querySelector('.hc45'); if (c) c.classList.add('pre45'); },
      play: function (el, d) { el.innerHTML = '<div class="hc45">' + S45.card({ r: d.r, s: d.s }, { down: true, cls: 'big' }) + '</div>'; var c = el.querySelector('.cd45');
        return S45.ani(c, [{ transform: 'translateY(-30%) rotate(-8deg) scale(.9)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1.2)' }).then(function () { return S45.wait(250); }).then(function () { return S45.flipUp(c, 700); }); } },
    flip: { ms: 3300, b: function (el) { S45.coinBuild(el); }, pre: function (el) { S45.coinPre(el); }, play: function (el, d) { return S45.coinFlip(el, d.coin, 3200); } },
    rps: { ms: 2400, b: function (el, who) { S45.rpsBuild(el, who === 'op'); }, pre: function (el) { S45.rpsPre(el); }, play: function (el, d) { return S45.rpsPlay(el, d.move, 2000); } }
  };
  function valText(g, d, v) {
    if (!d) return '';
    if (g === 'slots') return (d.kind === 'triple' ? 'Три в ряд!' : d.kind === 'pair' ? 'Пара' : 'Без пары') + ' · ' + fm(v) + ' очк.';
    if (g === 'dice') return 'Сумма ' + (d.d[0] + d.d[1]) + ' (' + d.d[0] + ' + ' + d.d[1] + ')';
    if (g === 'roulette') return 'Число ' + d.n + (d.color === 'red' ? ' · красное' : d.color === 'black' ? ' · чёрное' : ' · зеро');
    if (g === 'wheel') return 'Приз ' + fm(d.prize);
    if (g === 'plinko') return 'Множитель x' + d.mult;
    if (g === 'card') return 'Карта ' + RN(d.r) + SUIT[d.s];
    if (g === 'flip') return (d.coin === 'heads' ? 'Корона' : 'Пика') + (d.side === d.coin ? ' — угадал' : ' — мимо');
    if (g === 'rps') return S45.rpsName(d.move);
    return '';
  }
  function shortVal(g, it) {
    var d = it && it.d; if (!d) return '—';
    if (g === 'slots') return (d.kind === 'triple' ? 'Три в ряд' : d.kind === 'pair' ? 'Пара' : 'Нет пары') + ' · ' + fm(it.v);
    if (g === 'dice') return String(d.d[0] + d.d[1]);
    if (g === 'roulette') return String(d.n);
    if (g === 'wheel') return fm(d.prize);
    if (g === 'plinko') return 'x' + d.mult;
    if (g === 'card') return RN(d.r) + SUIT[d.s];
    if (g === 'flip') return (d.coin === 'heads' ? 'Корона' : 'Пика') + (d.side === d.coin ? ' ✓' : ' ✕');
    if (g === 'rps') return S45.rpsName(d.move);
    if (g === 'upgrader') return d.hit ? 'x' + d.mult : '✕';
    return '—';
  }
  // итог раунда крупно: что выпало у тебя и у соперника и кто взял раунд
  function verdict(g, h, n) {
    var w = document.getElementById('pv43'); if (!w || !P) return Promise.resolve();
    var o = oppName(), win = h.w === 'me', lose = h.w === 'op';
    var old = w.querySelector('.verd45'); if (old) old.remove();
    var d = document.createElement('div'); d.className = 'verd45 ' + (win ? 'win' : lose ? 'lose' : 'tie');
    d.innerHTML = '<small>Раунд ' + n + ' · ' + E(HOW[g] || '') + '</small><div class="vrow45"><span class="' + (win ? 'w' : '') + '"><i>Ты</i><b>' + E(shortVal(g, h.me)) + '</b></span><em>vs</em><span class="' + (lose ? 'w' : '') + '"><i>' + E(o.n) + '</i><b>' + E(shortVal(g, h.op)) + '</b></span></div>' +
      '<strong>' + (win ? 'Раунд твой! +1' : lose ? 'Раунд за соперником' : 'Ничья в раунде') + '</strong>';
    w.appendChild(d); holdFor(2900);
    if (win) { buzz('ok'); try { snd('win'); } catch (e) {} } else if (lose) buzz('err');
    return S45.wait(2600).then(function () { d.classList.add('out'); return S45.wait(320); }).then(function () { d.remove(); });
  }
  // подпись под столом: результат и подсказка, чей сейчас ход
  function capPaint(cap, who, rt, hid) {
    if (!cap || !P || !P.v) return; var v = P.v, R = v.r, mine = who === 'me', line = '';
    if (v.status === 'active') {
      var done = !!R.cur[who];
      if (mine) line = done ? 'Ты сходил · ждём соперника…' : (!v.seq || R.turn === 'me') ? 'Раунд ' + R.n + ' — твой ход, жми кнопку ниже' : 'Раунд ' + R.n + ' — сейчас ходит соперник';
      else line = hid ? 'Соперник выбрал — покажем после твоего хода' : done ? 'Соперник сходил' : (!v.seq || R.turn === 'op') ? 'Раунд ' + R.n + ' — ход соперника' : 'Соперник ждёт своей очереди';
    }
    var h = (rt ? '<b>' + E(rt) + '</b>' : '') + (line ? '<small>' + line + '</small>' : '');
    if (cap.dataset.h !== h) { cap.dataset.h = h; cap.innerHTML = h; }
  }
  // раунды ещё показываются (анимация, итог раунда) — экран результата ждёт
  function roundsBusy() {
    if (!P || !P.v || !P.v.r) return false; var R = P.v.r, n = R.hist.length;
    if (P.spin.me || P.spin.op || P.vb) return true;
    if (!n) return false;
    return (P.sn.me || 0) < n || (P.sn.op || 0) < n || (P.verdN || 0) < n;
  }
  // размеры стола под доступное место в половине экрана
  var RO = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { var t = e.target, cw = t.clientWidth, chh = t.clientHeight; if(t.closest('[data-g=upgrader]'))t.style.setProperty('--dialRoom50',Math.max(80,chh-44)+'px'); t.style.setProperty('--W', Math.max(120, cw) + 'px'); t.style.setProperty('--S', Math.max(90, chh - 62) + 'px'); }); }) : null;

  /* ---------- построение экрана ---------- */
  V.pvOpen = function (id) {
    if (P && P.id === id && document.getElementById('pv43')) return;
    V.pvClose(true);
    P = { id: id, v: null, rev: -1, off: 0, names: {}, shown: {}, spin: {}, timer: 0, raf: 0, resShown: false, busy: false, sel: { side: 'heads', move: 'r', mult: 2 }, focus: null, hold: 0, ft: 0, toss: false, bb: { sel: -1 }, seen: {}, upHold: {}, ut: {}, histN: null, sn: {}, anim: { me: Promise.resolve(), op: Promise.resolve() }, res: {}, verdN: null, vb: 0, focusAt: 0, dt: 0, rt: 0 };
    var w = document.createElement('div'); w.id = 'pv43'; w.className = 'pv43 enter';
    w.innerHTML = '<div class="pvh43 op" id="pvop"><div class="pvbar43" id="pvbo"></div><div class="pvlab45" id="pvlo">Поле соперника</div><div class="pvst43" id="pvso"><div class="pvload43">Загрузка…</div></div></div>' +
      '<div class="pvmid43" id="pvmid"></div>' +
      '<div class="pvh43 me" id="pvme"><div class="pvlab45" id="pvlm">Твоё поле</div><div class="pvst43" id="pvsm"></div><div class="pvac43" id="pvac"></div><div class="pvbar43" id="pvbm"></div></div>' +
      '<div class="pvturn44" id="pvturn"></div>' +
      '<button class="pvfl43" id="pvfl" aria-label="Сдаться">⚑ Сдаться</button>';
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
    if (!P) return; if (RO) RO.disconnect(); clearTimeout(P.resultTimer); clearTimeout(P.timer); clearTimeout(P.ft); clearTimeout(P.dt); clearTimeout(P.rt); clearTimeout(P.raf); clearTimeout(P.ut.me); clearTimeout(P.ut.op); cancelAnimationFrame(P.raf); P = null;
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
    if (r.pv && r.pv.rev <= P.rev) return;
    if (r.now || r.pv?.now) P.off = (r.now || r.pv.now) - Date.now();
    if (r.me) try { setMe(r.me); } catch (e) {}
    if (r.same || !r.pv) return;
    if (r.names) P.names = r.names;
    var prev = P.v; P.v = r.pv; P.rev = r.pv.rev; render(prev);
  }
  var snow = function () { return Date.now() + (P ? P.off : 0); };
  function act(a, inp) {
    if (!P || P.busy) return; P.busy = true; var id = P.id;
    return api('pv_act', { id: id, round: P.v.r && P.v.r.n, act: a, inp: inp || {} }).then(function (r) { if (P && P.id === id) apply(r); }).catch(function (e) { toast(e.message); buzz('err'); if (P && P.id === id && P.v) { P.bb.opt = 0; P.spin.me = 0; if (P.v.game === 'upgrader') P.shown.me = null; document.querySelectorAll('#pvsm .pre45').forEach(function (x) { x.classList.remove('pre45'); }); var cp = document.querySelector('#pvsm .rcap45'); if (cp) cp.dataset.h = ''; var ac = document.getElementById('pvac'); if (ac) ac.dataset.sig = ''; render(P.v); } }).then(function () { if (P && P.id === id) P.busy = false; });
  }
  function oppName() { if (!P) return {}; var ks = Object.keys(P.names || {}), mid = String(me.id), k = ks.filter(function (x) { return x !== mid; })[0]; return (P.names || {})[k] || { n: 'Соперник', av: '\uD83D\uDC64' }; }

  /* ---------- жребий: кто ходит первым (монетка медленно взлетает и падает) ---------- */
  function toss(v) {
    if (P.toss) return; P.toss = true;
    var left = v.t0 + v.toss - snow(); if (left < 1200) return;
    var o = oppName(), meFirst = v.first === 'me';
    var d = document.createElement('div'); d.id = 'toss44'; d.className = 'toss44';
    d.innerHTML = '<div class="tsc44"><small>Жребий</small><h3>Кто ходит первым?</h3><div class="tsst44"><div class="tsl45"><div class="tscn44"><div class="tsf44 a"><span>' + E(me.avatar || '\uD83D\uDE0E') + '</span><b>Ты</b></div><div class="tsf44 b"><span>' + E(o.av) + '</span><b>' + E(o.n) + '</b></div></div></div><div class="tssh45"></div></div><p id="tsr44">Монетка в воздухе…</p></div>';
    document.body.appendChild(d);
    var c = d.querySelector('.tscn44'), l = d.querySelector('.tsl45'), sh = d.querySelector('.tssh45'), spin = Math.max(900, Math.min(4300, left - 1400)), end = 360 * 7 + (meFirst ? 0 : 180);
    // взлёт быстрый, падение медленное, в конце пару раз подпрыгивает
    var K = [[0, 0, 0], [.16, -150, .2], [.3, -185, .36], [.42, -175, .5], [.62, -110, .7], [.8, -30, .9], [.86, 0, .97], [.9, -16, .99], [.95, 0, 1], [.975, -4, 1], [1, 0, 1]];
    anim(l, K.map(function (k) { return { offset: k[0], transform: 'translateY(' + k[1] + 'px)' }; }), { duration: spin, easing: 'linear' });
    anim(sh, K.map(function (k) { return { offset: k[0], transform: 'scale(' + (1 + k[1] / 260).toFixed(2) + ')', opacity: (0.8 + k[1] / 300).toFixed(2) }; }), { duration: spin, easing: 'linear' });
    var tk = [.3, .5, .65, .78, .86, .95]; tk.forEach(function (t) { setTimeout(function () { try { snd('tick'); } catch (e) {} }, spin * t); });
    anim(c, K.map(function (k) { return { offset: k[0], transform: 'rotateY(' + (end * k[2]).toFixed(1) + 'deg) rotateX(' + (k[0] < .86 ? Math.sin(k[0] * 30) * 14 : 0).toFixed(1) + 'deg)' }; }), { duration: spin, easing: 'linear' }).then(function () {
      c.style.transform = 'rotateY(' + (meFirst ? 0 : 180) + 'deg)';
      var t = d.querySelector('#tsr44'); if (t) t.innerHTML = 'Первым ходит: <b>' + (meFirst ? 'Ты' : E(o.n)) + '</b>' + (v.kind === 'rounds' ? '<small>дальше начинаете по очереди</small>' : '');
      d.classList.add('done'); buzz(meFirst ? 'ok' : 'medium'); try { snd(meFirst ? 'win' : 'reel'); } catch (e) {}
    });
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 320); }, Math.max(spin + 1100, left - 250));
  }

  /* ---------- игра по очереди: показываем поле того, кто ходит ---------- */
  function focusTo(want, why) {
    var w = document.getElementById('pv43'); if (!w || !P) return;
    var now = Date.now();
    if (P.focus === want) return;
    if (P.v.game !== 'upgrader' && now < P.hold && P.focus) { clearTimeout(P.ft); P.ft = setTimeout(function () { if (P && P.v) render(P.v); }, P.hold - now + 40); return; }
    var first = P.focus == null; P.focus = want; P.focusAt = first ? now - 400 : now;
    w.classList.toggle('fo', want === 'op'); w.classList.toggle('fm', want === 'me');
    var lo = w.querySelector('#pvlo'), lm = w.querySelector('#pvlm'), o = oppName();
    if (lo) lo.innerHTML = 'Поле соперника · <b>' + E(o.n) + '</b>' + (want === 'op' ? ' играет' : '');
    if (lm) lm.innerHTML = want === 'me' ? '<b>Твоё поле</b> · твой ход' : 'Твоё поле';
    if (!first || why) turnBanner(want === 'me' ? 'Твой ход' : 'Ходит ' + o.n, why || '');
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
    w.dataset.g = v.game; w.dataset.k = v.kind; w.classList.toggle('seq43', !!v.seq && v.game !== 'upgrader');
    if(v.game==='rps'&&!v.bot&&!w.classList.contains('rpsPair50')){w.classList.add('rpsPair50');w.querySelector('#pvlm').textContent='Твоя рука';w.querySelector('#pvlo').textContent='Рука соперника';}
    if ((v.seq || v.kind === 'turn') && v.status === 'active') toss(v);
    var o = oppName(), fee = v.fee ?? Math.floor(v.bet * 2 * (cfg.duelFee || 0) / 100);
    var hn = v.kind === 'rounds' ? (v.game !== 'upgrader' && P.verdN != null ? Math.min(P.verdN, v.r.hist.length) : v.r.hist.length) : 0;
    var sc = v.kind === 'rounds' ? v.r.hist.slice(0, hn).reduce(function (a, h) { if (h.w) a[h.w]++; return a; }, { me: 0, op: 0 }) : null;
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
    else if (v.game==='crash') flightView(v,w);
    else if (v.kind === 'run') renderRun(prev);
    else renderTurn(prev);
    timerLoop();
    if (v.status === 'done' && !P.resShown) {
      if (v.kind === 'rounds' && v.game !== 'upgrader') { if (!roundsBusy()) { P.resShown = true; P.resultTimer = setTimeout(showResult, 700); } else { clearTimeout(P.rt); P.rt = setTimeout(function () { if (P && P.v) render(P.v); }, 400); } }
      else { P.resShown = true; P.resultTimer = setTimeout(showResult, v.kind === 'turn' ? 3400 : v.game === 'upgrader' ? 2700 : 1800); }
    }
  }
  function runScore(g, s) { return g === 'mines' ? s.v + ' \uD83D\uDC8E' : g === 'blackjack' ? (s.v === 22 ? 'блэкджек' : s.v) : g === 'crash' ? 'x' + s.v : g === 'blockblast' ? s.v + ' очк.' : s.v + (g === 'chicken' ? ' пол.' : ' верн.'); }
  function timerLoop() {
    cancelAnimationFrame(P.raf); clearTimeout(P.raf);
    var step = function () {
      if (!P || !P.v) return; var v = P.v, el = document.getElementById('pvtm'), now = snow();
      if (el) {
        var mine = !v.seq || (v.kind === 'rounds' ? v.r.turn === 'me' : true);
        var dl = v.status !== 'active' || !mine ? 0 : v.kind === 'rounds' ? v.r.dl : v.kind === 'turn' ? v.rv.dl : 0, t = dl ? Math.max(0, Math.ceil((dl - now) / 1000)) : 0;
        var tt = t ? '⏱ ' + t + ' с' : ''; if (el.__t !== tt) { el.__t = tt; el.textContent = tt; el.classList.toggle('low', t > 0 && t <= 5); }
      }
      if (v.game === 'crash') { crashFrame(now); if(v.status==='active' && v.cr.t0!=null) P.raf=setTimeout(step,80); } else P.raf = setTimeout(step, 250);
    };
    P.raf = requestAnimationFrame(step);
  }

  /* ---------- раунды ---------- */
  function renderRounds(prev) {
    var v = P.v, g = v.game, R = v.r, w = document.getElementById('pv43'), st = ST[g];
    if (P.histN != null && R.hist.length > P.histN) { P.upHold.me = P.upHold.op = Date.now() + 2600; holdFor(2200); }
    P.histN = R.hist.length;
    var last = R.hist[R.hist.length - 1];
    // что сейчас показывать у игрока: его ход в текущем раунде или итог прошлого раунда
    // по порядку: сначала непоказанный итог прошлого раунда, потом ход в текущем
    if(P.verdN==null)P.verdN=g==='upgrader'?R.hist.length:Math.max(0,R.hist.length-1);
    var cur = function(who){
      // Replay queued verdicts in order, never jump to the newest roll during an older verdict.
      if(P.vb)return null;
      var i=P.verdN, h=R.hist[i];
      if(h)return {it:h[who],key:'r'+(i+1),n:i+1};
      if(R.cur[who])return {it:R.cur[who],key:'r'+R.n+(R.cur[who].hidden?'h':''),n:R.n};
      return last?{it:last[who],key:'r'+R.hist.length,n:R.hist.length}:null;
    };
    var pend = function (who) { var c = cur(who); return !!(st && c && c.it && !c.it.hidden && P.shown[who] !== c.key); };
    if (v.seq) {
      // по очереди: сначала досматриваем непоказанный ход, потом переключаемся на того, кто ходит
      var want = g === 'upgrader' && v.status === 'active' ? R.turn : P.focus && pend(P.focus) ? P.focus : pend('op') ? 'op' : pend('me') ? 'me' : v.status === 'active' ? R.turn : (P.focus || 'me');
      var why = want === 'op' && pend('op') ? 'Смотри, что выпадет у соперника' : R.turn === 'me' && R.cur.op ? 'Соперник уже сходил — теперь ты' : R.turn === 'op' && R.cur.me ? 'Ты сходил — теперь он' : R.n > 1 ? 'Раунд ' + R.n : '';
      focusTo(want, why);
    }
    ['me', 'op'].forEach(function (who) {
      var box = w.querySelector(who === 'me' ? '#pvsm' : '#pvso');
      if (!box.querySelector('.rnd43')) {
        box.innerHTML = '<div class="rnd43 r45"><div class="rshow43"></div><div class="rcap45"></div><div class="rlog43"></div></div>';
        if (st) st.b(box.querySelector('.rshow43'), who);
        if (RO && !box.__ro) { box.__ro = 1; RO.observe(box); }
      }
      var show = box.querySelector('.rshow43'), cap = box.querySelector('.rcap45'), c = cur(who), mine = who === 'me';
      if (g === 'upgrader') upRound(who, show, R);
      else if (st) {
        if (!c || !c.it) { if (!P.spin[who]) capPaint(cap, who, P.res[who]); }
        else if (c.it.hidden) { if (P.shown[who] !== c.key) { P.shown[who] = c.key; S45.rpsReady(show); } capPaint(cap, who, null, true); }
        else if (P.shown[who] !== c.key) {
          var vis = !P.spin[who] && (!v.seq || (P.focus === who && Date.now() - P.focusAt > 650));
          if (!vis) { clearTimeout(P.dt); P.dt = setTimeout(function () { if (P && P.v) render(P.v); }, 360); }
          else {
            P.shown[who] = c.key; P.sn[who] = c.n; var it = c.it, k = c.key, owner=P; P.spin[who] = 1;
            cap.dataset.h = ''; cap.innerHTML = '<span class="rolling45">' + (mine ? 'Твой ход…' : E(oppName().n) + ' играет…') + '</span>';
            holdFor(st.ms + 2800);
            P.anim[who] = Promise.resolve().then(function () { return st.play(show, it.d, it); }).catch(function () {}).then(function () {
              if (P!==owner || P.shown[who] !== k) return; P.spin[who] = 0; P.res[who] = valText(g, it.d, it.v);
              capPaint(cap, who, P.res[who]); if (cap.firstChild) S45.ani(cap.firstChild, [{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out' });
              if (mine) buzz('medium');
              if (P.v) render(P.v);
            });
          }
        } else if (!P.spin[who]) capPaint(cap, who, P.res[who]);
      }
      var hn = g === 'upgrader' || P.verdN == null ? R.hist.length : Math.min(P.verdN, R.hist.length);
      var lg = R.hist.slice(0, hn).map(function (h, i) { return '<i class="' + (h.w === who ? 'w' : h.w ? 'l' : 't') + '" title="Раунд ' + (i + 1) + '"></i>'; }).join('');
      var lb = box.querySelector('.rlog43'); if (lb.dataset.h !== lg) { lb.dataset.h = lg; lb.innerHTML = lg; }
    });
    // итог раунда — когда у обоих уже доиграла анимация
    var n = R.hist.length, nx = (P.verdN || 0) + 1;
    if (g !== 'upgrader' && nx <= n && !P.vb && !P.spin.me && !P.spin.op && (P.sn.me || 0) >= nx && (P.sn.op || 0) >= nx) {
      P.verdN = nx; P.vb = 1;
      var session=P; verdict(g, R.hist[nx - 1], nx).then(function () { if (P===session) { P.vb = 0; if (P.v) render(P.v); } });
    }
    var showing=g!=='upgrader'&&(P.vb||P.verdN<R.hist.length);
    var ac = w.querySelector('#pvac'), can = !showing && v.status === 'active' && !R.cur.me && (!v.seq || R.turn === 'me');
    var sig = g + ':' + can + ':' + R.n + ':' + v.status + ':' + (R.turn || '') + ':' + !!showing;
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    if (showing) { ac.innerHTML='<div class="wait43">Итог раунда…</div>';return; }
    if (!can) { ac.innerHTML = '<div class="wait43">' + (v.seq && !R.cur.me ? 'Раунд ' + R.n + ' · сейчас ходит ' + E(oppName().n) + ', потом ты' : 'Раунд ' + R.n + ' · ждём соперника…') + '</div>'; return; }
    var head = '<div class="how43">Раунд ' + R.n + ' · ' + HOW[g] + '</div>';
    if (g === 'flip') ac.innerHTML = head + '<div class="ac2">' + '<button class="go go43" data-a="heads">' + coin('heads') + ' Корона</button><button class="go go43" data-a="tails">' + coin('tails') + ' Пика</button></div>';
    else if (g === 'rps') ac.innerHTML = head + '<div class="ac3">' + ['r', 'p', 's'].map(function (m) { return '<button class="go go43 hand43" data-a="' + m + '">' + rps(m) + '</button>'; }).join('') + '</div>';
    else if (g === 'upgrader') ac.innerHTML = '<div class="how43">Раунд ' + R.n + ' · твой ход. Крути один раз. Больший успешный множитель берёт очко; при равенстве — ничья.</div><div class="upc43">' + UPG.map(function (m) { return '<button data-m="' + m + '"' + (P.sel.mult === m ? ' class="on"' : '') + '>x' + m + '<small>' + chance(m) + '%</small></button>'; }).join('') + '</div><button class="go go43" data-a="go">' + VERB.upgrader + '</button>';
    else ac.innerHTML = head + '<button class="go go43" data-a="go">' + VERB[g] + '</button>';
    ac.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { P.sel.mult = +b.dataset.m; ac.querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === b); }); var d = document.querySelector('#pvsm .upd44'); if (d && !(P.v.r.cur.me)) dialSet(d, P.sel.mult, chance(P.sel.mult)); buzz(); }; });
    ac.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a, inp = g === 'flip' ? { side: a } : g === 'rps' ? { move: a } : g === 'upgrader' ? { mult: P.sel.mult } : {};
        ac.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        if (g !== 'upgrader') { var show = document.querySelector('#pvsm .rshow43'), cp = document.querySelector('#pvsm .rcap45'); if (show && ST[g]) ST[g].pre(show); if (cp) { cp.dataset.h = ''; cp.innerHTML = '<span class="rolling45">' + (g === 'rps' ? 'Ход сделан…' : 'Поехали…') + '</span>'; } }
        buzz('medium'); act('roll', inp);
      };
    });
  }
  // апгрейдер в дуэли: свой циферблат всегда на экране, стрелка крутится и останавливается в зелёном или мимо
  function upMark(who, show, R) {
    var last = R.hist[R.hist.length - 1];
    if (!last || P.shown[who] !== 'u' + R.hist.length || show.querySelector('.rw43') || P.spin[who]) return;
    show.insertAdjacentHTML('beforeend', last.w === who ? '<span class="rw43 win">+1</span>' : last.w ? '<span class="rw43 lose">без очка</span>' : '<span class="rw43 tie">ничья</span>');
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
      if (P.shown[who] === 'w' + R.n + R.turn) return; P.shown[who] = 'w' + R.n + R.turn; d.classList.remove('hit', 'miss'); var om = show.querySelector('.rw43'); if (om) om.remove();
      if (P.v.status !== 'active') return;
      if (mine) { dialSet(d, P.sel.mult, chance(P.sel.mult)); lab.innerHTML = (P.v.seq && R.turn !== 'me' ? 'Ход соперника' : 'Выбери множитель и нажми «Крутить»'); }
      else { dialSet(d, 0, 0, '?', 'выбирает'); lab.innerHTML = 'Ждём ход соперника'; }
      return;
    }
    if (item.hidden) return;
    var key = 'u' + rn;
    if (P.shown[who] === key) { upMark(who, show, R); return; }
    if (P.spin[who]) return; var session = P; P.shown[who] = key; var x = item.d; P.spin[who] = 1; d.classList.remove('hit', 'miss');
    var old = show.querySelector('.rw43'); if (old) old.remove();
    dialSet(d, x.mult, x.ch); lab.innerHTML = 'Стрелка крутится…'; holdFor(3800);
    var tick = setInterval(function () { try { snd('tick'); } catch (e) {} }, 260);
    dialSpin(d, x.ang, 2200).then(function () {
      clearInterval(tick); if (P !== session) return; P.spin[who] = 0; P.seen[who] = key; P.upHold[who] = Date.now() + 2600;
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
      if (RO && !box.__ro) { box.__ro = 1; RO.observe(box); }
      RUN[g](box, s, ps, who === 'me', v);
    });
    if (v.seq && v.status === 'active') {
      var justOp = prev && prev.op && !prev.op.done && v.op.done, justMe = prev && prev.me && !prev.me.done && v.me.done;
      if ((justOp || justMe)&&g!=='mines') holdFor(2000);if(g==='mines')w.dataset.mineTurn=v.cur;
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
        box.innerHTML = '<div class="mtop43"><span>\uD83D\uDC8E <b class="mo43">0</b></span><span>\uD83D\uDCA3 ' + (v.mc || 3) + '</span></div><div class="mg43">' + Array.from({ length: 25 }, function (_, i) { return '<button aria-label="Клетка ' + (i+1) + '" data-i="' + i + '"' + (mine ? '' : ' tabindex="-1"') + '></button>'; }).join('') + '</div>';
        if (mine) box.querySelector('.mg43').onclick = function (e) { var c = e.target.closest('[data-i]'); if (!c || c.disabled || P.busy || !myRunTurn() || c.classList.contains('op')) return; c.classList.add('tap'); act('open', { i: +c.dataset.i }); };
      }
      var cells = box.querySelectorAll('.mg43 button'), was = ps ? ps.open : [];
      s.open.forEach(function (i) { var c = cells[i]; if (!c.classList.contains('op')) { c.classList.add('op'); c.classList.remove('tap'); c.innerHTML = '<span>\uD83D\uDC8E</span>'; if (was.indexOf(i) < 0) { anim(c, [{ transform: 'scale(.4) rotate(-20deg)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 360 }); try { snd('gem', s.open.length); } catch (e) {} } } });
      if (s.mines) s.mines.forEach(function (i) { var c = cells[i]; if (!c.classList.contains('mn')) { c.classList.add('mn'); c.innerHTML = '<span>\uD83D\uDCA3</span>'; if (i === s.boom) { c.classList.add('boom'); anim(box, [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 320 }); if (mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } } } });
      cells.forEach(function (c) { c.disabled=!mine||!myRunTurn()||c.classList.contains('op')||s.done; if (!s.open.length && !s.mines) { c.classList.remove('op', 'mn', 'boom'); c.innerHTML = ''; } c.classList.remove('tap'); });
      box.querySelector('.mo43').textContent = s.open.length + (s.done && s.v > 0 ? ' ✓' : '');
      box.classList.toggle('done43', s.done);
    },
    hilo: function (box, s, ps, mine) {
      if (!box.querySelector('.hl45d')) box.innerHTML = '<div class="hl45 hl45d"><div class="hlhist45"></div><div class="hlrow45"><div class="hlslot45"></div><div class="hldeck45"><i></i><i></i>' + S45.cardBack() + '</div></div><div class="hls43"></div></div>';
      var slot = box.querySelector('.hlslot45'), key = s.steps + ':' + s.hist.length + ':' + s.card + (s.bust ? 'b' : '');
      if (slot.dataset.k !== key) {
        slot.dataset.k = key; slot.innerHTML = S45.card({ r: s.card, s: (s.card * 7 + s.hist.length) % 4 }, { down: true, cls: s.bust ? 'bad45' : s.done ? 'ok45' : '' });
        var el = slot.firstChild; S45.ani(el, [{ transform: 'translateX(70%) rotate(8deg) scale(.85)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' }).then(function () { return S45.flipUp(el, 440); });
        if (s.bust && mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } else if (ps && s.steps > ps.steps) try { snd('gem', s.steps); } catch (e) {}
      }
      var hs = s.hist.slice(-6), off = s.hist.length - hs.length;
      var hh = hs.map(function (r, i) { return S45.card({ r: r, s: (r * 7 + off + i) % 4 }, { cls: 'mini' }); }).join(''), hb = box.querySelector('.hlhist45'); if (hb.dataset.h !== hh) { hb.dataset.h = hh; hb.innerHTML = hh; }
      box.querySelector('.hls43').innerHTML = s.bust ? '<b class="no">Не угадал</b> · итог ' + s.steps : 'Угадано: <b>' + s.steps + '</b>' + (s.done ? ' ✓' : '');
    },
    chicken: function (box, s, ps, mine) {
      if (!box.querySelector('.ck45')) {
        box.innerHTML = '<div class="ck45"><div class="ckc45"><canvas></canvas></div><div class="cks43"></div></div>'; box.dataset.hit = '';
        box.__hen = S45.Hen(box.querySelector('canvas'), { lanes: s.max || 10 });
        if (mine) box.querySelector('.ckc45').onclick = function () { if (myRunTurn()) { buzz('medium'); act('step'); } };
      }
      box.__hen.set(s);
      if (s.hit && !box.dataset.hit) { box.dataset.hit = 1; if (mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } }
      box.querySelector('.cks43').innerHTML = s.hit ? '<b class="no">Сбила машина</b> · итог 0' : 'Полос: <b>' + s.steps + '</b> из ' + (s.max || 10) + (s.done ? ' ✓' : mine && myRunTurn() ? ' · нажми на дорогу или «Шаг»' : '');
    },
    blackjack: function (box, s, ps, mine) {
      if (!box.querySelector('.bj45d')) box.innerHTML = '<div class="bj45 bj45d"><div class="bjshoe45"><i></i><i></i><i></i></div><div class="bjh45"></div><div class="bjt43"></div></div>';
      var h = box.querySelector('.bjh45'), n = h.children.length;
      if (n > s.cards.length) { h.innerHTML = ''; n = 0; }
      s.cards.slice(n).forEach(function (c, i) { h.insertAdjacentHTML('beforeend', S45.card(c)); S45.deal(h.lastElementChild, { x: 90, y: -110 }, i * 220); setTimeout(function () { try { snd('card'); } catch (e) {} }, i * 220); });
      box.querySelector('.bjt43').innerHTML = s.bust ? '<b class="no">' + s.total + ' · перебор</b>' : '<b>' + s.total + '</b>' + (s.v === 22 ? ' · блэкджек!' : s.done ? ' ✓' : '');
      box.classList.toggle('bust45', !!s.bust);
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
    var opt = mine && P.bb.opt; if (moved && mine) P.bb.opt = 0;
    if (moved) {
      (s.last || []).forEach(function (i) { if (s.bd[i] && !opt) anim(cells[i], [{ transform: 'scale(.3)', opacity: .2 }, { transform: 'scale(1.12)' }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' }); });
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
    var g = box.querySelector('.bbg44'), t = box.querySelector('.bbt44'), drag = null, marked = [], mk = '';
    var clear = function () { for (var k = 0; k < marked.length; k++) marked[k].classList.remove('pv', 'bad'); marked = []; mk = ''; };
    var cellAt = function (x, y, r) { if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null; return { cx: Math.min(7, Math.floor((x - r.left) / r.width * 8)), cy: Math.min(7, Math.floor((y - r.top) / r.height * 8)) }; };
    // подсветка меняется только когда фигура переходит на другую клетку — без лишней перерисовки
    var preview = function (sh, at) {
      if (!at) { clear(); return null; }
      var f = fitAt(P.v.me.bd, sh, at.cx, at.cy), key = f.x + ':' + f.y + ':' + f.ok; if (key === mk) return f;
      clear(); mk = key;
      BBS[sh].forEach(function (q) { var R = f.y + q[0], C = f.x + q[1]; if (R >= 0 && R < 8 && C >= 0 && C < 8) { var el = g.children[R * 8 + C]; el.classList.add(f.ok ? 'pv' : 'bad'); marked.push(el); } });
      return f;
    };
    var place = function (i, f, quiet) {
      if (!f || !f.ok) { buzz('err'); if (!quiet) toast('Сюда фигура не помещается'); return; }
      clear(); var sh = P.v.me.pcs[i];
      // сразу ставим фигуру на поле, не дожидаясь ответа сервера
      BBS[sh].forEach(function (q) { var el = g.children[(f.y + q[0]) * 8 + f.x + q[1]]; if (el) { el.className = 'c' + (1 + sh % 6); el.dataset.k = el.className; S45.ani(el, [{ transform: 'scale(.4)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); } });
      var slot = t.children[i]; if (slot) slot.innerHTML = ''; t.dataset.k = ''; P.bb.opt = 1; buzz('light'); try { snd('click'); } catch (e) {}
      act('place', { i: i, x: f.x, y: f.y });
    };
    t.addEventListener('pointerdown', function (e) {
      var p = e.target.closest('[data-p]'); if (!p || drag || !e.isPrimary || !myRunTurn() || P.busy) return;
      var i = +p.dataset.p, sh = P.v.me.pcs[i]; if (sh == null) return;
      e.preventDefault(); P.bb.sel = i; t.querySelectorAll('.bbs44').forEach(function (x, k) { x.classList.toggle('on', k === i); }); buzz();
      var gr = g.getBoundingClientRect(), u = gr.width / 8;
      var gh = p.cloneNode(true); gh.className = 'bbp44 ghost44'; gh.style.setProperty('--u', (u - 3).toFixed(1) + 'px'); gh.style.setProperty('--gap', '3px'); document.body.appendChild(gh);
      drag = { i: i, sh: sh, gh: gh, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, mv: false, f: null, r: gr, raf: 0, lift: Math.max(48, u * 1.6) };
      var paint = function () {
        if (!drag) return; drag.raf = 0;
        drag.gh.style.transform = 'translate3d(' + drag.x.toFixed(1) + 'px,' + (drag.y - drag.lift).toFixed(1) + 'px,0) translate(-50%,-50%)';
        drag.f = drag.mv ? preview(drag.sh, cellAt(drag.x, drag.y - drag.lift, drag.r)) : null;
      };
      var move = function (ev) {
        if (!drag || ev.pointerId !== e.pointerId) return; drag.x = ev.clientX; drag.y = ev.clientY;
        if (!drag.mv && Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0) > 6) { drag.mv = true; drag.gh.classList.add('on'); }
        if (!drag.raf) drag.raf = requestAnimationFrame(paint);
      };
      var up = function (ev) {
        if (ev.type !== 'blur' && ev.pointerId !== e.pointerId) return; window.removeEventListener('blur', up);
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (!drag) return; var d = drag; drag = null; cancelAnimationFrame(d.raf); d.gh.remove();
        if (ev.type === 'pointerup' && box.isConnected && myRunTurn() && !P.busy && P.v.me.pcs[d.i] === d.sh && d.mv) { var f = preview(d.sh, cellAt(ev.clientX, ev.clientY - d.lift, g.getBoundingClientRect())); if (f) place(d.i, f, true); else clear(); } else clear();
      };
      paint(); window.addEventListener('blur', up); window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    g.addEventListener('click', function (e) {
      var c = e.target.closest('[data-i]'); if (!c || !myRunTurn() || P.busy) return;
      var i = P.bb.sel, sh = P.v.me.pcs[i]; if (sh == null) return toast('Сначала выбери фигуру снизу');
      var n = +c.dataset.i; place(i, fitAt(P.v.me.bd, sh, n % 8, (n / 8) | 0));
    });
  }

  function flightView(v,w) {
    const prep=v.cr.t0==null, mine=v.cr.ready?.me, opReady=v.cr.ready?.op, done=v.status!=='active';
    const phase=done?'finish':prep?'ready':'flight';w.dataset.flight=phase;
    const label=(s,r)=>s.cash?'Забрал ×'+s.cash.toFixed(2):s.done?'Не успел':done?'Раунд окончен':prep?(r?'Готов':'Не готов'):'В полёте';
    const who=(name,side,r)=>`<strong>${E(name)}</strong><span>${label(v[side],r)}</span>`;
    w.querySelector('#pvbo').innerHTML=who(v.bot?'Бот · '+oppName().n:oppName().n,'op',opReady);
    w.querySelector('#pvbm').innerHTML=who('Ты','me',mine);
    w.querySelector('#pvmid').innerHTML='<span>КРАШ &nbsp; / &nbsp; ДУЭЛЬ</span><b>Банк: '+fm(2*v.bet)+'</b>';
    const stage=w.querySelector('#pvsm');
    if(!stage.querySelector('.flightClub'))stage.innerHTML='<div class="flightClub"><div class="flightTag"></div><b class="flightNumber"></b><img src="/img/club/ship.svg" alt="" class="flightShip"></div>';
    const tag=stage.querySelector('.flightTag'),num=stage.querySelector('.flightNumber');
    tag.textContent=prep?'ПРЕДПОЛЁТНАЯ ПРОВЕРКА':done?'РАУНД ЗАВЕРШЁН':'ОБЩИЙ ПОЛЁТ';
    if(prep)num.textContent=done?'Без старта':'До взлёта';
    const ac=w.querySelector('#pvac');
    if(prep&&!done){ac.innerHTML='<h3>Готов к полёту?</h3><p>Ракета одна на двоих. После старта нажми «Забрать» до крушения. Кто зафиксирует больший множитель, тот получит банк.</p><button class="go go43" '+(mine?'disabled':'')+'>'+ (mine?'Ты готов · ждём соперника':'Я готов')+'</button><small>Без двух подтверждений за 2 минуты ставки вернутся.</small>';ac.querySelector('button').onclick=e=>{e.currentTarget.disabled=true;act('ready')};}
    else if(!done&&!v.me.done){ac.innerHTML='<p>Зафиксируй множитель до крушения.</p><button class="go go43" id="crb43" disabled>Ждём старта</button>';ac.querySelector('button').onclick=e=>{e.currentTarget.disabled=true;act('cash')};}
    else ac.innerHTML='<p role="status">'+(done?(prep&&v.w==='draw'?'Полёт не начался. Ставки возвращены.':'Раунд окончен'):(v.me.cash?'Твой результат: ×'+v.me.cash.toFixed(2)+'. Ждём соперника.':'Крушение. Ждём итогов.'))+'</p>';
  }
  function crashFrame(now) {
    const v=P.v;if(!v?.cr || v.cr.t0==null)return;
    const w=document.getElementById('pv43');if(!w)return;const t=now-v.cr.t0,over=v.cr.tc!=null&&now>=v.cr.tc;
    const x=over?v.cr.cp:v.status==='done'?Math.max(v.me.cash||1,v.op.cash||1):Math.floor(Math.exp(v.cr.k*Math.max(0,t)/1000)*100)/100;
    const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
    text(w.querySelector('.flightTag'),over?'КРУШЕНИЕ':v.status==='done'?'РАУНД ЗАВЕРШЁН':t<0?'ОТСЧЁТ ДО СТАРТА':'ОБЩИЙ МНОЖИТЕЛЬ');
    text(w.querySelector('.flightNumber'),t<0?String(Math.ceil(-t/1000)):'×'+x.toFixed(2));
    const stage=w.querySelector('.flightClub');if(stage){const p=Math.min(.96,Math.log(Math.max(1,x))/Math.log(8));stage.style.setProperty('--travel',(p*62)+'%');stage.classList.toggle('impact',!!over);}
    const b=w.querySelector('#crb43');if(b){b.disabled=t<0||over||P.busy;text(b,t<0?'Старт через '+Math.ceil(-t/1000)+' с':over?'Полёт окончен':P.busy?'Фиксируем…':'Забрать ×'+x.toFixed(2));}
  }
  /* ---------- русская рулетка (общий револьвер) ---------- */
  function renderTurn(prev) {
    var v = P.v, R = v.rv, w = document.getElementById('pv43'), o = oppName();
    var mid = w.querySelector('#pvmid');
    if (!w.querySelector('.rvw43')) {
      w.querySelector('#pvso').innerHTML = '<div class="rvp43 op">' + V.actor49() + '<small class="rvs43"></small></div>';
      w.querySelector('#pvsm').innerHTML = '<div class="rvp43 me">' + V.actor49() + '<small class="rvs43"></small></div>';
      var stg = document.createElement('div'); stg.className = 'rvst45'; stg.innerHTML = '<div class="rvaim45 me"></div><div class="rvaim45 op"></div>';
      var g = document.createElement('div'); g.className = 'rvw43'; g.innerHTML = '<div class="rvgun44">' + (V.revolverSvg ? V.revolverSvg('pv') : '\uD83D\uDD2B') + '</div><div class="rvdrum43">' + (V.drumSvg ? V.drumSvg('pvd') : '') + '</div><div class="rvbang43">БАХ!</div><div class="rvclick43">щёлк</div>';
      stg.appendChild(g); mid.after(stg);
      var info = document.createElement('div'); info.className = 'rvinfo44'; info.id = 'rvinfo'; stg.after(info);
    }
    var gun = w.querySelector('.rvw43'), my = R.turn === 'me' && v.status === 'active';
    var sp = R.spent == null ? R.pos : R.spent, base = R.pos - sp, left = 6 - sp;
    var news = prev ? R.shots.length - prev.rv.shots.length : 0, sh = R.shots[R.shots.length - 1];
    var paint = function () {
      if (!P || !w.isConnected) return; var VV = P.v.rv, spp = VV.spent == null ? VV.pos : VV.spent, b0 = VV.pos - spp;
      gun.classList.toggle('aim-me', VV.turn === 'me'); gun.classList.toggle('aim-op', VV.turn !== 'me');
      if (V.drumSet) V.drumSet(w.querySelector('.rvdrum43'), { spentList: Array.from({ length: spp }, function (_, k) { return (b0 + k) % 6; }), bullet: VV.bullet, at: VV.pos % 6 });
      var inf = document.getElementById('rvinfo'), lf = 6 - spp;
      w.classList.toggle('rvme45', VV.turn === 'me' && P.v.status === 'active'); w.classList.toggle('rvop45', VV.turn !== 'me' && P.v.status === 'active');
      if (inf) inf.innerHTML = P.v.status === 'active' ? '<b>' + (VV.turn === 'me' ? '\uD83D\uDC49 Твоя очередь' : 'Очередь: ' + E(o.n)) + '</b><span>Камора ' + (spp + 1) + ' из 6 · шанс выстрела <b>1 из ' + lf + '</b></span><i class="rvbar44">' + Array.from({ length: 6 }, function (_, k) { return '<u class="' + (k < spp ? 'sp' : k === spp ? 'now' : '') + '"></u>'; }).join('') + '</i>' : '';
    };
    if (prev && news > 0) {
      // сначала револьвер смотрит на того, кто стреляет, напряжение, потом выстрел или щелчок, затем передаём ход
      gun.classList.toggle('aim-me', sh.who === 'me'); gun.classList.toggle('aim-op', sh.who !== 'me');
      var tgt = w.querySelector(sh.who === 'me' ? '#pvme' : '#pvop'); w.classList.add('tense44'); holdFor(3600); tgt && tgt.classList.add('aimed45');
      var face = tgt && tgt.querySelector('.actor49'); if (face) face.classList.add('sweat45');
      var inf = document.getElementById('rvinfo'); if (inf) inf.innerHTML = '<b>' + (sh.who === 'me' ? 'Ты нажимаешь на курок…' : E(o.n) + ' нажимает на курок…') + '</b>' + (sh.spin ? '<span>барабан раскручен</span>' : '');
      if (sh.spin && sh.who !== 'me' && V.drumSpin) V.drumSpin(w.querySelector('.rvdrum43'));
      setTimeout(function () {
        if (!P) return; w.classList.remove('tense44'); if (face) face.classList.remove('sweat45');
        (V.shotFx ? V.shotFx(gun, sh.fired, tgt, sh.spin) : Promise.resolve()).then(function () {
          if (!P) return; var s2 = tgt && tgt.querySelector('.rvs43');
          if (face) { face.dataset.mood=sh.fired?'dead':'joy'; if(!sh.fired)setTimeout(function(){if(face.dataset.mood==='joy')face.dataset.mood='wait';},1500); }
          if (tgt) setTimeout(function () { tgt.classList.remove('aimed45'); }, 900);
          if (s2) { s2.innerHTML = sh.fired ? '<b class="no">\uD83D\uDCA5 выстрел</b>' : '<b class="ok">щёлк — пусто</b>'; anim(s2, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360 }); }
          if (sh.who === 'me' || sh.fired) V.buzz(sh.fired ? 'err' : 'medium');
          setTimeout(paint, sh.fired ? 0 : 900);
        });
      }, 1400);
    } else paint();
    var ac = w.querySelector('#pvac'), sig = [R.turn, R.pos, v.status, R.spun.me].join(':');
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    var delay = prev && news > 0 ? 3300 : 0;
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
    var credit = draw ? v.bet : won ? v.paid : 0, net = credit - v.bet;
    var sum = 'Зачислено: ' + fm(credit) + ' 🪙';
    var receipt = '<div class="receipt49"><span>Твоя ставка <b>' + fm(v.bet) + '</b></span><span>Изменение баланса <b>' + (net>0?'+':net<0?'−':'') + fm(Math.abs(net)) + '</b></span></div>';
    var d = document.createElement('div'); d.className = 'pvres43 ' + (draw ? 'draw' : won ? 'win' : 'lose');
    d.innerHTML = '<div class="pvrc43"><small>' + E(v.name) + ' · против ' + E(o.n) + (v.bot ? ' (бот)' : '') + '</small><h2>' + (draw ? 'Ничья' : won ? 'Победа!' : 'Поражение') + '</h2><b class="pvsum43">' + sum + '</b>' + receipt + detail(v) +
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
    if(v.game==='crash'&&v.cr.t0==null&&v.w==='draw')return '<p>Не все игроки подтвердили готовность. Ставки возвращены.</p>';
    if (v.kind === 'run') return '<div class="pvd43">Ты: <b>' + (v.me.v > 0 ? runScore(v.game, v.me) : '—') + '</b> · Соперник: <b>' + (v.op.v > 0 ? runScore(v.game, v.op) : '—') + '</b>' + (v.cr && v.cr.cp ? '<br>Ракета взорвалась на x' + v.cr.cp : '') + '</div>';
    var last = v.rv.shots[v.rv.shots.length - 1]; return '<div class="pvd43">' + (last && last.fired ? (last.who === 'me' ? 'Патрон достался тебе' : 'Патрон достался сопернику') + ' на ' + v.rv.shots.length + '-м выстреле' : (v.w===v.role?'Соперник сдался':'Ты сдался')) + '</div>';
  }

  /* ---------- вернуться в незаконченную дуэль после перезапуска ---------- */
  setTimeout(function () { if (typeof me === 'undefined' || !me) return; api('pv_cur').then(function (r) { if (r.pv && !P) V.pvOpen(r.pv.id); }).catch(function () {}); }, 3200);
})();
