/* v41: Полное обновление графики, анимаций и звука:
   - Приятный полифонический WebAudio-движок (window.snd)
   - Краш: 60 FPS космос, прорисованная ракета с реактивным пламенем, парашют и взрыв
   - Слоты: кастомные 3D SVG-стикеры вместо эмодзи + плавная доводка барабанов
   - Рулетка: векторное колесо со всеми цифрами 0–36 и точным попаданием шарика в ячейку
   - Апгрейдер: хронометр на 60 делений с живым бегущим процентом
   - Мины: плавные 3D-сейфы с прорисованными SVG-изумрудами и бомбами
   - КНБ: прорисованные SVG-иллюстрации Камня, Ножниц и Бумаги + боевая арена
   - Блэкджек: крупные карты с коронами, поочередная раздача и 3D-переворот карты дилера
   - Кости: большие 3D-кубики с рубиновыми точками, отскоками и подсветкой зоны выигрыша */
;(function () {
  'use strict';

  var Z = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var fm = function (n) { return Number(n || 0).toLocaleString('ru'); };
  var edge = function () { return (typeof cfg !== 'undefined' && cfg && cfg.edge != null) ? cfg.edge : 3; };

  /* =============== 1. ПРИЯТНЫЙ МЯГКИЙ ЗВУКОВОЙ ДВИЖОК (WebAudio ADSR + Lowpass) =============== */
  var AC = null;
  function isSndOn() {
    try { return localStorage.getItem('snd') !== '0'; } catch (e) { return true; }
  }
  function note(freq, dur, type, vol, delay, slideTo, cutoff) {
    if (!isSndOn() || document.hidden) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var t0 = AC.currentTime + (delay || 0);
      var osc = AC.createOscillator();
      var flt = AC.createBiquadFilter();
      var gain = AC.createGain();

      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);

      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(cutoff || 2200, t0);

      var peak = vol || 0.06;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.012, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(flt);
      flt.connect(gain);
      gain.connect(AC.destination);

      osc.start(t0);
      osc.stop(t0 + dur + 0.015);
    } catch (e) {}
  }

  window.snd = function (k, stepIdx) {
    if (!isSndOn() || document.hidden) return;
    if (k === 'click') {
      // Мягкий бархатный маримба-клик
      note(540, 0.045, 'sine', 0.045, 0, 310, 1600);
      note(1080, 0.025, 'triangle', 0.015, 0, 620, 1800);
    } else if(k==='peg48'){ const hz=640+Math.min(11,stepIdx||0)*22; note(hz,.055,'sine',.033,0,hz*.72,1900);
    } else if (k === 'tick' || k === 'reel') {
      // Мягкий деревянный щелчок барабана / рулетки
      note(680, 0.032, 'triangle', 0.038, 0, 340, 1400);
    } else if (k === 'card' || k === 'flip') {
      // Приятный шелест раздачи карты
      note(440, 0.06, 'sine', 0.042, 0, 660, 1800);
      note(880, 0.04, 'triangle', 0.015, 0.01, 1100, 2000);
    } else if (k === 'gem' || k === 'step') {
      // Хрустальный перезвон с повышением ноты на каждом шаге
      var s = Math.min(12, Number(stepIdx) || 0);
      var base = 523.25 * Math.pow(1.059463, s);
      note(base, 0.19, 'sine', 0.065, 0, base * 1.01, 2800);
      note(base * 1.5, 0.22, 'triangle', 0.03, 0.035, base * 1.5, 3200);
    } else if (k === 'win') {
      // Тёплое мажорное арпеджио с колокольчиками
      var chord = [523.25, 659.25, 783.99, 987.77, 1046.50];
      chord.forEach(function (f, i) {
        note(f, 0.28, 'sine', 0.065, i * 0.075, f, 2600);
        note(f * 2, 0.2, 'triangle', 0.02, i * 0.075 + 0.01, f * 2, 3000);
      });
    } else if (k === 'boom') {
      // Мягкий кинематографичный низкий бум
      note(135, 0.34, 'sine', 0.09, 0, 36, 420);
      note(95, 0.28, 'triangle', 0.05, 0.02, 32, 350);
    } else if (k === 'lose') {
      // Мягкое ненавязчивое бархатное созвучие (без писка и жужжания)
      note(329.63, 0.22, 'sine', 0.048, 0, 293.66, 900);
      note(246.94, 0.32, 'sine', 0.048, 0.14, 196.00, 800);
    }
  };

  /* =============== 2. СЛОТЫ: КАСТОМНЫЕ ПРОРИСОВАННЫЕ 3D SVG-СТИКЕРЫ =============== */
  var SLOT_STICKERS = {
    '🍒': '<svg viewBox="0 0 64 64"><defs><radialGradient id="sc1" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#ff8da1"/><stop offset="45%" stop-color="#e6193c"/><stop offset="100%" stop-color="#7a0619"/></radialGradient><linearGradient id="sl1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#67f5b4"/><stop offset="100%" stop-color="#15803d"/></linearGradient></defs><path d="M22 38C22 22 32 14 40 10M44 40C44 25 37 16 40 10" fill="none" stroke="#84cc16" stroke-width="3.2" stroke-linecap="round"/><path d="M38 10c6-3 15 0 16 7-6 3-13 0-16-7z" fill="url(#sl1)"/><circle cx="21" cy="43" r="13" fill="url(#sc1)" stroke="#ffccd5" stroke-width=".8"/><ellipse cx="16.5" cy="38" rx="3.8" ry="2.2" transform="rotate(-30 16.5 38)" fill="rgba(255,255,255,.65)"/><circle cx="43" cy="44" r="13" fill="url(#sc1)" stroke="#ffccd5" stroke-width=".8"/><ellipse cx="38.5" cy="39" rx="3.8" ry="2.2" transform="rotate(-30 38.5 39)" fill="rgba(255,255,255,.65)"/></svg>',
    '🍋': '<svg viewBox="0 0 64 64"><defs><radialGradient id="slm" cx="35%" cy="28%" r="70%"><stop offset="0%" stop-color="#fff9db"/><stop offset="40%" stop-color="#facc15"/><stop offset="100%" stop-color="#ca8a04"/></radialGradient></defs><path d="M32 10c6-5 15-3 17 4-6 4-13 2-17-4z" fill="#2fd08a"/><g transform="rotate(-24 32 35)"><ellipse cx="32" cy="35" rx="21" ry="15" fill="url(#slm)" stroke="#fef08a" stroke-width="1.2"/><circle cx="10" cy="35" r="3.5" fill="#eab308"/><circle cx="54" cy="35" r="3.5" fill="#eab308"/><ellipse cx="26" cy="28" rx="8" ry="3" fill="rgba(255,255,255,.55)"/></g></svg>',
    '🔔': '<svg viewBox="0 0 64 64"><defs><linearGradient id="sbl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff6cc"/><stop offset="45%" stop-color="#f6dd9b"/><stop offset="75%" stop-color="#d9ab47"/><stop offset="100%" stop-color="#85580a"/></linearGradient></defs><circle cx="32" cy="11" r="4.5" fill="#f6dd9b" stroke="#b98a2e" stroke-width="1.5"/><path d="M18 44c0-15 5-27 14-27s14 12 14 27l5 5H13l5-5z" fill="url(#sbl)" stroke="#fef08a" stroke-width="1.2"/><rect x="12" y="46" width="40" height="5" rx="2.5" fill="#f6dd9b"/><circle cx="32" cy="53" r="5.5" fill="#b98a2e"/><path d="M24 22c-3 5-4 12-4 19" stroke="rgba(255,255,255,.65)" stroke-width="2.8" stroke-linecap="round" fill="none"/><path d="M23 15h18" stroke="#e6193c" stroke-width="3.5" stroke-linecap="round"/></svg>',
    '💎': '<svg viewBox="0 0 64 64"><defs><linearGradient id="sdm1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/></linearGradient><linearGradient id="sdm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#0369a1"/></linearGradient></defs><polygon points="18,12 46,12 56,26 32,54 8,26" fill="url(#sdm1)" stroke="#e0f2fe" stroke-width="1.5" stroke-linejoin="round"/><polygon points="24,12 40,12 44,26 32,54 20,26" fill="url(#sdm2)" opacity=".75"/><polygon points="18,12 24,12 20,26 8,26" fill="#fff" opacity=".45"/><line x1="8" y1="26" x2="56" y2="26" stroke="#e0f2fe" stroke-width="1.4"/><circle cx="22" cy="20" r="2" fill="#fff"/></svg>',
    '7️⃣': '<svg viewBox="0 0 64 64"><defs><linearGradient id="ssv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff6cc"/><stop offset="45%" stop-color="#f6dd9b"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><path d="M16 14h34l-3 9-16 31H19l16-30H14z" fill="#b91c1c" transform="translate(2,3)"/><path d="M16 14h34l-3 9-16 31H19l16-30H14z" fill="url(#ssv)" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 10l3-5 4 3 4-3 3 5z" fill="#f6dd9b"/><circle cx="14" cy="32" r="2.2" fill="#fde047"/><circle cx="50" cy="28" r="2.2" fill="#fde047"/></svg>'
  };
  window.__slotSticker = slotSticker;
  function slotSticker(sym) {
    if (SLOT_STICKERS[sym]) return SLOT_STICKERS[sym];
    return '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#2a1f0d" stroke="#f6dd9b" stroke-width="3"/><path d="M20 38l3-14 9 7 9-7 3 14z" fill="#f6dd9b"/><text x="32" y="49" font-size="11" font-weight="900" fill="#f6dd9b" text-anchor="middle">' + String(sym || '★').slice(0, 2) + '</text></svg>';
  }

  if (typeof G !== 'undefined' && G.slots) {
    G.slots.r = function () {
      var CH = 112, N = 22;
      var syms = (cfg && cfg.symbols && cfg.symbols.length) ? cfg.symbols : [
        { s: '🍒', m: 6, p: 0.15 }, { s: '🍋', m: 9, p: 0.25 }, { s: '🔔', m: 19, p: 0.5 }, { s: '💎', m: 38, p: 1 }, { s: '7️⃣', m: 114, p: 2.5 }
      ];
      var SY = syms.map(function (x) { return x.s; });

      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="sl-hdr"><i></i><span>ROYAL JACKPOT · 777</span><i></i></div>' +
          '<div class="sl-box">' +
            '<div class="sl-payline"></div>' +
            '<div class="sl-reels">' +
              [0, 1, 2].map(function (i) {
                return '<div class="sl-rw"><div class="sl-strip" data-s="' + SY[SY.length - 1] + '"><div class="sl-cell">' + slotSticker(SY[SY.length - 1]) + '</div></div></div>';
              }).join('') +
            '</div>' +
          '</div>' +
          betBox() +
          '<button class="go" id="go">🎰 КРУТИТЬ БАРАБАНЫ</button>' +
          '<div class="msg" id="m"></div>' +
        '</div>' +
        '<div class="card">' +
          '<h3>Таблица выплат · 3 совпадения</h3>' +
          '<div class="sl-pay">' +
            syms.map(function (x) {
              var st = slotSticker(x.s);
              return '<div class="sl-pi"><span class="ics">' + st + st + st + '</span><b>x' + x.m + '</b></div>';
            }).join('') +
          '</div>' +
          '<h3 style="margin-top:14px">Пара · 2 совпадения</h3>' +
          '<div class="sl-pay">' +
            syms.map(function (x) {
              var st = slotSticker(x.s);
              return '<div class="sl-pi"><span class="ics">' + st + st + '</span><b>x' + (x.p || 0) + '</b></div>';
            }).join('') +
          '</div>' +
        '</div>';

      $('#go').onclick = function () {
        play(async function () {
          var b = bet();
          $('#m').textContent = '';
          $('#m').className = 'msg';
          $$('.sl-rw').forEach(function (w) { w.classList.remove('hit'); });
          snd('click');

          var r = await api('slots', { bet: b });
          var strips = $$('.sl-strip');

          strips.forEach(function (s, i) {
            var prev = s.dataset.s || SY[0];
            var h = '<div class="sl-cell">' + slotSticker(prev) + '</div>';
            for (var k = 1; k < N - 1; k++) {
              var rndSym = SY[(Math.random() * SY.length) | 0];
              h += '<div class="sl-cell">' + slotSticker(rndSym) + '</div>';
            }
            var finalSym = r.reels[i];
            s.dataset.s = finalSym;
            h += '<div class="sl-cell">' + slotSticker(finalSym) + '</div>';

            s.style.transition = 'none';
            s.style.transform = 'translate3d(0,0,0)';
            s.innerHTML = h;
            void s.offsetWidth;
            var dur = 1.45 + i * 0.52;
            s.style.transition = 'transform ' + dur + 's cubic-bezier(.14, .86, .22, 1.04)';
            s.style.transform = 'translate3d(0,-' + ((N - 1) * CH) + 'px,0)';
            setTimeout(function () { snd('reel'); }, dur * 1000 - 60);
          });

          await Z(1450 + 2 * 520 + 220);
          var rws = $$('.sl-rw');
          (r.hit || []).forEach(function (idx) { if (rws[idx]) rws[idx].classList.add('hit'); });
          res('#m', r.win, b);
          if (r.kind === 'pair') $('#m').textContent = 'Пара! ' + $('#m').textContent;
        });
      };
    };
  }

  /* =============== 3. КРАШ: 60 FPS КОСМОС И ПРОРИСОВАННАЯ РАКЕТА =============== */
  var crashHist = [];
  if (typeof G !== 'undefined' && G.crash) {
    G.crash.r = function () {
      var K = 0.25, on = false, t0 = 0, pv = 0, rafId = 0, curMode = 'idle', lastM = 1.0;

      function renderHist() {
        var el = $('#cr-hist');
        if (!el) return;
        el.innerHTML = crashHist.slice(0, 8).map(function (v) {
          var cls = v >= 10 ? 'cr-hb epic' : v >= 2 ? 'cr-hb hi' : 'cr-hb';
          return '<span class="' + cls + '">x' + Number(v).toFixed(2) + '</span>';
        }).join('');
      }

      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="cr-hist" id="cr-hist"></div>' +
          '<div class="cr-stage" id="cr-stg">' +
            '<canvas id="cr-cv"></canvas>' +
            '<div class="cr-hud">' +
              '<div class="cr-mult" id="cm">1.00x</div>' +
              '<div class="cr-sub" id="cr-sub">Готов к запуску</div>' +
            '</div>' +
          '</div>' +
          betBox() +
          '<button class="go" id="go">🚀 ЗАПУСТИТЬ РАКЕТУ</button>' +
          '<div class="msg" id="m"></div>' +
        '</div>';

      renderHist();

      var stg = document.getElementById('cr-stg');
      var cv = document.getElementById('cr-cv');
      var ctx = cv.getContext('2d');
      var W = 340, H = 272, dpr = Math.min(window.devicePixelRatio || 1, 2);

      function resize() {
        if (!stg || !cv) return;
        W = stg.clientWidth || 340;
        H = stg.clientHeight || 272;
        cv.width = W * dpr;
        cv.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();

      var stars = Array.from({ length: 58 }, function () {
        return { x: Math.random() * 400, y: Math.random() * 300, r: 0.6 + Math.random() * 1.6, s: 0.3 + Math.random() * 1.2, a: 0.3 + Math.random() * 0.7 };
      });
      var trail = [];
      var sparks = [];
      var chute = null;

      function addBoom(px, py) {
        for (var i = 0; i < 38; i++) {
          var a = Math.random() * Math.PI * 2;
          var sp = 1.5 + Math.random() * 5.5;
          sparks.push({
            x: px, y: py,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 2.5 + Math.random() * 4.5,
            life: 1,
            col: i % 3 === 0 ? '#ffd36e' : i % 3 === 1 ? '#ff5d73' : '#ff9f43'
          });
        }
      }

      function drawRocketShape(rx, ry, ang, isIdle) {
        var now = Date.now();
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(ang);
        if (!isIdle) {
          ctx.translate((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2);
        }

        // 1. Реактивное пламя из сопла
        var flLen = isIdle ? 14 + Math.sin(now / 70) * 4 : 28 + Math.sin(now / 35) * 9;
        var flGrad = ctx.createLinearGradient(-18, 0, -18 - flLen, 0);
        flGrad.addColorStop(0, '#ffffff');
        flGrad.addColorStop(0.3, '#fde047');
        flGrad.addColorStop(0.7, '#f97316');
        flGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = flGrad;
        ctx.beginPath();
        ctx.moveTo(-16, -6);
        ctx.quadraticCurveTo(-18 - flLen * 0.6, 0, -18 - flLen, (Math.random() - 0.5) * 3);
        ctx.quadraticCurveTo(-18 - flLen * 0.6, 0, -16, 6);
        ctx.closePath();
        ctx.fill();

        // 2. Крылья-стабилизаторы
        ctx.fillStyle = '#d62839';
        ctx.beginPath();
        ctx.moveTo(-6, -8);
        ctx.lineTo(-20, -18);
        ctx.lineTo(-15, -6);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-6, 8);
        ctx.lineTo(-20, 18);
        ctx.lineTo(-15, 6);
        ctx.closePath();
        ctx.fill();

        // 3. Сопло
        ctx.fillStyle = '#334155';
        ctx.fillRect(-18, -5.5, 5, 11);

        // 4. Корпус ракеты (обтекаемый 3D фюзеляж)
        var bodyGrad = ctx.createLinearGradient(0, -11, 0, 11);
        bodyGrad.addColorStop(0, '#ffffff');
        bodyGrad.addColorStop(0.5, '#f1f5f9');
        bodyGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-14, -9);
        ctx.quadraticCurveTo(6, -11, 22, 0);
        ctx.quadraticCurveTo(6, 11, -14, 9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e2b552';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // 5. Красный носовой конус
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.moveTo(10, -7.2);
        ctx.quadraticCurveTo(17, -4.5, 22, 0);
        ctx.quadraticCurveTo(17, 4.5, 10, 7.2);
        ctx.closePath();
        ctx.fill();

        // 6. Золотое кольцо и иллюминатор
        ctx.fillStyle = '#e2b552';
        ctx.beginPath();
        ctx.arc(-1, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();

        var winGrad = ctx.createRadialGradient(-2, -1.5, 0.5, -1, 0, 4.2);
        winGrad.addColorStop(0, '#e0f2fe');
        winGrad.addColorStop(0.5, '#38bdf8');
        winGrad.addColorStop(1, '#0369a1');
        ctx.fillStyle = winGrad;
        ctx.beginPath();
        ctx.arc(-1, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function renderLoop() {
        if (document.getElementById('cr-cv') !== cv) {clearInterval(pv);return;}
        rafId = requestAnimationFrame(renderLoop);

        var t = on ? (Date.now() - t0) / 1000 : (curMode === 'idle' ? 0 : Math.log(Math.max(1, lastM)) / K);
        var m = on ? Math.exp(K * t) : lastM;
        if (on) {
          lastM = m;
          var cmEl = document.getElementById('cm');
          if (cmEl) cmEl.textContent = m.toFixed(2) + 'x';
        }

        ctx.clearRect(0, 0, W, H);

        // 1. Звёздное небо
        var spdMult = on ? Math.min(8, 1 + (m - 1) * 0.9) : 0.25;
        for (var si = 0; si < stars.length; si++) {
          var st = stars[si];
          st.x -= st.s * spdMult;
          st.y += st.s * spdMult * 0.35;
          if (st.x < 0) st.x = W;
          if (st.y > H) st.y = 0;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + st.a + ')';
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Сетка высоты
        var padL = 28, padB = 28, pw = W - padL - 28, ph = H - padB - 42;
        var y0 = H - padB, x0 = padL;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        for (var gi = 1; gi <= 4; gi++) {
          var gy = y0 - (ph * gi) / 4;
          ctx.beginPath();
          ctx.moveTo(x0, gy);
          ctx.lineTo(W - 14, gy);
          ctx.stroke();
        }

        // 3. Траектория и ракета
        var tmax = Math.max(4.5, t * 1.18);
        var mmax = Math.max(2.2, m * 1.22);
        var N = 48, pts = [];
        for (var i = 0; i <= N; i++) {
          var tt = (t * i) / N;
          var mm = Math.exp(K * tt);
          var px = x0 + (tt / tmax) * pw;
          var py = y0 - ((mm - 1) / (mmax - 1)) * ph;
          pts.push([px, py]);
        }

        var tip = pts[pts.length - 1] || [x0 + 18, y0 - 12];
        var prev = pts[pts.length - 2] || [x0, y0];
        var ang = t > 0.05 ? Math.atan2(tip[1] - prev[1], tip[0] - prev[0]) : -0.35;

        if (t > 0.02) {
          var colMain = curMode === 'crash' ? '#ff5d73' : curMode === 'cash' ? '#2fd08a' : '#f6dd9b';
          var colFill = curMode === 'crash' ? 'rgba(255, 93, 115, 0.22)' : curMode === 'cash' ? 'rgba(47, 208, 138, 0.24)' : 'rgba(226, 181, 82, 0.24)';

          ctx.beginPath();
          pts.forEach(function (p, idx) { if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
          ctx.lineTo(tip[0], y0);
          ctx.lineTo(x0, y0);
          ctx.closePath();
          var areaGrad = ctx.createLinearGradient(0, tip[1], 0, y0);
          areaGrad.addColorStop(0, colFill);
          areaGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = areaGrad;
          ctx.fill();

          ctx.beginPath();
          pts.forEach(function (p, idx) { if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
          ctx.strokeStyle = colMain;
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.shadowColor = colMain;
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Частицы реактивного следа
        if (on || curMode === 'idle') {
          var rx = curMode === 'idle' ? x0 + 26 : tip[0];
          var ry = curMode === 'idle' ? y0 - 18 + Math.sin(Date.now() / 220) * 4 : tip[1];
          if (on && Math.random() < 0.75) {
            trail.push({
              x: rx - Math.cos(ang) * 18,
              y: ry - Math.sin(ang) * 18,
              vx: -Math.cos(ang) * (1.2 + Math.random() * 1.5) + (Math.random() - 0.5) * 0.8,
              vy: -Math.sin(ang) * (1.2 + Math.random() * 1.5) + (Math.random() - 0.5) * 0.8,
              r: 2.5 + Math.random() * 3.5,
              life: 1
            });
          }
          for (var ti = trail.length - 1; ti >= 0; ti--) {
            var tr = trail[ti];
            tr.x += tr.vx;
            tr.y += tr.vy;
            tr.r += 0.12;
            tr.life -= 0.04;
            if (tr.life <= 0) { trail.splice(ti, 1); continue; }
            ctx.fillStyle = tr.life > 0.5 ? 'rgba(253, 224, 71, ' + (tr.life * 0.7) + ')' : 'rgba(255, 255, 255, ' + (tr.life * 0.35) + ')';
            ctx.beginPath();
            ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
            ctx.fill();
          }
          drawRocketShape(rx, ry, ang, curMode === 'idle');
        } else if (curMode === 'cash') {
          drawRocketShape(tip[0], tip[1], ang, false);
        }

        // Парашют при кэшауте
        if (chute) {
          chute.y += 0.65;
          chute.x -= 0.25;
          chute.life -= 0.008;
          if (chute.life <= 0) chute = null;
          else {
            ctx.save();
            ctx.translate(chute.x, chute.y);
            ctx.globalAlpha = Math.min(1, chute.life * 1.5);
            ctx.fillStyle = '#2fd08a';
            ctx.beginPath();
            ctx.arc(0, -10, 12, Math.PI, 0);
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-10, -10); ctx.lineTo(0, 4);
            ctx.moveTo(10, -10); ctx.lineTo(0, 4);
            ctx.stroke();
            ctx.fillStyle = '#f6dd9b';
            ctx.beginPath();
            ctx.arc(0, 6, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '800 12px system-ui';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#5dffb0';
            ctx.fillText('+' + fm(chute.win), 0, 22);
            ctx.restore();
          }
        }

        // Осколки взрыва
        for (var bi = sparks.length - 1; bi >= 0; bi--) {
          var sp = sparks[bi];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vy += 0.08;
          sp.life -= 0.024;
          if (sp.life <= 0) { sparks.splice(bi, 1); continue; }
          ctx.globalAlpha = Math.max(0, sp.life);
          ctx.fillStyle = sp.col;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      var stop = function () {
        on = false;
        clearInterval(pv);
        var g = $('#go');
        if (g) g.textContent = '🚀 ЗАПУСТИТЬ РАКЕТУ';
      };

      var crashed = function (cp) {
        stop();
        curMode = 'crash';
        lastM = cp;
        crashHist.unshift(cp);
        renderHist();
        var cm = $('#cm'), sub = $('#cr-sub');
        if (cm) { cm.textContent = cp.toFixed(2) + 'x'; cm.className = 'cr-mult boom'; }
        if (sub) sub.textContent = '💥 Ракета взорвалась!';
        if (stg) { stg.classList.remove('shake'); void stg.offsetWidth; stg.classList.add('shake'); }
        addBoom(W * 0.65, H * 0.35);
        $('#m').className = 'msg lose';
        $('#m').textContent = 'Ракета улетела на x' + cp.toFixed(2);
        snd('boom');
      };

      var start = function () {
        on = true;
        curMode = 'run';
        chute = null;
        $('#go').textContent = '💰 ЗАБРАТЬ ВЫИГРЫШ';
        var cm = $('#cm'), sub = $('#cr-sub');
        if (cm) cm.className = 'cr-mult';
        if (sub) sub.textContent = 'Нажми «Забрать» до взрыва';
        pv = setInterval(async function () {
          try {
            var round=t0, r = await api('crash_poll');
            if(!on || round!==t0 || !cv.isConnected) return;
            if (r.crashed) crashed(r.cp);
            else if (r.idle) stop();
          } catch (e) {}
        }, 450);
        timers.push(pv);
      };

      $('#go').onclick = function () {
        run(async function () {
          try {
            if (!on) {
              $('#m').textContent = '';
              $('#m').className = 'msg';
              await api('crash_start', { bet: bet() });
              t0 = Date.now();
              lastM = 1.0;
              snd('click');
              start();
            } else {
              var r = await api('crash_cash'), b = r.bet; if(!cv.isConnected)return;
              if (r.crashed) {
                crashed(r.cp);
              } else {
                stop();
                curMode = 'cash';
                lastM = r.m;
                crashHist.unshift(r.m);
                renderHist();
                var cm = $('#cm'), sub = $('#cr-sub');
                if (cm) { cm.textContent = r.m.toFixed(2) + 'x'; cm.className = 'cr-mult cash'; }
                if (sub) sub.textContent = '✅ Успешно забрано!';
                chute = { x: W * 0.6, y: H * 0.35, win: r.win, life: 1 };
                res('#m', r.win, b);
              }
            }
          } catch (e) { fail('#m', e); }
        });
      };

      renderLoop();
      api('crash_poll').then(function (r) {
        if (cv.isConnected && !on && r && r.crashed) return crashed(r.cp);
        if (cv.isConnected && !on && r && r.m) { t0 = Date.now() - r.t * 1000; start(); }
      }).catch(function () {});
    };
  }

  /* =============== 4. РУЛЕТКА: КОЛЕСО СО ВСЕМИ ЦИФРАМИ 0–36 И ТОЧНЫМ ШАРИКОМ =============== */
  var WHEEL_NUMS = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  var RED_SET = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  var rlHist = [];

  function buildRouletteSVG() {
    var N = 37, step = 360 / N;
    var slices = '', texts = '', pins = '';
    for (var i = 0; i < N; i++) {
      var num = WHEEL_NUMS[i];
      var a1 = (i - 0.5) * step - 90;
      var a2 = (i + 0.5) * step - 90;
      var r1 = a1 * Math.PI / 180, r2 = a2 * Math.PI / 180;
      var x1 = 150 + 126 * Math.cos(r1), y1 = 150 + 126 * Math.sin(r1);
      var x2 = 150 + 126 * Math.cos(r2), y2 = 150 + 126 * Math.sin(r2);
      var col = num === 0 ? '#16a34a' : RED_SET.indexOf(num) > -1 ? '#c81e3a' : '#181920';
      slices += '<path d="M150,150 L' + x1.toFixed(2) + ',' + y1.toFixed(2) + ' A126,126 0 0,1 ' + x2.toFixed(2) + ',' + y2.toFixed(2) + ' Z" fill="' + col + '" stroke="#d9ab47" stroke-width="0.7"/>';
      var deg = i * step;
      texts += '<g transform="rotate(' + deg.toFixed(2) + ' 150 150)"><text x="150" y="39" fill="#fff" font-size="8.6" font-weight="900" text-anchor="middle">' + num + '</text></g>';
      pins += '<circle cx="' + x1.toFixed(2) + '" cy="' + y1.toFixed(2) + '" r="1.3" fill="#f6dd9b"/>';
    }
    return '<svg class="rl-svg" viewBox="0 0 300 300">' +
      '<defs>' +
        '<radialGradient id="rlRim" cx="50%" cy="50%" r="50%">' +
          '<stop offset="82%" stop-color="#2a1810"/><stop offset="93%" stop-color="#5c341d"/><stop offset="100%" stop-color="#1f110b"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<circle cx="150" cy="150" r="147" fill="url(#rlRim)" stroke="#e2b552" stroke-width="3"/>' +
      '<circle cx="150" cy="150" r="133" fill="none" stroke="rgba(246,221,155,.35)" stroke-width="1.2"/>' +
      '<g id="rl-rotor">' +
        slices +
        '<circle cx="150" cy="150" r="102" fill="none" stroke="#e2b552" stroke-width="1.6"/>' +
        '<circle cx="150" cy="150" r="72" fill="#171410" stroke="#e2b552" stroke-width="2.5"/>' +
        texts +
        pins +
        '<line x1="150" y1="108" x2="150" y2="192" stroke="#e2b552" stroke-width="3" stroke-linecap="round"/>' +
        '<line x1="108" y1="150" x2="192" y2="150" stroke="#e2b552" stroke-width="3" stroke-linecap="round"/>' +
      '</g>' +
      '<g id="rl-ball-g">' +
        '<circle id="rl-ball-c" cx="150" cy="20" r="6" fill="#ffffff" stroke="#d4d4d8" stroke-width="1"/>' +
      '</g>' +
      '<polygon points="150,2 144,13 156,13" fill="#f6dd9b"/>' +
    '</svg>';
  }

  if (typeof G !== 'undefined' && G.roulette) {
    G.roulette.r = function () {
      var sel = { k: 'red' }, rot = 0, ballRot = 0;
      var names = { red: 'Красное x2', black: 'Чёрное x2', even: 'Чёт x2', odd: 'Нечет x2', low: '1–18 x2', high: '19–36 x2' };
      var grid = '<button class="rg g" data-n="0">0</button>';
      for (var n = 1; n <= 36; n++) {
        grid += '<button class="rg ' + (RED_SET.indexOf(n) > -1 ? 'r' : 'k') + '" data-n="' + n + '">' + n + '</button>';
      }

      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="rl-hist" id="rl-hist"></div>' +
          '<div class="rl-wrap">' +
            buildRouletteSVG() +
            '<div class="rl-center-badge" id="rn"><b id="rn-v">?</b><small id="rn-s">рулетка</small></div>' +
          '</div>' +
          '<div class="rbt">' +
            '<button class="rb red on" data-k="red">КРАСНОЕ<small>x2</small></button>' +
            '<button class="rb blk" data-k="black">ЧЁРНОЕ<small>x2</small></button>' +
          '</div>' +
          '<div class="rbt2">' +
            [['even', 'Чёт'], ['odd', 'Нечет'], ['low', '1–18'], ['high', '19–36']].map(function (x) {
              return '<button class="rb2" data-k="' + x[0] + '">' + x[1] + '</button>';
            }).join('') +
          '</div>' +
          '<details class="rtab"><summary>Точное число (0–36) · выплата x36</summary><div class="rgrid">' + grid + '</div></details>' +
          '<div class="rsel" id="rs"></div>' +
          betBox() +
          '<button class="go" id="go">🎡 КРУТИТЬ РУЛЕТКУ</button>' +
          '<div class="msg" id="m"></div>' +
        '</div>';

      function paintHist() {
        var hEl = $('#rl-hist');
        if (!hEl) return;
        hEl.innerHTML = rlHist.slice(0, 8).map(function (x) {
          return '<span class="rl-hb ' + x.c + '">' + x.n + '</span>';
        }).join('');
      }
      paintHist();

      var show = function () {
        $$('.rb,.rb2').forEach(function (b) { b.classList.toggle('on', sel.k === b.dataset.k); });
        $$('.rg').forEach(function (b) { b.classList.toggle('on', sel.k === 'num' && sel.n === +b.dataset.n); });
        $('#rs').innerHTML = 'Ставка: <b>' + (sel.k === 'num' ? 'число ' + sel.n + ' (x36)' : names[sel.k]) + '</b>';
      };
      show();

      $$('.rb,.rb2').forEach(function (b) { b.onclick = function () { sel = { k: b.dataset.k }; show(); }; });
      $$('.rg').forEach(function (b) { b.onclick = function () { sel = { k: 'num', n: +b.dataset.n }; show(); }; });

      $('#go').onclick = function () {
        play(async function () {
          var b = bet(), badge = $('#rn'), rv = $('#rn-v'), rs = $('#rn-s');
          const fields=[...badge.closest('.card').querySelectorAll('button,input')], state=fields.map(x=>x.disabled);fields.forEach(x=>x.disabled=true);try {
          badge.className = 'rl-center-badge';
          rv.textContent = '…';
          rs.textContent = 'вращение';
          $('#m').textContent = '';
          $('#m').className = 'msg';
          snd('click');

          var r = await api('roulette', { bet: b, kind: sel.k, num: sel.n }); if(!badge.isConnected)return;
          var idx = Math.max(0, WHEEL_NUMS.indexOf(r.n));
          var stepDeg = 360 / 37;
          var slotAngle = idx * stepDeg;

          // Поворачиваем колесо так, чтобы нужный сектор встал под случайным углом, а шарик пришёл ровно в этот же угол!
          var targetScreenAngle = (Math.random() * 240 - 120);
          var desiredRotorMod = ((targetScreenAngle - slotAngle) % 360 + 360) % 360;
          var curRotorMod = ((rot % 360) + 360) % 360;
          var deltaRotor = ((desiredRotorMod - curRotorMod) % 360 + 360) % 360;
          rot += 1800 + deltaRotor;

          var curBallMod = ((ballRot % 360) + 360) % 360;
          var desiredBallMod = ((targetScreenAngle % 360) + 360) % 360;
          var deltaBall = ((desiredBallMod - curBallMod) % 360 - 360) % 360;
          ballRot += -2160 + deltaBall;

          var rotor = document.getElementById('rl-rotor');
          var ballG = document.getElementById('rl-ball-g');
          var ballC = document.getElementById('rl-ball-c');

          if (ballC) {
            ballC.style.transition = 'none';
            ballC.style.transform = 'translateY(0px)';
            void ballC.offsetWidth;
            ballC.style.transition = 'transform 4.4s cubic-bezier(.35, 0, .25, 1)';
            ballC.style.transform = 'translateY(15px)';
          }
          if (rotor) rotor.style.transform = 'rotate(' + rot.toFixed(2) + 'deg)';
          if (ballG) ballG.style.transform = 'rotate(' + ballRot.toFixed(2) + 'deg)';

          for (var ti = 0; ti < 10; ti++) {
            setTimeout(function () { if(badge.isConnected && !badge.closest('[hidden]'))snd('tick'); }, 350 + ti * 360);
          }

          await Z(4650); if(!badge.isConnected || badge.closest('[hidden]'))return;
          rv.textContent = r.n;
          rs.textContent = r.color === 'green' ? 'зеро' : r.color === 'red' ? 'красное' : 'чёрное';
          badge.className = 'rl-center-badge rv ' + r.color;
          rlHist.unshift({ n: r.n, c: r.color });
          paintHist();
          res('#m', r.win, b);
          }finally{fields.forEach((x,i)=>x.disabled=state[i]);}
        });
      };
    };
  }

  /* =============== 5. АПГРЕЙДЕР: ХРОНОМЕТР С ДЕЛЕНИЯМИ И БЕГУЩИМ ПРОЦЕНТОМ =============== */
  var UP_CHIPS = [1.5, 2, 3, 5, 10, 25, 50, 100];
  function upChance(m) { return Math.min(95, (100 - edge()) / m); }
  function buildUpgraderTicks() {
    var s = '';
    for (var i = 0; i < 60; i++) {
      var a = i * 6;
      var big = i % 5 === 0;
      s += '<line x1="118" y1="' + (big ? 4 : 7) + '" x2="118" y2="' + (big ? 13 : 11) + '" stroke="' + (big ? 'rgba(246,221,155,.55)' : 'rgba(255,255,255,.16)') + '" stroke-width="' + (big ? 2 : 1) + '" transform="rotate(' + a + ' 118 118)"/>';
    }
    return s;
  }

  if (typeof G !== 'undefined' && G.upgrader) {
    var upBusy2 = false;
    G.upgrader.r = function () {
      var mult = 2, C = 2 * Math.PI * 96;
      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="up-wrap">' +
            '<svg class="up-dial" viewBox="0 0 236 236">' +
              '<defs><linearGradient id="upGr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#67f5b4"/><stop offset="100%" stop-color="#1ca86a"/></linearGradient></defs>' +
              '<g transform="rotate(90 118 118)">' + buildUpgraderTicks() + '</g>' +
              '<circle class="bg" cx="118" cy="118" r="96"/>' +
              '<circle class="lose" cx="118" cy="118" r="96"/>' +
              '<circle class="win" id="upw" cx="118" cy="118" r="96" stroke="url(#upGr)" stroke-dasharray="0 ' + C + '"/>' +
            '</svg>' +
            '<div class="up-needle" id="upn"></div>' +
            '<div class="up-mid" id="upm">' +
              '<div class="x" id="upx">x2</div>' +
              '<div class="ch" id="up-sub">шанс <b id="upc">48.5%</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="up-chips" id="upch">' +
            UP_CHIPS.map(function (m) { return '<button data-m="' + m + '"' + (m === 2 ? ' class="on"' : '') + '>x' + m + '</button>'; }).join('') +
          '</div>' +
          '<div class="up-row"><input type="range" id="upr" min="12" max="1000" value="20"><output id="upo">x2</output></div>' +
          '<div class="up-info"><span>Выигрыш: <b id="upp">—</b></span><span>Шанс: <b id="upc2">—</b></span></div>' +
          betBox() +
          '<button class="go" id="go">⬆️ АПГРЕЙД</button>' +
          '<div class="msg" id="m"></div>' +
          '<button class="up-sec" id="upol">🌐 Онлайн-дуэль на Апгрейдере</button>' +
        '</div>' +
        '<div class="card"><small>Выбери множитель: чем он выше, тем меньше шанс. Стрелка должна остановиться в изумрудном секторе (от 0% до твоего шанса).</small></div>';

      var upd = function () {
        if (!$('#upx')) return;
        var ch = upChance(mult), bt = +($('#gbody .amt') || {}).value || 0;
        $('#upx').textContent = 'x' + mult;
        $('#upo').textContent = 'x' + mult;
        $('#up-sub').innerHTML = 'шанс <b id="upc">' + ch.toFixed(1) + '%</b>';
        $('#upc2').textContent = ch.toFixed(2) + '%';
        $('#upp').textContent = bt ? fm(Math.floor(bt*Math.round(mult*100)/100)) + ' 🪙' : '—';
        $('#upw').setAttribute('stroke-dasharray', (C * ch / 100) + ' ' + C);
        $$('#upch button').forEach(function (b) { b.classList.toggle('on', +b.dataset.m === mult); });
        $('#upr').value = Math.round(mult * 10);
      };
      $$('#upch button').forEach(function (b) { b.onclick = function () { if (!upBusy2) { mult = +b.dataset.m; $('#upm').className = 'up-mid'; upd(); } }; });
      $('#upr').oninput = function () { if (!upBusy2) { mult = Math.max(1.2, Math.min(100, Math.round(+this.value) / 10)); $('#upm').className = 'up-mid'; upd(); } };
      window.__upUpd = upd;
      upd();

      $('#upol').onclick = function () { window.__duelFlow && window.__duelFlow('upgrader', 'Апгрейдер'); };
      $('#go').onclick = function () {
        if (upBusy2) return;
        upBusy2 = true;
        var bt;
        try { bt = bet(); } catch (e) { upBusy2 = false; return fail('#m', e); }
        var needle = $('#upn'), mid = $('#upm'), sub = $('#up-sub');
        mid.className = 'up-mid';
        $('#m').textContent = '';
        $('#m').className = 'msg';
        needle.style.transition = 'none';
        needle.style.transform = 'rotate(0deg)';
        void needle.offsetWidth;
        snd('click');

        api('upgrade', { bet: bt, mult: mult }).then(function (r) {
          var targetDeg = 1800 + r.roll * 3.6;
          needle.style.transition = 'transform 3.2s cubic-bezier(.1, .68, .08, 1)';
          needle.style.transform = 'rotate(' + targetDeg.toFixed(2) + 'deg)';
          for (var i = 0; i < 8; i++) setTimeout(function () {if(needle.isConnected && !needle.closest('[hidden]'))snd('tick');}, 220 + i * 320);
          return new Promise(function (ok) { setTimeout(function () { ok(r); }, 3250); });
        }).then(function (r) {
          if(!mid.isConnected || mid.closest('[hidden]')){upBusy2=false;return;} mid.classList.add(r.won ? 'hit' : 'miss');
          $('#upx').textContent = r.won ? '+' + fm(r.win) : '✕';
          if (sub) sub.innerHTML = 'выпало <b>' + Number(r.roll).toFixed(1) + '%</b>';
          res('#m', r.win, bt);
          upBusy2 = false;
        }).catch(function (e) {
          upBusy2 = false;
          fail('#m', e);
        });
      };
    };
  }

  /* =============== 6. МИНЫ: ПЛАВНЫЕ 3D-СЕЙФЫ С ПРОРИСОВАННЫМИ SVG-КРИСТАЛЛАМИ И БОМБАМИ =============== */
  var GEM_SVG = '<svg viewBox="0 0 64 64"><defs><linearGradient id="mg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a7f3d0"/><stop offset="45%" stop-color="#2fd08a"/><stop offset="100%" stop-color="#059669"/></linearGradient></defs><polygon points="18,12 46,12 56,26 32,54 8,26" fill="url(#mg1)" stroke="#d1fae5" stroke-width="1.6" stroke-linejoin="round"/><polygon points="24,12 40,12 44,26 32,54 20,26" fill="#10b981" opacity=".65"/><polygon points="18,12 24,12 20,26 8,26" fill="#fff" opacity=".45"/><line x1="8" y1="26" x2="56" y2="26" stroke="#d1fae5" stroke-width="1.3"/><circle cx="22" cy="19" r="2.2" fill="#fff"/></svg>';
  var BOMB_SVG = '<svg viewBox="0 0 64 64"><defs><radialGradient id="mb1" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#4b5563"/><stop offset="55%" stop-color="#1f2937"/><stop offset="100%" stop-color="#090a0f"/></radialGradient></defs><path d="M38 18c4-6 10-8 14-5" fill="none" stroke="#d9ab47" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="13" r="4.5" fill="#fde047"/><path d="M52 5v16M44 13h16" stroke="#ff5d73" stroke-width="2.2" stroke-linecap="round"/><rect x="27" y="14" width="10" height="6" rx="2" fill="#374151" stroke="#9ca3af" stroke-width="1"/><circle cx="32" cy="36" r="18" fill="url(#mb1)" stroke="#ff5d73" stroke-width="1.5"/><ellipse cx="25" cy="29" rx="5" ry="3" transform="rotate(-30 25 29)" fill="rgba(255,255,255,.32)"/></svg>';

  function calcMinesMult(cnt, steps) {
    var m = 1 - edge() / 100;
    for (var j = 0; j < steps; j++) m *= (25 - j) / (25 - cnt - j);
    return Math.floor(m * 100) / 100;
  }

  if (typeof G !== 'undefined' && G.mines) {
    G.mines.r = function () {
      var cnt = 3, live = false, bt = 0, opened = 0, curMult = 1;
      var cellsHtml = '';
      for (var i = 0; i < 25; i++) {
        cellsHtml += '<div class="mn-cell" data-i="' + i + '"><div class="mn-inner"><div class="mn-fr"></div><div class="mn-bk"></div></div></div>';
      }

      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="mn-top">' +
            '<div class="mn-stat ok"><small>Кристаллов</small><b id="mn-gems">22 💎</b></div>' +
            '<div class="mn-stat gold"><small>Множитель</small><b id="mn-mx">x1.00</b></div>' +
            '<div class="mn-stat"><small>След. клетка</small><b id="mn-nx">x1.10</b></div>' +
          '</div>' +
          '<div class="mn-grid" id="mg">' + cellsHtml + '</div>' +
          '<div style="margin-top:8px;text-align:center;font-size:13px;color:#a8a49b">Мин на поле: <b id="mn-cnt" style="color:#f6dd9b">3</b></div>' +
          '<input type="range" id="mr" min="1" max="24" value="3" style="margin:6px 0">' +
          '<div class="opt" id="mc" style="margin-bottom:10px">' +
            [1, 3, 5, 10, 15, 24].map(function (n) { return '<button data-n="' + n + '">' + n + ' 💣</button>'; }).join('') +
          '</div>' +
          betBox() +
          '<button class="go" id="go">💎 НАЧАТЬ ИГРУ</button>' +
          '<div class="msg" id="m"></div>' +
        '</div>';

      var cellEl = function (i) { return $('#mg .mn-cell[data-i="' + i + '"]'); };
      var reveal = function (i, isMine, isDim) {
        var c = cellEl(i);
        if (!c) return;
        $('.mn-bk', c).innerHTML = isMine ? BOMB_SVG : GEM_SVG;
        c.className = 'mn-cell o' + (isMine ? ' m' : '') + (isDim ? ' dim' : '');
      };

      var updateStats = function () {
        var leftGems = Math.max(0, 25 - cnt - opened);
        var nextM = leftGems > 0 ? calcMinesMult(cnt, opened + 1) : curMult;
        if ($('#mn-gems')) $('#mn-gems').textContent = leftGems + ' 💎';
        if ($('#mn-mx')) $('#mn-mx').textContent = 'x' + curMult.toFixed(2);
        if ($('#mn-nx')) $('#mn-nx').textContent = 'x' + nextM.toFixed(2);
      };

      var setCnt = function (n) {
        if (live) return;
        cnt = n;
        $('#mr').value = n;
        $('#mn-cnt').textContent = n;
        $$('#mc button').forEach(function (b) { b.classList.toggle('on', +b.dataset.n === n); });
        updateStats();
      };
      setCnt(3);
      $('#mr').oninput = function () { setCnt(+this.value); };
      $$('#mc button').forEach(function (b) { b.onclick = function () { setCnt(+b.dataset.n); }; });

      var setLive = function (v) {
        live = v;
        $('#mg').className = 'mn-grid' + (v ? ' live' : '');
        $('#mr').disabled = v;
        $$('#mc button').forEach(function (b) { b.disabled = v; });
        $('#go').textContent = v
          ? (opened > 0 ? '💰 ЗАБРАТЬ ' + fm(Math.floor(bt * curMult)) : 'ОТКРОЙ КЛЕТКУ НА ПОЛЕ')
          : '💎 НАЧАТЬ ИГРУ';
      };

      var revealRest = function (mines) {
        var delay = 0;
        (mines || []).forEach(function (idx) {
          var c = cellEl(idx);
          if (c && c.className.indexOf('o') < 0) {
            setTimeout(function () { reveal(idx, true, true); }, (delay++) * 55);
          }
        });
      };

      $('#mg').onclick = function (e) {
        var t = e.target.closest('.mn-cell');
        if (!t || !live || t.className.indexOf('o') > -1) return;
        run(async function () {
          try {
            var i = +t.dataset.i;
            var r = await api('mines_open', { i: i });
            if (r.boom) {
              reveal(i, true, false);
              snd('boom');
              var g = $('#mg');
              g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
              revealRest(r.mines);
              setLive(false);
              res('#m', 0, bt);
            } else {
              opened++;
              curMult = r.mult;
              reveal(i, false, false);
              snd('gem', opened);
              hap('success');
              updateStats();
              if (r.cashed) {
                revealRest(r.mines);
                setLive(false);
                res('#m', r.win, bt);
              } else {
                setLive(true);
              }
            }
          } catch (x) { fail('#m', x); }
        });
      };

      $('#go').onclick = function () {
        run(async function () {
          try {
            if (!live) {
              bt = bet();
              await api('mines_start', { bet: bt, count: cnt });
              opened = 0;
              curMult = 1;
              $$('#mg .mn-cell').forEach(function (t) { t.className = 'mn-cell'; $('.mn-bk', t).innerHTML = ''; });
              $('#m').textContent = '';
              $('#m').className = 'msg';
              snd('click');
              updateStats();
              setLive(true);
            } else {
              var r = await api('mines_cash');
              curMult = r.mult;
              revealRest(r.mines);
              setLive(false);
              updateStats();
              res('#m', r.win, bt);
            }
          } catch (x) { fail('#m', x); }
        });
      };

      api('resume').then(function (r) {
        if (r && r.mines) {
          bt = r.mines.bet;
          setCnt(r.mines.cnt);
          opened = (r.mines.open || []).length;
          curMult = r.mines.mult || 1;
          (r.mines.open || []).forEach(function (i) { reveal(i, false, false); });
          updateStats();
          setLive(true);
        }
      }).catch(function () {});
    };
  }

  /* =============== 7. КАМЕНЬ-НОЖНИЦЫ-БУМАГА: ПРОРИСОВАННЫЕ РУКИ И АРЕНА =============== */
  var RPS_SVG = {
    r: '<svg viewBox="0 0 80 80"><defs><radialGradient id="rpr" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff3d1"/><stop offset="55%" stop-color="#e8bd6b"/><stop offset="100%" stop-color="#9e6b18"/></radialGradient></defs><circle cx="40" cy="40" r="34" fill="rgba(246,221,155,.1)"/><rect x="22" y="54" width="36" height="12" rx="5" fill="#2a1f0d" stroke="#e2b552" stroke-width="2"/><circle cx="40" cy="60" r="3.2" fill="#e6193c"/><path d="M20 40c0-11 7-19 20-19s20 8 20 19c0 8-5 14-14 14H34c-9 0-14-6-14-14z" fill="url(#rpr)" stroke="#784c0a" stroke-width="2"/><rect x="23" y="24" width="8.5" height="15" rx="4.2" fill="url(#rpr)" stroke="#784c0a" stroke-width="1.6"/><rect x="31.5" y="22" width="8.5" height="17" rx="4.2" fill="url(#rpr)" stroke="#784c0a" stroke-width="1.6"/><rect x="40" y="23" width="8.5" height="16" rx="4.2" fill="url(#rpr)" stroke="#784c0a" stroke-width="1.6"/><rect x="48.5" y="26" width="8" height="14" rx="4" fill="url(#rpr)" stroke="#784c0a" stroke-width="1.6"/><path d="M24 38h22a4 4 0 0 1 0 8H28z" fill="#f3d28e" stroke="#784c0a" stroke-width="1.6"/></svg>',
    p: '<svg viewBox="0 0 80 80"><defs><radialGradient id="rpp" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff3d1"/><stop offset="55%" stop-color="#e8bd6b"/><stop offset="100%" stop-color="#9e6b18"/></radialGradient></defs><circle cx="40" cy="40" r="34" fill="rgba(47,208,138,.1)"/><rect x="23" y="58" width="34" height="11" rx="5" fill="#142b20" stroke="#2fd08a" stroke-width="2"/><circle cx="40" cy="63.5" r="3" fill="#2fd08a"/><path d="M24 36V19a3.8 3.8 0 0 1 7.6 0v14V14a4 4 0 0 1 8 0v19V15a4 4 0 0 1 8 0v19V20a3.8 3.8 0 0 1 7.6 0v22c0 10-6 16-16 16H33c-8 0-14-6-14-14v-9a4 4 0 0 1 5-3z" fill="url(#rpp)" stroke="#784c0a" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    s: '<svg viewBox="0 0 80 80"><defs><radialGradient id="rps" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff3d1"/><stop offset="55%" stop-color="#e8bd6b"/><stop offset="100%" stop-color="#9e6b18"/></radialGradient></defs><circle cx="40" cy="40" r="34" fill="rgba(56,189,248,.1)"/><rect x="23" y="57" width="34" height="11" rx="5" fill="#162238" stroke="#38bdf8" stroke-width="2"/><circle cx="40" cy="62.5" r="3" fill="#38bdf8"/><path d="M31 38L23 14a4.2 4.2 0 0 1 8-2.6L38 34L46 11.4a4.2 4.2 0 0 1 8 2.6L46 38z" fill="url(#rps)" stroke="#784c0a" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 44c0-7 6-11 18-11s18 4 18 11c0 8-5 13-14 13H34c-8 0-12-5-12-13z" fill="url(#rps)" stroke="#784c0a" stroke-width="1.8"/><rect x="40" y="34" width="7.5" height="13" rx="3.7" fill="#d9ab47" stroke="#784c0a" stroke-width="1.5"/><rect x="47.5" y="36" width="7.5" height="12" rx="3.7" fill="#d9ab47" stroke="#784c0a" stroke-width="1.5"/></svg>'
  };
  window.__rpsSvg = RPS_SVG;
  var RPS_NAMES = { r: 'Камень', p: 'Бумага', s: 'Ножницы' };

  if (typeof G !== 'undefined' && G.rps) {
    G.rps.r = function () {
      var mv = 'r';
      var winMult = (2 * (1 - edge() / 100)).toFixed(2);
      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="rps-arena">' +
            '<div class="rps-side mine" id="rps-me">' +
              '<div class="rps-hand" id="rps-mh">' + RPS_SVG.r + '</div>' +
              '<small>Ты · <b id="rps-ml">Камень</b></small>' +
            '</div>' +
            '<div class="rps-vs" id="rps-vs">VS</div>' +
            '<div class="rps-side bot" id="rps-bot">' +
              '<div class="rps-hand" id="rps-bh">' + RPS_SVG.r + '</div>' +
              '<small>Бот · <b id="rps-bl">?</b></small>' +
            '</div>' +
          '</div>' +
          '<div class="rps-pick" id="hp">' +
            ['r', 'p', 's'].map(function (k) {
              return '<button data-m="' + k + '"' + (k === 'r' ? ' class="on"' : '') + '>' + RPS_SVG[k] + '<span>' + RPS_NAMES[k] + '</span></button>';
            }).join('') +
          '</div>' +
          betBox() +
          '<button class="go" id="go">⚡ ИГРАТЬ · x' + winMult + '</button>' +
          '<div class="msg" id="m"></div>' +
        '</div>';

      $$('#hp button').forEach(function (b) {
        b.onclick = function () {
          if (busy) return;
          mv = b.dataset.m;
          $$('#hp button').forEach(function (x) { x.classList.toggle('on', x === b); });
          $('#rps-mh').innerHTML = RPS_SVG[mv];
          $('#rps-ml').textContent = RPS_NAMES[mv];
          snd('click');
        };
      });

      $('#go').onclick = function () {
        play(async function () {
          var b = bet();
          var meS = $('#rps-me'), botS = $('#rps-bot'), vs = $('#rps-vs');
          $('#m').textContent = '';
          $('#m').className = 'msg';
          meS.className = 'rps-side mine';
          botS.className = 'rps-side bot';
          $('#rps-mh').innerHTML = RPS_SVG.r;
          $('#rps-bh').innerHTML = RPS_SVG.r;
          $('#rps-bl').textContent = '…';

          var r = await api('rps', { bet: b, move: mv });
          void meS.offsetWidth;
          meS.classList.add('sh');
          botS.classList.add('sh');

          var words = ['РАЗ…', 'ДВА…', 'ТРИ!'];
          for (var i = 0; i < 3; i++) {
            if (vs) vs.textContent = words[i];
            snd('tick');
            await Z(410);
          }

          meS.classList.remove('sh');
          botS.classList.remove('sh');
          $('#rps-mh').innerHTML = RPS_SVG[mv];
          $('#rps-bh').innerHTML = RPS_SVG[r.bot];
          $('#rps-ml').textContent = RPS_NAMES[mv];
          $('#rps-bl').textContent = RPS_NAMES[r.bot];
          if (vs) vs.textContent = r.res === 'win' ? '🏆' : r.res === 'lose' ? '💥' : '🤝';

          if (r.res === 'win') {
            meS.classList.add('win');
            botS.classList.add('lose');
          } else if (r.res === 'lose') {
            botS.classList.add('win');
            meS.classList.add('lose');
          }
          await Z(320);
          if (r.res === 'draw') {
            $('#m').className = 'msg';
            $('#m').textContent = 'Ничья! Ставка возвращена';
            snd('click');
          } else {
            res('#m', r.win, b);
          }
        });
      };
    };
  }

  /* =============== 8. БЛЭКДЖЕК: КРУПНЫЕ АНИМИРОВАННЫЕ КАРТЫ С КОРОНАМИ И 3D-ПЕРЕВОРОТОМ =============== */
  if (typeof G !== 'undefined' && G.blackjack) {
    var SUITS = ['♠', '♥', '♦', '♣'];
    var rankStr = function (r) { return r === 1 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r); };
    var makeCardHTML = function (c, delayMs, isFlip) {
      var isRed = c.s === 1 || c.s === 2;
      var rk = rankStr(c.r), st = SUITS[c.s];
      var isFace = c.r === 1 || c.r >= 11;
      var crown = c.r >= 11 ? '<small>👑</small>' : c.r === 1 ? '<small>★</small>' : '';
      return '<div class="bj-card' + (isRed ? ' rd' : '') + (isFlip ? ' flip-in' : '') + '" style="animation-delay:' + (delayMs || 0) + 'ms">' +
        '<div class="c-tl"><span class="c-rk">' + rk + '</span><span class="c-st">' + st + '</span></div>' +
        '<div class="c-mid">' + crown + '<span>' + (isFace && c.r >= 11 ? rk + st : st) + '</span></div>' +
        '<div class="c-br"><span class="c-rk">' + rk + '</span><span class="c-st">' + st + '</span></div>' +
      '</div>';
    };

    G.blackjack.r = function () {
      var MS = { win: 'Победа!', blackjack: 'Блэкджек! Выплата x2.5', push: 'Ничья · ставка возвращена', lose: 'Перебор / Дилер старше' };
      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="bj-table">' +
            '<div class="bj-zone">' +
              '<div class="bj-head"><span>Дилер</span><span class="bj-score" id="dv">?</span></div>' +
              '<div class="bj-hand" id="dh"></div>' +
            '</div>' +
            '<div class="bj-mark">✦ BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17 ✦</div>' +
            '<div class="bj-zone">' +
              '<div class="bj-hand" id="ph"></div>' +
              '<div class="bj-head" style="margin-top:8px;margin-bottom:0"><span>Твоя рука</span><span class="bj-score" id="pv">0</span></div>' +
            '</div>' +
          '</div>' +
          '<div id="bb">' + betBox() + '<button class="go" id="go">🃏 РАЗДАТЬ КАРТЫ</button></div>' +
          '<div id="ba" hidden>' +
            '<div class="opt">' +
              '<button id="hit">➕ Ещё карту</button>' +
              '<button id="std">✋ Хватит</button>' +
              '<button id="dbl">⚡ Удвоить x2</button>' +
            '</div>' +
          '</div>' +
          '<div class="msg" id="m"></div>' +
        '</div>';

      var setScoreBadge = function (id, val) {
        var el = $(id);
        if (!el) return;
        el.textContent = val;
        el.className = 'bj-score' + (val === 21 ? ' ok' : val > 21 ? ' bad' : '');
      };

      var renderActive = function (v) {
        $('#dh').innerHTML = makeCardHTML(v.dealer[0], 0, false) + '<div class="bj-card bk" style="animation-delay:90ms"></div>';
        $('#ph').innerHTML = v.player.map(function (c, i) { return makeCardHTML(c, i * 80, false); }).join('');
        setScoreBadge('#pv', v.pv);
        setScoreBadge('#dv', '?');
        $('#bb').hidden = true;
        $('#ba').hidden = false;
        $('#dbl').hidden = v.player.length > 2;
        $('#m').textContent = '';
        $('#m').className = 'msg';
        snd('card');
      };

      var finishRound = async function (v) {
        $('#ph').innerHTML = v.player.map(function (c) { return makeCardHTML(c, 0, false); }).join('');
        setScoreBadge('#pv', v.pv);
        $('#ba').hidden = true;

        $('#dh').innerHTML = makeCardHTML(v.dealer[0], 0, false) + '<div class="bj-card bk"></div>';
        await Z(350);

        for (var k = 2; k <= v.dealer.length; k++) {
          $('#dh').innerHTML = v.dealer.slice(0, k).map(function (c, idx) {
            return makeCardHTML(c, 0, idx === k - 1);
          }).join('');
          snd('card');
          await Z(480);
        }

        setScoreBadge('#dv', v.dv);
        $('#bb').hidden = false;
        var m = $('#m'), w = v.win > 0 && v.res !== 'push';
        m.className = 'msg ' + (w ? 'win' : v.res === 'push' ? '' : 'lose');
        m.textContent = MS[v.res] + (w ? ' · +' + fm(v.win) + ' 🪙' : '');
        hap(w ? 'success' : 'error');
        if (w) { snd('win'); if (v.res === 'blackjack') boom(); } else if (v.res !== 'push') snd('lose');
      };

      var act = function (a, d) {
        play(async function () {
          var r = await api(a, d);
          if (r.bj.done) await finishRound(r.bj);
          else renderActive(r.bj);
        });
      };

      $('#go').onclick = function () { act('bj_start', { bet: bet() }); };
      $('#hit').onclick = function () { act('bj_hit'); };
      $('#std').onclick = function () { act('bj_stand'); };
      $('#dbl').onclick = function () { act('bj_double'); };

      api('resume').then(function (r) { if (r && r.bj) renderActive(r.bj); }).catch(function () {});
    };
  }

  /* =============== 9. КОСТИ: БОЛЬШИЕ 3D-КУБИКИ С РУБИНОВЫМИ ТОЧКАМИ И ЗОНОЙ ВЫИГРЫША =============== */
  if (typeof G !== 'undefined' && G.dice) {
    var PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
    var FACE = [[0, 0], [0, -90], [-90, 0], [90, 0], [0, 90], [0, 180]];

    function buildDiceCube(c) {
      var h = '';
      for (var f = 1; f <= 6; f++) {
        h += '<div class="cf4 g' + f + '">';
        for (var i = 0; i < 9; i++) h += '<i' + (PIP[f].indexOf(i) > -1 ? ' class="p"' : '') + '></i>';
        h += '</div>';
      }
      return '<div class="dz ' + c + '"><div class="sd"></div><div class="sc"><div class="cb4">' + h + '</div></div></div>';
    }

    G.dice.r = function () {
      var mode = 'under', t = 7, st = [[0, 0], [0, 0]];
      var ways = function (s) { return 6 - Math.abs(s - 7); };
      var calc = function (m, s) {
        var c = 0;
        for (var x = 2; x <= 12; x++) {
          if (m === 'under' ? x < s : m === 'over' ? x > s : x === s) c += ways(x);
        }
        var mu = c ? (36 / c) * (1 - edge() / 100) : 0;
        return { c: c, mu: mu, ok: c > 0 && mu >= 1.02 };
      };

      var sumsHtml = '';
      for (var s = 2; s <= 12; s++) sumsHtml += '<button data-s="' + s + '">' + s + '</button>';

      $('#gbody').innerHTML =
        '<div class="card">' +
          '<div class="dc-stage tbl">' +
            '<div class="dc-badge" id="roll">🎲 Брось кубики</div>' +
            buildDiceCube('a') +
            buildDiceCube('b') +
          '</div>' +
          '<div class="opt" id="md">' +
            '<button class="on" data-m="under">▼ Меньше</button>' +
            '<button data-m="exact">🎯 Ровно</button>' +
            '<button data-m="over">▲ Больше</button>' +
          '</div>' +
          '<div class="dc-sums" id="sm">' + sumsHtml + '</div>' +
          '<div style="text-align:center;margin:6px 0 10px;font-size:13.5px" id="info"></div>' +
          betBox() +
          '<button class="go" id="go">🎲 БРОСИТЬ КУБИКИ</button>' +
          '<div class="msg" id="m"></div>' +
        '</div>';

      var info = function () {
        if (!calc(mode, t).ok) t = 7;
        $$('#sm button').forEach(function (b) {
          var s = +b.dataset.s;
          var inZone = mode === 'under' ? s < t : mode === 'over' ? s > t : s === t;
          b.disabled = !calc(mode, s).ok;
          b.classList.toggle('on', s === t);
          b.classList.toggle('win-zone', inZone && s !== t);
          b.classList.remove('rolled');
        });
        var r = calc(mode, t);
        $('#info').innerHTML =
          'Сумма <b>' + (mode === 'under' ? 'меньше ' : mode === 'over' ? 'больше ' : 'ровно ') + t + '</b>' +
          ' · шанс <b style="color:#4ee6a0">' + (r.c / 36 * 100).toFixed(1) + '%</b>' +
          ' · выплата <b style="color:#f6dd9b">x' + r.mu.toFixed(2) + '</b>';
      };
      info();

      $$('#sm button').forEach(function (b) {
        b.onclick = function () { t = +b.dataset.s; snd('click'); info(); };
      });
      sel('#md', function (b) { mode = b.dataset.m; snd('click'); info(); });

      $('#go').onclick = function () {
        play(async function () {
          var b = bet();
          $('#m').textContent = '';
          $('#m').className = 'msg';
          $('#roll').textContent = '🎲 Бросок…';
          $$('#sm button').forEach(function (btn) { btn.classList.remove('rolled'); });
          snd('click');

          var r = await api('dice', { bet: b, mode: mode, target: t });
          var ds = [r.d1, r.d2];

          $$('.dz').forEach(function (z) { z.classList.remove('thr'); void z.offsetWidth; z.classList.add('thr'); });
          $$('.cb4').forEach(function (c, i) {
            var k = ds[i] - 1;
            st[i][0] += 1440;
            st[i][1] += 1440 + i * 360;
            c.style.transform = 'rotateX(' + (st[i][0] + FACE[k][0] - 18) + 'deg) rotateY(' + (st[i][1] + FACE[k][1] + 22) + 'deg)';
          });

          setTimeout(function () { snd('tick'); }, 650);
          setTimeout(function () { snd('tick'); }, 1150);
          setTimeout(function () { snd('tick'); }, 1650);

          await Z(2350);
          var el = $('#roll');
          el.textContent = '🎲 ' + r.d1 + ' + ' + r.d2 + ' = ' + r.sum;
          var sumBtn = $('#sm button[data-s="' + r.sum + '"]');
          if (sumBtn) sumBtn.classList.add('rolled');
          res('#m', r.win, b);
        });
      };
    };
  }
})();
