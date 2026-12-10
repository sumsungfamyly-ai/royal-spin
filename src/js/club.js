// Представление карточного стола. Номиналы берутся только из серверного состояния.
(() => {
  const suits=['♠','♥','♦','♣'], names=['Пики','Червы','Бубны','Трефы'];
  const rank=c=>['6','7','8','9','10','В','Д','К','Т'][c%9];
  window.clubBito=v=>{const pair=v.lastPair;const cards=pair?.length===2?' ('+pair.map(c=>rank(c)+suits[Math.floor(c/9)]).join(' → ')+')':'';return 'Бито'+cards+'. '+(v.turn===v.role?'Теперь твой заход.':'Теперь заходит соперник.');};
  window.clubDeck=v=>`<aside class="shoeClub" aria-label="Колода и козырь"><div class="stockClub ${[1,2].includes(v.trump)?'red':''} ${v.deckN?'':'empty'}" aria-hidden="true">${v.deckN?rank(v.trumpCard):''}<i>${suits[v.trump]}</i></div><div><small>Козырь</small><strong>${names[v.trump]}</strong><span>Колода: <b>${v.deckN}</b></span></div></aside><small class="variantClub">${v.variant==='transfer'?'Переводной':'Подкидной'}</small>`;
  window.clubTransfers=v=>!(v.legal.transfer||[]).length?'':`<div class="shiftClub"><small>Перевести атаку</small>${v.legal.transfer.map(c=>`<button data-transfer="${c}" aria-label="Перевести: ${rank(c)}, ${names[Math.floor(c/9)]}">${rank(c)} ${suits[Math.floor(c/9)]}</button>`).join('')}</div>`;
  window.clubFinish=(win,o)=>{
    document.getElementById('clubResult')?.remove();const el=document.createElement('div');el.id='clubResult';el.className=win?'won':'';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','clubTitle');
    el.innerHTML=`<section><small>ROYAL SPIN &nbsp; / &nbsp; КАРТОЧНЫЙ КЛУБ</small><img src="/img/club/${win?'victory':'jester'}.svg" alt=""><h2 id="clubTitle">${win?'Победа!':'Ты остался дураком'}</h2><p></p><button>К результату партии</button></section>`;
    el.querySelector('p').textContent=String(o.sub||'').replace(/[^\d+−\-\s.,]/gu,'').trim()+' фишек'; document.body.append(el);const btn=el.querySelector('button');btn.onclick=()=>{el.remove();document.getElementById('dkre')?.focus()};el.onkeydown=e=>{if(e.key==='Escape')btn.click();if(e.key==='Tab'){e.preventDefault();btn.focus()}};btn.focus();
  };
})();
