/* v40: Апгрейдер · Онлайн-арена (дуэли во всех играх, подбор живых игроков, счётчик «в сети», лента выигрышей)
   · дружелюбный экран ошибки загрузки. Подключается после основного бандла и использует его глобальные функции
   (api, cfg, me, G, betBox, bet, run, res, fail, bgBox, bgPickBet, showDuel, openGame, nav, openDurak, bgOpen, bgSearch). */
;(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var tm = null;
  function toast(t) {
    var e = document.getElementById('toast40');
    if (!e) { e = document.createElement('div'); e.id = 'toast40'; document.body.appendChild(e); }
    e.textContent = t; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(function () { e.classList.remove('on'); }, 2400);
  }
  window.__toast = toast;
  var edge = function () { return (typeof cfg !== 'undefined' && cfg && cfg.edge != null) ? cfg.edge : 3; };
  var gameOn = function (k) { return !(typeof cfg !== 'undefined' && cfg && cfg.games && cfg.games[k] === false); };
  var rnd = function (n) { return Math.floor(Math.random() * n); };
  var fm = function (n) { return Number(n).toLocaleString('ru'); };
  var esc2 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var saveSearch = function (v) { try { v ? localStorage.setItem('srch', v) : localStorage.removeItem('srch'); } catch (e) {} };

  /* =============== ЗАГРУЗКА: понятная ошибка с кнопкой «Повторить» =============== */
  window.__bootFail = function (e) {
    var spl = document.getElementById('spl'); if (spl) spl.remove();
    document.body.innerHTML = '<div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center;background:#0a0a0a;color:#fff;font-family:system-ui">' +
      '<div style="font-size:46px">📡</div><div style="font-weight:800;font-size:18px">Не удалось загрузить игру</div>' +
      '<div style="color:#a8a49b;font-size:14px;max-width:300px">' + esc2(e && e.message) + '</div>' +
      '<button onclick="location.reload()" style="padding:13px 28px;border:0;border-radius:16px;font-weight:800;font-size:16px;color:#2a1d05;background:linear-gradient(180deg,#f6dd9b,#d9ab47)">Повторить</button></div>';
  };

  /* =============== АПГРЕЙДЕР =============== */
  var CH = [1.5, 2, 3, 5, 10, 25, 50, 100];
  function chanceOf(m) { return Math.min(95, (100 - edge()) / m); }
  var upBusy = false;
  var gb0 = document.getElementById('gbody');
  if (gb0) {
    gb0.addEventListener('input', function () { window.__upUpd && window.__upUpd(); });
    gb0.addEventListener('click', function (e) { if (e.target.closest('[data-chip]')) setTimeout(function () { window.__upUpd && window.__upUpd(); }, 0); });
  }
  typeof G !== 'undefined' && (G.upgrader = {
    t: 'Апгрейдер', i: '⬆️', d: 'x1.5 — x100',
    r: function () {
      var mult = 2, spins = 0, C = 2 * Math.PI * 100;
      $('#gbody').innerHTML =
        '<div class="card"><div class="up-wrap">' +
        '<svg class="up-dial" viewBox="0 0 236 236"><circle class="bg" cx="118" cy="118" r="100"/><circle class="lose" cx="118" cy="118" r="100"/>' +
        '<circle class="win" id="upw" cx="118" cy="118" r="100" stroke-dasharray="0 ' + C + '"/></svg>' +
        '<div class="up-needle" id="upn"></div>' +
        '<div class="up-mid" id="upm"><div class="x" id="upx">x2</div><div class="ch">шанс <b id="upc">48.5%</b></div></div></div>' +
        '<div class="up-chips" id="upch">' + CH.map(function (m) { return '<button data-m="' + m + '"' + (m === 2 ? ' class="on"' : '') + '>x' + m + '</button>'; }).join('') + '</div>' +
        '<div class="up-row"><input type="range" id="upr" min="12" max="1000" value="20"><output id="upo">x2</output></div>' +
        '<div class="up-info"><span>Выигрыш: <b id="upp">—</b></span><span>Шанс: <b id="upc2">—</b></span></div>' +
        (typeof betBox === 'function' ? betBox() : '') +
        '<button class="go" id="go">⬆️ АПГРЕЙД</button><div class="msg" id="m"></div>' +
        '<button class="up-sec" id="upol">🌐 Онлайн-дуэль на Апгрейдере</button></div>' +
        '<div class="card"><small>Выбери множитель: чем он выше, тем меньше шанс. Стрелка должна остановиться в зелёном секторе. Шанс = (100 − комиссия) / множитель.</small></div>';
      var upd = function () {
        if (!$('#upx')) return;
        var ch = chanceOf(mult), bt = +($('#gbody .amt') || {}).value || 0;
        $('#upx').textContent = 'x' + mult; $('#upo').textContent = 'x' + mult;
        $('#upc').textContent = ch.toFixed(1) + '%'; $('#upc2').textContent = ch.toFixed(2) + '%';
        $('#upp').textContent = bt ? fm(Math.floor(bt * mult)) + ' 🪙' : '—';
        $('#upw').setAttribute('stroke-dasharray', (C * ch / 100) + ' ' + C);
        $$('#upch button').forEach(function (b) { b.classList.toggle('on', +b.dataset.m === mult); });
        $('#upr').value = Math.round(mult * 10);
      };
      $$('#upch button').forEach(function (b) { b.onclick = function () { mult = +b.dataset.m; upd(); }; });
      $('#upr').oninput = function () { mult = Math.max(1.2, Math.min(100, Math.round(+this.value) / 10)); upd(); };
      window.__upUpd = upd; upd();
      $('#upol').onclick = function () { duelFlow('upgrader', 'Апгрейдер'); };
      $('#go').onclick = function () {
        if (upBusy) return; upBusy = true;
        var bt = bet(), needle = $('#upn'), mid = $('#upm'); mid.className = 'up-mid'; $('#m').textContent = ''; $('#m').className = 'msg';
        needle.style.transition = 'none'; needle.style.transform = 'rotate(0deg)'; void needle.offsetWidth;
        api('upgrade', { bet: bt, mult: mult }).then(function (r) {
          spins++; needle.style.transition = 'transform 3.2s cubic-bezier(.12,.62,.08,1)';
          needle.style.transform = 'rotate(' + (1440 + r.roll * 3.6) + 'deg)';
          return new Promise(function (ok) { setTimeout(function () { ok(r); }, 3300); });
        }).then(function (r) {
          mid.classList.add(r.won ? 'hit' : 'miss'); $('#upx').textContent = r.won ? '+' + fm(r.win) : '✕';
          res('#m', r.win, bt); upBusy = false;
        }).catch(function (e) { upBusy = false; fail('#m', e); });
      };
    }
  });

  /* =============== ПОИСК СОПЕРНИКА (дуэли на удачу и Дурак) =============== */
  function showResult(d) {
    saveSearch('');
    setTimeout(function () { if (!document.querySelector('.dres')) try { window.showDuel(d); } catch (e) {} }, 400);
  }
  function chooseRps(cb) {
    bgBox('<h3>Твой ход</h3><button data-r="r">✊ Камень</button><button data-r="p">✋ Бумага</button><button data-r="s">✌️ Ножницы</button>', function (v) {
      v.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { v.remove(); cb(b.dataset.r); }; });
    });
  }
  function searchBox(title, sub, pollFn, cancelFn) {
    var iv = null, box = null;
    bgBox('<div class="ol-search"><h3>' + esc2(title) + '</h3><div class="srch"><i></i><i></i><i></i></div><p class="srl" id="olsl">' + esc2(sub) + '</p><button id="olc">Отмена</button></div>', function (u) {
      box = u;
      u.querySelector('#olc').onclick = function () { clearInterval(iv); u.remove(); saveSearch(''); cancelFn && cancelFn(); };
    });
    var tick = function () {
      pollFn(function (txt) { var s = document.getElementById('olsl'); if (s && txt) s.textContent = txt; }).then(function (done) {
        if (done) { clearInterval(iv); box && box.isConnected && box.remove(); }
      }).catch(function () { clearInterval(iv); box && box.isConnected && box.remove(); saveSearch(''); });
    };
    iv = setInterval(tick, 1400);
  }
  function duelSearch(type, name) {
    saveSearch('dm:' + type + ':' + name);
    searchBox('Ищем соперника…', name + ' · подбираем игрока', function (setTxt) {
      return api('dm_state').then(function (u) {
        if (u.duel) { showResult(u.duel); return true; }
        if (u.idle) { saveSearch(''); return true; }
        if (u.left != null) setTxt('Ждём соперника… ' + u.left + ' с');
        return false;
      });
    }, function () { api('dm_cancel').then(function (r) { if (r && r.duel) showResult(r.duel); }).catch(function () {}); });
  }
  function duelFlow(type, name) {
    var go = function (move) {
      bgPickBet('Ставка в дуэли', function (bt, box) {
        api('dm_join', { type: type, bet: bt, move: move }).then(function (r) {
          box.remove();
          if (r.duel) showResult(r.duel); else if (r.queued) duelSearch(type, name);
        }).catch(function (e) { box.remove(); tg.showAlert(e.message); });
      });
    };
    type === 'rps' ? chooseRps(go) : go();
  }
  function durakSearch() {
    saveSearch('dk');
    searchBox('Ищем соперника…', 'Дурак · подбираем игрока', function (setTxt) {
      return api('dk_state').then(function (u) {
        if (u.durakId) { saveSearch(''); openDurak(u.durakId); return true; }
        if (u.idle) { saveSearch(''); return true; }
        if (u.left != null) setTxt('Ждём соперника… ' + u.left + ' с');
        return false;
      });
    }, function () { api('dk_cancel').then(function (r2) { if (r2 && r2.durakId) openDurak(r2.durakId); }).catch(function () {}); });
  }
  function durakFlow() {
    bgPickBet('Ставка в Дураке', function (bt, box) {
      api('dk_join', { bet: bt }).then(function (r) {
        box.remove();
        if (r.durakId) openDurak(r.durakId);
        else if (r.queued) durakSearch();
      }).catch(function (e) { box.remove(); tg.showAlert(e.message); });
    });
  }
  function boardFlow(game) {
    bgPickBet('Ставка в поиске', function (bt, box) {
      api('mm_join', { game: game, bet: bt }).then(function (r) {
        box.remove();
        if (r.matched) bgOpen(game, r.matched); else if (r.queued) bgSearch(game, bt);
      }).catch(function (e) { box.remove(); tg.showAlert(e.message); });
    });
  }
  window.__duelFlow = duelFlow;

  /* =============== ОНЛАЙН-АРЕНА =============== */
  var ARENA = [
    { k: 'slots', e: '🎰', t: 'Слоты', f: 'duel', tag: 'ДУЭЛЬ' }, { k: 'roulette', e: '🎡', t: 'Рулетка', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'wheel', e: '🎁', t: 'Колесо', f: 'duel', tag: 'ДУЭЛЬ' }, { k: 'blackjack', e: '🃏', t: 'Блэкджек', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'hilo', e: '🔺', t: 'Хай-Лоу', f: 'duel', tag: 'ДУЭЛЬ' }, { k: 'dice', e: '🎲', t: 'Кости', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'flip', e: '🪙', t: 'Монетка', f: 'duel', tag: 'ДУЭЛЬ' }, { k: 'rps', e: '✊', t: 'Камень-ножницы-бумага', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'plinko', e: '🔮', t: 'Плинко', f: 'duel', tag: 'ДУЭЛЬ' }, { k: 'crash', e: '🚀', t: 'Краш', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'mines', e: '💣', t: 'Мины', f: 'duel', tag: 'ДУЭЛЬ' }, { k: 'upgrader', e: '⬆️', t: 'Апгрейдер', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'card', e: '🎴', t: 'Старшая карта', f: 'duel', tag: 'ДУЭЛЬ', cfgKey: 'duel' },
    { k: 'durak', e: '🃏', t: 'Дурак', f: 'dk', tag: 'ПАРТИЯ' }, { k: 'checkers', e: '♟️', t: 'Шашки', f: 'mm', tag: 'ПАРТИЯ' },
    { k: 'connect4', e: '🔴', t: 'Четыре в ряд', f: 'mm', tag: 'ПАРТИЯ' },
    { k: 'coblast', e: '🧩', t: 'Блок Бласт вдвоём', f: 'co', tag: 'ВДВОЁМ' }, { k: 'comines', e: '💥', t: 'Мины вдвоём', f: 'co', tag: 'ВДВОЁМ' }
  ];
  var DESC = { duel: 'Дуэль 1 на 1 на ставку', dk: 'Подбор живого игрока, если нет — бот', mm: 'Рейтинговая партия, подбор по Эло', co: 'Играйте вместе с другом, выигрыш делится' };
  var OL = { online: 0, feed: [] };
  var GNAME = {}; ARENA.forEach(function (a) { GNAME[a.k] = a.e + ' ' + a.t; });
  GNAME.duel = '⚔️ Дуэль'; GNAME.blockblast = '🧩 Блок Бласт';

  function ensureSection() {
    var s = document.getElementById('v-online');
    if (!s) { s = document.createElement('section'); s.id = 'v-online'; s.hidden = true; var m = document.querySelector('main'); m && m.appendChild(s); }
    return s;
  }
  function ago(t) { var s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + ' с назад' : s < 3600 ? Math.round(s / 60) + ' мин назад' : Math.round(s / 3600) + ' ч назад'; }
  function paintFeed() {
    var f = document.getElementById('olfeed'); if (!f) return;
    f.innerHTML = OL.feed.length ? OL.feed.map(function (x) {
      return '<div class="fr"><span class="av">' + esc2(x.a || '😎') + '</span><div class="n"><b>' + esc2(x.n || 'Игрок') + '</b><small>' + esc2(GNAME[x.g] || x.g) + ' · ' + ago(x.t) + '</small></div><span class="w">+' + fm(x.w) + '<i>x' + x.x + '</i></span></div>';
    }).join('') : '<div class="oh-empty">Пока тихо. Крупные выигрыши игроков появятся здесь.</div>';
  }
  function paintCount() {
    var n = Math.max(1, OL.online || 1), txt = n + ' в сети';
    var p = document.getElementById('olpill'); if (p) p.innerHTML = '<i class="ol-dot"></i>' + txt;
    var b = document.getElementById('olbs'); if (b) b.innerHTML = '<i class="ol-dot"></i>' + txt + ' · дуэли во всех играх';
  }
  function renderOnline() {
    var s = ensureSection(); s.hidden = false;
    s.innerHTML =
      '<div class="oh-head"><h2>Онлайн-арена</h2><span class="oh-pill" id="olpill"></span></div>' +
      '<p class="oh-note">Выбери игру и ставку: сервер найдёт живого игрока с такой же ставкой. Если за несколько секунд никого нет, подключится бот (он помечен). Победитель забирает банк за вычетом комиссии, ничья возвращает ставки.</p>' +
      '<div class="oh-grid" id="olg">' + ARENA.map(function (a) {
        var on = gameOn(a.cfgKey || a.k);
        return '<button class="oh-g' + (on ? '' : ' off') + '" data-k="' + a.k + '"><span class="t">' + a.tag + '</span><span class="e">' + a.e + '</span><b>' + esc2(a.t) + '</b><small>' + DESC[a.f] + '</small></button>';
      }).join('') + '</div>' +
      '<div class="card"><h3>Лента выигрышей</h3><div class="oh-feed" id="olfeed"></div></div>';
    $$('#olg .oh-g').forEach(function (b) {
      b.onclick = function () {
        var a = ARENA.filter(function (x) { return x.k === b.dataset.k; })[0];
        if (!gameOn(a.cfgKey || a.k)) return tg.showAlert('Игра временно отключена');
        if (a.f === 'duel') duelFlow(a.k, a.t); else if (a.f === 'dk') durakFlow(); else if (a.f === 'mm') boardFlow(a.k); else openGame(a.k);
      };
    });
    paintCount(); paintFeed(); poll();
  }
  function poll() {
    if (document.hidden || typeof me === 'undefined' || !me) return;
    api('online').then(function (r) { OL = r; paintCount(); paintFeed(); }).catch(function () {});
  }
  setInterval(poll, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });

  ensureSection();
  var _nav = window.nav;
  window.nav = function (v) { var r = _nav.apply(this, arguments); if (v === 'online') { renderOnline(); } return r; };

  /* =============== ГЛАВНАЯ: баннер «Онлайн» и плитка «Апгрейдер» =============== */
  var UP_SVG = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V6M12 6l-5 5M12 6l5 5"/><path d="M5 20h14"/></svg>';
  var ON_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>';
  var raf = 0;
  function inject() {
    raf = 0;
    var v = document.getElementById('v-games'); if (!v || typeof cfg === 'undefined' || !cfg) return;
    if (!document.getElementById('olb')) {
      var bn = document.getElementById('bonus'), b = document.createElement('button');
      b.id = 'olb'; b.innerHTML = '<span class="olb-i">' + ON_SVG + '</span><span><b>Онлайн-арена</b><small id="olbs"></small></span><span class="olb-c">›</span>';
      b.onclick = function () { nav('online'); };
      bn && bn.parentNode ? bn.parentNode.insertBefore(b, bn.nextSibling) : v.insertBefore(b, v.firstChild);
      paintCount();
    }
    var q = document.getElementById('gs'), qs = q ? q.value.trim().toLowerCase() : '';
    var sg = v.querySelector('#gsec .sg');
    if (sg && !sg.querySelector('[data-g="upgrader"]') && (!qs || 'апгрейдер upgrader'.indexOf(qs) > -1)) {
      var t = document.createElement('button');
      t.className = 'gc'; t.dataset.g = 'upgrader'; t.dataset.d35 = '1'; t.dataset.d36 = '1'; t.style.setProperty('--hue', 128);
      t.innerHTML = '<span class="pic">' + UP_SVG + '</span><b>Апгрейдер</b><small>x1.5 — x100</small><span class="gtag">ОНЛАЙН</span>';
      t.onclick = function () { if (!gameOn('upgrader')) return tg.showAlert('Игра временно отключена'); openGame('upgrader'); };
      sg.appendChild(t);
    }
  }
  new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(inject); }).observe(document.body, { childList: true, subtree: true });

  /* =============== Незавершённый поиск после перезапуска приложения =============== */
  function resumeSearch() {
    var s = ''; try { s = localStorage.getItem('srch') || ''; } catch (e) {}
    if (!s || typeof me === 'undefined' || !me) return;
    if (s.indexOf('dm:') === 0) {
      api('dm_state').then(function (u) {
        if (u.duel) showResult(u.duel); else if (u.queued) { var p = s.split(':'); duelSearch(p[1], p.slice(2).join(':')); } else saveSearch('');
      }).catch(function () { saveSearch(''); });
    } else if (s === 'dk') {
      api('dk_state').then(function (u) {
        if (u.durakId) { saveSearch(''); openDurak(u.durakId); } else if (u.queued) durakSearch(); else saveSearch('');
      }).catch(function () { saveSearch(''); });
    }
  }
  setTimeout(resumeSearch, 2500);
  setTimeout(poll, 3000);
})();
