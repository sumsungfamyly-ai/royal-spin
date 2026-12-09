/* v43: реферальная программа на экране «Друзья», режим фокуса в играх, кнопки «против человека» во всех играх. */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, toast = V.toast;
  var refLink = function (bot) { return bot ? 'https://t.me/' + bot + (cfg.miniApp ? '/' + cfg.miniApp + '?startapp=ref_' : '?start=ref_') + me.id : ''; };
  var REF = { t: 0, d: null };

  /* ===================== РЕФЕРАЛЬНАЯ ССЫЛКА ===================== */
  function copy(txt) {
    var done = function () { toast('Ссылка скопирована'); buzz('ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(done).catch(fallback);
    fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { if (!document.execCommand('copy')) throw Error(); done(); } catch (e) { window.prompt('Скопируй ссылку', txt); } t.remove(); }
  }
  function share(link) {
    var text = '🎰 Заходи в Royal Spin! По моей ссылке тебе сразу ' + fm(cfg.refBonus) + ' фишек, и мне тоже. Сыграем вместе?';
    var url = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text);
    try { if (tg.openTelegramLink) return tg.openTelegramLink(url); } catch (e) {}
    window.open(url, '_blank', 'noopener');
  }
  function when(t) { var d = new Date(t); return d.toLocaleDateString('ru', { day: 'numeric', month: 'short' }); }
  function refCard(box) {
    var d = REF.d, bot = (d && d.bot) || cfg.bot, link = refLink(bot), bonus = fm(cfg.refBonus);
    box.className = 'card ref43';
    box.innerHTML = '<div class="refhero43"><div class="gift43">🎁</div><div><small>ПРИГЛАШАЙ ДРУЗЕЙ</small><h2>+' + bonus + ' тебе и другу</h2></div></div>' +
      (link ? '<div class="reflink43"><span id="rl43">' + E(link.replace('https://', '')) + '</span><button id="rc43">Копировать</button></div><button class="go go43" id="rs43">📤 Отправить ссылку другу</button>'
        : '<div class="warn43">Ссылка пока недоступна: бот не подключён. Администратору: открой <b>/api/setup?key=ПАРОЛЬ</b> или задай переменную <b>BOT_USERNAME</b> в Vercel.</div>') +
      '<div class="refsteps43"><div><i>1</i><span>Отправь ссылку другу в Telegram</span></div><div><i>2</i><span>Новый игрок открывает игру по ссылке. Если открылся чат — нажимает «Запустить», затем «Открыть приложение»</span></div><div><i>3</i><span>Вам обоим сразу <b>+' + bonus + '</b> 🪙, он появится в списке ниже и в друзьях, а тебе придёт сообщение</span></div></div>' +
      '<div class="refstat43"><div><b>' + ((d && d.refs_n) != null ? d.refs_n : (me.refs || 0)) + '</b><small>приглашено</small></div><div><b>+' + fm(d ? d.earn : (me.refEarn || 0)) + '</b><small>заработано</small></div><div><b>' + (d ? d.refs.filter(function (x) { return x.online; }).length : 0) + '</b><small>сейчас в сети</small></div></div>' +
      '<h3 class="refh43">Кого ты пригласил</h3><div class="reflist43">' + (!d ? '<small>Загрузка…</small>' : d.refs.length ? d.refs.map(function (x) {
        return '<div class="refrow43"><span class="av43">' + E(x.avatar) + (x.online ? '<i class="on43"></i>' : '') + '</span><span class="rn43"><b>' + E(x.nick) + '</b><small>' + when(x.t) + ' · ' + (x.games ? 'сыграл ' + x.games : 'ещё не играл') + '</small></span><span class="rb43">+' + fm(x.b || cfg.refBonus) + ' ✓</span><button data-ch="' + E(x.id) + '" data-n="' + E(x.nick) + '">⚔️</button></div>';
      }).join('') : '<div class="empty43">Пока никого. Как только друг откроет игру по твоей ссылке, он появится здесь, а бонус придёт сразу.</div>') + '</div>' +
      '<details class="refq43"><summary>Почему друг может не засчитаться?</summary><p>• Друг уже открывал Royal Spin раньше — бонус только для новых игроков.<br>• Он открыл игру не по твоей ссылке (например, нашёл бота сам).<br>• Своя ссылка на себя не работает.<br>Если всё так, бонус начисляется в момент его первого входа — проверять ничего не нужно.</p></details>';
    var q = function (s) { return box.querySelector(s); };
    if (link) { q('#rc43').onclick = function () { copy(link); }; q('#rs43').onclick = function () { share(link); }; q('#rl43').onclick = function () { copy(link); }; }
    box.querySelectorAll('[data-ch]').forEach(function (b) { b.onclick = function () { friendGames(b.dataset.ch, b.dataset.n); }; });
  }
  function loadRef(box) {
    if (REF.d && Date.now() - REF.t < 20000) return refCard(box);
    refCard(box);
    api('ref_list').then(function (r) { REF.d = r; REF.t = Date.now(); if (r.bot) cfg.bot = r.bot; if (box.isConnected) refCard(box); }).catch(function () { if (!box.isConnected) return; var list = box.querySelector('.reflist43'); list.innerHTML = '<button>Не удалось обновить список · Повторить</button>'; list.firstChild.onclick = function () { loadRef(box); }; });
  }
  var prevSocial = window.drawSocial;
  window.drawSocial = function () {
    var r = prevSocial.apply(this, arguments);
    try {
      var sec = document.getElementById('v-friends'); if (!sec) return r;
      var box = sec.querySelector('.ref43') || sec.querySelector('.invite42');
      if (!box) { box = document.createElement('div'); var hd = sec.querySelector('.fhd'); hd ? hd.after(box) : sec.prepend(box); }
      sec.querySelectorAll('.invite42').forEach(function (x) { if (x !== box) x.remove(); });
      box.classList.remove('invite42'); loadRef(box);
    } catch (e) { console.error(e); }
    return r;
  };
  // баннер на главной
  function banner() {
    var v = document.getElementById('v-games'); if (!v || v.hidden || document.getElementById('refb43') || typeof cfg === 'undefined' || !cfg) return;
    var b = document.createElement('button'); b.id = 'refb43'; b.className = 'refb43';
    b.innerHTML = '<span class="gift43 sm">🎁</span><span><b>Пригласи друга</b><small>+' + fm(cfg.refBonus) + ' 🪙 вам обоим · ссылка в «Друзьях»</small></span><i>›</i>';
    b.onclick = function () { nav('friends'); };
    var olb = document.getElementById('olb'), bn = document.getElementById('bonus');
    if (olb) olb.after(b); else if (bn) bn.after(b); else v.prepend(b);
  }

  /* ===================== выбор игры для вызова друга ===================== */
  var FG = [['Партии', ['chess', 'checkers', 'connect4', 'durak']], ['У каждого своё поле', ['mines', 'blockblast', 'chicken', 'sector', 'crash', 'blackjack', 'hilo', 'flip', 'rps', 'dice', 'slots', 'roulette', 'wheel', 'plinko', 'upgrader', 'card']]];
  function friendGames(fid, nick) {
    var on = function (g) { return !(cfg.games && cfg.games[g === 'card' ? 'duel' : g] === false); };
    var w = V.sheet('<h3 class="sht43">⚔️ Вызвать ' + E(nick || 'друга') + '</h3><p class="shs43">Выбери игру, потом ставку. Друг сможет согласиться или предложить меньше.</p>' + FG.map(function (gr) {
      var items = gr[1].filter(on); if (!items.length) return '';
      return '<h4 class="fgh43">' + gr[0] + '</h4><div class="fgg43">' + items.map(function (g) { return '<button data-g="' + g + '"><span>' + V.GN[g][1] + '</span>' + V.GN[g][0] + '</button>'; }).join('') + '</div>';
    }).join(''));
    w.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { w.close(); V.challenge(b.dataset.g, { friend: fid, nick: nick }); }; });
  }
  V.friendGames = friendGames;

  /* ===================== перехват старых входов: всё идёт через вызов со встречной ставкой ===================== */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var cur = window.RS && RS.cur;
    var stop = function () { e.stopPropagation(); e.preventDefault(); };
    var pl = t.closest('[data-pl]');
    if (pl && pl.closest('#v-friends')) { stop(); var row = pl.closest('.ffr'), nk = row && row.querySelector('.fn b'); return friendGames(pl.dataset.pl, nk ? nk.textContent : ''); }
    var q = t.closest('#bgq'); if (q && (cur === 'checkers' || cur === 'connect4')) { stop(); return V.challenge(cur, { mode: 'online' }); }
    var f = t.closest('#bgf'); if (f && ['checkers', 'connect4', 'coblast', 'comines'].indexOf(cur) > -1) { stop(); return V.challenge(cur, { mode: 'friend' }); }
    var og = t.closest('#olg .oh-g');
    if (og) { var k = og.dataset.k; stop(); if (['coblast', 'comines'].indexOf(k) > -1) return V.challenge(k, { mode: 'friend' }); if (og.classList.contains('off')) return tg.showAlert('Игра временно отключена'); return V.challenge(k, { mode: 'online' }); }
  }, true);

  // Дурак: лобби с онлайн-поиском
  window.durakMenu = function () {
    var w = V.sheet('<div class="chh43"><span class="chi43">🃏</span><div><h3 class="sht43">Дурак</h3><small>Подкидной, 36 карт</small></div></div>' +
      '<button class="mode43" data-m="online"><b>⚡ Найти игрока онлайн</b><small>Живой соперник с похожей ставкой. Нет никого ~10 с — бот (подписан)</small></button>' +
      '<button class="mode43" data-m="friend"><b>👥 С другом</b><small>Ставку можно обсудить: друг предложит меньше, если не согласен</small></button>' +
      '<button class="mode43" data-m="bot"><b>🤖 С ботом</b><small>Сразу, без ожидания</small></button>');
    w.querySelectorAll('[data-m]').forEach(function (b) {
      b.onclick = function () {
        w.close(); var m = b.dataset.m;
        if (m !== 'bot') return V.challenge('durak', { mode: m });
        V.betSheet('🤖 Дурак с ботом', '', 100, null, function (bt, w2) { w2.querySelector('#bok43').disabled = true; api('durak_bot', { bet: bt }).then(function (r) { w2.close(); openDurak(r.durakId); }).catch(function (e) { w2.querySelector('#bok43').disabled = false; toast(e.message); }); });
      };
    });
  };

  // онлайн-арена: добавить шахматы и русскую рулетку
  function arenaExtra() {
    var g = document.getElementById('olg'); if (!g || g.querySelector('[data-k="chess"]')) return;
    [['chess', '♞', 'Шахматы', 'ПАРТИЯ', 'Онлайн-партия на ставку'], ['sector', '🔫', 'Русская рулетка', 'ДУЭЛЬ', 'Один револьвер на двоих']].forEach(function (a) {
      var b = document.createElement('button'); b.className = 'oh-g'; b.dataset.k = a[0];
      b.innerHTML = '<span class="t">' + a[3] + '</span><span class="e"><span style="font-size:30px">' + a[1] + '</span></span><b>' + a[2] + '</b><small>' + a[4] + '</small>';
      g.prepend(b);
    });
    var note = document.querySelector('#v-online .oh-note'); if (note) note.textContent = 'Выбери игру и ставку. Сервер найдёт живого игрока; если его ставка другая, меньшую нужно подтвердить. Во время дуэли экран делится пополам: снизу ты, сверху соперник. Нет никого ~10 с — подключится бот (он подписан).';
  }
  var prevNav = window.nav;
  window.nav = function (v) { var r = prevNav.apply(this, arguments); if (v === 'online') setTimeout(arenaExtra, 0); if (v === 'games') setTimeout(banner, 50); return r; };

  // полоска «против человека» в каждой игре
  var prevOpen = window.openGame;
  window.openGame = function (k) {
    var r = prevOpen.apply(this, arguments);
    if ((k === 'coblast' || k === 'comines') && !window.__bgOpening) splitLobby(k);
    setTimeout(function () { strip(k); focusSync(); }, 0);
    return r;
  };
  ['bgOpen', 'bgSearch'].forEach(function (fn) { var f = window[fn]; if (typeof f !== 'function') return; window[fn] = function () { window.__bgOpening = 1; try { return f.apply(this, arguments); } finally { window.__bgOpening = 0; } }; });
  // «Мины вдвоём» и «Блок Бласт вдвоём»: теперь у каждого своё поле (дуэль), а не одно общее
  function splitLobby(k) {
    var gb = document.getElementById('gbody'); if (!gb) return;
    var bb = k === 'coblast', g = bb ? 'blockblast' : 'mines';
    gb.innerHTML = '<div class="card spl44"><div class="spl44h"><span>' + (bb ? '\uD83E\uDDE9' : '\uD83D\uDCA3') + '</span><div><h2>' + (bb ? 'Блок Бласт вдвоём' : 'Мины вдвоём') + '</h2><small>У каждого своё поле</small></div></div>' +
      '<div class="spl44v"><div><b>Ты</b><i class="' + (bb ? 'bbm' : 'mnm') + '"></i></div><em>VS</em><div><b>Соперник</b><i class="' + (bb ? 'bbm' : 'mnm') + '"></i></div></div>' +
      '<p>' + (bb ? 'Каждый ставит фигуры на своём поле 8×8 и собирает линии. У кого за 15 ходов больше очков — тот забирает банк.' : 'У каждого своё поле 5×5 с одинаковым числом мин. Кто соберёт больше кристаллов и не подорвётся — тот забирает банк.') + '</p>' +
      '<button class="go go43" data-m="friend">\uD83D\uDC65 Играть с другом</button><button class="go go43 sec" data-m="online">⚡ Найти игрока онлайн</button><button class="go go43 sec" data-m="bot">\uD83E\uDD16 С ботом (по очереди)</button></div>';
    gb.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { V.challenge(g, { mode: b.dataset.m }); }; });
  }

  function strip(k) {
    if (V.PVG.indexOf(k) < 0 || k === 'card') return;
    var gb = document.getElementById('gbody'); if (!gb || gb.querySelector('.vsb43')) return;
    var s = document.createElement('div'); s.className = 'vsb43';
    s.innerHTML = '<span>⚔️ <b>Дуэль</b><small>у каждого своё поле</small></span><button data-m="online">⚡ Онлайн</button><button data-m="friend">\uD83D\uDC65 Друг</button><button data-m="bot">\uD83E\uDD16 Бот</button>';
    s.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { V.challenge(k, { mode: b.dataset.m }); }; });
    var how = gb.querySelector(':scope > .how'); how ? how.after(s) : gb.prepend(s);
  }

  /* ===================== РЕЖИМ ФОКУСА: во время раунда только игра и её кнопки ===================== */
  var focusT = 0;
  function isSel(o) { var bs = o.querySelectorAll('button'); if (!bs.length) return false; for (var i = 0; i < bs.length; i++) { var d = bs[i].dataset; if (!Object.keys(d).length) return false; } return true; }
  function enter() {
    var gb = document.getElementById('gbody'); if (!gb) return;
    if (!document.body.classList.contains('focus43')) document.body.classList.add('focus43'); clearTimeout(focusT);
    gb.querySelectorAll('.opt, input[type=range], .rrsel43, .cfpick43, .cfinfo43, .rrinfo43').forEach(function (o) { if (o.classList.contains('f43h') || (o.matches('.opt') && !isSel(o))) return; o.classList.add('f43h'); });
    var card = gb.querySelector('.card'); if (card && !card.dataset.z43) { card.dataset.z43 = 1; anim(card, [{ transform: 'scale(.96)', opacity: .9 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' }); }
  }
  function leave() {
    clearTimeout(focusT);
    focusT = setTimeout(function () {
      if (document.body.classList.contains('glock')) return;
      document.body.classList.remove('focus43');
      document.querySelectorAll('.f43h').forEach(function (x) { x.classList.remove('f43h'); });
      var card = document.querySelector('#gbody .card'); if (card) delete card.dataset.z43;
    }, 900);
  }
  function focusSync() {
    var vg = document.getElementById('v-game'), on = document.body.classList.contains('glock') && vg && !vg.hidden;
    on ? enter() : document.body.classList.contains('focus43') && leave();
  }
  new MutationObserver(focusSync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  var vg0 = document.getElementById('v-game'); if (vg0) new MutationObserver(focusSync).observe(vg0, { attributes: true, attributeFilter: ['hidden'] });
  setTimeout(banner, 1500);
})();
