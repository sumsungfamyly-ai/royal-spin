/* v43: реферальная ссылка заново, вызовы со встречной ставкой (друг и онлайн), дуэли «экран пополам» во всех играх,
   шахматы онлайн/с другом/с ботом с чёткой доской, новая монетка, русская рулетка с револьвером, режим фокуса в играх,
   исправление Дурака (ход больше не пропадает). */
;(function () {
  'use strict';
  var V43 = window.V43 = {};
  var fm = function (n) { return Number(n || 0).toLocaleString('ru'); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var Z = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var toast = function (t) { if (window.__toast) window.__toast(t); else try { tg.showAlert(t); } catch (e) {} };
  var buzz = function (k) { try { k === 'ok' || k === 'err' || k === 'warn' ? tg.HapticFeedback.notificationOccurred(k === 'ok' ? 'success' : k === 'err' ? 'error' : 'warning') : tg.HapticFeedback.impactOccurred(k || 'light'); } catch (e) {} };
  var sound = function (k) { try { snd(k); } catch (e) {} };
  var calm = function () { return document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var anim = function (el, frames, opt) { if (!el || !el.animate || calm()) return Promise.resolve(); return el.animate(frames, opt).finished.catch(function () {}); };
  var bal = function () { return (typeof me !== 'undefined' && me) ? me.balance : 0; };
  var gameOn = function (k) { return !(typeof cfg !== 'undefined' && cfg && cfg.games && cfg.games[k === 'card' ? 'duel' : k] === false); };
  V43.fm = fm; V43.E = E; V43.Z = Z; V43.toast = toast; V43.buzz = buzz; V43.anim = anim;

  /* ===================== названия игр ===================== */
  var GN = { slots: ['Слоты', '🎰'], dice: ['Кости', '🎲'], roulette: ['Рулетка', '🎡'], wheel: ['Колесо', '🎁'], plinko: ['Плинко', '🔮'], card: ['Старшая карта', '🎴'], flip: ['Монетка', '🪙'], rps: ['Камень-ножницы-бумага', '✊'], upgrader: ['Апгрейдер', '⬆️'],
    mines: ['Мины', '💣'], blockblast: ['Блок Бласт', '\uD83E\uDDE9'], hilo: ['Хай-Лоу', '🔺'], chicken: ['Курица', '🐔'], blackjack: ['Блэкджек', '🃏'], crash: ['Краш', '🚀'], sector: ['Русская рулетка', '🔫'],
    checkers: ['Шашки', '⛀'], connect4: ['Четыре в ряд', '🔴'], chess: ['Шахматы', '♞'], durak: ['Дурак', '🃏'], coblast: ['Блок Бласт вдвоём', '🧩'], comines: ['Мины вдвоём', '💥'] };
  var PVG = ['slots', 'dice', 'roulette', 'wheel', 'plinko', 'card', 'flip', 'rps', 'upgrader', 'mines', 'hilo', 'chicken', 'blackjack', 'crash', 'blockblast', 'sector'];
  var COOP = ['coblast', 'comines'];
  var gname = function (g) { return (GN[g] || [g])[0]; }, gico = function (g) { return (GN[g] || ['', '🎮'])[1]; };
  V43.GN = GN; V43.PVG = PVG;

  /* ===================== нижняя шторка ===================== */
  function sheet(html, opt) {
    opt = opt || {};
    var old = document.getElementById(opt.id || 'sh43'); if (old) old.remove();
    var w = document.createElement('div'); w.id = opt.id || 'sh43'; w.className = 'sh43' + (opt.cls ? ' ' + opt.cls : '');
    w.innerHTML = '<div class="shp43" role="dialog">' + (opt.lock ? '' : '<button class="shx43" aria-label="Закрыть">✕</button>') + html + '</div>';
    document.body.appendChild(w);
    var close = function () { w.classList.add('out'); setTimeout(function () { w.remove(); }, 220); opt.onclose && opt.onclose(); };
    w.close = close;
    if (!opt.lock) { w.addEventListener('click', function (e) { if (e.target === w) close(); }); w.querySelector('.shx43').onclick = close; }
    return w;
  }
  V43.sheet = sheet;

  /* ===================== выбор ставки ===================== */
  function betSheet(title, sub, def, max, cb, extra, game) {
    var mn = cfg.minBet, mx = Math.max(mn, Math.min(cfg.maxBet, max == null ? bal() : max));
    var v = Math.max(mn, Math.min(mx, def || Math.min(100, mx)));
    var presets = [mn, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000].filter(function (x, i, a) { return x >= mn && x <= mx && a.indexOf(x) === i; }); if (presets.length > 7) presets = presets.slice(0, 2).concat(presets.slice(-5));
    var w = sheet('<h3 class="sht43">' + title + '</h3>' + (sub ? '<p class="shs43">' + sub + '</p>' : '') +
      '<div class="bet43"><button data-d="-">−</button><input type="number" inputmode="numeric" id="bv43" value="' + v + '"><button data-d="+">+</button></div>' +
      '<div class="bch43">' + presets.map(function (x) { return '<button data-v="' + x + '">' + fm(x) + '</button>'; }).join('') + '<button data-v="' + mx + '">MAX</button></div>' +
      '<small class="bhint43">У тебя ' + fm(bal()) + ' 🪙 · впиши любую сумму от ' + fm(mn) + ' до ' + fm(mx) + '</small>' + (extra || '') +
      '<button class="go go43" id="bok43">Продолжить</button>');
    if (game === 'durak') w.querySelector('.bet43').insertAdjacentHTML('beforebegin','<label class="rulesClub">Правила партии<select id="ruleClub"><option value="0">Подкидной</option><option value="1">Переводной</option></select><small>В переводном до первого отбоя можно добавить карту того же ранга и передать атаку сопернику.</small></label>');
    var inp = w.querySelector('#bv43');
    var preview = document.createElement('p'); preview.className='quote49';
    if (PVG.includes(game)) inp.closest('.bet43').after(preview);
    function quote(){var n=Number(inp.value); preview.textContent=Number.isInteger(n)&&n>=mn&&n<=mx?'Победа: '+fm(n*2)+' (чистыми +'+fm(n)+') · ничья: возврат '+fm(n)+' · поражение: 0':'Введи целую ставку в указанном диапазоне';} inp.oninput=quote; quote();
    var fix = function () { var x = Math.floor(+inp.value || 0); x = Math.max(mn, Math.min(mx, x)); inp.value = x; quote(); return x; };
    w.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { inp.value = b.dataset.v; quote(); buzz(); }; });
    w.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { var x = +inp.value || mn, st = x >= 1000 ? 100 : x >= 100 ? 50 : 10; inp.value = b.dataset.d === '+' ? x + st : x - st; fix(); buzz(); }; });
    inp.onchange = quote;
    w.querySelector('#bok43').onclick = function () { var x = Number(inp.value); if(!Number.isSafeInteger(x)||x<mn||x>mx)return toast('Введи целую ставку от '+fm(mn)+' до '+fm(mx)); if (x > bal()) return toast('Не хватает фишек'); cb(x, w); };
    return w;
  }
  V43.betSheet = betSheet;

  /* ===================== друзья для вызова ===================== */
  function pickFriend(game, cb) {
    var w = sheet('<h3 class="sht43">' + gico(game) + ' ' + gname(game) + ' · с другом</h3><p class="shs43">Кого вызвать? Друг получит уведомление в Telegram.</p><div class="fl43"><small>Загрузка…</small></div>');
    api('social').then(function (r) {
      var ids = r.friends || [], ppl = (r.people || []).filter(function (x) { return ids.indexOf(String(x.id)) > -1; });
      ppl.sort(function (a, b) { return (b.online ? 1 : 0) - (a.online ? 1 : 0); });
      var box = w.querySelector('.fl43');
      if (!ppl.length) { box.innerHTML = '<div class="empty43">Пока нет друзей.<br>Пригласи друга по ссылке — вы оба получите по ' + fm(cfg.refBonus) + ' 🪙 и сразу станете друзьями.</div><button class="go go43" id="inv43">🎁 Пригласить друга</button>'; box.querySelector('#inv43').onclick = function () { w.close(); nav('friends'); }; return; }
      box.innerHTML = ppl.map(function (f) { return '<button class="fr43" data-id="' + E(f.id) + '"><span class="av43">' + E(f.avatar) + (f.online ? '<i class="on43"></i>' : '') + '</span><span class="fn43"><b>' + E(f.nick) + '</b><small>' + (f.online ? 'в сети' : 'не в сети · придёт уведомление') + ' · ур. ' + f.level + '</small></span><span class="fgo43">⚔️</span></button>'; }).join('');
      box.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { cb(b.dataset.id, ppl.filter(function (x) { return String(x.id) === b.dataset.id; })[0]); }; });
    }).catch(function (e) { w.querySelector('.fl43').innerHTML = '<small>' + E(e.message) + '</small>'; });
  }

  /* ===================== вызов: онлайн или друг ===================== */
  // «вдвоём» теперь у каждого своё поле: Мины вдвоём → дуэль на Минах, Блок Бласт вдвоём → дуэль на Блок Бласте
  var SPLIT = { comines: 'mines', coblast: 'blockblast' };
  var minesPick = function () {
    return '<div class="mcp43"><small>Мин на каждом поле</small><div>' + [1, 3, 5, 8, 12].map(function (n) { return '<button type="button" data-mc="' + n + '"' + (n === 3 ? ' class="on"' : '') + '>' + n + ' \uD83D\uDCA3</button>'; }).join('') + '</div></div>';
  };
  var readMc = function (w) { var b = w && w.querySelector('[data-mc].on'); return b ? +b.dataset.mc : 3; };
  var bindMc = function (w) { w.querySelectorAll('[data-mc]').forEach(function (b) { b.onclick = function () { w.querySelectorAll('[data-mc]').forEach(function (x) { x.classList.toggle('on', x === b); }); buzz(); }; }); };
  function challenge(game, o) {
    o = o || {};
    if (SPLIT[game]) game = SPLIT[game];
    if (!gameOn(game)) return tg.showAlert('Игра временно отключена');
    if (o.friend) return friendBet(game, o.friend, o.nick, o.bet);
    if (o.mode === 'online') return onlineBet(game, o.bet);
    if (o.mode === 'bot') return botBet(game, o.bet);
    if (o.mode === 'friend') return pickFriend(game, function (id, f) { friendBet(game, id, f && f.nick); });
    var pv = PVG.indexOf(game) > -1, simul = game === 'crash' || game === 'sector';
    var w = sheet('<div class="chh43"><span class="chi43">' + gico(game) + '</span><div><h3 class="sht43">' + gname(game) + '</h3><small>Игра против соперника на фишки</small></div></div>' +
      '<button class="mode43" data-m="online"><b>⚡ Онлайн</b><small>Найдём живого игрока с похожей ставкой. Экран делится пополам: снизу твоё поле, сверху — его</small></button>' +
      '<button class="mode43" data-m="friend"><b>\uD83D\uDC65 С другом</b><small>Ты ставишь сумму, друг соглашается или предлагает меньше. У каждого своё поле</small></button>' +
      (pv ? '<button class="mode43" data-m="bot"><b>\uD83E\uDD16 С ботом</b><small>' + (simul ? 'Сразу, без ожидания' : 'Сразу, по очереди: жребий решает, кто первый. Сначала его поле, потом твоё') + '</small></button>' : '') +
      '<div class="rule43">Ставка — любая сумма, которая есть на балансе. Победитель забирает банк минус ' + (pv ? '0' : (cfg.duelFee || 0)) + '% комиссии, ничья возвращает ставки.</div>');
    w.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { w.close(); challenge(game, { mode: b.dataset.m }); }; });
  }
  function botBet(game, def) {
    var w = betSheet('\uD83E\uDD16 ' + gname(game) + ' с ботом', game === 'durak' ? 'Выбери правила и ставку.' : game === 'crash' || game === 'sector' ? 'Бот подключится сразу.' : 'Ходите по очереди. Кто начинает — решит жребий (монетка) в начале партии.', def, null, function (bt, w2) {
      w2.querySelector('#bok43').disabled = true;
      api('of_bot', { game: game, bet: bt, opt: game === 'durak' ? +w2.querySelector('#ruleClub').value : game === 'mines' ? readMc(w2) : 0 }).then(function (r) { w2.close(); OF.take(r); OF.kick(); }).catch(function (e) { w2.querySelector('#bok43').disabled = false; toast(e.message); });
    }, game === 'mines' ? minesPick() : '', game);
    if (game === 'mines') bindMc(w);
  }
  V43.challenge = challenge;
  function onlineBet(game, def) {
    betSheet('⚡ ' + gname(game) + ' онлайн', 'Ставь сколько хочешь. Если у соперника ставка меньше, он сможет предложить свою — сыграете, только если ты согласишься.', def, null, function (bt, w) {
      w.querySelector('#bok43').disabled = true;
      api('of_find', { game: game, bet: bt, opt:game==='durak'?+w.querySelector('#ruleClub').value:0 }).then(function (r) { w.close(); OF.take(r); OF.kick(); }).catch(function (e) { w.querySelector('#bok43').disabled = false; toast(e.message); });
    }, '', game);
  }
  function friendBet(game, fid, nick, def) {
    var fw = betSheet('👥 ' + gname(game) + (nick ? ' · ' + E(nick) : ''), 'Друг увидит вызов. Если у него меньше фишек или он не согласен, он предложит свою ставку, а ты решишь.', def, null, function (bt, w) {
      w.querySelector('#bok43').disabled = true;
      api('of_send', { game: game, bet: bt, friend: fid, opt: game === 'durak' ? +w.querySelector('#ruleClub').value : game === 'mines' ? readMc(w) : 0 }).then(function (r) { w.close(); OF.take(r); OF.kick(); }).catch(function (e) { w.querySelector('#bok43').disabled = false; toast(e.message); });
    }, game === 'mines' ? minesPick() : '', game);
    if (game === 'mines') bindMc(fw);
  }

  /* ===================== менеджер вызовов: опрос, входящие, встречные ставки ===================== */
  var OF = V43.OF = { list: [], queued: null, seen: {}, timer: 0, busy: false, view: null };
  try { OF.seen = JSON.parse(localStorage.getItem('of43seen') || '{}'); var ks = Object.keys(OF.seen); if (ks.length > 80) { OF.seen = {}; ks.slice(-40).forEach(function (k) { OF.seen[k] = 1; }); } } catch (e) {}
  var markSeen = function (id) { OF.seen[id] = 1; try { localStorage.setItem('of43seen', JSON.stringify(OF.seen)); } catch (e) {} };
  OF.take = function (r) {
    if (!r) return;
    if (r.offers) OF.list = r.offers;
    if (r.offer) { OF.list = OF.list.filter(function (x) { return x.id !== r.offer.id; }).concat([r.offer]); }
    if ('queued' in r) OF.queued = r.queued || null;
    OF.paint();
  };
  OF.kick = function () { OF.since = 0; clearTimeout(OF.timer); OF.timer = setTimeout(OF.poll, 350); };
  OF.poll = function () {
    clearTimeout(OF.timer);
    var next = function () { var hot = OF.queued || OF.list.some(function (o) { return o.status === 'open'; }); OF.timer = setTimeout(OF.poll, document.hidden ? 15000 : hot ? 1500 : 6000); };
    if (typeof me === 'undefined' || !me || OF.busy || document.hidden) return next();
    OF.busy = true;
    var hot = !!OF.queued || OF.list.some(function (o) { return o.status === 'open'; });
    api('of_poll', { since: OF.since || 0, q: hot ? 1 : 0 }).then(function (r) { if (r.now && !r.same) OF.since = r.now - 1500; if (!r.same) OF.take(r); }).catch(function () {}).then(function () { OF.busy = false; next(); });
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) OF.kick(); });
  setTimeout(OF.poll, 2200);

  function launch(o) {
    markSeen(o.id); var s = o.start; if (!s) return;
    var go = function () {
      if (s.kind === 'pv') V43.pvOpen(s.id);
      else if (s.kind === 'durak') { nav('games'); openDurak(s.id); }
      else if (s.game === 'chess') V43.chessOpen(s.id);
      else bgOpen(s.game, s.id);
    };
    versus(o, go);
  }
  // заставка «Соперник найден»: две карточки съезжаются
  function versus(o, done) {
    var d = document.createElement('div'); d.className = 'vs43';
    d.innerHTML = '<div class="vsc43 me"><span>' + E(me.avatar || '😎') + '</span><b>' + E(me.nick || 'Ты') + '</b><small>' + fm(o.bet) + ' 🪙</small></div><i class="vsx43">VS</i><div class="vsc43 op"><span>' + E(o.opp.avatar) + '</span><b>' + E(o.opp.nick) + (o.opp.bot ? ' <em class="bot43">бот</em>' : '') + '</b><small>' + fm(o.bet) + ' 🪙</small></div><p class="vsg43">' + gico(o.game) + ' ' + gname(o.game) + ' · банк ' + fm(o.bet * 2) + ' 🪙</p>';
    document.body.appendChild(d); buzz('ok'); sound('win');
    setTimeout(function () { d.classList.add('out'); }, 1500);
    setTimeout(function () { d.remove(); done(); }, 1750);
  }
  OF.paint = function () {
    var open = OF.list.filter(function (o) { return o.status === 'open'; });
    var started = OF.list.filter(function (o) { return o.status === 'started' && !OF.seen[o.id] && o.start; });
    if (started.length) { var s0 = started[started.length - 1]; closeOfferUi(); OF.queued = null; return launch(s0); }
    var ended = OF.list.filter(function (o) { return (o.status === 'declined' || o.status === 'expired') && !OF.seen[o.id]; });
    ended.forEach(function (o) {
      markSeen(o.id);
      var why = o.why || (o.status === 'expired' ? 'Время на ответ вышло' : 'Вызов отклонён');
      if (OF.view && OF.view.id === o.id) closeOfferUi();
      if (o.declinedByMe) return;
      if (o.mode === 'online') { var w = sheet('<h3 class="sht43">' + gico(o.game) + ' Не сложилось</h3><p class="shs43">' + E(why) + '.</p><button class="go go43" id="ag43">⚡ Искать другого игрока</button>'); w.querySelector('#ag43').onclick = function () { w.close(); challenge(o.game, { mode: 'online', bet: o.first }); }; }
      else toast(gname(o.game) + ': ' + why);
    });
    // поиск
    if (OF.queued && !open.length) return queueUi(OF.queued);
    if (!OF.queued && document.getElementById('q43')) document.getElementById('q43').close();
    // моё решение важнее ожидания
    var mine = open.filter(function (o) { return o.myTurn; }), wait = open.filter(function (o) { return !o.myTurn; });
    if (mine.length) return offerUi(mine[0]);
    if (wait.length) return waitUi(wait[0]);
    if (OF.view) closeOfferUi();
  };
  function closeOfferUi() { var w = document.getElementById('of43'); if (w) w.remove(); var q = document.getElementById('q43'); if (q) q.remove(); OF.view = null; }
  function left(o) { return Math.max(0, Math.ceil((o.exp - o.now) / 1000)); }
  function histLine(o) { if (!o.hist || o.hist.length < 2) return ''; return '<div class="ofh43">' + o.hist.map(function (h) { return '<span class="' + ((h.by === o.side) ? 'me' : 'op') + '">' + (h.by === o.side ? 'Ты' : 'Он') + ': ' + fm(h.bet) + '</span>'; }).join('<i>→</i>') + '</div>'; }
  function offerUi(o) {
    var key = o.id + ':' + o.bet + ':' + o.hist.length;
    if (OF.view && OF.view.key === key) return tick(o);
    closeOfferUi(); OF.view = { id: o.id, key: key };
    var can = bal() >= o.bet, counter = o.hist.length > 1;
    var w = sheet('<div class="ofhd43"><span class="av43 big">' + E(o.opp.avatar) + '</span><div><b>' + E(o.opp.nick) + '</b><small>' + (o.mode === 'online' ? 'Онлайн-соперник' : o.mode === 'bot' ? 'Бот' : 'Твой друг') + '</small></div><span class="oft43" id="oft43"></span></div>' +
      '<h3 class="sht43">' + (counter ? 'Предлагает другую ставку' : 'Вызывает тебя') + '</h3>' +
      '<div class="ofbet43"><span>' + gico(o.game) + ' ' + gname(o.game) + (o.game==='durak'?(o.opt===1?' · переводной':' · подкидной'):'') + '</span><b>' + fm(o.bet) + ' 🪙</b><small>банк ' + fm(o.bet * 2) + ' · победитель забирает ' + fm(o.bet * 2 - (PVG.includes(o.game) ? 0 : Math.floor(o.bet * 2 * (cfg.duelFee || 0) / 100))) + '</small></div>' +
      (o.why ? '<p class="shs43">' + E(o.why) + '</p>' : '') + histLine(o) +
      (can ? '' : '<p class="warn43">У тебя только ' + fm(bal()) + ' 🪙 — предложи ставку меньше</p>') +
      '<button class="go go43" id="ofa43"' + (can ? '' : ' disabled') + '>✅ Играть на ' + fm(o.bet) + '</button>' +
      '<div class="ofrow43"><button id="ofc43">💬 Предложить меньше</button><button id="ofd43" class="r">Отказаться</button></div>', { id: 'of43', lock: true });
    tick(o);
    w.querySelector('#ofa43').onclick = function () { this.disabled = true; api('of_accept', { id: o.id }).then(function (r) { OF.take(r); }).catch(function (e) { toast(e.message); OF.kick(); }); };
    w.querySelector('#ofd43').onclick = function () { api('of_decline', { id: o.id }).then(function (r) { markSeen(o.id); closeOfferUi(); OF.take(r); }).catch(function (e) { toast(e.message); }); };
    w.querySelector('#ofc43').onclick = function () {
      var mx = Math.min(o.bet - 1, bal());
      if (mx < cfg.minBet) return toast('Меньше уже нельзя: минимальная ставка ' + cfg.minBet);
      betSheet('💬 Твоя ставка', 'Сейчас ' + fm(o.bet) + ' 🪙. Предложи меньше — соперник решит, играть ли.', Math.max(cfg.minBet, Math.floor(mx / 2)), mx, function (nb, w2) {
        w2.querySelector('#bok43').disabled = true;
        api('of_counter', { id: o.id, bet: nb }).then(function (r) { w2.close(); OF.view = null; OF.take(r); }).catch(function (e) { w2.querySelector('#bok43').disabled = false; toast(e.message); });
      }, '', o.game).querySelector('#bok43').textContent = 'Предложить';
    };
    buzz('warn'); sound('tick');
  }
  function tick(o) { var t = document.getElementById('oft43'); if (t) { var s = left(o); t.textContent = o.mode === 'online' || s < 120 ? s + ' с' : Math.ceil(s / 60) + ' мин'; } }
  function waitUi(o) {
    var key = 'w' + o.id + ':' + o.bet;
    if (OF.view && OF.view.key === key) return tick(o);
    closeOfferUi(); OF.view = { id: o.id, key: key };
    var w = sheet('<div class="ofhd43"><span class="av43 big">' + E(o.opp.avatar) + '</span><div><b>' + E(o.opp.nick) + '</b><small>' + (o.mode === 'online' ? 'Онлайн-соперник найден' : 'Ждём ответа друга') + '</small></div><span class="oft43" id="oft43"></span></div>' +
      '<div class="radar43"><i></i><i></i><span>' + gico(o.game) + '</span></div>' +
      '<h3 class="sht43">' + (o.hist.length > 1 ? 'Ты предложил ' + fm(o.bet) + ' 🪙' : 'Ставка ' + fm(o.bet) + ' 🪙') + '</h3>' +
      '<p class="shs43">' + (o.why ? E(o.why) + '. ' : '') + 'Соперник может согласиться, отказаться или предложить меньше.</p>' + histLine(o) +
      '<button id="ofx43" class="sec43">Отменить вызов</button>', { id: 'of43', lock: true });
    tick(o);
    w.querySelector('#ofx43').onclick = function () { api('of_decline', { id: o.id }).then(function (r) { markSeen(o.id); closeOfferUi(); OF.take(r); }).catch(function (e) { toast(e.message); }); };
  }
  function queueUi(q) {
    var w = document.getElementById('q43');
    if (w) { var t = w.querySelector('#ql43'); if (t) t.textContent = q.left > 0 ? 'Ищем живого игрока… ' + q.left + ' с' : 'Подключаем соперника…'; return; }
    closeOfferUi();
    w = sheet('<div class="radar43 big"><i></i><i></i><i></i><span>' + gico(q.game) + '</span></div><h3 class="sht43">' + gname(q.game) + ' · ' + fm(q.bet) + ' 🪙</h3><p class="shs43" id="ql43">Ищем живого игрока…</p><button id="qx43" class="sec43">Отменить поиск</button>', { id: 'q43', lock: true });
    w.querySelector('#qx43').onclick = function () { api('of_cancel').then(function () { OF.queued = null; w.remove(); }).catch(function (e) { toast(e.message); }); };
    queueUi(q);
  }
  V43.launch = launch;
})();
