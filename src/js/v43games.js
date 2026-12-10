/* v43: прорисованный револьвер и «Русская рулетка», новая 3D-монетка. */
;(function () {
  'use strict';
  var V = window.V43, E = V.E, fm = V.fm, anim = V.anim, buzz = V.buzz, Z = V.Z;

  /* ===================== РЕВОЛЬВЕР (вид сбоку) ===================== */
  V.revolverSvg = function (id) {
    var u = 'rv' + id;
    return '<svg class="gun43" viewBox="0 0 340 172" aria-hidden="true"><defs>' +
      '<linearGradient id="' + u + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fa"/><stop offset=".35" stop-color="#aeb7c1"/><stop offset=".62" stop-color="#56606b"/><stop offset="1" stop-color="#9aa4ae"/></linearGradient>' +
      '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6672"/><stop offset=".5" stop-color="#2a3038"/><stop offset="1" stop-color="#14181d"/></linearGradient>' +
      '<linearGradient id="' + u + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6dce2"/><stop offset=".45" stop-color="#7b8590"/><stop offset="1" stop-color="#2c333b"/></linearGradient>' +
      '<linearGradient id="' + u + 'w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5622e"/><stop offset=".5" stop-color="#6e3a17"/><stop offset="1" stop-color="#3f1f0b"/></linearGradient>' +
      '<pattern id="' + u + 'k" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 3h6M3 0v6" stroke="#2a1306" stroke-width=".9" opacity=".55"/></pattern>' +
      '<radialGradient id="' + u + 'f"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff3a6"/><stop offset=".55" stop-color="#ffab2e"/><stop offset="1" stop-color="#ff4d00" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<g class="gbody43">' +
      '<rect x="150" y="57" width="168" height="19" rx="3" fill="url(#' + u + 's)"/>' +
      '<rect x="150" y="51" width="162" height="7" rx="2" fill="url(#' + u + 'b)"/>' +
      '<path d="M303 51l4-7h5l1 7z" fill="#2a3038"/>' +
      '<rect x="158" y="76" width="106" height="10" rx="5" fill="url(#' + u + 'b)"/><circle cx="262" cy="81" r="4" fill="#9aa4ae"/>' +
      '<path d="M86 47h68v10H96l-6 6z" fill="url(#' + u + 'b)"/>' +
      '<g class="cyl43"><rect x="100" y="52" width="52" height="46" rx="7" fill="url(#' + u + 'c)"/>' +
      '<path class="flute43" d="M104 61h44M104 75h44M104 89h44" stroke="#3b434c" stroke-width="5" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M104 56h44" stroke="#fff" stroke-width="1.4" opacity=".6"/></g>' +
      '<path d="M88 56h12v42h50v-6h10v14l-38 5H96l-8-6z" fill="url(#' + u + 'b)"/>' +
      '<g class="ham43"><path d="M92 62L78 44l-11-5 3 8 15 18z" fill="url(#' + u + 's)" stroke="#1d2126" stroke-width="1.2"/><path d="M68 40l-3-3 4-1 4 3z" fill="#1d2126"/></g>' +
      '<path d="M96 106l28 3-4 41c-1 9-6 13-15 13l-26-2c-9-1-12-7-10-15l14-40z" fill="url(#' + u + 'w)"/>' +
      '<path d="M96 106l28 3-4 41c-1 9-6 13-15 13l-26-2c-9-1-12-7-10-15l14-40z" fill="url(#' + u + 'k)"/>' +
      '<circle cx="101" cy="132" r="4.5" fill="#d8b45a" stroke="#6b4b14"/>' +
      '<path d="M114 106c1 22 12 28 26 24 9-3 11-12 10-25" fill="none" stroke="url(#' + u + 'b)" stroke-width="5" stroke-linecap="round"/>' +
      '<path class="trg43" d="M129 106c-3 8-1 15 5 19" fill="none" stroke="#c9d1d9" stroke-width="3.4" stroke-linecap="round"/>' +
      '</g>' +
      '<g class="flash43"><circle cx="328" cy="66" r="24" fill="url(#' + u + 'f)"/><path d="M318 66l34-10-14 10 16 8-36-3z" fill="#ffe36b"/><path d="M318 66l26-22-8 18z M318 66l24 24-12-14z" fill="#ffb02e"/></g>' +
      '<g class="smoke43"><circle cx="330" cy="62" r="8"/><circle cx="340" cy="56" r="11"/><circle cx="326" cy="50" r="7"/></g>' +
      '</svg>';
  };
  /* ===================== БАРАБАН (вид спереди) ===================== */
  V.drumSvg = function (id) {
    var u = 'dr' + id, ch = '';
    for (var i = 0; i < 6; i++) { var a = (i * 60 - 90) * Math.PI / 180, x = 50 + 28 * Math.cos(a), y = 50 + 28 * Math.sin(a); ch += '<g class="ch43" data-i="' + i + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="11" fill="#0b0d10" stroke="#5e6771" stroke-width="1.6"/><circle class="bul43" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8.4" fill="url(#' + u + 'g)"/><circle class="pri43" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4" fill="#e9c66c" stroke="#8a5d14" stroke-width=".8"/><path class="spent43" d="M' + (x - 5).toFixed(1) + ' ' + (y - 5).toFixed(1) + 'l10 10m0-10l-10 10" stroke="#59636e" stroke-width="2"/></g>'; }
    return '<svg viewBox="0 0 100 100" class="drum43"><defs><radialGradient id="' + u + 'g" cx=".38" cy=".35"><stop offset="0" stop-color="#fff2b8"/><stop offset=".45" stop-color="#e0a93c"/><stop offset="1" stop-color="#7d4d0c"/></radialGradient><radialGradient id="' + u + 's" cx=".4" cy=".3"><stop offset="0" stop-color="#e9eef3"/><stop offset=".6" stop-color="#7d8792"/><stop offset="1" stop-color="#363d45"/></radialGradient></defs>' +
      '<path d="M50 3l5 6h-10z" fill="#ff5a4d"/><g class="rot43"><circle cx="50" cy="50" r="46" fill="url(#' + u + 's)" stroke="#2a3038" stroke-width="2"/>' +
      [0, 1, 2, 3, 4, 5].map(function (i) { var a = (i * 60 - 60) * Math.PI / 180; return '<circle cx="' + (50 + 43 * Math.cos(a)).toFixed(1) + '" cy="' + (50 + 43 * Math.sin(a)).toFixed(1) + '" r="5" fill="#3b434c"/>'; }).join('') +
      ch + '<circle cx="50" cy="50" r="8" fill="#2a3038" stroke="#9aa4ae" stroke-width="1.5"/><circle cx="50" cy="50" r="3" fill="#c9d1d9"/></g></svg>';
  };
  // o: { loaded:[...]|null, bullet: n|null, spent: n, at: n }
  V.drumSet = function (wrap, o) {
    if (!wrap) return; var svg = wrap.querySelector('.drum43'); if (!svg) return;
    svg.querySelectorAll('.ch43').forEach(function (g) {
      var i = +g.dataset.i, loaded = o.loaded ? o.loaded.indexOf(i) > -1 : o.bullet === i, spent = (o.spentList ? o.spentList.indexOf(i) > -1 : o.spent != null && i < o.spent) && !loaded;
      g.classList.toggle('on', loaded); g.classList.toggle('sp', spent); g.classList.toggle('unk', !loaded && !spent && !o.loaded && o.bullet == null);
    });
    var at = o.at != null ? o.at : o.spent || 0, r = svg.querySelector('.rot43');
    r.style.transform = 'rotate(' + (-at * 60) + 'deg)';
  };
  V.drumSpin = function (wrap, to, ms) {
    var r = wrap && wrap.querySelector('.rot43'); if (!r) return Promise.resolve();
    var from = parseFloat((r.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0, end = to == null ? from - 720 - 60 * Math.floor(Math.random() * 6) : -(Math.ceil(Math.abs(from) / 360) + 3) * 360 - to * 60;
    r.style.transform = 'rotate(' + end + 'deg)';
    return anim(r, [{ transform: 'rotate(' + from + 'deg)' }, { transform: 'rotate(' + end + 'deg)' }], { duration: ms || 1400, easing: 'cubic-bezier(.12,.7,.2,1)' });
  };
  // курок, вспышка, дым, тряска
  V.shotFx = function (gunWrap, fired, target, spin) {
    if (!gunWrap) return Promise.resolve();
    var ham = gunWrap.querySelector('.ham43'), trg = gunWrap.querySelector('.trg43'), fl = gunWrap.querySelector('.flash43'), sm = gunWrap.querySelector('.smoke43'), cyl = gunWrap.querySelector('.flute43');
    var bang = gunWrap.querySelector('.rvbang43') || gunWrap.parentNode.querySelector('.rvbang43'), click = gunWrap.querySelector('.rvclick43') || gunWrap.parentNode.querySelector('.rvclick43');
    anim(ham, [{ transform: 'rotate(0)' }, { transform: 'rotate(-26deg)', offset: .55 }, { transform: 'rotate(-26deg)', offset: .8 }, { transform: 'rotate(0)' }], { duration: 760, easing: 'ease-in' });
    anim(trg, [{ transform: 'none' }, { transform: 'translateX(-4px)', offset: .85 }, { transform: 'none' }], { duration: 760 });
    anim(cyl, [{ opacity: .7 }, { opacity: .15 }, { opacity: .7 }], { duration: 520, easing: 'ease-out' });
    return Z(spin ? 160 : 700).then(function () {
      if (fired) {
        fl.style.opacity = 1; anim(fl, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 1, offset: .3 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 420 }).then(function () { fl.style.opacity = 0; });
        anim(sm, [{ opacity: .9, transform: 'translate(0,0) scale(.6)' }, { opacity: 0, transform: 'translate(24px,-30px) scale(2.2)' }], { duration: 1600, easing: 'ease-out' });
        anim(gunWrap.querySelector('.gun43'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg) translateX(-10px)' }, { transform: 'none' }], { duration: 420 });
        if (target) { target.classList.add('hit43'); anim(target, [{ transform: 'translate(0,0)' }, { transform: 'translate(-9px,4px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'translate(-5px,2px)' }, { transform: 'none' }], { duration: 480 }); }
        var f = document.createElement('div'); f.className = 'redfl43'; document.body.appendChild(f); setTimeout(function () { f.remove(); }, 900);
        if (bang) { bang.classList.remove('on'); void bang.offsetWidth; bang.classList.add('on'); }
        try { snd('lose'); } catch (e) {} buzz('err');
      } else {
        if (click) { click.classList.remove('on'); void click.offsetWidth; click.classList.add('on'); }
        try { snd('tick'); } catch (e) {} buzz('light');
      }
    });
  };

  /* ===================== РУССКАЯ РУЛЕТКА (соло) ===================== */
  G.sector = G.sector || { t: 'Русская рулетка', i: '🔫', d: '' };
  G.sector.t = 'Русская рулетка'; G.sector.i = '🔫'; G.sector.d = 'револьвер · до x5.8';
  G.sector.r = function () {
    var k = 1, busy = false, edge = (cfg.edge == null ? 3 : cfg.edge);
    var mult = function (n) { return Math.floor(6 / (6 - n) * (1 - edge / 100) * 100) / 100; };
    var STEPS = ['Заряжаем', 'Крутим барабан', 'Взводим курок', 'Выстрел'];
    var root = $('#gbody');
    root.innerHTML = '<div class="card rr43"><div class="rrstage43"><div class="rrspot43"></div>' +
      '<ol class="rrsteps44">' + STEPS.map(function (t, i) { return '<li data-s="' + i + '"><i>' + (i + 1) + '</i>' + t + '</li>'; }).join('') + '</ol>' +
      '<div class="rrgun44">' + V.revolverSvg('solo') + '</div><div class="rrdrum43"><div class="rrmark44">▼</div>' + V.drumSvg('solo') + '</div>' +
      '<div class="rrcount44" id="rrc"></div><div class="rvbang43">БАХ!</div><div class="rvclick43">щёлк</div><div class="rrheart43"></div>' +
      '<div class="rrres44" id="rrres"></div></div>' +
      '<div class="rrodds44" id="rro"></div>' +
      '<div class="rrsel43" id="rrk">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-k="' + n + '"' + (n === 1 ? ' class="on"' : '') + '><b>' + '•'.repeat(n) + '</b><span>' + n + ' патр.</span><small>x' + mult(n) + '</small></button>'; }).join('') + '</div>' +
      '<div class="rrinfo43" id="rri"></div>' + betBox() + '<button class="go" id="go">\uD83D\uDD2B Зарядить и нажать на курок</button><div class="msg" id="m" aria-live="polite"></div></div>';
    var wrap = root.querySelector('.rrstage43'), drum = root.querySelector('.rrdrum43'), cnt = root.querySelector('#rrc'), resB = root.querySelector('#rrres');
    var step = function (i) { root.querySelectorAll('.rrsteps44 li').forEach(function (li) { var n = +li.dataset.s; li.className = n < i ? 'done' : n === i ? 'on' : ''; }); };
    var odds = function () {
      var live = Math.round((6 - k) / 6 * 100);
      root.querySelector('#rro').innerHTML = '<div class="rrbar44"><i style="width:' + live + '%"></i><b style="width:' + (100 - live) + '%"></b></div><div class="rrlg44"><span class="ok">выжить ' + live + '%</span><span class="no">выстрел ' + (100 - live) + '%</span></div>';
      root.querySelector('#rri').innerHTML = 'Патронов: <b>' + k + '</b> из 6 · выплата, если выживешь: <b>x' + mult(k) + '</b>';
    };
    V.drumSet(drum, { loaded: [], at: 0 }); odds(); step(-1);
    root.querySelectorAll('#rrk button').forEach(function (b) { b.onclick = function () { if (busy) return; k = +b.dataset.k; root.querySelectorAll('#rrk button').forEach(function (x) { x.classList.toggle('on', x === b); }); odds(); V.drumSet(drum, { loaded: Array.from({ length: k }, function (_, i) { return i; }), at: 0 }); buzz(); }; });
    var go = root.querySelector('#go');
    go.onclick = function () {
      play(async function () {
        if (busy) return; busy = true; go.disabled = true; var b = bet(); var m = $('#m'); m.className = 'msg'; m.textContent = '';
        resB.className = 'rrres44'; resB.innerHTML = '';
        try { RS.set('rr43', true); } catch (e) {}
        try {
          var v = await api('sector', { bet: b, bullets: k });
          var actor=wrap.querySelector('.actor49'); if(!actor){wrap.insertAdjacentHTML('beforeend', V.actor49()); actor=wrap.querySelector('.actor49');} actor.dataset.mood='wait';
          wrap.classList.remove('dead43', 'alive43','hit43'); drum.classList.remove('closed43'); V.drumSet(drum, { loaded: [], at: 0 }); drum.querySelector('.rot43').style.transform = 'rotate(0deg)';
          step(0); drum.classList.add('big44');
          for (var i = 0; i < v.loaded.length; i++) { await Z(calmMs(260)); V.drumSet(drum, { loaded: v.loaded.slice(0, i + 1), at: 0 }); try { snd('tick'); } catch (e) {} buzz(); }
          await Z(calmMs(350)); step(1); drum.classList.add('closed43'); try { snd('reel'); } catch (e) {}
          await V.drumSpin(drum, v.chamber, calmMs(1700)); drum.classList.remove('big44');
          step(2); wrap.classList.add('tense43', 'aim44'); var ham = wrap.querySelector('.ham43');
          var cock = ham && ham.animate && !calm() ? ham.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-26deg)' }], { duration: 380, fill: 'forwards', easing: 'ease-in' }) : null;
          for (var c = 3; c >= 1; c--) { cnt.textContent = c; cnt.classList.remove('on'); void cnt.offsetWidth; cnt.classList.add('on'); try { snd('tick'); } catch (e) {} await Z(calmMs(560)); }
          cnt.textContent = ''; wrap.classList.remove('tense43'); step(3);
          if (cock) cock.cancel(); await V.shotFx(wrap, v.fired, wrap, true); actor.dataset.mood=v.fired?'dead':'joy'; drum.classList.remove('closed43'); await Z(calmMs(500));
          wrap.classList.remove('aim44'); wrap.classList.add(v.fired ? 'dead43' : 'alive43'); step(4);
          resB.className = 'rrres44 on ' + (v.fired ? 'lose' : 'win');
          resB.innerHTML = v.fired ? '<b>\uD83D\uDCA5 Выстрел</b><small>−' + fm(b) + ' \uD83E\uDE99 · патрон был в каморе ' + (v.chamber + 1) + '</small>' : '<b>\uD83D\uDE2E\u200D\uD83D\uDCA8 Пусто — выжил!</b><small>x' + v.mult + ' · +' + fm(v.win - b) + ' \uD83E\uDE99</small>';
          res('#m', v.win, b);
          hist(v.fired);
        } finally { busy = false; go.disabled = false; try { RS.set('rr43', false); } catch (e) {} }
      });
    };
    var h = []; try { h = JSON.parse(localStorage.getItem('rr43h') || '[]'); } catch (e) {}
    var hb = document.createElement('div'); hb.className = 'hist43'; root.querySelector('.card').appendChild(hb);
    var paintH = function () { hb.innerHTML = h.length ? '<small>Последние:</small>' + h.map(function (x) { return '<i class="' + (x ? 'l' : 'w') + '">' + (x ? '\uD83D\uDCA5' : '✓') + '</i>'; }).join('') : ''; };
    function hist(f) { h.unshift(f ? 1 : 0); h = h.slice(0, 12); try { localStorage.setItem('rr43h', JSON.stringify(h)); } catch (e) {} paintH(); }
    paintH();
  };
  function calmMs(x) { return document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(150, x) : x; }

  /* ===================== МОНЕТКА «КОРОНА ИЛИ ПИКА» ===================== */
  // Детальная золотая монета: рифлёный гурт, бусинный ободок, лучи, надпись по кругу, рельефный герб с бликом.
  function face(heads, u) {
    var t = heads ? '★ КОРОНА ★ ROYAL SPIN ★ КОРОНА ★ ROYAL SPIN ' : '★ ПИКА ★ ROYAL SPIN ★ ПИКА ★ ROYAL SPIN ';
    var g1 = heads ? ['#fff7d6', '#f6d272', '#d29a2e', '#7c4f0e'] : ['#f3f6fa', '#cfd6df', '#8d97a3', '#3f4751'];
    var ink = heads ? '#6b4512' : '#2f3640', mid = heads ? '#a87526' : '#6c7682';
    var reed = '', beads = '', rays = '';
    for (var i = 0; i < 90; i++) reed += '<line x1="50" y1="1.2" x2="50" y2="4.4" transform="rotate(' + i * 4 + ' 50 50)"/>';
    for (var j = 0; j < 48; j++) { var a = j * 7.5 * Math.PI / 180; beads += '<circle cx="' + (50 + 39.5 * Math.sin(a)).toFixed(2) + '" cy="' + (50 - 39.5 * Math.cos(a)).toFixed(2) + '" r="1.05"/>'; }
    for (var k = 0; k < 24; k++) rays += '<path d="M50 50L48.6 13h2.8z" transform="rotate(' + k * 15 + ' 50 50)"/>';
    var emb = heads
      ? '<path d="M27 61l-5-25 12 10 7-17 9 13 9-13 7 17 12-10-5 25z" fill="url(#' + u + 'e)" stroke="' + ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<rect x="27" y="61" width="46" height="8" rx="2" fill="url(#' + u + 'e)" stroke="' + ink + '" stroke-width="1.4"/>' +
        '<path d="M30 65h40" stroke="' + ink + '" stroke-width=".8" stroke-dasharray="2 2"/>' +
        '<circle cx="22" cy="35" r="3.3" fill="#fff4c4" stroke="' + ink + '" stroke-width=".9"/><circle cx="41" cy="28.5" r="3" fill="#fff4c4" stroke="' + ink + '" stroke-width=".9"/><circle cx="50" cy="22" r="3.6" fill="#fff4c4" stroke="' + ink + '" stroke-width=".9"/><circle cx="59" cy="28.5" r="3" fill="#fff4c4" stroke="' + ink + '" stroke-width=".9"/><circle cx="78" cy="35" r="3.3" fill="#fff4c4" stroke="' + ink + '" stroke-width=".9"/>' +
        '<circle cx="50" cy="52" r="4.4" fill="#d3263a" stroke="' + ink + '" stroke-width="1"/><circle cx="48.7" cy="50.6" r="1.4" fill="#ffb3bd"/>' +
        '<circle cx="36" cy="55" r="2.6" fill="#2a8ad8" stroke="' + ink + '" stroke-width=".8"/><circle cx="64" cy="55" r="2.6" fill="#22a36b" stroke="' + ink + '" stroke-width=".8"/>'
      : '<path d="M50 18c9 12 25 20 25 34 0 9-7 14-14 14-5 0-8-2-10-5 1 7 4 11 9 14H40c5-3 8-7 9-14-2 3-5 5-10 5-7 0-14-5-14-14 0-14 16-22 25-34z" fill="url(#' + u + 'e)" stroke="' + ink + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M41 40c3-5 6-8 9-12" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7" fill="none"/>' +
        '<path d="M30 80h40" stroke="' + ink + '" stroke-width="1.2"/><circle cx="50" cy="51" r="2.4" fill="' + ink + '" opacity=".35"/>';
    return '<svg viewBox="0 0 100 100" class="cfsvg44"><defs>' +
      '<radialGradient id="' + u + 'g" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="' + g1[0] + '"/><stop offset=".38" stop-color="' + g1[1] + '"/><stop offset=".78" stop-color="' + g1[2] + '"/><stop offset="1" stop-color="' + g1[3] + '"/></radialGradient>' +
      '<linearGradient id="' + u + 'e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe8"/><stop offset=".45" stop-color="' + g1[1] + '"/><stop offset="1" stop-color="' + g1[2] + '"/></linearGradient>' +
      '<radialGradient id="' + u + 'r" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></radialGradient>' +
      '<path id="' + u + 'p" d="M50 15.5a34.5 34.5 0 1 1-.1 0"/></defs>' +
      '<circle cx="50" cy="50" r="49.5" fill="' + g1[3] + '"/><circle cx="50" cy="50" r="48" fill="url(#' + u + 'g)"/>' +
      '<g stroke="' + ink + '" stroke-width=".9" opacity=".55">' + reed + '</g>' +
      '<circle cx="50" cy="50" r="44.2" fill="url(#' + u + 'g)" stroke="' + mid + '" stroke-width="1.4"/>' +
      '<g fill="' + ink + '" opacity=".55">' + beads + '</g>' +
      '<circle cx="50" cy="50" r="31" fill="url(#' + u + 'g)" stroke="' + mid + '" stroke-width="1.1"/>' +
      '<g fill="#fff" opacity=".12">' + rays + '</g>' +
      '<text font-size="6.2" font-weight="800" letter-spacing=".9" fill="' + ink + '" font-family="Georgia,serif"><textPath href="#' + u + 'p">' + t + '</textPath></text>' +
      '<g transform="translate(.8,1.8)" opacity=".38">' + emb.replace(/url\(#[^)]+\)/g, ink).replace(/fill="#(fff4c4|d3263a|2a8ad8|22a36b|ffb3bd|fff)"/g, 'fill="' + ink + '"') + '</g>' + emb +
      '<circle cx="50" cy="50" r="48" fill="url(#' + u + 'r)"/><ellipse cx="34" cy="24" rx="20" ry="9" fill="#fff" opacity=".18" transform="rotate(-28 34 24)"/></svg>';
  }
  V.coinFace = face;
  G.flip.t = 'Корона или Пика'; G.flip.d = 'монетка · x2';
  G.flip.r = function () {
    var side = 'heads', ang = 0, root = $('#gbody'), h = [];
    try { h = JSON.parse(localStorage.getItem('cf43h') || '[]'); } catch (e) {}
    var edge = Array.from({ length: 11 }, function (_, i) { return '<i style="transform:translateZ(' + i - 5 + 'px)"></i>'; }).join('');
    root.innerHTML = '<div class="card cf43"><div class="cfstage43"><div class="cfglow43"></div><div class="cfshadow43"></div><small class="cfhint50">Проведи по монете, чтобы повернуть</small><div class="cflift43" role="button" aria-label="Осмотреть монету. Стрелки — поворот, пробел — переворот."><div class="cfcoin43">' + edge +
      '<div class="cfface43 h">' + face(true, 'cfh') + '</div><div class="cfface43 t">' + face(false, 'cft') + '</div></div></div><div class="cfres43" id="cfr"></div></div>' +
      '<div class="cfpick43" id="cfp"><button data-s="heads" class="on"><span class="mini43">' + face(true, 'cmh') + '</span>Корона</button><button data-s="tails"><span class="mini43">' + face(false, 'cmt') + '</span>Пика</button></div>' +
      '<div class="cfinfo43">Выбери сторону: <b>Корона</b> или <b>Пика</b>. Угадал — выплата <b>x2</b></div>' + betBox() + '<button class="go" id="go">🪙 Подбросить</button><div class="msg" id="m" aria-live="polite"></div><div class="hist43" id="cfhist"></div></div>';
    var coin = root.querySelector('.cfcoin43'), lift = root.querySelector('.cflift43'), shadow = root.querySelector('.cfshadow43'), glow = root.querySelector('.cfglow43'), go = root.querySelector('#go'), rs = root.querySelector('#cfr');
    const card=coin.closest('.card'), stage=coin.closest('.cfstage43'), message=card.querySelector('#m'),
      preview=V.inspectCoin50(lift,coin,card.querySelector('.cfhint50')), inputs=[...card.querySelectorAll('button,input')];
    let playing=false;
    function prepare(){if(!playing){preview.enable(ang);rs.className='cfres43';}}
    card.querySelector('.amt').addEventListener('input',prepare);
    card.querySelectorAll('[data-chip]').forEach(b=>b.addEventListener('click',prepare));
    card.querySelectorAll('#cfp button').forEach(b=>{b.onclick=()=>{if(playing)return;prepare();side=b.dataset.s;card.querySelectorAll('#cfp button').forEach(x=>x.classList.toggle('on',x===b));buzz();};});
    var paintH = function () { root.querySelector('#cfhist').innerHTML = h.length ? '<small>Последние:</small>' + h.map(function (x) { return '<i class="' + x + '" title="' + (x === 'heads' ? 'Корона' : 'Пика') + '">' + (x === 'heads' ? '♛' : '♠') + '</i>'; }).join('') : ''; };
    paintH();
    go.onclick = function () {
      play(async function () {
        if(playing)return; var stake = bet(), selected=side, start=preview.lock(), previous=inputs.map(el=>el.disabled), completed=false; playing=true;inputs.forEach(el=>el.disabled=true); rs.className = 'cfres43'; rs.textContent = '';
        try { RS.set('cf43', true); } catch (e) {}
        try {
          message.className='msg';message.textContent='';
          var v = await api('flip', { side: selected, bet: stake }); if(!card.isConnected||card.closest('[hidden]'))return; stage.classList.add('fly45'); setTimeout(function () { stage.classList.remove('fly45'); }, calm() ? 300 : 3300);
          var turns = 6 + Math.floor(Math.random() * 3), end = Math.ceil(start.x / 360) * 360 + turns * 360 + (v.result === 'tails' ? 180 : 0), D = calm() ? 300 : 3400;
          var KF = [[0, 0, 0, 1], [.1, -90, .12, 1.04], [.26, -230, .36, 1.2], [.4, -262, .52, 1.26], [.56, -220, .7, 1.18], [.74, -90, .9, 1.06], [.84, 0, .985, 1], [.89, -26, 1, 1], [.94, 0, 1, 1], [.97, -6, 1, 1], [1, 0, 1, 1]];
          var wob = function (o) { return o < .82 ? Math.sin(o * 40) * 14 : o < .96 ? Math.sin(o * 60) * 6 * (1 - o) * 8 : 0; };
          await Promise.all([
            anim(lift, KF.map(function (k) { return { offset: k[0], transform: 'translateY(' + k[1] + 'px) scale(' + k[3] + ')' }; }), { duration: D, easing: 'linear' }),
            anim(coin, KF.map(function (k) { return { offset: k[0], transform: 'rotateX(' + (start.x + (end - start.x) * k[2]) + 'deg) rotateY(' + (start.y*(1-k[2])+wob(k[0])) + 'deg)' }; }), { duration: D, easing: 'linear' }),
            anim(shadow, KF.map(function (k) { return { offset: k[0], opacity: .75 + k[1] * .0028, transform: 'scale(' + (1 + k[1] * .0036) + ')' }; }), { duration: D, easing: 'linear' })
          ]);
          ang=end%360;preview.settle(ang);completed=true;if(!card.isConnected||card.closest('[hidden]'))return;
          var won = v.win > 0; glow.className = 'cfglow43 ' + (won ? 'win' : 'lose'); setTimeout(function () { glow.className = 'cfglow43'; }, 1600);
          rs.className = 'cfres43 on ' + (won ? 'win' : 'lose'); rs.textContent = v.result === 'heads' ? '♛ КОРОНА' : '♠ ПИКА';
          coin.classList.add('shine43'); setTimeout(function () { coin.classList.remove('shine43'); }, 900); if (!calm()) { var st = root.querySelector('.cfstage43'); for (var q = 0; q < 14; q++) { var sp = document.createElement('i'); sp.className = 'cfsp45' + (won ? ' w' : ''); sp.style.setProperty('--a', (q * 360 / 14) + 'deg'); sp.style.setProperty('--d', (60 + Math.random() * 60) + 'px'); st.appendChild(sp); setTimeout(function (x) { return function () { x.remove(); }; }(sp), 1100); } }
          res('#m', v.win, stake); try { snd('tick'); } catch (e) {}
          h.unshift(v.result); h = h.slice(0, 14); try { localStorage.setItem('cf43h', JSON.stringify(h)); } catch (e) {} paintH();
        } finally { playing=false; inputs.forEach((el,i)=>el.disabled=previous[i]);if(!completed)preview.enable(ang); try { RS.set('cf43', false); } catch (e) {} }
      });
    };
  };
  function calm() { return document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches; }
})();
