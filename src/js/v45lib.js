/* v45: общая графика игр — прорисованные карты, 3D-кубики, барабаны слотов, рулетка с номерами, колесо с призами,
   башня Плинко, большая монета, руки КНБ и курица на canvas. Используется и в одиночной игре, и в дуэлях. */
;(function () {
  'use strict';
  var V = window.V43 = window.V43 || {};
  var calm = function () { return document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var ani = function (el, fr, op) { if (!el || !el.animate || calm()) return Promise.resolve(); try { return el.animate(fr, op).finished.catch(function () {}); } catch (e) { return Promise.resolve(); } };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var snd1 = function (k, x) { try { snd(k, x); } catch (e) {} };
  var fmt = function (n) { return Number(n || 0).toLocaleString('ru'); };
  var n45 = 0, uid = function (p) { return (p || 'u') + '45x' + (++n45); };
  var S = V.S45 = { calm: calm, ani: ani, wait: wait, uid: uid };

  /* ---------- уникальные id внутри SVG: одинаковые id ломали заливку (лимон в слотах был невидим) ---------- */
  S.uniq = function (svg) {
    if (!svg || svg.indexOf('id="') < 0) return svg;
    var map = {}, pre = uid('i');
    svg = svg.replace(/id="([^"]+)"/g, function (_, id) { map[id] = pre + id; return 'id="' + map[id] + '"'; });
    return svg.replace(/url\(#([^)]+)\)/g, function (m, id) { return map[id] ? 'url(#' + map[id] + ')' : m; }).replace(/href="#([^"]+)"/g, function (m, id) { return map[id] ? 'href="#' + map[id] + '"' : m; });
  };

  /* ===================== КАРТЫ ===================== */
  var SU = ['♠', '♥', '♦', '♣'];
  var RK = function (r) { return r === 1 || r === 14 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r); };
  var PIPS = { 2: [[50, 14], [50, 86]], 3: [[50, 14], [50, 50], [50, 86]], 4: [[27, 14], [73, 14], [27, 86], [73, 86]], 5: [[27, 14], [73, 14], [50, 50], [27, 86], [73, 86]],
    6: [[27, 14], [73, 14], [27, 50], [73, 50], [27, 86], [73, 86]], 7: [[27, 14], [73, 14], [50, 32], [27, 50], [73, 50], [27, 86], [73, 86]],
    8: [[27, 14], [73, 14], [50, 32], [27, 50], [73, 50], [50, 68], [27, 86], [73, 86]], 9: [[27, 14], [73, 14], [27, 38], [73, 38], [50, 50], [27, 62], [73, 62], [27, 86], [73, 86]],
    10: [[27, 14], [73, 14], [50, 26], [27, 38], [73, 38], [27, 62], [73, 62], [50, 74], [27, 86], [73, 86]] };
  function royal(r, red) {
    var robe = red ? '#c22636' : '#24304f', robe2 = red ? '#ffcf5a' : '#e0b34c', hair = r === 'Q' ? '#7a3b12' : r === 'K' ? '#d9d4c7' : '#5b3410';
    var crown = r === 'K' ? '<path d="M21 14l1.6-8 3.6 4.4L30 4l3.8 6.4L37.4 6 39 14z" fill="#f2c94c" stroke="#8a5a0c" stroke-width=".8"/><circle cx="30" cy="9.6" r="1.3" fill="#d3263a"/>'
      : r === 'Q' ? '<path d="M22 14c1-5 4-8 8-8s7 3 8 8z" fill="#f2c94c" stroke="#8a5a0c" stroke-width=".8"/><circle cx="30" cy="7.4" r="1.6" fill="#2a8ad8"/><circle cx="25" cy="10.4" r=".9" fill="#d3263a"/><circle cx="35" cy="10.4" r=".9" fill="#d3263a"/>'
      : '<path d="M21.5 14.5c1.5-6 5-8.5 9.5-8.5 3.5 0 6 2 7.5 5l-1 3.5z" fill="' + robe + '" stroke="#1a1a1a" stroke-width=".6"/><path d="M37 9c3-4 6-5 8-4-2 1-4 3-6 6z" fill="#f6dd9b" stroke="#8a5a0c" stroke-width=".5"/>';
    var beard = r === 'K' ? '<path d="M25.5 22c1 5 3 6.5 4.5 6.5s3.5-1.5 4.5-6.5c-1.5 1.4-3 2-4.5 2s-3-.6-4.5-2z" fill="' + hair + '"/>' : '';
    var curls = r === 'Q' ? '<path d="M22.6 16c-2 4-1.6 8 .8 11M37.4 16c2 4 1.6 8-.8 11" stroke="' + hair + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' : '';
    var half = '<g>' +
      '<path d="M9 42l4-11c3-4 9-6 17-6s14 2 17 6l4 11z" fill="' + robe + '"/>' +
      '<path d="M13 31l8 11M47 31l-8 11" stroke="' + robe2 + '" stroke-width="2"/>' +
      '<path d="M21 27c3 3 6 4 9 4s6-1 9-4l-2-2c-2 2-4.5 3-7 3s-5-1-7-3z" fill="#f6eedb" stroke="' + robe2 + '" stroke-width=".7"/>' +
      '<path d="M24 34h12M26 38h8" stroke="' + robe2 + '" stroke-width="1.2" stroke-dasharray="1.6 1.4"/>' +
      curls + '<ellipse cx="30" cy="18.5" rx="6.4" ry="7" fill="#f6d2ae" stroke="#9c6a43" stroke-width=".6"/>' +
      '<path d="M23.8 16.2c1.5-3.6 3.8-4.8 6.2-4.8s4.7 1.2 6.2 4.8c-2-1.4-4-2-6.2-2s-4.2.6-6.2 2z" fill="' + hair + '"/>' +
      '<circle cx="27.6" cy="18.4" r=".9" fill="#1d1d1d"/><circle cx="32.4" cy="18.4" r=".9" fill="#1d1d1d"/><path d="M28.4 22c1 .7 2.2.7 3.2 0" stroke="#a3402e" stroke-width=".8" fill="none" stroke-linecap="round"/>' +
      beard + crown +
      (r === 'J' ? '<path d="M44 40V20" stroke="#8a5a0c" stroke-width="1.6"/><path d="M44 20l-2.5 3.5h5z" fill="#cfd6df"/>' : r === 'K' ? '<path d="M15 41l3-18" stroke="#e0b34c" stroke-width="1.8"/><path d="M16.6 22l1.4-4 1.4 4z" fill="#e0b34c"/>' : '<circle cx="44" cy="34" r="3" fill="#ff8fb8" stroke="#a3402e" stroke-width=".6"/><path d="M44 37v5" stroke="#3a7d2a" stroke-width="1.2"/>') +
      '</g>';
    return '<svg viewBox="0 0 60 84" class="cdsvg45" aria-hidden="true"><rect x="3" y="3" width="54" height="78" rx="3" fill="' + (red ? '#fff3e6' : '#eef2fb') + '" stroke="#c9a14a" stroke-width="1.4"/>' +
      '<rect x="5.5" y="5.5" width="49" height="73" rx="2" fill="none" stroke="#c9a14a" stroke-width=".5" stroke-dasharray="2 1.5"/>' +
      '<svg x="0" y="0" width="60" height="42" viewBox="0 0 60 42">' + half + '</svg>' +
      '<g transform="rotate(180 30 42)"><svg x="0" y="0" width="60" height="42" viewBox="0 0 60 42">' + half + '</svg></g>' +
      '<path d="M5 42h50" stroke="#c9a14a" stroke-width=".8"/></svg>';
  }
  // c: {r: 1..14, s: 0..3}; o: {cls, down}
  S.card = function (c, o) {
    o = o || {}; var r = RK(c.r), su = SU[c.s] || '♠', red = c.s === 1 || c.s === 2, mid;
    if (r === 'A') mid = '<div class="cda45">' + su + '</div>';
    else if (r === 'J' || r === 'Q' || r === 'K') mid = '<div class="cdf45">' + royal(r, red) + '<i class="cdfs45">' + su + '</i></div>';
    else mid = '<div class="cdp45">' + (PIPS[+r] || []).map(function (p) { return '<i style="left:' + p[0] + '%;top:' + p[1] + '%"' + (p[1] > 52 ? ' class="dn"' : '') + '>' + su + '</i>'; }).join('') + '</div>';
    return '<div class="cd45' + (red ? ' red' : '') + (o.down ? ' down' : '') + (o.cls ? ' ' + o.cls : '') + '" data-r="' + r + '"><div class="cd45i"><div class="cd45fr">' +
      '<span class="cx45 tl"><b>' + r + '</b><i>' + su + '</i></span>' + mid + '<span class="cx45 br"><b>' + r + '</b><i>' + su + '</i></span></div>' +
      '<div class="cdbk45"><span>♛</span></div></div></div>';
  };
  S.cardBack = function (cls) { return '<div class="cd45 down' + (cls ? ' ' + cls : '') + '"><div class="cd45i"><div class="cd45fr"></div><div class="cdbk45"><span>♛</span></div></div></div>'; };
  // перевернуть карту рубашкой вниз → лицом
  S.flipUp = function (el, ms) { if (!el) return Promise.resolve(); var c = el.classList.contains('cd45') ? el : el.querySelector('.cd45'); if (!c) return Promise.resolve(); c.style.setProperty('--fl', (ms || 520) + 'ms'); void c.offsetWidth; c.classList.remove('down'); snd1('card'); return wait(calm() ? 0 : (ms || 520)); };
  // раздача: карта прилетает из колоды
  S.deal = function (el, from, delay) {
    if (!el) return Promise.resolve(); var dx = from && from.x != null ? from.x : 120, dy = from && from.y != null ? from.y : -160;
    return ani(el, [{ transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(-24deg) scale(.7)', opacity: 0 }, { transform: 'translate(' + dx * .15 + 'px,' + dy * .15 + 'px) rotate(-4deg) scale(1.03)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: delay || 0, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' });
  };

  /* ===================== КУБИКИ ===================== */
  var DP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var DR = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  function face(n) { var h = ''; for (var i = 0; i < 9; i++) h += '<i' + (DP[n].indexOf(i) > -1 ? ' class="p' + (n === 1 ? ' one' : '') + '"' : '') + '></i>'; return '<div class="dcf45 f' + n + '">' + h + '</div>'; }
  S.die = function (n, cls) { n = n || 1; var r = DR[n]; return '<div class="dc45' + (cls ? ' ' + cls : '') + '"><div class="dcsh45"></div><div class="dcw45"><div class="dcb45" data-x="' + r[0] + '" data-y="' + r[1] + '" style="transform:rotateX(' + r[0] + 'deg) rotateY(' + r[1] + 'deg)">' + [1, 2, 3, 4, 5, 6].map(face).join('') + '</div></div></div>'; };
  // бросок кубика el (.dc45) на значение n
  S.roll = function (el, n, ms, k) {
    var b = el && el.querySelector('.dcb45'), w = el && el.querySelector('.dcw45'), sh = el && el.querySelector('.dcsh45'); if (!b) return Promise.resolve();
    ms = ms || 2100; var fx = +b.dataset.x || 0, fy = +b.dataset.y || 0, t = DR[n] || [0, 0];
    var tx = (Math.floor(fx / 360) + 3 + (k || 0)) * 360 + t[0], ty = (Math.floor(fy / 360) + 4 + (k || 0)) * 360 + t[1];
    b.dataset.x = tx; b.dataset.y = ty; var to = 'rotateX(' + tx + 'deg) rotateY(' + ty + 'deg)';
    b.style.transform = to; el.classList.remove('rest45');
    var side = (k || 0) % 2 ? 1 : -1;
    var p1 = ani(b, [{ transform: 'rotateX(' + fx + 'deg) rotateY(' + fy + 'deg)' }, { transform: to }], { duration: ms, easing: 'cubic-bezier(.18,.62,.22,1)' });
    ani(w, [{ transform: 'translate(' + (side * 140) + '%,-150%) scale(.8)' }, { transform: 'translate(' + (side * 20) + '%,0) scale(1)', offset: .38 }, { transform: 'translate(' + (side * 8) + '%,-38%)', offset: .52 }, { transform: 'translate(0,0)', offset: .66 }, { transform: 'translate(0,-12%)', offset: .76 }, { transform: 'translate(0,0)', offset: .85 }, { transform: 'none' }], { duration: ms, easing: 'ease-out' });
    ani(sh, [{ transform: 'scale(.4)', opacity: .2 }, { transform: 'scale(1)', opacity: .8, offset: .38 }, { transform: 'scale(.7)', opacity: .5, offset: .52 }, { transform: 'scale(1)', opacity: .8, offset: .66 }, { transform: 'scale(1)', opacity: .8 }], { duration: ms });
    if (!calm()) [.38, .66, .85].forEach(function (o) { setTimeout(function () { if(el.isConnected && !el.closest('[hidden]'))snd1('tick'); }, ms * o); });
    return p1.then(function () { el.classList.add('rest45'); });
  };
  S.shake = function (el) { if (el) el.classList.add('pre45'); };

  /* ===================== СЛОТЫ (барабаны) ===================== */
  var SYM = function () { var s = (typeof cfg !== 'undefined' && cfg && cfg.symbols && cfg.symbols.length) ? cfg.symbols : null; return s ? s.map(function (x) { return x.s; }) : ['\uD83C\uDF52', '\uD83C\uDF4B', '\uD83D\uDD14', '\uD83D\uDC8E', '7️⃣']; };
  var stk = function (s) { return window.__slotSticker ? (window.__slotSticker.__v45 ? window.__slotSticker(s) : S.uniq(window.__slotSticker(s))) : '<b>' + s + '</b>'; };
  S.slotCell = function (s) { return '<div class="slc45">' + stk(s) + '</div>'; };
  S.slotsBuild = function (el) {
    var Y = SYM(), r = function () { return Y[(Math.random() * Y.length) | 0]; };
    el.innerHTML = '<div class="sl45"><div class="slh45"><span>★</span><b>ROYAL 777</b><span>★</span></div><div class="slw45"><i class="sla45 l">▶</i><i class="sla45 r">◀</i>' +
      [0, 1, 2].map(function () { return '<div class="slr45"><div class="sls45">' + S.slotCell(r()) + S.slotCell(r()) + S.slotCell(r()) + '</div></div>'; }).join('') + '<div class="sll45"></div></div></div>';
  };
  S.slotsPre = function (el) { var m = el.querySelector('.sl45'); if (m) m.classList.add('pre45'); };
  // крутим к результату reels (3 символа); возвращает Promise
  S.slotsSpin = function (el, reels, kind) {
    var m = el.querySelector('.sl45'); if (!m) { S.slotsBuild(el); m = el.querySelector('.sl45'); }
    var Y = SYM(), r = function () { return Y[(Math.random() * Y.length) | 0]; }, rs = m.querySelectorAll('.slr45');
    m.classList.remove('pre45', 'win45', 'pair45'); m.classList.add('spin45'); rs.forEach(function (x) { x.classList.remove('hit45'); });
    var H = (rs[0].querySelector('.slc45') || rs[0]).offsetHeight || 50;
    var tease = reels[0] === reels[1], D = calm() ? [200, 300, 400] : [1500, 2100, tease ? 3400 : 2700];
    return Promise.all(Array.prototype.map.call(rs, function (reel, i) {
      var st = reel.querySelector('.sls45'), n = 14 + i * 5, arr = [r(), r(), r()];
      for (var k = 0; k < n; k++) arr.push(r()); arr.push(r(), reels[i], r());
      st.style.transition = 'none'; st.style.transform = 'translate3d(0,0,0)'; st.innerHTML = arr.map(S.slotCell).join(''); void st.offsetWidth;
      st.classList.add('mv45'); st.style.transition = 'transform ' + D[i] + 'ms cubic-bezier(.14,.74,.2,1.04)'; st.style.transform = 'translate3d(0,-' + ((n + 3) * H) + 'px,0)';
      if (i === 2 && tease && !calm()) setTimeout(function () { reel.classList.add('tease45'); }, D[1]);
      return wait(D[i]).then(function () {
        st.classList.remove('mv45'); reel.classList.remove('tease45'); snd1('reel');
        st.style.transition = 'none'; st.innerHTML = arr.slice(-3).map(S.slotCell).join(''); st.style.transform = 'translate3d(0,0,0)';
        ani(reel, [{ transform: 'translateY(4px)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      });
    })).then(function () {
      m.classList.remove('spin45');
      var hit = kind === 'triple' ? [0, 1, 2] : kind === 'pair' ? (reels[0] === reels[1] ? [0, 1] : reels[1] === reels[2] ? [1, 2] : [0, 2]) : [];
      hit.forEach(function (i) { rs[i].classList.add('hit45'); });
      if (kind === 'triple') m.classList.add('win45'); else if (kind === 'pair') m.classList.add('pair45');
    });
  };

  /* ===================== РУЛЕТКА ===================== */
  var ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  var REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  S.rColor = function (n) { return n === 0 ? 'green' : REDS.indexOf(n) > -1 ? 'red' : 'black'; };
  var pt = function (r, a) { a = (a - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); };
  function sector(r1, r2, a1, a2) { return 'M' + pt(r2, a1) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + pt(r2, a2) + 'L' + pt(r1, a2) + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + pt(r1, a1) + 'Z'; }
  S.rouletteBuild = function (el) {
    var u = uid('rl'), st = 360 / 37, s = '';
    ORDER.forEach(function (n, i) {
      var a1 = i * st - st / 2, a2 = a1 + st, c = S.rColor(n), col = c === 'green' ? '#119a52' : c === 'red' ? '#c8102e' : '#16171c';
      s += '<path d="' + sector(60, 86, a1, a2) + '" fill="' + col + '" stroke="#d9b45a" stroke-width=".6"/>';
      s += '<path d="' + sector(52, 60, a1, a2) + '" fill="' + (i % 2 ? '#2a2f36' : '#3a414a') + '" stroke="#d9b45a" stroke-width=".4"/>';
      s += '<text transform="rotate(' + (i * st) + ') translate(0 -73.5)" text-anchor="middle" dominant-baseline="middle" font-size="7.6" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">' + n + '</text>';
    });
    var bars = ''; for (var k = 0; k < 8; k++) bars += '<path d="M0 -10L3.2 -46 0 -50 -3.2 -46z" transform="rotate(' + k * 45 + ')" fill="url(#' + u + 'g)" stroke="#7a5512" stroke-width=".5"/>';
    el.innerHTML = '<div class="rw45"><div class="rwrim45"></div><div class="rwd45"><svg viewBox="-100 -100 200 200"><defs><radialGradient id="' + u + 'c" cx=".4" cy=".35"><stop offset="0" stop-color="#7b4a22"/><stop offset=".7" stop-color="#4a2a12"/><stop offset="1" stop-color="#2a170a"/></radialGradient>' +
      '<linearGradient id="' + u + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e2b552"/><stop offset="1" stop-color="#8a5a14"/></linearGradient></defs>' +
      '<circle r="88" fill="#d9b45a"/>' + s + '<circle r="52" fill="url(#' + u + 'c)" stroke="#d9b45a" stroke-width="1.2"/>' + bars + '<circle r="11" fill="url(#' + u + 'g)" stroke="#7a5512"/><circle r="4" fill="#fff8dc"/></svg></div>' +
      '<div class="rwo45"><i class="rwb45"></i></div><i class="rwp45"></i><div class="rwn45"></div></div>';
    el._rl = { w: 0 };
  };
  S.roulettePre = function (el) { var d = el.querySelector('.rw45'); if (d) d.classList.add('pre45'); };
  S.rouletteSpin = function (el, n, ms) {
    if (!el.querySelector('.rw45')) S.rouletteBuild(el);
    var w = el.querySelector('.rw45'), d = w.querySelector('.rwd45'), o = w.querySelector('.rwo45'), b = w.querySelector('.rwb45'), lab = w.querySelector('.rwn45');
    w.classList.remove('pre45', 'done45'); lab.className = 'rwn45'; lab.textContent = '';
    ms = calm() ? 300 : (ms || 4600);
    var st = 360 / 37, i = ORDER.indexOf(n), from = el._rl.w || 0, jit = (Math.random() - .5) * st * .5;
    var target = -(i * st) + jit, end = from + 360 * 4 + ((((target - from) % 360) + 360) % 360);
    el._rl.w = end % 360; d.style.transform = 'rotate(' + (end % 360) + 'deg)';
    var R = w.offsetWidth / 2 || 120, ob = -(R * .93), ib = -(R * .695), bt = -jit * 0;
    var pW = ani(d, [{ transform: 'rotate(' + from + 'deg)' }, { transform: 'rotate(' + end + 'deg)' }], { duration: ms, easing: 'cubic-bezier(.12,.6,.18,1)' });
    o.style.transform = 'rotate(' + (jit + bt) + 'deg)';
    ani(o, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + (-360 * 6 + jit) + 'deg)' }], { duration: ms * .96, easing: 'cubic-bezier(.2,.55,.25,1)' });
    b.style.transform = 'translate(-50%,-50%) translateY(' + ib + 'px)';
    ani(b, [{ transform: 'translate(-50%,-50%) translateY(' + ob + 'px)' }, { transform: 'translate(-50%,-50%) translateY(' + ob + 'px)', offset: .62 }, { transform: 'translate(-50%,-50%) translateY(' + (ib - R * .06) + 'px)', offset: .76 }, { transform: 'translate(-50%,-50%) translateY(' + (ib - R * .1) + 'px)', offset: .84 }, { transform: 'translate(-50%,-50%) translateY(' + (ib - R * .02) + 'px)', offset: .91 }, { transform: 'translate(-50%,-50%) translateY(' + ib + 'px)' }], { duration: ms * .96, easing: 'linear' });
    var ticks = [.62, .7, .76, .82, .87, .91]; ticks.forEach(function (t) { setTimeout(function () { snd1('tick'); }, ms * t); });
    return pW.then(function () { w.classList.add('done45'); lab.className = 'rwn45 on ' + S.rColor(n); lab.textContent = n; });
  };

  /* ===================== КОЛЕСО ФОРТУНЫ ===================== */
  var WCOL = ['#ff4d6d', '#ffb703', '#3a86ff', '#8338ec', '#06d6a0', '#fb5607', '#e2b552', '#118ab2', '#ef476f', '#7209b7'];
  S.wheelPrizes = function () { return (typeof cfg !== 'undefined' && cfg && cfg.wheel && cfg.wheel.length) ? cfg.wheel : [100, 50, 250, 100, 500, 50, 2500, 150]; };
  S.wheelBuild = function (el, prizes) {
    prizes = prizes || S.wheelPrizes(); var N = prizes.length, st = 360 / N, u = uid('wf'), s = '', top = Math.max.apply(null, prizes);
    prizes.forEach(function (p, i) {
      var a1 = i * st, a2 = a1 + st, big = p === top, col = big ? '#e2b552' : WCOL[i % WCOL.length];
      s += '<path d="M0 0L' + pt(86, a1) + 'A86 86 0 0 1 ' + pt(86, a2) + 'Z" fill="' + col + '" stroke="#fff6d6" stroke-width="1.2"/>';
      s += '<path d="M0 0L' + pt(86, a1) + 'A86 86 0 0 1 ' + pt(86, a2) + 'Z" fill="url(#' + u + 's)"/>';
      s += '<g transform="rotate(' + (a1 + st / 2) + ')"><text y="-56" text-anchor="middle" dominant-baseline="middle" font-size="' + (String(p).length > 3 ? 13 : 15) + '" font-weight="900" fill="' + (big ? '#3a2606' : '#fff') + '" stroke="' + (big ? 'none' : 'rgba(0,0,0,.35)') + '" stroke-width=".8" paint-order="stroke" font-family="system-ui,sans-serif">' + fmt(p) + '</text>' +
        '<text y="-38" text-anchor="middle" font-size="9" fill="' + (big ? '#3a2606' : 'rgba(255,255,255,.85)') + '">' + (big ? '★' : '\uD83E\uDE99') + '</text></g>';
    });
    var bulbs = ''; for (var k = 0; k < N * 2; k++) bulbs += '<circle cx="' + pt(93, k * st / 2).split(' ')[0] + '" cy="' + pt(93, k * st / 2).split(' ')[1] + '" r="2.6" class="wb45 ' + (k % 2 ? 'o' : 'e') + '"/>';
    el.innerHTML = '<div class="wf45"><div class="wfd45"><svg viewBox="-100 -100 200 200"><defs><radialGradient id="' + u + 's" cx="0" cy="0" r="86" gradientUnits="userSpaceOnUse"><stop offset=".25" stop-color="#000" stop-opacity=".25"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>' +
      '<linearGradient id="' + u + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e2b552"/><stop offset="1" stop-color="#8a5a14"/></linearGradient></defs>' +
      '<circle r="99" fill="url(#' + u + 'g)"/><circle r="88" fill="#3a2606"/>' + s + bulbs + '<circle r="17" fill="url(#' + u + 'g)" stroke="#7a5512" stroke-width="1.5"/><text y="1" text-anchor="middle" dominant-baseline="middle" font-size="14">♛</text></svg></div>' +
      '<i class="wfp45"></i><div class="wfn45"></div></div>';
    el._wf = { a: 0, n: N };
  };
  S.wheelPre = function (el) { var w = el.querySelector('.wf45'); if (w) w.classList.add('pre45'); };
  S.wheelSpin = function (el, idx, prize, ms) {
    if (!el.querySelector('.wf45')) S.wheelBuild(el);
    var w = el.querySelector('.wf45'), d = w.querySelector('.wfd45'), p = w.querySelector('.wfp45'), lab = w.querySelector('.wfn45'), N = el._wf.n, st = 360 / N;
    w.classList.remove('pre45', 'done45'); lab.className = 'wfn45'; lab.textContent = '';
    ms = calm() ? 300 : (ms || 4400);
    var from = el._wf.a || 0, jit = (Math.random() - .5) * st * .6, target = -(idx * st + st / 2) + jit, end = from + 360 * 5 + ((((target - from) % 360) + 360) % 360);
    el._wf.a = end % 360; d.style.transform = 'rotate(' + (end % 360) + 'deg)';
    var pr = ani(d, [{ transform: 'rotate(' + from + 'deg)' }, { transform: 'rotate(' + end + 'deg)' }], { duration: ms, easing: 'cubic-bezier(.1,.62,.12,1)' });
    // язычок щёлкает по секторам, всё реже
    if (!calm()) { var t0 = performance.now(), last = -1, tick = function (t) { var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3.2), a = from + (end - from) * e, sct = Math.floor(a / st); if (sct !== last) { last = sct; p.classList.remove('flick'); void p.offsetWidth; p.classList.add('flick'); if (k > .45) snd1('tick'); } if (k < 1 && w.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
    return pr.then(function () { w.classList.add('done45'); lab.className = 'wfn45 on'; lab.innerHTML = '+' + fmt(prize) + ' \uD83E\uDE99'; });
  };

  /* ===================== ПЛИНКО: башня ===================== */
  S.plMults = function (risk) {
    var e = (typeof cfg !== 'undefined' && cfg && cfg.edge != null) ? cfg.edge : 3, k = { low: [6, 2.5], mid: [40, 3], high: [260, 3.6] }[risk || 'mid'];
    var P = [1, 12, 66, 220, 495, 792, 924, 792, 495, 220, 66, 12, 1].map(function (x) { return x / 4096; }), w = P.map(function (_, i) { return .3 + k[0] * Math.pow(Math.abs(i - 6) / 6, k[1]); }), t = w.reduce(function (a, x, i) { return a + x * P[i]; }, 0);
    return w.map(function (x) { return Math.floor(x / t * (1 - e / 100) * 100) / 100; });
  };
  var PW = 140, PH = 136, DY = 8.6, TOP = 9;
  S.plinkoBuild = function (el, mults) {
    mults = mults || S.plMults('mid'); var pegs = '', slots = '';
    for (var r = 0; r < 12; r++) for (var j = 0; j <= r + 2; j++) pegs += '<circle class="pg45" data-p="' + r + '-' + j + '" cx="' + (70 + (j - (r + 2) / 2) * 10).toFixed(1) + '" cy="' + (TOP + r * DY).toFixed(1) + '" r="1.55"/>';
    mults.forEach(function (m, k) {
      var x = 70 + (k - 6) * 10, d = Math.abs(k - 6) / 6, hue = Math.round(200 - d * 200);
      slots += '<g class="ps45" data-s="' + k + '"><rect x="' + (x - 4.6).toFixed(1) + '" y="' + (TOP + 12 * DY - 2) + '" width="9.2" height="11" rx="2" fill="hsl(' + hue + ',85%,' + (48 + d * 4) + '%)"/><text x="' + x + '" y="' + (TOP + 12 * DY + 4) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + (m >= 10 ? 3.3 : 3.7) + '" font-weight="900" fill="#fff" font-family="system-ui,sans-serif">' + (m >= 100 ? Math.round(m) : m) + '</text></g>';
    });
    el.innerHTML = '<div class="pl45"><svg viewBox="0 0 ' + PW + ' ' + PH + '"><path d="M70 1L' + (70 - 7.5 * 10) + ' ' + (TOP + 11 * DY + 4) + 'H' + (70 + 7.5 * 10) + 'Z" fill="rgba(125,184,255,.06)" stroke="rgba(125,184,255,.18)" stroke-width=".6"/>' + pegs + slots + '</svg><div class="plb45"><i></i></div><div class="pln45"></div></div>';
  };
  S.plinkoPre = function (el) { var p = el.querySelector('.pl45'); if (p) p.classList.add('pre45'); };
  S.plinkoDrop = function (el, path, slot, mult, ms) {
    if (!el.querySelector('.pl45')) S.plinkoBuild(el);
    var w = el.querySelector('.pl45'), b = w.querySelector('.plb45'), lab = w.querySelector('.pln45'), sx = (w.offsetWidth || 280) / PW, sy = (w.offsetHeight || 272) / PH;
    b.style.setProperty('--pb', Math.max(7, sx * 4.2).toFixed(1) + 'px'); w.classList.add('run45');
    w.classList.remove('pre45', 'done45'); w.querySelectorAll('.ps45.on').forEach(function (x) { x.classList.remove('on'); }); lab.className = 'pln45'; lab.textContent = '';
    ms = calm() ? 300 : (ms || 3300);
    var k = 0, P = [[70, -4]], hits = [];
    for (var r = 0; r < 12; r++) { P.push([70 + (k - r / 2) * 10, TOP + r * DY - 3.6]); hits.push(r + '-' + (k + 1)); var nk = k + (path[r] ? 1 : 0); P.push([70 + (k + (path[r] ? .5 : -.5) - r / 2) * 10 * 1 + 0, TOP + r * DY - 5.2]); k = nk; }
    P.push([70 + (slot - 6) * 10, TOP + 12 * DY + 3]);
    var fr = P.map(function (p, i) { return { offset: i / (P.length - 1), transform: 'translate(' + (p[0] * sx).toFixed(1) + 'px,' + (p[1] * sy).toFixed(1) + 'px)', easing: i % 2 ? 'ease-in' : 'ease-out' }; });
    b.style.transform = fr[fr.length - 1].transform;
    var seg = ms / (P.length - 1);
    hits.forEach(function (h, i) { setTimeout(function () { if(!w.isConnected || w.closest('[hidden]'))return; var g = w.querySelector('[data-p="' + h + '"]'); if (g) { g.classList.remove('hit'); void g.getBoundingClientRect(); g.classList.add('hit'); } if (!calm() && i % 2 === 0) snd1('tick'); }, seg * (1 + i * 2)); });
    return ani(b, fr, { duration: ms }).then(function () {
      w.classList.add('done45'); var s = w.querySelector('[data-s="' + slot + '"]'); if (s) s.classList.add('on');
      lab.className = 'pln45 on'; lab.textContent = 'x' + mult; snd1(mult >= 1 ? 'win' : 'reel');
    });
  };

  /* ===================== МОНЕТА ===================== */
  S.coinBuild = function (el, big) {
    var f = V.coinFace || function (h) { return '<div class="cfb45">' + (h ? '♛' : '♠') + '</div>'; };
    var edge = Array.from({ length: 16 }, function (_, i) { return '<i style="transform:translateZ(' + ((i - 7.5) * .6).toFixed(1) + 'px)"></i>'; }).join('');
    el.innerHTML = '<div class="cn45' + (big ? ' big' : '') + '"><div class="cnsh45"></div><div class="cnl45"><div class="cnc45">' + edge + '<div class="cnf45 h">' + f(true, uid('ch')) + '</div><div class="cnf45 t">' + f(false, uid('ct')) + '</div></div></div><div class="cnn45"></div></div>';
    el._cn = { a: 0 };
  };
  S.coinPre = function (el) { var c = el.querySelector('.cn45'); if (c) c.classList.add('pre45'); };
  S.coinFlip = function (el, faceName, ms) {
    if (!el.querySelector('.cn45')) S.coinBuild(el);
    var w = el.querySelector('.cn45'), l = w.querySelector('.cnl45'), c = w.querySelector('.cnc45'), sh = w.querySelector('.cnsh45'), lab = w.querySelector('.cnn45');
    w.classList.remove('pre45', 'done45'); lab.className = 'cnn45'; lab.textContent = '';
    ms = calm() ? 300 : (ms || 3200);
    var a = el._cn.a || 0, end = Math.ceil(a / 360) * 360 + 360 * (7 + ((Math.random() * 2) | 0)) + (faceName === 'tails' ? 180 : 0), H = (w.offsetHeight || 200) * .62;
    var KF = [[0, 0, 0, 1], [.1, -.35, .1, 1.02], [.26, -.88, .32, 1.12], [.4, -1, .5, 1.16], [.55, -.84, .68, 1.1], [.74, -.3, .9, 1.03], [.84, 0, .98, 1], [.89, -.09, 1, 1], [.94, 0, 1, 1], [.97, -.02, 1, 1], [1, 0, 1, 1]];
    var wob = function (o) { return o < .84 ? Math.sin(o * 38) * 16 : o < .97 ? Math.sin(o * 70) * 9 * (1 - o) * 6 : 0; };
    c.style.transform = 'rotateX(' + (end % 360) + 'deg)';
    var p = Promise.all([
      ani(l, KF.map(function (k) { return { offset: k[0], transform: 'translateY(' + (k[1] * H).toFixed(1) + 'px) scale(' + k[3] + ')' }; }), { duration: ms }),
      ani(c, KF.map(function (k) { return { offset: k[0], transform: 'rotateX(' + (a + (end - a) * k[2]).toFixed(1) + 'deg) rotateY(' + wob(k[0]).toFixed(1) + 'deg)' }; }), { duration: ms }),
      ani(sh, KF.map(function (k) { return { offset: k[0], opacity: (.8 + k[1] * .6).toFixed(2), transform: 'scale(' + (1 + k[1] * .55).toFixed(2) + ')' }; }), { duration: ms })
    ]);
    setTimeout(function () { snd1('tick'); }, ms * .84); setTimeout(function () { snd1('tick'); }, ms * .94);
    el._cn.a = end % 360;
    return p.then(function () { w.classList.add('done45'); lab.className = 'cnn45 on ' + faceName; lab.textContent = faceName === 'heads' ? '♛ КОРОНА' : '♠ ПИКА'; });
  };

  /* ===================== КАМЕНЬ-НОЖНИЦЫ-БУМАГА ===================== */
  var HN = { r: 'Камень', p: 'Бумага', s: 'Ножницы' };
  S.rpsName = function (m) { return HN[m] || '—'; };
  S.hand = function (m) { var s = window.__rpsSvg && window.__rpsSvg[m]; return s ? S.uniq(s) : '<span class="hemo45">' + ({ r: '✊', p: '✋', s: '✌️' }[m] || '❔') + '</span>'; };
  S.rpsBuild = function (el, mirror) { el.innerHTML = '<div class="rp45' + (mirror ? ' mir' : '') + '"><div class="rph45">' + S.hand('r') + '</div><div class="rpn45"></div></div>'; };
  S.rpsPre = function (el) { var w = el.querySelector('.rp45'); if (w) w.classList.add('pre45'); };
  S.rpsReady = function (el) { var w = el.querySelector('.rp45'); if (!w) { S.rpsBuild(el); w = el.querySelector('.rp45'); } w.classList.add('ready45'); w.querySelector('.rpn45').innerHTML = '✓ выбор сделан'; };
  S.rpsPlay = function (el, m, ms) {
    if (!el.querySelector('.rp45')) S.rpsBuild(el);
    var w = el.querySelector('.rp45'), h = w.querySelector('.rph45'), lab = w.querySelector('.rpn45'); ms = calm() ? 200 : (ms || 2000);
    w.classList.remove('pre45', 'ready45', 'done45'); h.innerHTML = S.hand('r'); lab.className = 'rpn45'; var words = ['Камень…', 'Ножницы…', 'Бумага…'];
    words.forEach(function (t, i) { setTimeout(function () { if (lab.isConnected) { lab.textContent = t; snd1('tick'); } }, i * ms / 4); });
    return ani(h, [0, 1, 2].reduce(function (a, i) { var o = i / 3.4; a.push({ offset: o, transform: 'translateY(0) rotate(0)' }, { offset: o + .13, transform: 'translateY(-22%) rotate(-12deg)' }); return a; }, []).concat([{ offset: .9, transform: 'translateY(0) rotate(0)' }, { offset: 1, transform: 'none' }]), { duration: ms * .8, easing: 'ease-in-out' }).then(function () {
      h.innerHTML = S.hand(m); w.classList.add('done45'); lab.className = 'rpn45 on'; lab.textContent = S.rpsName(m);
      return ani(h, [{ transform: 'scale(.5) rotate(-20deg)', opacity: .3 }, { transform: 'scale(1.18)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: ms * .2 + 200, easing: 'ease-out' });
    });
  };

  /* ===================== КУРИЦА (canvas, как в одиночной игре) ===================== */
  var CAR = [{ body: '#e63946', roof: '#ff6b78', name: 'sport' }, { body: '#f4b41a', roof: '#ffe07d', name: 'taxi' }, { body: '#2563eb', roof: '#60a5fa', name: 'police' }, { body: '#9333ea', roof: '#c084fc', name: 'cyber' }, { body: '#ea580c', roof: '#fb923c', name: 'truck' }];
  S.Hen = function (cv, opt) {
    opt = opt || {}; var N = opt.lanes || 10, ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = 300, H = 200, LW = 64, camX = 0;
    var hen = { x: 0, fromX: 0, toX: 0, t: 1, jumping: false, dead: false, win: false }, cars = [], parts = [], texts = [], step = 0, boom = -1, live = true, killer = null, alive = true;
    var lx = function (i) { return 42 + i * LW; };
    function size() { var pn = cv.parentNode; W = Math.max(160, pn.clientWidth | 0); H = Math.max(120, pn.clientHeight | 0); LW = Math.max(52, Math.min(74, W / 4.6)); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); } }
    function car(c, cx) {
      var cw = 30, chh = c.style.name === 'truck' ? 52 : 42; ctx.save(); ctx.translate(cx, c.y); if (c.dir < 0) ctx.scale(1, -1);
      var g = ctx.createLinearGradient(0, chh / 2, 0, chh / 2 + 44); g.addColorStop(0, 'rgba(255,244,180,.36)'); g.addColorStop(1, 'rgba(255,244,180,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-11, chh / 2 - 2); ctx.lineTo(-21, chh / 2 + 44); ctx.lineTo(21, chh / 2 + 44); ctx.lineTo(11, chh / 2 - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(-cw / 2 + 3, -chh / 2 + 4, cw, chh, 8); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(-cw / 2 - 2, -chh / 2 + 6, 4, 9); ctx.fillRect(cw / 2 - 2, -chh / 2 + 6, 4, 9); ctx.fillRect(-cw / 2 - 2, chh / 2 - 15, 4, 9); ctx.fillRect(cw / 2 - 2, chh / 2 - 15, 4, 9);
      ctx.fillStyle = c.style.body; rr(-cw / 2, -chh / 2, cw, chh, 8); ctx.fill();
      if (c.style.name === 'sport') { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-3, -chh / 2 + 2, 6, chh - 4); }
      ctx.fillStyle = '#1a202c'; rr(-cw / 2 + 4, -chh / 2 + 8, cw - 8, chh - 16, 5); ctx.fill();
      ctx.fillStyle = c.style.roof; rr(-cw / 2 + 6, -chh / 2 + 12, cw - 12, chh - 24, 4); ctx.fill();
      if (c.style.name === 'police') { var bl = Math.floor(Date.now() / 110) % 2 === 0; ctx.fillStyle = bl ? '#ef4444' : '#3b82f6'; ctx.fillRect(-7, -3, 7, 5); ctx.fillStyle = bl ? '#3b82f6' : '#ef4444'; ctx.fillRect(0, -3, 7, 5); }
      ctx.fillStyle = '#fef08a'; ctx.fillRect(-cw / 2 + 4, chh / 2 - 3, 6, 3); ctx.fillRect(cw / 2 - 10, chh / 2 - 3, 6, 3);
      ctx.fillStyle = '#ff2a4b'; ctx.fillRect(-cw / 2 + 4, -chh / 2, 6, 3); ctx.fillRect(cw / 2 - 10, -chh / 2, 6, 3); ctx.restore();
    }
    function bird(hx, hy) {
      var now = Date.now(), bob = hen.jumping ? 0 : Math.sin(now / 160) * 2.2, arc = hen.jumping ? Math.sin(hen.t * Math.PI) * 26 : 0, y = hy - arc + bob;
      ctx.save(); ctx.translate(hx, y);
      var shs = hen.jumping ? 1 - Math.sin(hen.t * Math.PI) * .35 : 1; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 18 + arc, 14 * shs, 6 * shs, 0, 0, Math.PI * 2); ctx.fill();
      if (hen.dead) ctx.rotate(Math.sin(now / 70) * .25 + .5); else if (hen.jumping) ctx.rotate(-.12 * Math.sin(hen.t * Math.PI));
      var leg = hen.jumping ? Math.sin(now / 45) * 5 : 0; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-4, 11); ctx.lineTo(-5 + leg, 17); ctx.moveTo(4, 11); ctx.lineTo(5 - leg, 17); ctx.stroke();
      var bg = ctx.createRadialGradient(-3, -4, 2, 0, 0, 16); bg.addColorStop(0, '#fff'); bg.addColorStop(.7, '#f8ecd1'); bg.addColorStop(1, '#dfc282'); ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 1, 13.5, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(185,138,46,.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      var wa = hen.jumping ? Math.sin(now / 40) * .65 - .3 : Math.sin(now / 240) * .08; ctx.save(); ctx.translate(-3, 1); ctx.rotate(wa); ctx.fillStyle = '#edd59f'; ctx.beginPath(); ctx.ellipse(-4, 2, 6.5, 4.2, -.3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(-4, -14, 3.6, 0, Math.PI * 2); ctx.arc(0, -16, 4.2, 0, Math.PI * 2); ctx.arc(4, -14, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.moveTo(11, -5); ctx.lineTo(19, -2); ctx.lineTo(11, 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(11, 3.5, 2.5, 3.5, .2, 0, Math.PI * 2); ctx.fill();
      if (hen.dead) { ctx.strokeStyle = '#18181c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -7); ctx.lineTo(8, -3); ctx.moveTo(8, -7); ctx.lineTo(4, -3); ctx.stroke(); }
      else { var bk = (now % 3400) < 120; ctx.fillStyle = '#18181c'; ctx.beginPath(); ctx.ellipse(6.5, -5, 2.2, bk ? .4 : 2.2, 0, 0, Math.PI * 2); ctx.fill(); if (!bk) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7.2, -5.7, .8, 0, Math.PI * 2); ctx.fill(); } }
      if (hen.win) { ctx.fillStyle = '#ffd36e'; ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(-4, -25); ctx.lineTo(0, -21); ctx.lineTo(4, -25); ctx.lineTo(6, -18); ctx.closePath(); ctx.fill(); }
      else if (hen.dead) for (var s = 0; s < 3; s++) { var sa = now / 220 + s * (Math.PI * 2 / 3); ctx.fillStyle = '#ffd36e'; ctx.beginPath(); ctx.arc(Math.cos(sa) * 14, -18 + Math.sin(sa) * 4, 2.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    function feathers(x, y, n, gold) { for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4.5; parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.8, rot: Math.random() * 6, vr: (Math.random() - .5) * .25, r: 4 + Math.random() * 4, life: 1, gold: !!gold }); } }
    function frame() {
      if (!alive) return; if (!cv.isConnected) { alive = false; return; } requestAnimationFrame(frame);
      if (cv.parentNode && (Math.abs(cv.parentNode.clientWidth - W) > 2 || Math.abs(cv.parentNode.clientHeight - H) > 2)) size();
      if (hen.jumping) { hen.t = Math.min(1, hen.t + .06); var e = 1 - Math.pow(1 - hen.t, 3); hen.x = hen.fromX + (hen.toX - hen.fromX) * e; if (hen.t >= 1) { hen.jumping = false; hen.x = hen.toX; } }
      var tc = Math.max(0, Math.min(lx(N + 1) - W + 42, lx(hen.x) - W * .32)); camX += (tc - camX) * .12;
      ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(-camX, 0); var hy = H * .56;
      var x0 = lx(0), gg = ctx.createLinearGradient(0, 0, x0 + 30, 0); gg.addColorStop(0, '#133a27'); gg.addColorStop(1, '#1b4d34'); ctx.fillStyle = gg; ctx.fillRect(-40, 0, x0 + 70, H);
      for (var by = 0; by < H; by += 22) { ctx.fillStyle = (by / 22) % 2 === 0 ? '#e2b552' : '#262830'; ctx.fillRect(x0 + LW / 2 - 6, by, 6, 22); }
      ctx.fillStyle = '#7be6b4'; ctx.font = '800 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('СТАРТ', x0, hy + 34);
      for (var ln = 1; ln <= N; ln++) {
        var L = lx(ln) - LW / 2, cx = lx(ln), done = step >= ln && !hen.dead, nx = live && step + 1 === ln && !hen.dead, bm = boom === ln;
        ctx.fillStyle = ln % 2 ? '#1c2029' : '#181c24'; ctx.fillRect(L, 0, LW, H);
        if (nx) { ctx.fillStyle = 'rgba(226,181,82,.08)'; ctx.fillRect(L, 0, LW, H); } else if (done) { ctx.fillStyle = 'rgba(47,208,138,.07)'; ctx.fillRect(L, 0, LW, H); } else if (bm) { ctx.fillStyle = 'rgba(255,70,90,.14)'; ctx.fillRect(L, 0, LW, H); }
        if (ln < N) { ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.setLineDash([12, 12]); ctx.beginPath(); ctx.moveTo(L + LW, 0); ctx.lineTo(L + LW, H); ctx.stroke(); ctx.setLineDash([]); }
        ctx.save(); ctx.translate(cx, hy); ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fillStyle = done ? 'rgba(47,208,138,.22)' : bm ? 'rgba(255,80,100,.28)' : nx ? 'rgba(226,181,82,.2)' : 'rgba(255,255,255,.05)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = done ? '#2fd08a' : bm ? '#ff5d73' : nx ? '#e2b552' : 'rgba(255,255,255,.13)'; ctx.stroke();
        ctx.fillStyle = done ? '#5dffb0' : bm ? '#ff8d98' : nx ? '#f6dd9b' : '#9e9a91'; ctx.font = '800 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(done ? '✓' + ln : String(ln), 0, 0); ctx.restore();
        if (done) { var bY = ln % 2 ? hy - 36 : hy + 36; ctx.fillStyle = '#e2b552'; rr(cx - 20, bY - 4, 40, 8, 4); ctx.fill(); ctx.fillStyle = '#18181c'; ctx.fillRect(cx - 11, bY - 4, 6, 8); ctx.fillRect(cx + 5, bY - 4, 6, 8); }
      }
      var fl = lx(N) + LW / 2, xf = lx(N + 1), fg = ctx.createLinearGradient(fl, 0, fl + 90, 0); fg.addColorStop(0, '#33260d'); fg.addColorStop(1, '#1f1708'); ctx.fillStyle = fg; ctx.fillRect(fl, 0, 140, H);
      for (var fy = 0; fy < H; fy += 14) { ctx.fillStyle = (fy / 14) % 2 === 0 ? '#f6dd9b' : '#18181c'; ctx.fillRect(fl, fy, 7, 14); }
      ctx.font = '22px system-ui'; ctx.textAlign = 'center'; ctx.fillText('\uD83C\uDFC6', xf, hy + 8); ctx.fillStyle = '#f6dd9b'; ctx.font = '800 10px system-ui'; ctx.fillText('ФИНИШ', xf, hy + 36);
      if (Math.random() < .07) { var lane = 1 + ((Math.random() * N) | 0); if (!cars.some(function (c) { return c.lane === lane; })) { var dir = lane % 2 ? 1 : -1; cars.push({ lane: lane, y: dir > 0 ? -60 : H + 60, vy: dir * (2 + Math.random() * 1.8), dir: dir, style: CAR[(lane + ((Math.random() * 5) | 0)) % 5] }); } }
      for (var ci = cars.length - 1; ci >= 0; ci--) {
        var c = cars[ci], safe = step >= c.lane && !hen.dead && !c.k, on = Math.abs(hen.x - c.lane) < .45 && !c.k && !hen.dead;
        if (safe || on) { var sy = c.dir > 0 ? hy - 62 : hy + 62; if ((c.dir > 0 && c.y < sy && c.y > sy - 42) || (c.dir < 0 && c.y > sy && c.y < sy + 42)) c.y += (sy - c.y) * .2; else c.y += c.vy; } else c.y += c.vy;
        if (c.k && !hen.dead && Math.abs(c.y - hy) < 18) { hen.dead = true; feathers(lx(hen.x), hy, 26); texts.push({ x: lx(hen.x), y: hy - 30, t: 'БАМ!', col: '#ff6b78', life: 1 }); }
        car(c, lx(c.lane)); if (c.y < -110 || c.y > H + 110) cars.splice(ci, 1);
      }
      bird(lx(hen.x), hy);
      for (var pi = parts.length - 1; pi >= 0; pi--) { var p = parts[pi]; p.x += p.vx; p.y += p.vy; p.vy += .14; p.rot += p.vr; p.life -= .022; if (p.life <= 0) { parts.splice(pi, 1); continue; } ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.gold ? '#ffd36e' : '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .48, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      for (var fi = texts.length - 1; fi >= 0; fi--) { var ft = texts[fi]; ft.y -= .9; ft.life -= .02; if (ft.life <= 0) { texts.splice(fi, 1); continue; } ctx.save(); ctx.globalAlpha = Math.max(0, ft.life); ctx.font = '900 15px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = ft.col; ctx.fillText(ft.t, ft.x, ft.y); ctx.restore(); }
      ctx.restore();
    }
    requestAnimationFrame(frame);
    var jump = function (to) { hen.fromX = hen.x; hen.toX = to; hen.t = 0; hen.jumping = !calm(); if (calm()) hen.x = to; };
    return {
      set: function (s) {
        if (s.steps > step) { jump(s.steps); texts.push({ x: lx(s.steps), y: H * .56 - 34, t: '+1', col: '#5dffb0', life: 1 }); feathers(lx(s.steps), H * .56 + 10, 4, true); step = s.steps; snd1('step', step); }
        if (s.steps < step) { step = s.steps; hen.x = step; hen.dead = false; boom = -1; }
        if (s.hit && boom < 0) { boom = step + 1; jump(boom); var dir = boom % 2 ? 1 : -1; cars.push({ lane: boom, y: dir > 0 ? -60 : H + 60, vy: dir * 9, dir: dir, style: CAR[0], k: true }); }
        if (s.done && !s.hit && s.steps > 0) hen.win = true;
        live = !s.done;
      },
      stop: function () { alive = false; }
    };
  };
})();
