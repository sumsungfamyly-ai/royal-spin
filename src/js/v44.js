/* v44: яркие Слоты, прорисованные карты Дурака и спокойный экран поражения, выбор режима перед игрой
   (один / онлайн / с другом / с ботом — всё через настоящую дуэль, где видно своё поле), старые «мгновенные» дуэли убраны. */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, Z = V.Z;
  var calm = function () { return document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var sndp = function (k, x) { try { snd(k, x); } catch (e) {} };

  /* ===================== СЛОТЫ ===================== */
  var sticker = function (s) { return window.__slotSticker ? window.__slotSticker(s) : s; };
  if (typeof G !== 'undefined' && G.slots) {
    G.slots.t = 'Слоты'; G.slots.d = 'Royal Jackpot · 777';
    G.slots.r = function () {
      var syms = (cfg && cfg.symbols && cfg.symbols.length) ? cfg.symbols : [{ s: '\uD83C\uDF52', m: 6, p: 0.15 }, { s: '\uD83C\uDF4B', m: 9, p: 0.25 }, { s: '\uD83D\uDD14', m: 19, p: 0.5 }, { s: '\uD83D\uDC8E', m: 38, p: 1 }, { s: '7️⃣', m: 114, p: 2.5 }];
      var SY = syms.map(function (x) { return x.s; }), rs = function () { return SY[(Math.random() * SY.length) | 0]; };
      var cur = [rs(), rs(), rs()], busy = false;
      var bulbs = function (n) { return Array.from({ length: n }, function (_, i) { return '<i style="--d:' + (i % 3) + '"></i>'; }).join(''); };
      var cell = function (s) { return '<div class="sm44c">' + sticker(s) + '</div>'; };
      $('#gbody').innerHTML =
        '<div class="card slm44card"><div class="slm44" id="slm">' +
          '<div class="slb44 t">' + bulbs(15) + '</div>' +
          '<div class="slh44"><span>★</span><b>ROYAL JACKPOT</b><span>★</span></div>' +
          '<div class="slwin44" id="slw">' +
            '<i class="slar44 l">▶</i><i class="slar44 r">◀</i><div class="slline44"></div>' +
            [0, 1, 2].map(function (i) { return '<div class="slr44" data-r="' + i + '"><div class="sls44">' + cell(rs()) + cell(cur[i]) + cell(rs()) + '</div></div>'; }).join('') +
            '<div class="slbig44" id="slbig"></div>' +
          '</div>' +
          '<div class="slled44"><div><small>СТАВКА</small><b id="slbt">0</b></div><div><small>ВЫПЛАТА</small><b id="slwn">0</b></div></div>' +
          '<div class="slb44 b">' + bulbs(15) + '</div>' +
          '<div class="sllev44" id="sllev" aria-hidden="true"><i></i><b></b></div>' +
        '</div>' +
        betBox() +
        '<button class="go slgo44" id="go">\uD83C\uDFB0 КРУТИТЬ</button>' +
        '<div class="msg" id="m"></div></div>' +
        '<div class="card slpay44"><h3>Таблица выплат</h3>' +
          syms.slice().reverse().map(function (x, i) { var st = () => sticker(x.s); return '<div class="slpr44" style="--h:' + (i * 62) + '"><span class="ics">' + st() + st() + st() + '</span><b>x' + x.m + '</b><span class="ics two">' + st() + st() + '</span><em>x' + (x.p || 0) + '</em></div>'; }).join('') +
          '<small>Три одинаковых на линии — большая выплата, два одинаковых — малая.</small></div>';
      var win = $('#slw'), big = $('#slbig'), lev = $('#sllev'), go = $('#go'), mach = $('#slm');
      var ch = function () { var c = win.querySelector('.sm44c'); return c ? c.getBoundingClientRect().height || 84 : 84; };
      var showBet = function () { var b = +($('#gbody .amt') || {}).value || 0; $('#slbt').textContent = fm(b); };
      showBet(); $('#gbody').addEventListener('input', showBet); $('#gbody').addEventListener('click', function () { setTimeout(showBet, 0); });
      var countUp = function (el, to, ms) { var t0 = performance.now(); return new Promise(function (ok) { var f = function (t) { var k = Math.min(1, (t - t0) / ms); el.textContent = fm(Math.floor(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); };
      var burst = function (n) {
        if (calm()) return; var r = win.getBoundingClientRect();
        for (var i = 0; i < n; i++) { var p = document.createElement('i'); p.className = 'slcoin44'; p.textContent = i % 4 ? '\uD83E\uDE99' : '✨'; p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height / 2) + 'px'; document.body.appendChild(p);
          var a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 160; p.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px), calc(-50% + ' + (Math.sin(a) * d - 60) + 'px)) scale(1.1) rotate(' + (Math.random() * 720 - 360) + 'deg)', opacity: 0 }], { duration: 900 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (x) { return function () { x.remove(); }; })(p); }
      };
      go.onclick = function () {
        if (busy) return;
        play(async function () {
          var b = bet(); busy = true; go.disabled = true;
          $('#m').textContent = ''; $('#m').className = 'msg'; big.className = 'slbig44'; big.innerHTML = '';
          mach.classList.remove('win44', 'jack44', 'pair44'); win.querySelectorAll('.slr44').forEach(function (r) { r.classList.remove('hit', 'tease', 'stop'); });
          $('#slwn').textContent = '0';
          lev.classList.remove('pull'); void lev.offsetWidth; lev.classList.add('pull'); sndp('click'); buzz('medium');
          mach.classList.add('spin44');
          try {
            var r = await api('slots', { bet: b }), H = ch(), reels = win.querySelectorAll('.slr44');
            var tease = r.reels[0] === r.reels[1];
            var D = calm() ? [300, 400, 500] : [1300, 1850, tease ? 3300 : 2400];
            var waits = [];
            reels.forEach(function (reel, i) {
              var strip = reel.querySelector('.sls44'), n = 16 + i * 6, arr = [rs(), cur[i], rs()];
              for (var k = 0; k < n; k++) arr.push(rs());
              arr.push(rs(), r.reels[i], rs());
              strip.style.transition = 'none'; strip.style.transform = 'translate3d(0,0,0)'; strip.innerHTML = arr.map(cell).join(''); void strip.offsetWidth;
              strip.classList.add('blur44');
              var dist = (n + 3) * H;
              strip.style.transition = 'transform ' + D[i] + 'ms cubic-bezier(.12,.78,.18,1.06)';
              strip.style.transform = 'translate3d(0,-' + dist + 'px,0)';
              if (i === 2 && tease && !calm()) setTimeout(function () { if(mach.isConnected && !mach.closest('[hidden]')){reel.classList.add('tease');sndp('tick');} }, D[1]);
              waits.push(Z(D[i]).then(function () {
                if(!mach.isConnected || mach.closest('[hidden]'))return;strip.classList.remove('blur44'); reel.classList.remove('tease'); reel.classList.add('stop'); sndp('reel'); buzz('light');
                setTimeout(function () { reel.classList.remove('stop'); }, 300);
                strip.style.transition = 'none'; strip.innerHTML = arr.slice(-3).map(cell).join(''); strip.style.transform = 'translate3d(0,0,0)';
              }));
            });
            await Promise.all(waits); cur = r.reels.slice(); mach.classList.remove('spin44');
            await Z(160);if(!mach.isConnected || mach.closest('[hidden]'))return;
            (r.hit || []).forEach(function (idx) { if (reels[idx]) reels[idx].classList.add('hit'); });
            var net = r.win - b;
            if (r.kind === 'triple') {
              var jack = r.reels[0] === SY[SY.length - 1];
              mach.classList.add('win44', jack ? 'jack44' : 'x'); big.className = 'slbig44 on ' + (jack ? 'jack' : 'tri'); big.innerHTML = '<b>' + (jack ? 'ДЖЕКПОТ!' : 'ТРИ В РЯД!') + '</b><small>+' + fm(r.win) + ' \uD83E\uDE99</small>';
              if(net>0)burst(jack ? 46 : 28);
            } else if (r.kind === 'pair' && r.win > 0) {
              mach.classList.add('pair44'); big.className = 'slbig44 on pair'; big.innerHTML = '<b>ПАРА</b><small>+' + fm(r.win) + ' \uD83E\uDE99</small>';
              if (net > 0) burst(12);
            }
            countUp($('#slwn'), r.win, r.win ? 900 : 1);
            res('#m', r.win, b);
            if (r.kind === 'pair') $('#m').textContent = 'Пара! ' + $('#m').textContent;
            setTimeout(function () { big.classList.remove('on'); }, 2600);
          } finally { busy = false; go.disabled = false; mach.classList.remove('spin44'); win.querySelectorAll('.blur44').forEach(function (x) { x.classList.remove('blur44'); }); }
        });
      };
    };
  }

  /* ===================== ДУРАК: прорисованные карты ===================== */
  var FACE = { J: 'Валет', Q: 'Дама', K: 'Король', A: 'Туз' };
  function decorate() {
    var list = document.querySelectorAll('.dkc:not([data-r])');
    for (var i = 0; i < list.length; i++) {
      var c = list[i], b = c.querySelector('b'), s = c.querySelector('i'); if (!b || !s) { c.dataset.r = ''; continue; }
      var r = b.textContent.trim(), su = s.textContent.trim();
      c.dataset.r = r; c.dataset.s = su; c.classList.add('d44');
      if (FACE[r]) c.classList.add('fc44', 'f' + r);
      if (!c.querySelector('.ix44')) c.insertAdjacentHTML('beforeend', '<span class="ix44 tl"><b>' + r + '</b><i>' + su + '</i></span><span class="ix44 br"><b>' + r + '</b><i>' + su + '</i></span>' + (FACE[r] && r !== 'A' ? '<span class="fx44">' + (r === 'K' ? '♚' : r === 'Q' ? '♛' : '♝') + '</span>' : ''));
    }
  }
  // карты на столе крупнее: база ставит ширину карт на столе 0.82 от карт в руке, делаем почти как в руке
  function bigTable() {
    var dk = document.getElementById('dk'); if (!dk) return;
    var cw = parseFloat(dk.style.getPropertyValue('--cw')); if (!cw) return;
    var tw = Math.round(Math.min(74, Math.max(50, cw * 0.98))) + 'px';
    if (dk.style.getPropertyValue('--tw') !== tw) dk.style.setProperty('--tw', tw);
  }
  var dq = 0;
  new MutationObserver(function () { if (!dq) dq = requestAnimationFrame(function () { dq = 0; if (document.querySelector('.dkc:not([data-r])')) decorate(); bigTable(); }); }).observe(document.body, { childList: true, subtree: true });

  /* ===================== ДУРАК: спокойный экран поражения ===================== */
  function dkLose(o) {
    sndp('lose'); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    var old = document.getElementById('dkl44'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'dkl44'; d.className = 'dkl44';
    d.innerHTML = '<div><small>Партия окончена</small><b>Поражение</b>' + (o.sub ? '<span>' + E(o.sub) + '</span>' : '') + '</div>';
    document.body.appendChild(d); d.onclick = function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 300); };
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 400); }, 2300);
  }
  var hookFx = function () {
    if (!window.fx || window.fx.__v44) return; var orig = window.fx.lose;
    window.fx.lose = function (o) { if (o && o.kind === 'dk') return dkLose(o); return orig.apply(this, arguments); };
    window.fx.__v44 = 1;
  };
  hookFx(); setTimeout(hookFx, 1500);

  /* ===================== ВЫБОР РЕЖИМА ПЕРЕД ИГРОЙ ===================== */
  // Раньше «Онлайн» и «С другом» здесь запускали мгновенную дуэль: результат приходил сразу, а своей игры (например, апгрейдера) видно не было.
  // Теперь все режимы ведут в настоящую дуэль, где у каждого своё поле.
  var NOPICK = { card: 1 };
  var prevOpen = window.openGame;
  window.openGame = function (k) {
    var self = this, args = arguments;
    var solo = function () { window.__soloNext = 1; try { return prevOpen.apply(self, args); } finally { window.__soloNext = 0; afterOpen(k); } };
    if (window.__soloNext || window.__bgOpening || NOPICK[k] || V.PVG.indexOf(k) < 0 || document.body.classList.contains('glock') || typeof cfg === 'undefined' || !cfg) { var r = prevOpen.apply(self, args); afterOpen(k); return r; }
    if (!(cfg.games && cfg.games[k] !== false)) return prevOpen.apply(self, args);
    var gi = V.GN[k] || [k, '\uD83C\uDFAE'], simul = k === 'crash' || k === 'sector';
    var w = V.sheet('<div class="chh43"><span class="chi43">' + gi[1] + '</span><div><h3 class="sht43">' + E(gi[0]) + '</h3><small>Как будешь играть?</small></div></div>' +
      '<button class="mode43 main44" data-m="solo"><b>\uD83C\uDFAE Играть одному</b><small>Обычная игра на свою ставку</small></button>' +
      '<button class="mode43" data-m="online"><b>⚡ Онлайн-дуэль</b><small>Живой соперник, экран пополам: снизу твоё поле, сверху его</small></button>' +
      '<button class="mode43" data-m="friend"><b>\uD83D\uDC65 С другом</b><small>Любая ставка, друг соглашается или предлагает меньше</small></button>' +
      '<button class="mode43" data-m="bot"><b>\uD83E\uDD16 С ботом</b><small>' + (simul ? 'Сразу, без ожидания' : 'По очереди: жребий решает, кто первый. Сначала его поле, потом твоё') + '</small></button>');
    w.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { var m = b.dataset.m; w.close(); if (m === 'solo') return solo(); V.challenge(k, { mode: m }); }; });
  };
  function afterOpen(k) {
    setTimeout(function () {
      var up = document.getElementById('upol'); if (up) up.innerHTML = '⚔️ Дуэль на Апгрейдере: онлайн, с другом или с ботом';
      var ck = document.getElementById('chk-ol'); if (ck) ck.innerHTML = '⚔️ Дуэль на Курице: у каждого своя дорога';
    }, 0);
  }
  window.__duelFlow = function (type) { V.challenge(type === 'duel' ? 'card' : type); };
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#upol,#chk-ol') : null; if (!t) return;
    e.stopPropagation(); e.preventDefault(); V.challenge(t.id === 'upol' ? 'upgrader' : 'chicken');
  }, true);

  /* ===================== «Монетка» теперь «Корона или Пика» ===================== */
  try { V.GN.flip[0] = 'Корона или Пика'; } catch (e) {}
  function renameTiles() {
    document.querySelectorAll('[data-g="flip"]').forEach(function (el) {
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) if (/Монетка/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Монетка/g, 'Корона или Пика');
    });
  }
  var gg = document.getElementById('gg'); if (gg) { new MutationObserver(function () { renameTiles(); }).observe(gg, { childList: true, subtree: true }); renameTiles(); }
})();
