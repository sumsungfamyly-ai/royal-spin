/* v43: экран дуэли «пополам». Снизу — твоя игра и только нужные кнопки, сверху — игра соперника вживую. */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, toast = V.toast;
  var SUIT = ['♠', '♥', '♦', '♣'], RN = function (r) { return r === 1 || r === 14 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r); };
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var VERB = { slots: '🎰 Крутить', dice: '🎲 Бросить кубики', roulette: '🎡 Запустить шарик', wheel: '🎁 Крутить колесо', plinko: '🔮 Бросить шар', card: '🎴 Тянуть карту', upgrader: '⬆️ Крутить' };
  var HOW = { slots: 'Выше комбинация — твой раунд', dice: 'Больше сумма — твой раунд', roulette: 'Больше число — твой раунд', wheel: 'Больше приз — твой раунд', plinko: 'Больше множитель — твой раунд', card: 'Старше карта — твой раунд', flip: 'Угадал сторону, а соперник нет — твой раунд', rps: 'Камень > ножницы > бумага > камень', upgrader: 'Попал в зелёное с бо́льшим множителем — твой раунд',
    mines: 'Больше кристаллов — победа, при равенстве — кто быстрее', hilo: 'Больше угаданных карт — победа, при равенстве — кто быстрее', chicken: 'Больше полос — победа, при равенстве — кто быстрее', blackjack: 'Набери больше, но не больше 21', crash: 'Забери позже соперника, но до взрыва', sector: 'Жмите на курок по очереди. Кому выпадет патрон — проиграл' };
  var P = null;

  function card(c, cls) { var red = c.s === 1 || c.s === 2; return '<span class="pc43' + (red ? ' red' : '') + (cls ? ' ' + cls : '') + '"><b>' + RN(c.r) + '</b><i>' + SUIT[c.s] + '</i></span>'; }
  function die(n) { return '<span class="die43">' + Array.from({ length: 9 }, function (_, i) { return '<i' + (PIPS[n].indexOf(i) > -1 ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  function sym(s) { return window.__slotSticker ? window.__slotSticker(s) : s; }
  function rps(m) { return window.__rpsSvg && window.__rpsSvg[m] ? window.__rpsSvg[m] : { r: '✊', p: '✋', s: '✌️' }[m]; }
  function coin(face) { return '<span class="pcoin43 ' + face + '">' + (face === 'heads' ? '♛' : '♠') + '</span>'; }

  /* ---------- раунды: итог одного действия ---------- */
  function showD(g, d, x) {
    if (!d) return '<div class="rq43">?</div>';
    if (d.hidden) return '<div class="rq43 ready">✓<small>сделал выбор</small></div>';
    if (g === 'slots') return '<div class="rsl43 ' + d.kind + '">' + d.reels.map(function (s) { return '<span>' + sym(s) + '</span>'; }).join('') + '</div>';
    if (g === 'dice') return '<div class="rdc43">' + die(d.d[0]) + die(d.d[1]) + '<b>' + (d.d[0] + d.d[1]) + '</b></div>';
    if (g === 'roulette') return '<div class="rrl43"><span class="ball43 ' + d.color + '">' + d.n + '</span></div>';
    if (g === 'wheel') return '<div class="rwh43"><b>' + fm(d.prize) + '</b><small>приз</small></div>';
    if (g === 'plinko') return '<div class="rpl43"><b>x' + d.mult + '</b><small>лунка ' + (d.slot + 1) + '</small></div>';
    if (g === 'card') return '<div class="rcd43">' + card({ r: d.r, s: d.s }, 'big') + '</div>';
    if (g === 'flip') return '<div class="rfl43">' + coin(d.coin) + '<small>' + (d.side === 'heads' ? 'ставил на орла' : 'ставил на решку') + ' · ' + (d.side === d.coin ? '<b class="ok">угадал</b>' : '<b class="no">мимо</b>') + '</small></div>';
    if (g === 'rps') return '<div class="rrp43">' + rps(d.move) + '</div>';
    if (g === 'upgrader') return '<div class="rup43"><span class="ring43" style="--ch:' + d.ch + ';--ang:' + d.ang + 'deg"><i></i><b>x' + d.mult + '</b></span><small>' + (d.hit ? '<b class="ok">попал</b>' : '<b class="no">мимо</b>') + '</small></div>';
    return '';
  }
  function rolling(g) {
    if (g === 'slots') return '<div class="rsl43 spin"><span>🍒</span><span>💎</span><span>7️⃣</span></div>';
    if (g === 'dice') return '<div class="rdc43 spin">' + die(3) + die(5) + '</div>';
    if (g === 'roulette') return '<div class="rrl43 spin"><span class="whl43"></span></div>';
    if (g === 'wheel') return '<div class="rwh43 spin"><span class="whl43 w2"></span></div>';
    if (g === 'plinko') return '<div class="rpl43 spin"><span class="pball43"></span></div>';
    if (g === 'card') return '<div class="rcd43 spin"><span class="pc43 back big"></span></div>';
    if (g === 'flip') return '<div class="rfl43 spin">' + coin('heads') + '</div>';
    if (g === 'rps') return '<div class="rrp43 spin">' + rps('r') + '</div>';
    if (g === 'upgrader') return '<div class="rup43 spin"><span class="ring43" style="--ch:30;--ang:0deg"><i></i></span></div>';
    return '<div class="rq43">…</div>';
  }

  /* ---------- построение экрана ---------- */
  V.pvOpen = function (id) {
    if (P && P.id === id && document.getElementById('pv43')) return;
    V.pvClose(true);
    P = { id: id, v: null, rev: -1, off: 0, names: {}, shown: {}, timer: 0, raf: 0, resShown: false, busy: false, sel: { side: 'heads', move: 'r', mult: 2 } };
    var w = document.createElement('div'); w.id = 'pv43'; w.className = 'pv43 enter';
    w.innerHTML = '<div class="pvh43 op" id="pvop"><div class="pvbar43" id="pvbo"></div><div class="pvst43" id="pvso"><div class="pvload43">Загрузка…</div></div></div>' +
      '<div class="pvmid43" id="pvmid"></div>' +
      '<div class="pvh43 me" id="pvme"><div class="pvst43" id="pvsm"></div><div class="pvac43" id="pvac"></div><div class="pvbar43" id="pvbm"></div></div>' +
      '<button class="pvfl43" id="pvfl" aria-label="Сдаться">🏳</button>';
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
    if (!P) return; clearTimeout(P.timer); cancelAnimationFrame(P.raf); P = null;
    var w = document.getElementById('pv43'); if (w) { if (silent) w.remove(); else { w.classList.add('out'); setTimeout(function () { w.remove(); }, 380); } }
    document.body.classList.remove('pvon43'); try { tg.disableClosingConfirmation(); } catch (e) {}
  };
  function poll() {
    if (!P) return; clearTimeout(P.timer); var id = P.id;
    api('pv_state', { id: id, rev: P.rev }).then(function (r) { if (P && P.id === id) apply(r); }).catch(function (e) { if (P && P.id === id && /не найдена/.test(e.message)) { toast(e.message); V.pvClose(); } }).then(function () {
      if (!P || P.id !== id) return; var v = P.v, fast = v && v.status === 'active' && (v.game === 'crash' || v.kind === 'turn' || (v.kind === 'rounds') || (v.kind === 'run' && v.me && v.me.done));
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
    return api('pv_act', { id: id, act: a, inp: inp || {} }).then(function (r) { if (P && P.id === id) apply(r); }).catch(function (e) { toast(e.message); buzz('err'); if (P && P.v) { if (P.spin) P.spin.me = 0; P.shown.me = null; var ac = document.getElementById('pvac'); if (ac) ac.dataset.sig = ''; render(P.v); } }).then(function () { if (P) P.busy = false; });
  }
  function oppName() { if (!P) return {}; var ks = Object.keys(P.names || {}), mid = String(me.id), k = ks.filter(function (x) { return x !== mid; })[0]; return (P.names || {})[k] || { n: 'Соперник', av: '👤' }; }

  function render(prev) {
    var v = P.v, w = document.getElementById('pv43'); if (!w) return;
    w.dataset.g = v.game; w.dataset.k = v.kind;
    var o = oppName(), fee = Math.floor(v.bet * 2 * (cfg.duelFee || 0) / 100);
    var sc = v.kind === 'rounds' ? v.r.sc : null;
    var dots = function (who) { if (!sc) return ''; var n = v.r.need; return '<span class="dots43">' + Array.from({ length: n }, function (_, i) { return '<i' + (sc[who] > i ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; };
    var st = function (who) {
      if (v.kind === 'run') { var s = v[who]; if (!s) return ''; return s.done ? (s.v > 0 ? '<em class="ok">итог ' + runScore(v.game, s) + '</em>' : '<em class="no">' + (v.game === 'blackjack' ? 'перебор' : v.game === 'crash' ? 'не успел' : 'проиграл забег') + '</em>') : '<em>играет…</em>'; }
      if (v.kind === 'turn') return v.rv.turn === (who === 'me' ? 'me' : 'op') && v.status === 'active' ? '<em class="hot">ход</em>' : '';
      return '';
    };
    w.querySelector('#pvbo').innerHTML = '<span class="av43">' + E(o.av) + '</span><b>' + E(o.n) + (o.bot ? ' <em class="bot43">бот</em>' : '') + '</b>' + dots('op') + st('op');
    w.querySelector('#pvbm').innerHTML = '<span class="av43">' + E(me.avatar || '😎') + '</span><b>Ты</b>' + dots('me') + st('me');
    var mid = '<span class="bank43">🏆 ' + fm(v.bet * 2 - fee) + ' 🪙</span><span class="pvg43">' + E(v.name) + '</span><span class="tm43" id="pvtm"></span>';
    w.querySelector('#pvmid').innerHTML = mid;
    w.querySelector('#pvfl').hidden = v.status !== 'active';
    if (v.kind === 'rounds') renderRounds(prev);
    else if (v.kind === 'run') renderRun(prev);
    else renderTurn(prev);
    timerLoop();
    if (v.status === 'done' && !P.resShown) { P.resShown = true; setTimeout(showResult, v.kind === 'turn' ? 1900 : 1300); }
  }
  function runScore(g, s) { return g === 'mines' ? s.v + ' 💎' : g === 'blackjack' ? (s.v === 22 ? 'блэкджек' : s.v) : g === 'crash' ? 'x' + s.v : s.v + (g === 'chicken' ? ' пол.' : ' верн.'); }
  function timerLoop() {
    cancelAnimationFrame(P.raf);
    var step = function () {
      if (!P || !P.v) return; var v = P.v, el = document.getElementById('pvtm'), now = snow();
      if (el) {
        var dl = v.status !== 'active' ? 0 : v.kind === 'rounds' ? v.r.dl : v.kind === 'turn' ? v.rv.dl : 0, t = dl ? Math.max(0, Math.ceil((dl - now) / 1000)) : 0;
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
    ['me', 'op'].forEach(function (who) {
      var box = w.querySelector(who === 'me' ? '#pvsm' : '#pvso');
      if (!box.querySelector('.rnd43')) box.innerHTML = '<div class="rnd43"><div class="rshow43"></div><div class="rlog43"></div></div>';
      var last = R.hist[R.hist.length - 1], show = box.querySelector('.rshow43'), item = null, rn = 0, mark = '';
      if (R.cur[who]) { item = R.cur[who]; rn = R.n; }
      else if (last) { item = last[who]; rn = R.hist.length; mark = last.w === who ? '<span class="rw43 win">+1</span>' : last.w ? '<span class="rw43 lose">−1</span>' : '<span class="rw43 tie">ничья</span>'; }
      P.spin = P.spin || {};
      if (!item) { if (P.shown[who] !== 'w') { P.shown[who] = 'w'; show.innerHTML = '<div class="rq43">' + (who === 'me' ? 'Твой ход' : 'Ждём…') + '</div>'; } }
      else {
        var key = rn + (item.hidden ? 'h' : '');
        if (P.shown[who] !== key) {
          P.shown[who] = key; var html = showD(g, item) + mark;
          if (item.hidden) show.innerHTML = html;
          else {
            if (!P.spin[who]) { show.innerHTML = rolling(g); P.spin[who] = Date.now(); }
            var wait = Math.max(120, (g === 'rps' ? 700 : 1050) - (Date.now() - P.spin[who]));
            (function (k, h) { setTimeout(function () { if (!P || P.shown[who] !== k) return; P.spin[who] = 0; show.innerHTML = h; anim(show.firstChild, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); if (who === 'me') V.buzz('medium'); }, wait); })(key, html);
          }
        } else if (mark && !P.spin[who] && !show.querySelector('.rw43')) { show.insertAdjacentHTML('beforeend', mark); anim(show.lastChild, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380 }); }
      }
      box.querySelector('.rlog43').innerHTML = R.hist.map(function (h, i) { return '<i class="' + (h.w === who ? 'w' : h.w ? 'l' : 't') + '" title="Раунд ' + (i + 1) + '"></i>'; }).join('');
    });
    var ac = w.querySelector('#pvac'), can = v.status === 'active' && !R.cur.me;
    var sig = g + ':' + can + ':' + R.n + ':' + v.status;
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    if (!can) { ac.innerHTML = '<div class="wait43">Раунд ' + R.n + ' · ждём соперника…</div>'; return; }
    var head = '<div class="how43">Раунд ' + R.n + ' · ' + HOW[g] + '</div>';
    if (g === 'flip') ac.innerHTML = head + '<div class="ac2">' + '<button class="go go43" data-a="heads">' + coin('heads') + ' Орёл</button><button class="go go43" data-a="tails">' + coin('tails') + ' Решка</button></div>';
    else if (g === 'rps') ac.innerHTML = head + '<div class="ac3">' + ['r', 'p', 's'].map(function (m) { return '<button class="go go43 hand43" data-a="' + m + '">' + rps(m) + '</button>'; }).join('') + '</div>';
    else if (g === 'upgrader') ac.innerHTML = head + '<div class="upc43">' + [1.5, 2, 3, 5, 10].map(function (m) { return '<button data-m="' + m + '"' + (P.sel.mult === m ? ' class="on"' : '') + '>x' + m + '<small>' + Math.round((100 - (cfg.edge || 3)) / m) + '%</small></button>'; }).join('') + '</div><button class="go go43" data-a="go">' + VERB.upgrader + '</button>';
    else ac.innerHTML = head + '<button class="go go43" data-a="go">' + VERB[g] + '</button>';
    ac.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { P.sel.mult = +b.dataset.m; ac.querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === b); }); buzz(); }; });
    ac.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a, inp = g === 'flip' ? { side: a } : g === 'rps' ? { move: a } : g === 'upgrader' ? { mult: P.sel.mult } : {};
        ac.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        var show = document.querySelector('#pvsm .rshow43'); if (show) show.innerHTML = rolling(g); buzz('medium');
        P.spin = P.spin || {}; P.spin.me = Date.now();
        act('roll', inp);
      };
    });
  }

  /* ---------- забеги ---------- */
  function renderRun(prev) {
    var v = P.v, g = v.game, w = document.getElementById('pv43');
    ['me', 'op'].forEach(function (who) {
      var box = w.querySelector(who === 'me' ? '#pvsm' : '#pvso'), s = v[who], ps = prev && prev[who];
      RUN[g](box, s, ps, who === 'me', v);
    });
    var ac = w.querySelector('#pvac'), s = v.me, sig = g + JSON.stringify([s.done, s.steps, s.total, (s.open || []).length, v.status, s.card]);
    if (g === 'crash') sig = g + s.done + v.status + (v.cr.cp ? 1 : 0);
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    if (s.done) { ac.innerHTML = '<div class="wait43">' + (s.v > 0 ? 'Твой итог: <b>' + runScore(g, s) + '</b>' : 'Забег окончен') + ' · ждём соперника…</div>'; return; }
    var b = function (a, t, cls) { return '<button class="go go43 ' + (cls || '') + '" data-a="' + a + '">' + t + '</button>'; };
    var head = '<div class="how43">' + HOW[g] + '</div>';
    if (g === 'mines') ac.innerHTML = head + b('stop', s.open.length ? '💰 Остановиться · ' + s.open.length + ' 💎' : 'Открой клетку', 'gold') ;
    else if (g === 'hilo') ac.innerHTML = head + '<div class="ac2">' + b('hi', '▲ Выше или равно') + b('lo', '▼ Ниже или равно') + '</div>' + (s.steps ? b('stop', '✋ Хватит · ' + s.steps + ' верн.', 'sec') : '');
    else if (g === 'chicken') ac.innerHTML = head + '<div class="ac2">' + b('step', '🐔 Шаг вперёд') + (s.steps ? b('stop', '✋ Стоп · ' + s.steps, 'sec') : '') + '</div>';
    else if (g === 'blackjack') ac.innerHTML = head + '<div class="ac2">' + b('hit', '➕ Ещё карту') + b('stand', '✋ Хватит · ' + s.total, 'sec') + '</div>';
    else if (g === 'crash') ac.innerHTML = '<button class="go go43 gold crb43" data-a="cash" id="crb43">Ждём взлёта…</button>';
    var mb = ac.querySelector('[data-a="stop"]'); if (g === 'mines' && mb && !s.open.length) mb.disabled = true;
    ac.querySelectorAll('[data-a]').forEach(function (x) { x.onclick = function () { buzz('medium'); act(x.dataset.a); }; });
  }
  var RUN = {
    mines: function (box, s, ps, mine, v) {
      if (!box.querySelector('.mg43')) {
        box.innerHTML = '<div class="mtop43"><span>💎 <b class="mo43">0</b></span><span>💣 3</span></div><div class="mg43">' + Array.from({ length: 25 }, function (_, i) { return '<button data-i="' + i + '"' + (mine ? '' : ' tabindex="-1"') + '></button>'; }).join('') + '</div>';
        if (mine) box.querySelector('.mg43').onclick = function (e) { var c = e.target.closest('[data-i]'); if (!c || !P || P.v.me.done || P.v.status !== 'active' || c.classList.contains('op')) return; c.classList.add('tap'); act('open', { i: +c.dataset.i }); };
      }
      var cells = box.querySelectorAll('.mg43 button'), was = ps ? ps.open : [];
      s.open.forEach(function (i) { var c = cells[i]; if (!c.classList.contains('op')) { c.classList.add('op'); c.classList.remove('tap'); c.innerHTML = '<span>💎</span>'; if (was.indexOf(i) < 0) anim(c, [{ transform: 'scale(.4) rotate(-20deg)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 360 }); } });
      if (s.mines) s.mines.forEach(function (i) { var c = cells[i]; if (!c.classList.contains('mn')) { c.classList.add('mn'); c.innerHTML = '<span>💣</span>'; if (i === s.boom) { c.classList.add('boom'); anim(box, [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 320 }); if (mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } } } });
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
      if (!box.querySelector('.ck43')) box.innerHTML = '<div class="ck43"><div class="road43">' + Array.from({ length: 11 }, function (_, i) { return '<span class="ln43' + (i === 0 ? ' st' : '') + '">' + (i ? '<small>' + i + '</small>' : '') + '</span>'; }).join('') + '<i class="hen43">🐔</i><i class="car43">🚗</i></div><div class="cks43"></div></div>';
      var hen = box.querySelector('.hen43'), car = box.querySelector('.car43'), pct = s.steps / 10 * 100 / 1.1;
      hen.style.left = 'calc(' + (s.steps / 11 * 100 + 100 / 22) + '% - 14px)';
      if (s.hit && !box.dataset.hit) { box.dataset.hit = 1; car.style.left = hen.style.left; car.classList.add('go'); hen.classList.add('hit'); if (mine) { V.buzz('err'); try { snd('lose'); } catch (e) {} } }
      else if (ps && s.steps > ps.steps) anim(hen, [{ transform: 'translateY(0)' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], { duration: 300 });
      void pct;
      box.querySelector('.cks43').innerHTML = s.hit ? '<b class="no">Сбила машина</b>' : 'Полос: <b>' + s.steps + '</b>' + (s.done ? ' ✓' : '');
    },
    blackjack: function (box, s, ps, mine) {
      if (!box.querySelector('.bj43')) box.innerHTML = '<div class="bj43"><div class="bjh43"></div><div class="bjt43"></div></div>';
      var h = box.querySelector('.bjh43'), n = h.children.length;
      if (n > s.cards.length) { h.innerHTML = ''; n = 0; }
      s.cards.slice(n).forEach(function (c, i) { h.insertAdjacentHTML('beforeend', card(c, 'big')); anim(h.lastChild, [{ transform: 'translate(40px,-60px) rotate(18deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 140, fill: 'backwards' }); });
      box.querySelector('.bjt43').innerHTML = s.bust ? '<b class="no">' + s.total + ' · перебор</b>' : '<b>' + s.total + '</b>' + (s.v === 22 ? ' · блэкджек!' : s.done ? ' ✓' : '');
    },
    crash: function (box, s, ps, mine, v) {
      if (!box.querySelector('.cr43')) box.innerHTML = '<div class="cr43"><div class="sky43"><i class="rk43">🚀</i><i class="bm43">💥</i></div><b class="crm43">x1.00</b><small class="crs43"></small></div>';
      box.querySelector('.crs43').innerHTML = s.cash ? '<b class="ok">забрал x' + s.cash + '</b>' : s.done ? '<b class="no">не успел</b>' : '';
      box.classList.toggle('cashed43', !!s.cash);
    },
  };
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
    if (b && !P.v.me.done) { if (t < 0) { b.textContent = 'Старт через ' + Math.ceil(-t / 1000) + ' с'; b.disabled = true; } else if (over) { b.textContent = '💥 Взрыв x' + cr.cp; b.disabled = true; } else { b.disabled = false; b.textContent = '💰 Забрать x' + x.toFixed(2); } }
  }

  /* ---------- русская рулетка (общий револьвер) ---------- */
  function renderTurn(prev) {
    var v = P.v, R = v.rv, w = document.getElementById('pv43');
    var mid = w.querySelector('#pvmid');
    if (!w.querySelector('.rvw43')) {
      w.querySelector('#pvso').innerHTML = '<div class="rvp43 op"><span class="face43">' + E(oppName().av) + '</span><small class="rvs43"></small></div>';
      w.querySelector('#pvsm').innerHTML = '<div class="rvp43 me"><span class="face43">' + E(me.avatar || '😎') + '</span><small class="rvs43"></small></div>';
      var g = document.createElement('div'); g.className = 'rvw43'; g.innerHTML = (V.revolverSvg ? V.revolverSvg('pv') : '🔫') + '<div class="rvdrum43">' + (V.drumSvg ? V.drumSvg('pvd') : '') + '</div><div class="rvbang43">БАХ!</div><div class="rvclick43">щёлк</div>';
      mid.after(g);
    }
    var gun = w.querySelector('.rvw43'), my = R.turn === 'me' && v.status === 'active';
    gun.classList.toggle('aim-me', R.turn === 'me'); gun.classList.toggle('aim-op', R.turn !== 'me');
    var sp = R.spent == null ? R.pos : R.spent, base = R.pos - sp; if (V.drumSet) V.drumSet(w.querySelector('.rvdrum43'), { spentList: Array.from({ length: sp }, function (_, k) { return (base + k) % 6; }), bullet: R.bullet, at: R.pos % 6 });
    var news = R.shots.length - (prev ? prev.rv.shots.length : P.v.rv.shots.length);
    if (prev && news > 0) {
      var sh = R.shots[R.shots.length - 1];
      if (V.shotFx) V.shotFx(gun, sh.fired, w.querySelector(sh.who === 'me' ? '#pvme' : '#pvop'), sh.spin);
      if (sh.who === 'me' || sh.fired) V.buzz(sh.fired ? 'err' : 'medium');
    }
    w.querySelectorAll('.rvs43').forEach(function (el) { el.innerHTML = ''; });
    var left = 6 - sp;
    var ac = w.querySelector('#pvac'), sig = [R.turn, R.pos, v.status, R.spun.me].join(':');
    if (ac.dataset.sig === sig) return; ac.dataset.sig = sig;
    if (v.status !== 'active') { ac.innerHTML = ''; return; }
    if (!my) { ac.innerHTML = '<div class="wait43">Соперник держит револьвер… осталось камор: ' + left + '</div>'; return; }
    ac.innerHTML = '<div class="how43">Твоя очередь · шанс выстрела 1 из ' + left + '</div><button class="go go43 red43" data-a="pull">🔫 Нажать на курок</button>' + (R.spun.me ? '' : '<button class="go go43 sec" data-a="spin">🌀 Крутануть барабан и нажать (1 из 6)</button>');
    ac.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { ac.querySelectorAll('button').forEach(function (x) { x.disabled = true; }); var spin = b.dataset.a === 'spin'; if (spin && V.drumSpin) V.drumSpin(w.querySelector('.rvdrum43')); setTimeout(function () { act('pull', { spin: spin }); }, spin ? 700 : 250); }; });
  }

  /* ---------- итог ---------- */
  function showResult() {
    if (!P || !P.v) return; var v = P.v, w = document.getElementById('pv43'); if (!w) return;
    var won = v.w === v.role, draw = v.w === 'draw', o = oppName();
    var sum = draw ? 'Ставка возвращена' : won ? '+' + fm(v.paid - v.bet) + ' 🪙' : '−' + fm(v.bet) + ' 🪙';
    var d = document.createElement('div'); d.className = 'pvres43 ' + (draw ? 'draw' : won ? 'win' : 'lose');
    d.innerHTML = '<div class="pvrc43"><small>' + E(v.name) + ' · против ' + E(o.n) + (v.bot ? ' (бот)' : '') + '</small><h2>' + (draw ? 'Ничья' : won ? 'Победа!' : 'Поражение') + '</h2><b class="pvsum43">' + sum + '</b>' + detail(v) +
      '<button class="go go43" id="pvre">🔁 Реванш</button><button class="sec43" id="pvex">Выйти</button></div>';
    w.appendChild(d); try { won ? (boom(), snd('win')) : draw || snd('lose'); } catch (e) {}
    api('me').then(function (r) { if (r.me) setMe(r.me); }).catch(function () {});
    var g = v.game, bet = v.bet;
    d.querySelector('#pvex').onclick = function () { V.pvClose(); };
    var names = P.names || {};
    d.querySelector('#pvre').onclick = function () {
      V.pvClose(); var opp = Object.keys(names).filter(function (k) { return k !== String(me.id); })[0];
      api('social').then(function (r) { var fid = (r.friends || []).filter(function (x) { return !v.bot && x === opp; })[0]; if (fid) V.challenge(g, { friend: fid, nick: o.n, bet: bet }); else V.challenge(g, { mode: 'online', bet: bet }); }).catch(function () { V.challenge(g, { mode: 'online', bet: bet }); });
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
