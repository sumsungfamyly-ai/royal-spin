/* v45: одиночные игры — исправлены «мутные»/невидимые символы слотов (одинаковые id в SVG), новый стол и карты Блэкджека,
   новый Хай-Лоу (карты и фон), новые 3D-кубики в Костях. */
;(function () {
  'use strict';
  var V = window.V43, S = V.S45, fm = V.fm, Z = V.Z, buzz = V.buzz;
  var sndp = function (k, x) { try { snd(k, x); } catch (e) {} };
  var edge = function () { return (typeof cfg !== 'undefined' && cfg && cfg.edge != null) ? cfg.edge : 3; };

  /* ---------- слоты: у каждого символа свои id градиентов ---------- */
  if (window.__slotSticker && !window.__slotSticker.__v45) {
    var base = window.__slotSticker;
    window.__slotSticker = function (s) { return S.uniq(base(s)); };
    window.__slotSticker.__v45 = 1;
  }

  /* ===================== БЛЭКДЖЕК ===================== */
  if (typeof G !== 'undefined' && G.blackjack) {
    G.blackjack.r = function () {
      var MS = { win: 'Победа!', blackjack: 'Блэкджек! Выплата x2.5', push: 'Ничья · ставка возвращена', lose: 'Перебор / дилер старше' };
      $('#gbody').innerHTML =
        '<div class="card bj45card"><div class="bj45" id="bj45">' +
          '<div class="bjshoe45" id="bjshoe"><i></i><i></i><i></i></div>' +
          '<div class="bjz45 d"><div class="bjhd45"><span>ДИЛЕР</span><b class="bjsc45" id="dv">?</b></div><div class="bjh45" id="dh"></div></div>' +
          '<div class="bjarc45"><svg viewBox="0 0 300 60" aria-hidden="true"><path id="bjarcp45" d="M20 10Q150 70 280 10" fill="none"/><text><textPath href="#bjarcp45" startOffset="50%" text-anchor="middle">BLACKJACK PAYS 3 TO 2 · ДИЛЕР ДОБИРАЕТ ДО 17</textPath></text></svg></div>' +
          '<div class="bjz45 p"><div class="bjh45" id="ph"></div><div class="bjhd45"><span>ТВОЯ РУКА</span><b class="bjsc45" id="pv">0</b></div></div>' +
          '<div class="bjchip45" id="bjchip"></div>' +
        '</div>' +
        '<div id="bb">' + betBox() + '<button class="go" id="go">\uD83C\uDCCF РАЗДАТЬ КАРТЫ</button></div>' +
        '<div id="ba" hidden><div class="opt bjopt45"><button id="hit">➕ Ещё</button><button id="std">✋ Хватит</button><button id="dbl">⚡ Удвоить</button></div></div>' +
        '<div class="msg" id="m"></div></div>';
      var shoe = $('#bjshoe'), table = $('#bj45');
      var from = function (el) { var a = shoe.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top }; };
      var score = function (id, v) { var el = $(id); if (!el) return; el.textContent = v; el.className = 'bjsc45' + (v === 21 ? ' ok' : v > 21 ? ' bad' : ''); };
      var shown = { p: 0, d: 0 };
      // дорисовываем только новые карты, старые не трогаем — так видно, как приходит каждая карта
      var hand = function (id, cards, key, hole) {
        var h = $(id), k = 0;
        if (cards.length < shown[key] || !h.children.length) { h.innerHTML = ''; shown[key] = 0; }
        var list = [];
        cards.slice(shown[key]).forEach(function (c) { h.insertAdjacentHTML('beforeend', S.card(c)); list.push(h.lastElementChild); });
        if (hole) { h.insertAdjacentHTML('beforeend', S.cardBack('hole45')); list.push(h.lastElementChild); }
        shown[key] = cards.length;
        return Promise.all(list.map(function (el) { var d = k++ * 220; if(!S.calm())setTimeout(function(){if(table.isConnected && !table.closest('[hidden]'))sndp('card');},d); return S.deal(el, from(el), d); }));
      };
      var curBet = 0;
      var chip = function (b) { curBet = b || 0; $('#bjchip').innerHTML = b ? '<span class="chip45"><b>' + fm(b) + '</b></span>' : ''; };
      var renderActive = function (v, fresh) {
        if (fresh) { $('#dh').innerHTML = ''; $('#ph').innerHTML = ''; shown = { p: 0, d: 0 }; }
        var dl = $('#dh').querySelector('.hole45') ? Promise.resolve() : hand('#dh', [v.dealer[0]], 'd', true);
        return dl.then(function () { return hand('#ph', v.player, 'p'); }).then(function () {
          score('#pv', v.pv); score('#dv', '?');
          $('#bb').hidden = true; $('#ba').hidden = false; $('#dbl').hidden = v.player.length > 2; $('#m').textContent = ''; $('#m').className = 'msg';
        });
      };
      var finishRound = async function (v) {
        await hand('#ph', v.player, 'p'); score('#pv', v.pv); $('#ba').hidden = true;
        var hole = $('#dh .hole45');
        if (hole && v.dealer[1]) {
          var tmp = document.createElement('div'); tmp.innerHTML = S.card(v.dealer[1], { down: true }); var real = tmp.firstChild; hole.replaceWith(real);
          await Z(120); await S.flipUp(real, 560); shown.d = 2;
        }
        await Z(300);
        for (var k = shown.d; k < v.dealer.length; k++) { await hand('#dh', v.dealer.slice(0, k + 1), 'd'); await Z(380); }
        score('#dv', v.dv);
        $('#bb').hidden = false;
        var m = $('#m'), w = v.win > 0 && v.res !== 'push';
        m.className = 'msg ' + (w ? 'win' : v.res === 'push' ? '' : 'lose');
        m.textContent = MS[v.res] + (w ? ' · +' + fm(v.win) + ' \uD83E\uDE99' : '');
        table.classList.remove('win45', 'lose45'); void table.offsetWidth; table.classList.add(w ? 'win45' : v.res === 'push' ? 'push45' : 'lose45');
        try { if(v.res!=='push')hap(w ? 'success' : 'error'); else sndp('click'); } catch (e) {}
        if (w) { sndp('win'); if (v.res === 'blackjack') try { boom(); } catch (e) {} } else if (v.res !== 'push') sndp('lose');
      };
      var act = function (a, d, fresh) {
        play(async function () {
          var r = await api(a, d);
          if (fresh) { table.classList.remove('win45', 'lose45', 'push45'); chip(d && d.bet); }
          if (a === 'bj_double') chip(curBet * 2);
          if (r.bj.done) { if (fresh) await renderActive(r.bj, true); await finishRound(r.bj); }
          else await renderActive(r.bj, fresh);
        });
      };
      $('#go').onclick = function () { act('bj_start', { bet: bet() }, true); };
      $('#hit').onclick = function () { act('bj_hit'); };
      $('#std').onclick = function () { act('bj_stand'); };
      $('#dbl').onclick = function () { act('bj_double'); };
      api('resume').then(function (r) { if (table.isConnected && r && r.bj) { chip(r.bj.bet); return renderActive(r.bj, true); } }).catch(function () {});
    };
  }

  /* ===================== ХАЙ-ЛОУ ===================== */
  if (typeof G !== 'undefined' && G.hilo) {
    G.hilo.r = function () {
      var lastState=null, live = false, stake = 0, hist = [], suit = function () { return (Math.random() * 4) | 0; }, cur = null;
      $('#gbody').innerHTML =
        '<div class="card hl45card"><div class="hl45" id="hl45">' +
          '<div class="hlrow45"><div class="hlslot45" id="hlcur"><div class="hlph45">?</div></div><div class="hldeck45" id="hldeck"><i></i><i></i>' + S.cardBack() + '</div></div>' +
          '<div class="hlinfo45"><span>Множитель</span><b id="hlm">x1.00</b><span>Угадано</span><b id="hlst">0</b></div>' +
          '<div class="hlhist45" id="hlh"></div>' +
        '</div>' +
        '<div class="hls45" id="hs2">Угадай: следующая карта выше или ниже?</div>' +
        '<div class="hlbt45"><button id="hi" disabled><b>▲ ВЫШЕ</b><small></small></button><button id="lo" disabled><b>▼ НИЖЕ</b><small></small></button></div>' +
        '<button class="go" id="hcash" hidden>Забрать</button><div id="hbet">' + betBox() + '<button class="go" id="go">СТАРТ</button></div><div class="msg" id="m"></div></div>';
      var slot = $('#hlcur'), deck = $('#hldeck');
      var paintHist = function () { $('#hlh').innerHTML = hist.slice(-7).map(function (c) { return S.card(c, { cls: 'mini' }); }).join(''); };
      var show = function (r, lost) {
        var c = { r: r, s: suit() }, old = slot.querySelector('.cd45');
        if (old && cur) { hist.push(cur); paintHist(); }
        cur = c;
        slot.innerHTML = S.card(c, { down: true, cls: lost ? 'bad45' : '' });
        var el = slot.firstChild, a = deck.getBoundingClientRect(), b = slot.getBoundingClientRect();
        return S.ani(el, [{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(.8)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }).then(function () { return S.flipUp(el, 460); });
      };
      var state = function (v) {
        lastState=v; live = true; stake = v.bet; $('#hbet').hidden = true;
        $('#hi').disabled = !v.mh; $('#lo').disabled = !v.ml;
        $('#hi small').textContent = v.mh ? 'x' + v.mh : '—'; $('#lo small').textContent = v.ml ? 'x' + v.ml : '—';
        $('#hcash').hidden = !v.steps; $('#hcash').textContent = '\uD83D\uDCB0 Забрать ' + fm(Math.floor(v.bet * v.mult)) + ' \uD83E\uDE99';
        $('#hlm').textContent = 'x' + Number(v.mult).toFixed(2); $('#hlst').textContent = v.steps;
        $('#hs2').textContent = v.steps ? 'Угадал! Рискнёшь ещё или заберёшь?' : 'Угадай: следующая карта выше или ниже?';
      };
      var stop = function () { live = false; $('#hbet').hidden = false; $('#hi').disabled = true; $('#lo').disabled = true; $('#hcash').hidden = true; };
      var guess = function (dir) {
        $('#hi').disabled = $('#lo').disabled = true;
        run(async function () {
          try {
            var b = await api('hilo_guess', { dir: dir });
            if (b.hilo.lost) { await show(b.hilo.card, true); stop(); $('#hs2').textContent = 'Не угадал…'; $('#hl45').classList.add('lose45'); res('#m', 0, stake); }
            else { await show(b.hilo.card); state(b.hilo); sndp('gem', b.hilo.steps); buzz('light'); }
          } catch (u) { fail('#m', u); if (live && lastState && slot.isConnected) state(lastState); }
        });
      };
      $('#go').onclick = function () {
        run(async function () {
          try { var v = bet(); $('#m').textContent = ''; $('#m').className = 'msg'; $('#hl45').classList.remove('lose45', 'win45'); hist = []; cur = null; paintHist(); slot.innerHTML = '';
            var b = await api('hilo_start', { bet: v }); await show(b.hilo.card); state(b.hilo);
          } catch (u) { fail('#m', u); }
        });
      };
      $('#hi').onclick = function () { guess('hi'); };
      $('#lo').onclick = function () { guess('lo'); };
      $('#hcash').onclick = function () { run(async function () { try { var v = await api('hilo_cash'); stop(); $('#hs2').textContent = 'Забрал x' + v.mult; $('#hl45').classList.add('win45'); res('#m', v.win, stake); } catch (b) { fail('#m', b); } }); };
      api('resume').then(function (v) { if (slot.isConnected && v.hilo) return show(v.hilo.card).then(function () { if(slot.isConnected) state(v.hilo); }); }).catch(function () {});
    };
  }

  /* ===================== КОСТИ ===================== */
  if (typeof G !== 'undefined' && G.dice) {
    G.dice.r = function () {
      var mode = 'under', t = 7;
      var ways = function (s) { return 6 - Math.abs(s - 7); };
      var calc = function (m, s) { var c = 0; for (var x = 2; x <= 12; x++) if (m === 'under' ? x < s : m === 'over' ? x > s : x === s) c += ways(x); var mu = c ? (36 / c) * (1 - edge() / 100) : 0; return { c: c, mu: mu, ok: c > 0 && mu >= 1.02 }; };
      var sums = ''; for (var s = 2; s <= 12; s++) sums += '<button data-s="' + s + '">' + s + '</button>';
      $('#gbody').innerHTML =
        '<div class="card"><div class="dt45" id="dt45"><div class="dtres45" id="roll">\uD83C\uDFB2 Брось кубики</div><div class="dtpair45">' + S.die(1, 'a') + S.die(6, 'b') + '</div></div>' +
        '<div class="opt" id="md"><button class="on" data-m="under">▼ Меньше</button><button data-m="exact">\uD83C\uDFAF Ровно</button><button data-m="over">▲ Больше</button></div>' +
        '<div class="dc-sums" id="sm">' + sums + '</div><div style="text-align:center;margin:6px 0 10px;font-size:13.5px" id="info"></div>' +
        betBox() + '<button class="go" id="go">\uD83C\uDFB2 БРОСИТЬ КУБИКИ</button><div class="msg" id="m"></div></div>';
      var info = function () {
        if (!calc(mode, t).ok) t = 7;
        $$('#sm button').forEach(function (b) { var s = +b.dataset.s, z = mode === 'under' ? s < t : mode === 'over' ? s > t : s === t; b.disabled = !calc(mode, s).ok; b.classList.toggle('on', s === t); b.classList.toggle('win-zone', z && s !== t); b.classList.remove('rolled'); });
        var r = calc(mode, t);
        $('#info').innerHTML = 'Сумма <b>' + (mode === 'under' ? 'меньше ' : mode === 'over' ? 'больше ' : 'ровно ') + t + '</b> · шанс <b style="color:#4ee6a0">' + (r.c / 36 * 100).toFixed(1) + '%</b> · выплата <b style="color:#f6dd9b">x' + r.mu.toFixed(2) + '</b>';
      };
      info();
      $$('#sm button').forEach(function (b) { b.onclick = function () { t = +b.dataset.s; sndp('click'); info(); }; });
      sel('#md', function (b) { mode = b.dataset.m; sndp('click'); info(); });
      $('#go').onclick = function () {
        play(async function () {
          var b = bet(), go = $('#go'), card=go.closest('.card');const inputs=[...card.querySelectorAll('button,input')], old=inputs.map(x=>x.disabled);inputs.forEach(x=>x.disabled=true);
          try {
            $('#m').textContent = ''; $('#m').className = 'msg'; $('#roll').textContent = '\uD83C\uDFB2 Бросок…'; $('#roll').className = 'dtres45';
            $$('#sm button').forEach(function (x) { x.classList.remove('rolled'); }); sndp('click');
            var r = await api('dice', { bet: b, mode: mode, target: t }), d = card.querySelectorAll('.dc45');if(!card.isConnected || card.closest('[hidden]'))return;
            await Promise.all([S.roll(d[0], r.d1, 2300, 0), S.roll(d[1], r.d2, 2500, 1)]);
            if(!card.isConnected || card.closest('[hidden]'))return; $('#roll').textContent = r.d1 + ' + ' + r.d2 + ' = ' + r.sum; $('#roll').className = 'dtres45 on ' + (r.win > 0 ? 'win' : 'lose');
            var sb = $('#sm button[data-s="' + r.sum + '"]'); if (sb) sb.classList.add('rolled');
            res('#m', r.win, b);
          } finally { inputs.forEach((x,i)=>x.disabled=old[i]); }
        });
      };
    };
  }
})();
