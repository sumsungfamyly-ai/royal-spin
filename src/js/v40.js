/* v40+: Премиальные 3D/SVG иллюстрации всех игр, анимированная игра «Курица с машинками» (Chicken Road),
   Апгрейдер, Онлайн-арена, исправление дуэлей и рамок вокруг слов. */
;(function () {
  'use strict';

  var tm = null;
  function toast(t) {
    var e = document.getElementById('toast40');
    if (!e) { e = document.createElement('div'); e.id = 'toast40'; document.body.appendChild(e); }
    e.textContent = t; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(function () { e.classList.remove('on'); }, 2400);
  }
  window.__toast = toast;
  var edge = function () { return (typeof cfg !== 'undefined' && cfg && cfg.edge != null) ? cfg.edge : 3; };
  var gameOn = function (k) { return !(typeof cfg !== 'undefined' && cfg && cfg.games && cfg.games[k] === false); };
  var fm = function (n) { return Number(n).toLocaleString('ru'); };
  var esc2 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var saveSearch = function (v) { try { v ? localStorage.setItem('srch', v) : localStorage.removeItem('srch'); } catch (e) {} };
  var rememberGame = function (k) {
    try {
      var r = JSON.parse(localStorage.getItem('recent') || '[]').filter(function (x) { return x !== k; });
      r.unshift(k);
      localStorage.setItem('recent', JSON.stringify(r.slice(0, 4)));
    } catch (e) {}
  };

  /* =============== ЗАГРУЗКА: понятная ошибка с кнопкой «Повторить» =============== */
  window.__bootFail = function (e) {
    var spl = document.getElementById('spl'); if (spl) spl.remove();
    document.body.innerHTML = '<div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center;background:#0a0a0a;color:#fff;font-family:system-ui">' +
      '<div style="font-size:46px">📡</div><div style="font-weight:800;font-size:18px">Не удалось загрузить игру</div>' +
      '<div style="color:#a8a49b;font-size:14px;max-width:300px">' + esc2(e && e.message) + '</div>' +
      '<button onclick="location.reload()" style="padding:13px 28px;border:0;border-radius:16px;font-weight:800;font-size:16px;color:#2a1d05;background:linear-gradient(180deg,#f6dd9b,#d9ab47)">Повторить</button></div>';
  };

  /* =============== ПОЛНОЦВЕТНЫЕ 3D-ИЛЛЮСТРАЦИИ ИГР (SVG ART) =============== */
  var ART = {
    chicken: '<svg class="gi" viewBox="0 0 48 48"><defs><linearGradient id="ck1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3dca2"/></linearGradient><linearGradient id="ck2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5e62"/><stop offset="1" stop-color="#d62839"/></linearGradient><linearGradient id="ck3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd54f"/><stop offset="1" stop-color="#f57f17"/></linearGradient></defs><rect x="4" y="34" width="40" height="9" rx="4.5" fill="#252830"/><path d="M9 38.5h6M21 38.5h6M33 38.5h6" stroke="#f6dd9b" stroke-width="2" stroke-linecap="round"/><path d="M31 28h11l2 4v4H29v-5z" fill="url(#ck2)"/><circle cx="33" cy="36" r="2.6" fill="#15161a" stroke="#e2b552" stroke-width="1.2"/><circle cx="40" cy="36" r="2.6" fill="#15161a" stroke="#e2b552" stroke-width="1.2"/><path d="M15 9c0-2.2 1.8-3.8 3.5-2.6 1.2-2.2 4.2-1.8 4.5.6 2-.8 3.8 1 2.6 3.2L15 11z" fill="url(#ck2)"/><ellipse cx="19" cy="23" rx="10" ry="10.5" fill="url(#ck1)"/><path d="M12 21c-2.5 2-2.5 6.5 1 8 2 .8 4-.8 3.5-3.5" fill="#ebd08e"/><circle cx="23" cy="18.5" r="1.9" fill="#18181c"/><circle cx="23.6" cy="17.9" r=".6" fill="#fff"/><path d="M27 18l6 2.5-6 2.5z" fill="url(#ck3)"/><path d="M26 23c1.5 1.5 1.5 4 0 4.8-1.5.5-2.5-.8-2-2.8" fill="url(#ck2)"/><path d="M16 33v4m-2 0h4M22 33v4m-2 0h4" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/></svg>',
    upgrader: '<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#141816" stroke="rgba(255,255,255,.12)" stroke-width="5"/><path d="M24 6a18 18 0 0 1 17.3 22.8" fill="none" stroke="#2fd08a" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="24" r="11" fill="#1c2220"/><path d="M24 31V17m0 0l-5.5 5.5M24 17l5.5 5.5" stroke="#f6dd9b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    slots: '<svg class="gi" viewBox="0 0 48 48"><rect x="5" y="10" width="38" height="28" rx="6" fill="#2a1f0d" stroke="#e2b552" stroke-width="2.4"/><rect x="9" y="14" width="8.5" height="20" rx="2.5" fill="#fff8eb"/><rect x="19.75" y="14" width="8.5" height="20" rx="2.5" fill="#fff8eb"/><rect x="30.5" y="14" width="8.5" height="20" rx="2.5" fill="#fff8eb"/><text x="13.2" y="28" font-size="12" font-weight="900" fill="#d62839" text-anchor="middle">7</text><text x="24" y="28" font-size="12" font-weight="900" fill="#e29b22" text-anchor="middle">7</text><text x="34.7" y="28" font-size="12" font-weight="900" fill="#2fd08a" text-anchor="middle">7</text><circle cx="24" cy="10" r="3" fill="#f6dd9b"/></svg>',
    roulette: '<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#1c1c22" stroke="#e2b552" stroke-width="2.6"/><path d="M24 5a19 19 0 0 1 13.4 5.6L24 24z" fill="#d62839"/><path d="M37.4 37.4A19 19 0 0 1 24 43V24z" fill="#d62839"/><path d="M10.6 37.4A19 19 0 0 1 5 24h19z" fill="#d62839"/><path d="M10.6 10.6A19 19 0 0 1 24 5v19z" fill="#2fd08a"/><circle cx="24" cy="24" r="8" fill="#262015" stroke="#f6dd9b" stroke-width="2"/><circle cx="24" cy="24" r="3" fill="#f6dd9b"/><circle cx="33" cy="15" r="2.6" fill="#fff"/></svg>',
    wheel: '<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#26173e" stroke="#f6dd9b" stroke-width="2.6"/><path d="M24 5v19l13.4-13.4A19 19 0 0 0 24 5z" fill="#ff6fa8"/><path d="M43 24H24l13.4 13.4A19 19 0 0 0 43 24z" fill="#ffd36e"/><path d="M24 43V24L10.6 37.4A19 19 0 0 0 24 43z" fill="#2fd08a"/><path d="M5 24h19L10.6 10.6A19 19 0 0 0 5 24z" fill="#7db8ff"/><circle cx="24" cy="24" r="5" fill="#fff" stroke="#e2b552" stroke-width="2"/><path d="M24 2l-3.5 6h7z" fill="#fff"/></svg>',
    blackjack: '<svg class="gi" viewBox="0 0 48 48"><g transform="rotate(-10 19 25)"><rect x="8" y="9" width="20" height="28" rx="3.5" fill="#23252d" stroke="#e2b552" stroke-width="1.8"/><text x="14" y="21" font-size="9" font-weight="900" fill="#f6dd9b">K</text><path d="M18 22l4 5-4 5-4-5z" fill="#f6dd9b"/></g><g transform="rotate(8 30 24)"><rect x="19" y="8" width="21" height="29" rx="3.5" fill="#fff" stroke="#e2b552" stroke-width="1.8"/><text x="25" y="19" font-size="9" font-weight="900" fill="#d62839">A</text><path d="M29.5 21c-2-2.5-5-.5-5 2.2 0 2.5 5 5.3 5 5.3s5-2.8 5-5.3c0-2.7-3-4.7-5-2.2z" fill="#d62839"/></g></svg>',
    hilo: '<svg class="gi" viewBox="0 0 48 48"><rect x="13" y="9" width="22" height="30" rx="4" fill="#fff" stroke="#e2b552" stroke-width="2"/><path d="M24 14l6 7h-4v4h-4v-4h-4z" fill="#2fd08a"/><path d="M24 34l-6-7h4v-4h4v4h4z" fill="#ff5d73"/></svg>',
    dice: '<svg class="gi" viewBox="0 0 48 48"><g transform="rotate(-10 17 26)"><rect x="6" y="15" width="21" height="21" rx="4.5" fill="#f5f3ee" stroke="#d5cfc2" stroke-width="1.5"/><circle cx="12" cy="21" r="2" fill="#18181c"/><circle cx="21" cy="21" r="2" fill="#18181c"/><circle cx="16.5" cy="25.5" r="2.2" fill="#d62839"/><circle cx="12" cy="30" r="2" fill="#18181c"/><circle cx="21" cy="30" r="2" fill="#18181c"/></g><g transform="rotate(10 31 20)"><rect x="21" y="10" width="21" height="21" rx="4.5" fill="#26231d" stroke="#e2b552" stroke-width="1.8"/><circle cx="27" cy="16" r="2" fill="#f6dd9b"/><circle cx="31.5" cy="20.5" r="2" fill="#f6dd9b"/><circle cx="36" cy="25" r="2" fill="#f6dd9b"/></g></svg>',
    flip: '<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#d9ab47" stroke="#f6dd9b" stroke-width="2.5"/><circle cx="24" cy="24" r="13.5" fill="#2a1f0a" stroke="#e2b552" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M16 28l2-9 6 4.5L30 19l2 9z" fill="#f6dd9b"/></svg>',
    rps: '<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="rgba(255,140,95,.15)"/><path d="M17 29V16a2.5 2.5 0 0 1 5 0v8m0-9a2.5 2.5 0 0 1 5 0v9m0-7a2.5 2.5 0 0 1 5 0v10c0 6-4 9.5-9.5 9.5S13 33 13 27v-4a2.3 2.3 0 0 1 4-1.5" fill="#f6dd9b" stroke="#b98a2e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plinko: '<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="10" r="4.5" fill="#f6dd9b"/><circle cx="18" cy="20" r="2.3" fill="#ff8fd8"/><circle cx="30" cy="20" r="2.3" fill="#ff8fd8"/><circle cx="12" cy="29" r="2.3" fill="#7db8ff"/><circle cx="24" cy="29" r="2.3" fill="#7db8ff"/><circle cx="36" cy="29" r="2.3" fill="#7db8ff"/><rect x="7" y="36" width="9" height="6" rx="2" fill="#d62839"/><rect x="19.5" y="36" width="9" height="6" rx="2" fill="#e2b552"/><rect x="32" y="36" width="9" height="6" rx="2" fill="#2fd08a"/></svg>',
    blockblast: '<svg class="gi" viewBox="0 0 48 48"><rect x="7" y="7" width="15" height="15" rx="3.5" fill="#e05d5d"/><rect x="26" y="7" width="15" height="15" rx="3.5" fill="#e0a23c"/><rect x="7" y="26" width="15" height="15" rx="3.5" fill="#4a8fe0"/><rect x="26" y="26" width="15" height="15" rx="3.5" fill="#2fd08a"/></svg>',
    crash: '<svg class="gi" viewBox="0 0 48 48"><path d="M13 36c-3 3-6 5-6 5s2-3 5-6" stroke="#ff9f43" stroke-width="3.5" stroke-linecap="round"/><path d="M16 32l-5 5 2-7 5-2z" fill="#ff5d73"/><path d="M35 13c-6 1-13 6-17 13l7 7c7-4 12-11 13-17 .5-2.5-.5-3.5-3-3z" fill="#f6dd9b" stroke="#e2b552" stroke-width="1.5"/><circle cx="28" cy="20" r="3" fill="#1c2026"/><path d="M18 23l-6 1 3 5M25 30l-1 6-5-3" fill="#d62839"/></svg>',
    mines: '<svg class="gi" viewBox="0 0 48 48"><circle cx="22" cy="26" r="12" fill="#252830" stroke="#e2b552" stroke-width="2"/><circle cx="18" cy="22" r="3" fill="rgba(255,255,255,.25)"/><path d="M30 17l5-5m0 0l4-1m-4 1l1-4" stroke="#ff9f43" stroke-width="2.4" stroke-linecap="round"/><polygon points="36,28 42,34 36,42 30,34" fill="#5ce1e6" stroke="#fff" stroke-width="1.2"/></svg>',
    durak: '<svg class="gi" viewBox="0 0 48 48"><g transform="rotate(-14 18 26)"><rect x="8" y="10" width="19" height="27" rx="3" fill="#fff" stroke="#d5cfc2" stroke-width="1.5"/><path d="M17.5 19l4 5-4 5-4-5z" fill="#d62839"/></g><g transform="rotate(10 29 25)"><rect x="19" y="9" width="19" height="27" rx="3" fill="#23201a" stroke="#e2b552" stroke-width="2"/><path d="M28.5 17c-3 3.5-5 5.5-5 7.5a3 3 0 0 0 5 2 3 3 0 0 0 5-2c0-2-2-4-5-7.5z" fill="#f6dd9b"/></g></svg>',
    checkers: '<svg class="gi" viewBox="0 0 48 48"><circle cx="17" cy="28" r="10" fill="#d62839" stroke="#ff8d98" stroke-width="2"/><circle cx="17" cy="28" r="6" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/><circle cx="30" cy="19" r="10" fill="#f6dd9b" stroke="#b98a2e" stroke-width="2"/><path d="M25 21l1.5-5 3.5 2.5L33.5 16l1.5 5z" fill="#2a1d05"/></svg>',
    connect4: '<svg class="gi" viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="32" rx="6" fill="#2349b8" stroke="#5b8def" stroke-width="2"/><circle cx="15" cy="18" r="4" fill="#ff5d73"/><circle cx="24" cy="18" r="4" fill="#ffd36e"/><circle cx="33" cy="18" r="4" fill="#0d1530"/><circle cx="15" cy="29" r="4" fill="#ffd36e"/><circle cx="24" cy="29" r="4" fill="#ff5d73"/><circle cx="33" cy="29" r="4" fill="#ff5d73"/></svg>',
    coblast: '<svg class="gi" viewBox="0 0 48 48"><rect x="6" y="10" width="14" height="14" rx="3.5" fill="#9b6be0"/><rect x="22" y="10" width="14" height="14" rx="3.5" fill="#ff6fa8"/><rect x="14" y="26" width="14" height="14" rx="3.5" fill="#2fd08a"/><circle cx="36" cy="32" r="6" fill="#f6dd9b"/></svg>',
    comines: '<svg class="gi" viewBox="0 0 48 48"><polygon points="16,12 24,20 16,32 8,20" fill="#2fd08a"/><polygon points="32,14 40,22 32,34 24,22" fill="#5ce1e6"/><circle cx="24" cy="34" r="7" fill="#ff5d73" stroke="#fff" stroke-width="1.5"/></svg>',
    duel: '<svg class="gi" viewBox="0 0 48 48"><path d="M10 10l9 2 16 16-4 4-16-16z" fill="#f6dd9b"/><path d="M38 10l-9 2-16 16 4 4 16-16z" fill="#e2b552"/><path d="M12 36l5-5m19 5l-5-5" stroke="#ff8d98" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="22" r="4" fill="#2fd08a"/></svg>'
  };
  ART.chess='<svg class="gi" viewBox="0 0 48 48"><path d="M12 36l5-7 7-6-8 2-4-3 6-9 9-4 3-5 3 8q8 11 3 24z" fill="#efe1c0" stroke="#825c37" stroke-width="2"/><circle cx="23" cy="16" r="1.5" fill="#493727"/><path d="M10 37h28v5H10z" fill="#b08f63"/></svg>';
  ART.sector='<svg class="gi" viewBox="0 0 48 48"><circle cx="24" cy="26" r="19" fill="#9c793c"/><circle cx="24" cy="23" r="18" fill="#254f44" stroke="#dfc38a" stroke-width="2"/><circle cx="24" cy="12" r="4" fill="#ff827e"/><path d="M34 17v.1m0 11v.1m-10 6v.1m-10-6v.1m0-11v.1" stroke="#93e5bb" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="23" r="4" fill="#dfc38a"/></svg>';
  var getArt = function (k) { return ART[k] || ART.slots; };

  /* =============== НОВАЯ ИГРА: КУРИЦА С МАШИНКАМИ (CHICKEN ROAD) =============== */
  var CHK_LANES = 7;
  var CHK_P = { easy: 0.75, mid: 0.60, hard: 0.45, insane: 0.30 };
  var CHK_DIFF = [
    { k: 'easy', t: '🟢 Лёгкий', s: 'шанс 75%' },
    { k: 'mid', t: '🟡 Средний', s: 'шанс 60%' },
    { k: 'hard', t: '🔴 Сложный', s: 'шанс 45%' },
    { k: 'insane', t: '🔥 Безумный', s: 'шанс 30%' }
  ];
  function chkMult(diff, step) {
    var p = CHK_P[diff] || 0.75;
    return Math.floor(Math.pow(1 / p, step) * (1 - edge() / 100) * 100) / 100;
  }
  function chkFmtM(m) {
    return m >= 100 ? 'x' + Math.round(m) : m >= 10 ? 'x' + m.toFixed(1) : 'x' + m.toFixed(2);
  }

  typeof G !== 'undefined' && (G.chicken = {
    t: 'Курица', i: '🐔', d: 'машинки · до x4400',
    r: function () {
      var diff = 'easy', live = false, busy = false, curStep = 0, curBet = 0, curMult = 1, boomLane = 0;

      $('#gbody').innerHTML =
        '<div class="card chk-card">' +
          '<div class="chk-top">' +
            '<span class="chk-badge">Полоса: <b id="chk-st">0 / ' + CHK_LANES + '</b></span>' +
            '<span class="chk-badge">Множитель: <b id="chk-mx">x1.00</b></span>' +
          '</div>' +
          '<div class="chk-stage" id="chk-stg" title="Нажми, чтобы сделать шаг">' +
            '<canvas id="chk-cv"></canvas>' +
            '<div class="chk-hud">' +
              '<span class="chk-pill" id="chk-h1">Трафик: <b>Лёгкий</b></span>' +
              '<span class="chk-pill gold" id="chk-h2">След. шаг: <b id="chk-nx">x1.29</b></span>' +
            '</div>' +
          '</div>' +
          '<div class="chk-lanes" id="chk-lns"></div>' +
          '<div class="chk-diff" id="chk-df">' +
            CHK_DIFF.map(function (d) {
              return '<button data-d="' + d.k + '"' + (d.k === diff ? ' class="on"' : '') + '>' + d.t + '<small>' + d.s + '</small></button>';
            }).join('') +
          '</div>' +
          (typeof betBox === 'function' ? betBox() : '') +
          '<div class="chk-act">' +
            '<button class="go" id="chk-go">🐔 ПОШЛИ!</button>' +
            '<button class="chk-cash" id="chk-cash" disabled>💰 Забрать</button>' +
          '</div>' +
          '<div class="msg" id="m"></div>' +
          '<button class="up-sec" id="chk-ol">🌐 Онлайн-дуэль в Курицу</button>' +
        '</div>' +
        '<div class="card"><small>Переводи курицу через скоростное шоссе с машинками! Каждый шаг увеличивает множитель выигрыша. Забрать фишки можно после любой полосы, но если собьёт машинка — ставка сгорает.</small></div>';

      /* --- Canvas-сцена 60 FPS --- */
      var stg = document.getElementById('chk-stg');
      var cv = document.getElementById('chk-cv');
      var ctx = cv.getContext('2d');
      var W = 360, H = 268, dpr = Math.min(window.devicePixelRatio || 1, 2);
      var LANE_W = 74;

      function resizeCv() {
        if (!stg || !cv) return;
        W = stg.clientWidth || 340;
        H = stg.clientHeight || 268;
        cv.width = W * dpr;
        cv.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resizeCv();

      function rrect(x, y, w, h, r) {
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, w, h, r);
        } else {
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
          ctx.closePath();
        }
      }

      var camX = 0;
      var hen = { x: 0, fromX: 0, toX: 0, jumpT: 1, jumping: false, dead: false, win: false };
      var cars = [];
      var particles = [];
      var floatTexts = [];
      var skidMarks = [];
      var CAR_COLORS = [
        { body: '#e63946', roof: '#ff6b78', name: 'sport' },
        { body: '#f4b41a', roof: '#ffe07d', name: 'taxi' },
        { body: '#2563eb', roof: '#60a5fa', name: 'police' },
        { body: '#9333ea', roof: '#c084fc', name: 'cyber' },
        { body: '#ea580c', roof: '#fb923c', name: 'truck' }
      ];

      function spawnTraffic() {
        for (var lane = 1; lane <= CHK_LANES; lane++) {
          var has = cars.some(function (c) { return c.lane === lane && !c.killer; });
          if (!has && Math.random() < 0.08) {
            var dir = lane % 2 === 1 ? 1 : -1;
            var spd = (2.1 + Math.random() * 1.8) * (diff === 'insane' ? 1.45 : diff === 'hard' ? 1.25 : diff === 'mid' ? 1.1 : 1);
            var y0 = dir > 0 ? -70 : H + 70;
            cars.push({
              lane: lane,
              y: y0,
              vy: dir * spd,
              dir: dir,
              style: CAR_COLORS[(lane + Math.floor(Math.random() * 5)) % CAR_COLORS.length],
              killer: false
            });
          }
        }
      }

      function addFeathers(px, py, count, isGold) {
        for (var i = 0; i < count; i++) {
          var ang = Math.random() * Math.PI * 2;
          var sp = 1.5 + Math.random() * 4.5;
          particles.push({
            x: px,
            y: py,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp - 1.8,
            rot: Math.random() * 6,
            vrot: (Math.random() - 0.5) * 0.25,
            r: 4 + Math.random() * 4,
            life: 1,
            gold: !!isGold
          });
        }
      }

      function addFloatText(px, py, text, col) {
        floatTexts.push({ x: px, y: py, text: text, col: col || '#5dffb0', life: 1 });
      }

      function laneCenterX(laneIdx) {
        return 48 + laneIdx * LANE_W;
      }

      function drawCar(c, cx) {
        var cw = 34, ch = c.style.name === 'truck' ? 58 : 48;
        ctx.save();
        ctx.translate(cx, c.y);
        if (c.dir < 0) ctx.scale(1, -1);

        var grad = ctx.createLinearGradient(0, ch / 2, 0, ch / 2 + 52);
        grad.addColorStop(0, 'rgba(255, 244, 180, 0.38)');
        grad.addColorStop(1, 'rgba(255, 244, 180, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-13, ch / 2 - 2);
        ctx.lineTo(-24, ch / 2 + 52);
        ctx.lineTo(24, ch / 2 + 52);
        ctx.lineTo(13, ch / 2 - 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        rrect(-cw / 2 + 3, -ch / 2 + 4, cw, ch, 9);
        ctx.fill();

        ctx.fillStyle = '#111';
        ctx.fillRect(-cw / 2 - 2, -ch / 2 + 7, 4, 10);
        ctx.fillRect(cw / 2 - 2, -ch / 2 + 7, 4, 10);
        ctx.fillRect(-cw / 2 - 2, ch / 2 - 17, 4, 10);
        ctx.fillRect(cw / 2 - 2, ch / 2 - 17, 4, 10);

        ctx.fillStyle = c.style.body;
        rrect(-cw / 2, -ch / 2, cw, ch, 9);
        ctx.fill();

        if (c.style.name === 'sport') {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fillRect(-3, -ch / 2 + 2, 6, ch - 4);
        }

        ctx.fillStyle = '#1a202c';
        rrect(-cw / 2 + 4, -ch / 2 + 9, cw - 8, ch - 18, 6);
        ctx.fill();

        ctx.fillStyle = c.style.roof;
        rrect(-cw / 2 + 6, -ch / 2 + 14, cw - 12, ch - 28, 4);
        ctx.fill();

        if (c.style.name === 'police') {
          var blink = Math.floor(Date.now() / 110) % 2 === 0;
          ctx.fillStyle = blink ? '#ef4444' : '#3b82f6';
          ctx.fillRect(-8, -3, 8, 5);
          ctx.fillStyle = blink ? '#3b82f6' : '#ef4444';
          ctx.fillRect(0, -3, 8, 5);
        } else if (c.style.name === 'taxi') {
          ctx.fillStyle = '#111';
          ctx.fillRect(-7, -3, 14, 5);
          ctx.fillStyle = '#fff';
          ctx.fillRect(-5, -2, 3, 3);
          ctx.fillRect(2, -2, 3, 3);
        }

        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-cw / 2 + 4, ch / 2 - 3, 7, 3);
        ctx.fillRect(cw / 2 - 11, ch / 2 - 3, 7, 3);

        ctx.fillStyle = '#ff2a4b';
        ctx.fillRect(-cw / 2 + 4, -ch / 2, 7, 3);
        ctx.fillRect(cw / 2 - 11, -ch / 2, 7, 3);

        ctx.restore();
      }

      function drawHen(hx, hy) {
        var now = Date.now();
        var bob = hen.jumping ? 0 : Math.sin(now / 160) * 2.2;
        var jumpArc = hen.jumping ? Math.sin(hen.jumpT * Math.PI) * 28 : 0;
        var y = hy - jumpArc + bob;

        ctx.save();
        ctx.translate(hx, y);

        var shScale = hen.jumping ? 1 - Math.sin(hen.jumpT * Math.PI) * 0.35 : 1;
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 18 + jumpArc, 14 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (hen.dead) {
          ctx.rotate(Math.sin(now / 70) * 0.25 + 0.5);
        } else if (hen.jumping) {
          ctx.rotate(-0.12 * Math.sin(hen.jumpT * Math.PI));
        }

        var legSwing = hen.jumping ? Math.sin(now / 45) * 5 : 0;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, 11);
        ctx.lineTo(-5 + legSwing, 17);
        ctx.moveTo(4, 11);
        ctx.lineTo(5 - legSwing, 17);
        ctx.stroke();

        var bodyGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 16);
        bodyGrad.addColorStop(0, '#ffffff');
        bodyGrad.addColorStop(0.7, '#f8ecd1');
        bodyGrad.addColorStop(1, '#dfc282');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, 1, 13.5, 14.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(185, 138, 46, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        var wingAng = hen.jumping ? Math.sin(now / 40) * 0.65 - 0.3 : Math.sin(now / 240) * 0.08;
        ctx.save();
        ctx.translate(-3, 1);
        ctx.rotate(wingAng);
        ctx.fillStyle = '#edd59f';
        ctx.beginPath();
        ctx.ellipse(-4, 2, 6.5, 4.2, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.arc(-4, -14, 3.6, 0, Math.PI * 2);
        ctx.arc(0, -16, 4.2, 0, Math.PI * 2);
        ctx.arc(4, -14, 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(11, -5);
        ctx.lineTo(19, -2);
        ctx.lineTo(11, 1.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.ellipse(11, 3.5, 2.5, 3.5, 0.2, 0, Math.PI * 2);
        ctx.fill();

        if (hen.dead) {
          ctx.strokeStyle = '#18181c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(4, -7); ctx.lineTo(8, -3);
          ctx.moveTo(8, -7); ctx.lineTo(4, -3);
          ctx.stroke();
        } else {
          var blink = (now % 3400) < 120;
          ctx.fillStyle = '#18181c';
          ctx.beginPath();
          ctx.ellipse(6.5, -5, 2.2, blink ? 0.4 : 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          if (!blink) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(7.2, -5.7, 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (hen.win) {
          ctx.fillStyle = '#ffd36e';
          ctx.beginPath();
          ctx.moveTo(-6, -18);
          ctx.lineTo(-4, -25);
          ctx.lineTo(0, -21);
          ctx.lineTo(4, -25);
          ctx.lineTo(6, -18);
          ctx.closePath();
          ctx.fill();
        } else if (hen.dead) {
          for (var s = 0; s < 3; s++) {
            var sa = now / 220 + s * (Math.PI * 2 / 3);
            ctx.fillStyle = '#ffd36e';
            ctx.beginPath();
            ctx.arc(Math.cos(sa) * 14, -18 + Math.sin(sa) * 4, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      function renderScene() {
        if (!document.getElementById('chk-cv')) return;
        requestAnimationFrame(renderScene);

        if (hen.jumping) {
          hen.jumpT = Math.min(1, hen.jumpT + 0.065);
          var ease = 1 - Math.pow(1 - hen.jumpT, 3);
          hen.x = hen.fromX + (hen.toX - hen.fromX) * ease;
          if (hen.jumpT >= 1) {
            hen.jumping = false;
            hen.x = hen.toX;
          }
        }

        var targetCam = Math.max(0, Math.min(laneCenterX(CHK_LANES + 1) - W + 48, laneCenterX(hen.x) - W * 0.3));
        camX += (targetCam - camX) * 0.12;

        ctx.clearRect(0, 0, W, H);
        ctx.save();
        ctx.translate(-camX, 0);

        var hy = H * 0.56;

        // 1. Старт
        var x0 = laneCenterX(0);
        var grassGrad = ctx.createLinearGradient(0, 0, x0 + 34, 0);
        grassGrad.addColorStop(0, '#133a27');
        grassGrad.addColorStop(1, '#1b4d34');
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, 0, x0 + 34, H);
        for (var by = 0; by < H; by += 24) {
          ctx.fillStyle = (by / 24) % 2 === 0 ? '#e2b552' : '#262830';
          ctx.fillRect(x0 + 28, by, 7, 24);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(x0, hy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7be6b4';
        ctx.font = '800 10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('СТАРТ', x0, hy + 34);

        // 2. Полосы шоссе
        for (var ln = 1; ln <= CHK_LANES; ln++) {
          var lx = laneCenterX(ln) - LANE_W / 2;
          var cx = laneCenterX(ln);
          var isDone = curStep >= ln && !hen.dead;
          var isNext = live && curStep + 1 === ln && !hen.dead;
          var isBoom = boomLane === ln;

          ctx.fillStyle = ln % 2 === 1 ? '#1c2029' : '#181c24';
          ctx.fillRect(lx, 0, LANE_W, H);

          if (isNext) {
            ctx.fillStyle = 'rgba(226, 181, 82, 0.07)';
            ctx.fillRect(lx, 0, LANE_W, H);
          } else if (isDone) {
            ctx.fillStyle = 'rgba(47, 208, 138, 0.06)';
            ctx.fillRect(lx, 0, LANE_W, H);
          } else if (isBoom) {
            ctx.fillStyle = 'rgba(255, 70, 90, 0.12)';
            ctx.fillRect(lx, 0, LANE_W, H);
          }

          if (ln < CHK_LANES) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = 2;
            ctx.setLineDash([14, 14]);
            ctx.beginPath();
            ctx.moveTo(lx + LANE_W, 0);
            ctx.lineTo(lx + LANE_W, H);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          var mVal = chkFmtM(chkMult(diff, ln));
          ctx.save();
          ctx.translate(cx, hy);
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fillStyle = isDone ? 'rgba(47, 208, 138, 0.22)' : isBoom ? 'rgba(255, 80, 100, 0.28)' : isNext ? 'rgba(226, 181, 82, 0.2)' : 'rgba(255, 255, 255, 0.05)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isDone ? '#2fd08a' : isBoom ? '#ff5d73' : isNext ? '#e2b552' : 'rgba(255, 255, 255, 0.13)';
          ctx.stroke();

          ctx.fillStyle = isDone ? '#5dffb0' : isBoom ? '#ff8d98' : isNext ? '#f6dd9b' : '#9e9a91';
          ctx.font = '800 11px system-ui';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isDone ? '✓ ' + mVal : mVal, 0, 0);
          ctx.restore();

          if (isDone) {
            var barY = (ln % 2 === 1) ? hy - 38 : hy + 38;
            ctx.fillStyle = '#e2b552';
            rrect(cx - 22, barY - 4, 44, 8, 4);
            ctx.fill();
            ctx.fillStyle = '#18181c';
            ctx.fillRect(cx - 12, barY - 4, 6, 8);
            ctx.fillRect(cx + 6, barY - 4, 6, 8);
          }
        }

        // 3. Финиш
        var xf = laneCenterX(CHK_LANES + 1);
        var finLeft = laneCenterX(CHK_LANES) + LANE_W / 2;
        var finGrad = ctx.createLinearGradient(finLeft, 0, finLeft + 90, 0);
        finGrad.addColorStop(0, '#33260d');
        finGrad.addColorStop(1, '#1f1708');
        ctx.fillStyle = finGrad;
        ctx.fillRect(finLeft, 0, 120, H);
        for (var fy = 0; fy < H; fy += 16) {
          ctx.fillStyle = (fy / 16) % 2 === 0 ? '#f6dd9b' : '#18181c';
          ctx.fillRect(finLeft, fy, 8, 16);
        }
        ctx.fillStyle = 'rgba(226, 181, 82, 0.22)';
        ctx.beginPath();
        ctx.arc(xf, hy, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '24px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('🏆', xf, hy + 8);
        ctx.fillStyle = '#f6dd9b';
        ctx.font = '800 10px system-ui';
        ctx.fillText('ФИНИШ', xf, hy + 38);

        // 4. Следы шин
        for (var si = 0; si < skidMarks.length; si++) {
          var sk = skidMarks[si];
          ctx.strokeStyle = 'rgba(10, 10, 12, ' + (sk.alpha * 0.65) + ')';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(sk.x - 10, sk.y1);
          ctx.lineTo(sk.x - 10, sk.y2);
          ctx.moveTo(sk.x + 10, sk.y1);
          ctx.lineTo(sk.x + 10, sk.y2);
          ctx.stroke();
        }

        // 5. Машинки
        spawnTraffic();
        for (var ci = cars.length - 1; ci >= 0; ci--) {
          var c = cars[ci];
          var lcx = laneCenterX(c.lane);
          var laneSafe = curStep >= c.lane && !hen.dead && !c.killer;
          var henOnLane = Math.abs(hen.x - c.lane) < 0.45 && !c.killer;

          if (laneSafe || henOnLane) {
            var stopY = c.dir > 0 ? hy - 68 : hy + 68;
            if ((c.dir > 0 && c.y < stopY && c.y > stopY - 45) || (c.dir < 0 && c.y > stopY && c.y < stopY + 45)) {
              c.y += (stopY - c.y) * 0.2;
            } else {
              c.y += c.vy;
            }
          } else {
            c.y += c.vy;
          }

          drawCar(c, lcx);

          if (c.y < -120 || c.y > H + 120) {
            cars.splice(ci, 1);
          }
        }

        // 6. Курица
        drawHen(laneCenterX(hen.x), hy);

        // 7. Перья
        for (var pi = particles.length - 1; pi >= 0; pi--) {
          var p = particles[pi];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.14;
          p.rot += p.vrot;
          p.life -= 0.024;
          if (p.life <= 0) {
            particles.splice(pi, 1);
            continue;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.gold ? '#ffd36e' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 8. Всплывающий текст
        for (var fi = floatTexts.length - 1; fi >= 0; fi--) {
          var ft = floatTexts[fi];
          ft.y -= 0.9;
          ft.life -= 0.022;
          if (ft.life <= 0) {
            floatTexts.splice(fi, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, ft.life);
          ctx.font = '900 15px system-ui';
          ctx.textAlign = 'center';
          ctx.fillStyle = ft.col;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }

        ctx.restore();
      }

      function updateUI() {
        var lns = document.getElementById('chk-lns');
        if (!lns) return;
        var html = '';
        for (var i = 1; i <= CHK_LANES; i++) {
          var m = chkMult(diff, i);
          var cls = 'chk-ln' + (boomLane === i ? ' boom' : curStep >= i ? ' done' : (live && curStep + 1 === i) ? ' next' : '');
          html += '<div class="' + cls + '" data-ln="' + i + '"><small>' + i + ' пол.</small><b>' + chkFmtM(m) + '</b></div>';
        }
        lns.innerHTML = html;
        $$('#chk-lns .chk-ln').forEach(function (el) {
          el.onclick = function () {
            if (live && !busy && +el.dataset.ln === curStep + 1) doStep();
          };
        });

        var stEl = document.getElementById('chk-st');
        var mxEl = document.getElementById('chk-mx');
        var h1El = document.getElementById('chk-h1');
        var nxEl = document.getElementById('chk-nx');
        var goBtn = document.getElementById('chk-go');
        var cashBtn = document.getElementById('chk-cash');

        if (stEl) stEl.textContent = curStep + ' / ' + CHK_LANES;
        if (mxEl) mxEl.textContent = 'x' + curMult.toFixed(2);
        var dObj = CHK_DIFF.filter(function (x) { return x.k === diff; })[0] || CHK_DIFF[0];
        if (h1El) h1El.innerHTML = 'Трафик: <b>' + dObj.t.replace(/^[^\s]+\s/, '') + '</b>';
        var nextM = chkMult(diff, Math.min(CHK_LANES, curStep + 1));
        if (nxEl) nxEl.textContent = chkFmtM(nextM);

        $$('#chk-df button').forEach(function (b) {
          b.classList.toggle('on', b.dataset.d === diff);
          b.disabled = live;
        });

        if (goBtn) {
          goBtn.textContent = live ? '🐔 ШАГ ВПЕРЁД · ' + chkFmtM(nextM) : '🐔 ПОШЛИ!';
          goBtn.disabled = busy;
        }
        if (cashBtn) {
          var winNow = Math.floor(curBet * curMult);
          cashBtn.disabled = !live || curStep < 1 || busy;
          cashBtn.textContent = live && curStep >= 1 ? '💰 Забрать ' + fm(winNow) : '💰 Забрать';
        }
      }

      function setLock(v) {
        if (window.RS && typeof window.RS.set === 'function') window.RS.set('solo', v);
      }

      function doStart() {
        if (busy) return;
        var bt;
        try { bt = bet(); } catch (e) { return fail('#m', e); }
        busy = true;
        $('#m').textContent = '';
        $('#m').className = 'msg';
        boomLane = 0;
        skidMarks = [];
        hen.dead = false;
        hen.win = false;
        hen.x = 0;
        hen.fromX = 0;
        hen.toX = 0;
        updateUI();

        api('chicken_start', { bet: bt, diff: diff }).then(function (r) {
          busy = false;
          live = true;
          curBet = r.chicken.bet;
          curStep = 0;
          curMult = 1;
          setLock(true);
          try { snd('click'); } catch (e) {}
          updateUI();
        }).catch(function (e) {
          busy = false;
          fail('#m', e);
          updateUI();
        });
      }

      function doStep() {
        if (busy || !live) return;
        busy = true;
        var targetLane = curStep + 1;
        hen.fromX = hen.x;
        hen.toX = targetLane;
        hen.jumpT = 0;
        hen.jumping = true;
        addFeathers(laneCenterX(hen.fromX), H * 0.56, 6, false);
        try { snd('click'); } catch (e) {}
        updateUI();

        api('chicken_step').then(function (r) {
          var cx = laneCenterX(targetLane), hy = H * 0.56;
          if (r.boom) {
            var dir = targetLane % 2 === 1 ? 1 : -1;
            var carStyle = CAR_COLORS[(r.car || 0) % CAR_COLORS.length];
            cars.push({
              lane: targetLane,
              y: dir > 0 ? -40 : H + 40,
              vy: dir * 13.5,
              dir: dir,
              style: carStyle,
              killer: true
            });
            skidMarks.push({ x: cx, y1: hy - 55, y2: hy + 55, alpha: 1 });
            setTimeout(function () {
              boomLane = targetLane;
              hen.dead = true;
              live = false;
              busy = false;
              setLock(false);
              addFeathers(cx, hy, 26, false);
              addFloatText(cx, hy - 22, '💥 СБИЛА!', '#ff5d73');
              if (stg) { stg.classList.remove('shake'); void stg.offsetWidth; stg.classList.add('shake'); }
              res('#m', 0, curBet);
              updateUI();
            }, 260);
          } else {
            setTimeout(function () {
              curStep = r.step;
              curMult = r.mult;
              addFeathers(cx, hy, 12, true);
              addFloatText(cx, hy - 22, chkFmtM(r.mult), '#5dffb0');
              if (r.finish || r.cashed) {
                hen.fromX = hen.x;
                hen.toX = CHK_LANES + 1;
                hen.jumpT = 0;
                hen.jumping = true;
                hen.win = true;
                live = false;
                busy = false;
                setLock(false);
                addFeathers(laneCenterX(CHK_LANES + 1), hy, 28, true);
                res('#m', r.win, curBet);
                try { boom(); } catch (e) {}
              } else {
                busy = false;
                try { snd('win'); } catch (e) {}
              }
              updateUI();
            }, 280);
          }
        }).catch(function (e) {
          busy = false;
          hen.x = curStep;
          hen.jumping = false;
          fail('#m', e);
          updateUI();
        });
      }

      function doCash() {
        if (busy || !live || curStep < 1) return;
        busy = true;
        updateUI();
        api('chicken_cash').then(function (r) {
          busy = false;
          live = false;
          hen.win = true;
          setLock(false);
          addFeathers(laneCenterX(hen.x), H * 0.56, 22, true);
          addFloatText(laneCenterX(hen.x), H * 0.56 - 24, '+' + fm(r.win), '#f6dd9b');
          res('#m', r.win, curBet);
          updateUI();
        }).catch(function (e) {
          busy = false;
          fail('#m', e);
          updateUI();
        });
      }

      $$('#chk-df button').forEach(function (b) {
        b.onclick = function () {
          if (live || busy) return;
          diff = b.dataset.d;
          boomLane = 0;
          updateUI();
        };
      });
      $('#chk-go').onclick = function () {
        if (live) doStep(); else doStart();
      };
      $('#chk-cash').onclick = doCash;
      $('#chk-stg').onclick = function () {
        if (live && !busy) doStep();
      };
      $('#chk-ol').onclick = function () {
        if (live) return toast('Сначала заверши текущий забег');
        duelFlow('chicken', 'Курица');
      };

      window.addEventListener('resize', resizeCv);
      updateUI();
      renderScene();

      api('resume').then(function (r) {
        if (r && r.chicken && $('#chk-cv')) {
          live = true;
          diff = r.chicken.diff || 'easy';
          curBet = r.chicken.bet;
          curStep = r.chicken.step || 0;
          curMult = r.chicken.mult || 1;
          hen.x = curStep;
          hen.fromX = curStep;
          hen.toX = curStep;
          setLock(true);
          updateUI();
        }
      }).catch(function () {});
    }
  });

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

  /* =============== УЛУЧШЕННЫЙ ПОКАЗ ИТОГА ДУЭЛЕЙ (включая Курицу и Апгрейдер) =============== */
  var RPS_IC = { r: '✊', p: '✋', s: '✌️' };
  function fmtDuelVal(type, v) {
    if (!v) return '—';
    if (type === 'chicken') return v.steps ? '🐔 ' + v.steps + ' пол. · x' + v.mult : '💥 сбита';
    if (type === 'upgrader') return '<span class="dial43" style="--arc:'+((100-(cfg.edge||0))/v.mult)+'%"><b>×'+v.mult+'</b></span><small>'+(v.hit?'Попадание':'Мимо')+'</small>';
    if (type === 'slots') return (v.reels || []).map(function (s) { return window.__slotSticker ? '<span class="duel-sl">' + window.__slotSticker(s) + '</span>' : s; }).join(' ') + (v.v ? ' · x' + v.v : ' · x0');
    if (type === 'roulette') return '<b class="rn ' + v.color + '">' + v.n + '</b>';
    if (type === 'plinko') return 'x' + v.mult;
    if (type === 'crash') return 'x' + v.cp;
    if (type === 'wheel') return fm(v.prize) + ' 🪙';
    if (type === 'mines') return v.safe + ' кл.';
    if (type === 'hilo') return v.steps + ' верн.';
    if (type === 'blackjack') return v.bj ? 'Блэкджек!' : v.bust ? v.total + ' · перебор' : String(v.total);
    if (type === 'dice') return Array.isArray(v) ? v.join(' + ') + ' = ' + v.reduce(function (a, b) { return a + b; }, 0) : String(v);
    if (type === 'card') return Array.isArray(v) ? String(v[0]) : String(v);
    if (type === 'rps') return (window.__rpsSvg && window.__rpsSvg[v]) ? '<span class="duel-rps">' + window.__rpsSvg[v] + '</span>' : (RPS_IC[v] || '—');
    if (type === 'flip') return v.v ? 'орёл' : 'решка';
    return typeof v === 'object' ? (v.mult ? 'x' + v.mult : String(v.v || '—')) : String(v);
  }
  window.showDuel = function (w) {
    if (!w) return;
    var role = w.role, op = role === 'a' ? 'b' : 'a', u = w.res || {}, t = w.type;
    var won = w.w === role, draw = !w.w, myV = u[role], opV = u[op];
    var ttl = draw ? 'Ничья' : won ? 'Победа!' : 'Поражение';
    var cls = draw ? 'dr' : won ? 'win' : 'lose';
    var sum = draw ? 'Ставка возвращена' : won ? 'Выигрыш +' + fm((w.paid || 0) - w.bet) + ' 🪙' : '−' + fm(w.bet) + ' 🪙';
    var extra = t === 'flip' ? '<div class="dcn">' + (u.coin === 'heads' ? 'Выпал орёл' : 'Выпала решка') + '</div>' : '';
    bgBox(
      '<div class="dres ' + cls + '">' +
        '<small>⚔️ ' + esc2(w.name || 'Дуэль') + (w.bot ? ' · бот' : '') + '</small>' +
        '<h2>' + ttl + '</h2>' +
        '<div class="dsum">' + (draw?'Баланс ±0':won?'Баланс +'+fm(w.paid-w.bet):'Баланс −'+fm(w.bet)) + '</div><p>Ставка '+fm(w.bet)+' · начислено '+fm(draw?w.bet:won?w.paid:0)+'</p>' + extra +
        '<div class="dvs '+(t==='rps'?'hands43':t==='upgrader'?'rings43':'')+'">' +
          '<div><small>Ты</small><b>' + fmtDuelVal(t, myV) + '</b></div>' +
          '<span>VS</span>' +
          '<div><small>' + (w.bot ? 'Бот' : 'Соперник') + '</small><b>' + fmtDuelVal(t, opV) + '</b></div>' +
        '</div>' +
        '<button class="go" id="dok">Отлично</button>' +
      '</div>',
      function (box) {
        box.querySelector('#dok').onclick = function () { box.remove(); };
        try { won ? (boom(), snd('win')) : draw || snd('lose'); } catch (e) {}
      }
    );
  };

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
  window.__duelFlow=duelFlow;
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
    { k: 'chicken', e: '🐔', t: 'Курица', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'upgrader', e: '⬆️', t: 'Апгрейдер', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'slots', e: '🎰', t: 'Слоты', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'roulette', e: '🎡', t: 'Рулетка', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'wheel', e: '🎁', t: 'Колесо', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'blackjack', e: '🃏', t: 'Блэкджек', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'hilo', e: '🔺', t: 'Хай-Лоу', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'dice', e: '🎲', t: 'Кости', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'flip', e: '🪙', t: 'Монетка', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'rps', e: '✊', t: 'Камень-ножницы-бумага', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'plinko', e: '🔮', t: 'Плинко', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'crash', e: '🚀', t: 'Краш вдвоём', f: 'co', tag: 'ЭКИПАЖ' },
    { k: 'mines', e: '💣', t: 'Мины', f: 'duel', tag: 'ДУЭЛЬ' },
    { k: 'card', e: '🎴', t: 'Старшая карта', f: 'duel', tag: 'ДУЭЛЬ', cfgKey: 'duel' },
    { k: 'durak', e: '🃏', t: 'Дурак', f: 'dk', tag: 'ПАРТИЯ' },
    { k: 'checkers', e: '♟️', t: 'Шашки', f: 'mm', tag: 'ПАРТИЯ' },
    { k: 'connect4', e: '🔴', t: 'Четыре в ряд', f: 'mm', tag: 'ПАРТИЯ' },
    { k: 'coblast', e: '🧩', t: 'Блок Бласт вдвоём', f: 'co', tag: 'ВДВОЁМ' },
    { k: 'comines', e: '💥', t: 'Мины вдвоём', f: 'co', tag: 'ВДВОЁМ' }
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
      '<p class="oh-note">Выбери игру и ставку: сервер найдёт живого игрока с такой же ставкой. Если за несколько секунд никого нет, подключится бот (он помечен). Победитель забирает весь банк, ничья возвращает ставки.</p>' +
      '<div class="oh-grid" id="olg">' + ARENA.map(function (a) {
        var on = gameOn(a.cfgKey || a.k);
        var art = ART[a.k === 'card' ? 'duel' : a.k] || ('<span>' + a.e + '</span>');
        return '<button class="oh-g' + (on ? '' : ' off') + '" data-k="' + a.k + '"><span class="t">' + a.tag + '</span><span class="e">' + art + '</span><b>' + esc2(a.t) + '</b><small>' + DESC[a.f] + '</small></button>';
      }).join('') + '</div>' +
      '<div class="card"><h3>Лента выигрышей</h3><div class="oh-feed" id="olfeed"></div></div>';
    $$('#olg .oh-g').forEach(function (b) {
      b.onclick = function () {
        var a = ARENA.filter(function (x) { return x.k === b.dataset.k; })[0];
        if (!gameOn(a.cfgKey || a.k)) return tg.showAlert('Игра временно отключена');
        if(a.k==='crash')openGame('cocrash');else if (a.f === 'duel') duelFlow(a.k, a.t); else if (a.f === 'dk') durakFlow(); else if (a.f === 'mm') boardFlow(a.k); else openGame(a.k);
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

  /* =============== ГЛАВНАЯ: БАННЕР, ПЛИТКИ «КУРИЦА» И «АПГРЕЙДЕР», ЗАМЕНА ИКОНОК НА 3D SVG =============== */
  var ON_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>';
  var EXTRA_GAMES = [
    { k: 'chicken', t: 'Курица', d: 'машинки · до x4400', hue: 38, q: 'курица машинки дорога chicken road' },
    { k: 'upgrader', t: 'Апгрейдер', d: 'x1.5 — x100', hue: 145, q: 'апгрейдер upgrader круг' }
  ];

  var raf = 0;
  function inject() {
    raf = 0;
    var v = document.getElementById('v-games');
    if (!v || typeof cfg === 'undefined' || !cfg) return;

    if (!document.getElementById('olb')) {
      var bn = document.getElementById('bonus'), b = document.createElement('button');
      b.id = 'olb';
      b.innerHTML = '<span class="olb-i">' + ON_SVG + '</span><span><b>Онлайн-арена</b><small id="olbs"></small></span><span class="olb-c">›</span>';
      b.onclick = function () { nav('online'); };
      bn && bn.parentNode ? bn.parentNode.insertBefore(b, bn.nextSibling) : v.insertBefore(b, v.firstChild);
      paintCount();
    }

    var qEl = document.getElementById('gs'), qs = qEl ? qEl.value.trim().toLowerCase() : '';
    var activeCatBtn = document.querySelector('#cats .ct.on');
    var activeCat = activeCatBtn ? activeCatBtn.dataset.c : 'all';
    var sgs = v.querySelectorAll('#gsec .sg');
    var targetSg = sgs.length >= 4 ? sgs[3] : sgs[0];

    if (targetSg && (activeCat === 'all' || activeCat === 'fast' || qs)) {
      EXTRA_GAMES.slice().reverse().forEach(function (g) {
        if (!v.querySelector('#gsec .sg [data-g="' + g.k + '"]') && (!qs || g.q.indexOf(qs) > -1)) {
          var t = document.createElement('button');
          var isOn = gameOn(g.k);
          t.className = 'gc' + (isOn ? '' : ' off');
          t.dataset.g = g.k;
          t.dataset.d35 = '1';
          t.dataset.d36 = '1';
          t.dataset.d41 = '1';
          t.style.setProperty('--hue', g.hue);
          t.innerHTML = '<span class="pic">' + getArt(g.k) + '</span><b>' + g.t + '</b><small>' + g.d + '</small><span class="gtag">ОНЛАЙН</span>';
          t.onclick = function () {
            if (!gameOn(g.k)) return tg.showAlert('Игра временно отключена');
            rememberGame(g.k);
            openGame(g.k);
          };
          targetSg.insertBefore(t, targetSg.firstChild);
        }
      });
    }

    v.querySelectorAll('#gg .gc, #gg .rcb').forEach(function (card) {
      var gk = card.dataset.g;
      if (!gk) return;
      card.dataset.d35 = '1';
      card.dataset.d36 = '1';
      if (card.dataset.d41 !== '1') {
        card.dataset.d41 = '1';
        var pic = card.querySelector('.pic');
        if (pic && ART[gk]) pic.innerHTML = getArt(gk);
        if (card.classList.contains('gc') && !card.querySelector('.gtag')) {
          var gt = document.createElement('span');
          gt.className = 'gtag';
          gt.textContent = gk === 'chess' ? 'ВДВОЁМ' : 'ОНЛАЙН';
          card.appendChild(gt);
        }
      }
    });

    var meSec = document.getElementById('v-me');
    if (meSec && !meSec.hidden) {
      meSec.querySelectorAll('.hr').forEach(function (row) {
        var bEl = row.querySelector('.hn b');
        var hiEl = row.querySelector('.hi');
        if (!bEl) return;
        var txt = bEl.textContent;
        if (txt.indexOf('chicken') > -1) {
          bEl.textContent = txt.replace('chicken', 'Курица');
          if (hiEl && hiEl.textContent === '🎮') hiEl.textContent = '🐔';
        } else if (txt.indexOf('upgrader') > -1) {
          bEl.textContent = txt.replace('upgrader', 'Апгрейдер');
          if (hiEl && hiEl.textContent === '🎮') hiEl.textContent = '⬆️';
        }
      });
    }
  }

  new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(inject); }).observe(document.body, { childList: true, subtree: true });
  setTimeout(inject, 100);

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
