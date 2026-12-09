/* Соло Блок Бласт: поле живёт до конца партии. Предпросмотр не меняет модель. */
;(function () {
 const shapes = window.V43.bbShapes;
 G.blockblast.r = function () {
   const host = $('#gbody');
   host.innerHTML = '<div id="bbc" class="card bb46"><div class="intro46"><h3>Блок Бласт</h3><p>Собирай полные ряды и столбцы на поле 8 × 8.</p>'+betBox()+'<button class="go" id="go" disabled>Начать игру</button></div><div class="msg" id="m" aria-live="polite"></div></div>';
   const box = host.querySelector('#bbc'), msg = box.querySelector('#m'), go=box.querySelector('#go');
   let state, pending=false, ended=false, sel=-1, grid, tray, gesture, frame=0, marks=[];
   const active=()=>box.isConnected && !ended && !pending;
   const tip=text=>{msg.textContent=text;};
   function cancel(){if(frame)cancelAnimationFrame(frame);frame=0;gesture?.ghost?.remove();gesture=null;marks.forEach(c=>c.classList.remove('pv','bad'));marks=[];window.removeEventListener('blur',cancel);}
   function mount(){box.querySelector('.intro46').remove();msg.insertAdjacentHTML('beforebegin','<div class="bbs"><span>Очки <b>0</b></span><span>Ставка <b></b></span></div><div id="bbg" class="bbg" aria-label="Игровое поле 8 на 8">'+Array.from({length:64},(_,i)=>'<div data-cell="'+i+'"></div>').join('')+'</div><small class="bbpv">Выбери фигуру и нажми клетку или перетащи её на поле.</small><div class="bbp">'+[1,2,3].map(i=>'<button aria-label="Фигура '+i+'"></button>').join('')+'</div><button id="cash" class="go"></button>');grid=box.querySelector('.bbg');tray=box.querySelector('.bbp');
    grid.onclick=e=>{const c=e.target.closest('[data-cell]');if(!c||!active()||sel<0)return;place(+c.dataset.cell%8,Math.floor(+c.dataset.cell/8));};
    tray.onclick=e=>{const b=e.target.closest('button');if(active()&&b&&!b.disabled)select([...tray.children].indexOf(b));};
    tray.onpointerdown=e=>{const b=e.target.closest('button');if(!active()||gesture||!e.isPrimary||e.button!==0||!b||b.disabled)return;select([...tray.children].indexOf(b));gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};tray.setPointerCapture(e.pointerId);window.addEventListener('blur',cancel);};
    tray.onpointermove=e=>{if(!gesture||e.pointerId!==gesture.id)return;gesture.moved ||= Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5;gesture.cx=e.clientX;gesture.cy=e.clientY;if(gesture.moved&&!frame)frame=requestAnimationFrame(()=>{frame=0;if(!gesture)return;if(!box.isConnected||box.closest('[hidden]'))return cancel();
      if(!gesture.ghost){const tile=grid.firstElementChild.getBoundingClientRect();gesture.ghost=tray.children[sel].firstChild.cloneNode(true);gesture.ghost.classList.add('bbfloat46');gesture.ghost.style.setProperty('--cell',tile.width+'px');document.body.append(gesture.ghost);}
      gesture.ghost.style.transform=`translate3d(${gesture.cx}px,${gesture.cy}px,0) translate(-50%,-115%)`;mark(target(gesture.cx,gesture.cy));});};
    tray.onpointercancel=tray.onlostpointercapture=e=>{if(gesture&&e.pointerId===gesture.id)cancel();};
    tray.onpointerup=e=>{if(!gesture||gesture.id!==e.pointerId)return;const dest=gesture.moved&&target(e.clientX,e.clientY);cancel();if(dest&&active())place(dest[0],dest[1]);};
    box.querySelector('#cash').onclick=()=>request('bb_cash');
   }
   function select(i){sel=i;[...tray.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i?'true':'false'));}
   function shape(){return shapes[state.pcs[sel]];}
   function target(x,y){const c=document.elementFromPoint(x,y)?.closest('[data-cell]');if(!c||c.parentNode!==grid)return null;const n=+c.dataset.cell;return [n%8,Math.floor(n/8)];}
   function cells(x,y){return shape().map(([r,c])=>[r+y,c+x]);}
   function fits(cs){return cs.every(([r,c])=>r>=0&&c>=0&&r<8&&c<8&&!state.bd[r*8+c]);}
   function mark(at){const key=at?at.join(':'):'';if(gesture.key===key)return;gesture.key=key;marks.forEach(c=>c.classList.remove('pv','bad'));marks=[];if(!at)return;const cs=cells(...at), cls=fits(cs)?'pv':'bad';for(const [r,c] of cs)if(r>=0&&r<8&&c>=0&&c<8){let el=grid.children[r*8+c];el.classList.add(cls);marks.push(el);}}
   function place(x,y){if(sel<0||!shape()||!fits(cells(x,y)))return tip('Здесь фигура не помещается. Выбери другую клетку.');request('bb_move',{i:sel,x,y});}
   function paint(){if(!grid)mount();state.bd.forEach((v,i)=>{const c=grid.children[i];if(c.dataset.v!==String(v)){c.className=v?'bc'+v:'';c.dataset.v=v;}});box.querySelector('.bbs b').textContent=fmt(state.sc);box.querySelector('.bbs span:last-child b').textContent=fmt(state.bet);state.pcs.forEach((s,i)=>{const b=tray.children[i];b.disabled=s==null||ended;if(b.dataset.s===String(s))return;b.dataset.s=s;b.replaceChildren();if(s==null)return;const sh=shapes[s],w=Math.max(...sh.map(q=>q[1]))+1;const mini=document.createElement('span');mini.className='mini46';mini.style.gridTemplateColumns=`repeat(${w}, 1fr)`;for(const [r,c] of sh){const tile=document.createElement('i');tile.className='bc'+(1+s%6);tile.style.gridArea=`${r+1} / ${c+1}`;mini.append(tile);}b.append(mini);});if(sel>=0&&state.pcs[sel]==null)sel=-1;select(sel);const cash=box.querySelector('#cash');cash.disabled=ended;cash.textContent='Забрать '+fmt(Math.floor(state.bet*state.mult))+' · ×'+state.mult;}
   async function request(action,data={}){if(!active())return;pending=true;cancel();tip('');try{const r=await api(action,data);if(!box.isConnected)return;if(!r.bb)return;ended=!!r.over;state={...state,...r.bb};if(r.over)state.mult=r.mult;sel=-1;paint();if(ended){tip('Партия окончена · выплата '+fmt(r.win)+' фишек');const again=document.createElement('button');again.className='go';again.textContent='Играть снова';again.onclick=G.blockblast.r;box.append(again);}}catch(e){tip(e.message);}finally{pending=false;go.disabled=false;}}
   go.onclick=()=>{try{request('bb_start',{bet:bet()});}catch(e){tip(e.message);}};request('bb_state');
 };
})();
