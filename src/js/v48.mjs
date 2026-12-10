import {payouts,odds} from '../../lib/plinko51.js';
import {plTable,weights} from '../../lib/arcade48.js';
import {arena,course,position} from './arena48.mjs';
const nf=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const modes={low:'Низкий',mid:'Средний',high:'Высокий'};
const S=window.V43.S45;
S.plMults=(risk='mid')=>plTable(risk,cfg.edge??3);
G.plinko.d='12 рядов · 3 уровня риска';
G.plinko.r=function(){
 const body=document.querySelector('#gbody');let risk='mid',busy=false;const history=[];
 body.innerHTML=`<div class="card pl48"><header><div><small>ROYAL SPIN · АРКАДА</small><h2>Арена Плинко</h2></div><span>12 рядов</span></header><div class="stage48"></div><div class="band48" aria-live="polite"><small>ИТОГ БРОСКА</small><b>Шар на старте</b><span>Выбери риск и ставку</span></div><div class="opts48" aria-label="Уровень риска">${Object.entries(modes).map(([k,v])=>`<button data-risk="${k}">${v}</button>`).join('')}</div><div class="chances51" aria-live="polite"></div>${betBox()}<button class="go" id="go">Бросить шар</button><button class="try51" type="button">Тренировка · без списания</button><div class="msg" id="m" role="status"></div><div class="recent48" aria-label="Последние результаты"></div><details><summary>Карман, шанс и выплата</summary><p>В каждом ряду шар с равным шансом идёт влево или вправо. Все три риска возвращают в среднем 100% ставки по всем 4096 путям. Это не гарантия для отдельного броска. Выплата в последнем столбце точная, множитель для удобства округлён.</p><table><thead><tr><th>Карман</th><th>Шанс каждого</th><th>Множитель</th><th>Выплата</th></tr></thead><tbody></tbody></table></details></div>`;
 const card=body.querySelector('.pl48'),q=s=>card.querySelector(s),stage=q('.stage48'),band=q('.band48'),amount=q('.amt'),go=q('#go'),msg=q('#m');
 const here=()=>card.isConnected&&!card.closest('[hidden]');
 const stats=(title,sub)=>{band.querySelector('b').textContent=title;band.querySelector('span').textContent=sub;};
 function quote(){const bt=Number(amount.value),valid=Number.isSafeInteger(bt)&&bt>=cfg.minBet&&bt<=cfg.maxBet,table=valid?payouts(risk,bt):null;
 const pct=n=>(100*n).toLocaleString('ru',{maximumFractionDigits:2})+'%';
 if(table){const o=odds(table,bt);q('.chances51').textContent=`Прибыль ${pct(o.profit)} · возврат ставки ${pct(o.push)} · убыток ${pct(o.loss)}. Средняя выплата: ${nf(bt)}.`;}else q('.chances51').textContent='Для расчёта шансов введи целую ставку в допустимых пределах.';
 q('tbody').innerHTML=weights.slice(0,7).map((w,i)=>`<tr><td>${i===6?'7':`${i+1} / ${13-i}`}</td><td>${pct(w/4096)}</td><td>${table?'×'+nf(table[i]/bt):'—'}</td><td>${table?nf(table[i]):'—'}</td></tr>`).join('');
 stage.innerHTML=arena(table?table.map(v=>nf(v/bt)):Array(13).fill('—'));}
 function draw(){card.querySelectorAll('[data-risk]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.risk===risk)));quote();}
 amount.addEventListener('input',quote);card.addEventListener('click',e=>{if(e.target.closest('[data-chip],.chips button'))queueMicrotask(quote);});
 card.querySelectorAll('[data-risk]').forEach(b=>b.onclick=()=>{if(busy)return;risk=b.dataset.risk;draw();msg.textContent='';stats('Шар на старте','Риск: '+modes[risk]);});
 draw();
 async function fall(path,slot){const nodes=course(path),ball=q('[data-ball]');if(nodes[13].x!==30+slot*30)throw Error('Траектория не совпала с карманом');
 const duration=S.calm()?0:2800;let last=-1,lit=null;
 await new Promise(resolve=>{const start=performance.now();function frame(ts){if(!here()||document.hidden)return resolve();const t=duration?Math.min(1,(ts-start)/duration):1,p=position(nodes,t);ball.setAttribute('cx',p.x);ball.setAttribute('cy',p.y);
 if(p.contact!==last&&p.contact>=0){last=p.contact;const n=nodes[last+1];if(lit)lit.classList.remove('lit48');lit=q(`[data-pin="${n.row}-${n.col}"]`);lit.classList.add('lit48');if(duration&&t<1)snd('peg48',last);}
 if(t===1)return resolve();requestAnimationFrame(frame);}frame(start);});
 if(lit)lit.classList.remove('lit48');ball.setAttribute('cx',nodes[13].x);ball.setAttribute('cy',nodes[13].y);q(`[data-bin="${slot}"]`).classList.add('land48');}
 const run=training=>play(async()=>{if(busy)return;const bt=Number(amount.value);if(!Number.isSafeInteger(bt)||bt<cfg.minBet||bt>cfg.maxBet||(!training&&bt>me.balance)){msg.textContent=bt>me.balance?'Недостаточно фишек':`Нужна целая ставка от ${nf(cfg.minBet)} до ${nf(cfg.maxBet)}`;return;}
 busy=true;window.RS?.set('pl48',true);const controls=[...card.querySelectorAll('input,button')],disabled=controls.map(b=>b.disabled);controls.forEach(b=>b.disabled=true);msg.textContent='';stats(training?'Тренировка · без ставки':'Бросок…',`Ставка ${nf(bt)} · риск ${modes[risk]}`);go.textContent='Шар в игре…';let settled=null;
 try{let r;if(training){const path=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x&1),slot=path.reduce((a,b)=>a+b),win=payouts(risk,bt)[slot];r={path,slot,win,mult:win/bt};}else r=await api('plinko',{bet:bt,risk,table:'fair51'});if(!here())return;settled=r;quote();await fall(r.path,r.slot);if(!here())return;const net=r.win-bt;stats(`${training?'Тренировка · ':''}Карман ${r.slot+1} · ×${nf(r.mult)}`,training?`Условная выплата ${nf(r.win)} · баланс не изменился`:`Ставка ${nf(bt)} · выплата ${nf(r.win)} · итог ${net>0?'+':''}${nf(net)}`);if(!document.hidden){snd(net>0?'win':net===0?'click':'lose');}if(!training)history.unshift(`×${nf(r.mult)}`);history.length=Math.min(history.length,5);q('.recent48').textContent='Последние: '+history.join(' · ');
 }catch(e){if(here()){stats(settled?'Бросок рассчитан':'Бросок не показан',settled?'Выплата: '+nf(settled.win):'При обрыве связи проверь историю перед повтором');msg.textContent=e.message;}}
 finally{window.RS?.set('pl48',false);busy=false;controls.forEach((b,i)=>b.disabled=disabled[i]);go.textContent='Бросить шар';}});
 go.onclick=()=>run(false);q('.try51').onclick=()=>run(true);
};
