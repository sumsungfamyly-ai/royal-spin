import {plTable,weights,paid} from '../../lib/arcade48.js';
import {arena,course,position} from './arena48.mjs';
const nf=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const modes={low:'Низкий',mid:'Средний',high:'Высокий'};
const S=window.V43.S45;
S.plMults=(risk='mid')=>plTable(risk,cfg.edge??3);
G.plinko.d='12 рядов · 3 уровня риска';
G.plinko.r=function(){
 const body=document.querySelector('#gbody');let edge=cfg.edge??3,risk='mid',busy=false;const history=[];
 body.innerHTML=`<div class="card pl48"><header><div><small>ROYAL SPIN · АРКАДА</small><h2>Арена Плинко</h2></div><span>12 рядов</span></header><div class="stage48"></div><div class="band48" aria-live="polite"><small>ИТОГ БРОСКА</small><b>Шар на старте</b><span>Выбери риск и ставку</span></div><div class="opts48" aria-label="Уровень риска">${Object.entries(modes).map(([k,v])=>`<button data-risk="${k}">${v}</button>`).join('')}</div>${betBox()}<button class="go" id="go">Бросить шар</button><div class="msg" id="m" role="status"></div><div class="recent48" aria-label="Последние результаты"></div><details><summary>Карман, шанс и выплата</summary><p>В каждом ряду шар с равным шансом идёт влево или вправо. Риск меняет выплаты, но не шансы. Выплата включает ставку и округляется вниз до целой фишки.</p><table><thead><tr><th>Карман</th><th>Шанс каждого</th><th>Множитель</th><th>Выплата</th></tr></thead><tbody></tbody></table></details></div>`;
 const card=body.querySelector('.pl48'),q=s=>card.querySelector(s),stage=q('.stage48'),band=q('.band48'),amount=q('.amt'),go=q('#go'),msg=q('#m');
 const here=()=>card.isConnected&&!card.closest('[hidden]');
 const stats=(title,sub)=>{band.querySelector('b').textContent=title;band.querySelector('span').textContent=sub;};
 function quote(){const bt=Number(amount.value),table=plTable(risk,edge);q('tbody').innerHTML=table.slice(0,7).map((m,i)=>`<tr><td>${i===6?'7':`${i+1} / ${13-i}`}</td><td>${(weights[i]/4096*100).toLocaleString('ru',{maximumFractionDigits:3})}%</td><td>×${nf(m)}</td><td>${Number.isSafeInteger(bt)&&bt>0&&bt<=cfg.maxBet?nf(paid(bt,m)):'—'}</td></tr>`).join('');}
 function draw(){stage.innerHTML=arena(plTable(risk,edge));card.querySelectorAll('[data-risk]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.risk===risk)));quote();}
 amount.addEventListener('input',quote);card.addEventListener('click',e=>{if(e.target.closest('[data-chip],.chips button'))queueMicrotask(quote);});
 card.querySelectorAll('[data-risk]').forEach(b=>b.onclick=()=>{if(busy)return;risk=b.dataset.risk;draw();msg.textContent='';stats('Шар на старте','Риск: '+modes[risk]);});
 draw();
 async function fall(path,slot){const nodes=course(path),ball=q('[data-ball]');if(nodes[13].x!==30+slot*30)throw Error('Траектория не совпала с карманом');
 const duration=S.calm()?0:2350;let last=-1,lit=null;
 await new Promise(resolve=>{const start=performance.now();function frame(ts){if(!here()||document.hidden)return resolve();const t=duration?Math.min(1,(ts-start)/duration):1,p=position(nodes,t);ball.setAttribute('cx',p.x);ball.setAttribute('cy',p.y);
 if(p.contact!==last&&p.contact>=0){last=p.contact;const n=nodes[last+1];if(lit)lit.classList.remove('lit48');lit=q(`[data-pin="${n.row}-${n.col}"]`);lit.classList.add('lit48');if(duration&&t<1)snd('peg48',last);}
 if(t===1)return resolve();requestAnimationFrame(frame);}frame(start);});
 if(lit)lit.classList.remove('lit48');ball.setAttribute('cx',nodes[13].x);ball.setAttribute('cy',nodes[13].y);q(`[data-bin="${slot}"]`).classList.add('land48');}
 go.onclick=()=>play(async()=>{if(busy)return;const bt=Number(amount.value);if(!Number.isSafeInteger(bt)||bt<cfg.minBet||bt>cfg.maxBet||bt>me.balance){msg.textContent=bt>me.balance?'Недостаточно фишек':`Нужна целая ставка от ${nf(cfg.minBet)} до ${nf(cfg.maxBet)}`;return;}
 busy=true;window.RS?.set('pl48',true);const controls=[...card.querySelectorAll('input,button')],disabled=controls.map(b=>b.disabled);controls.forEach(b=>b.disabled=true);msg.textContent='';stats('Бросок…',`Ставка ${nf(bt)} · риск ${modes[risk]}`);go.textContent='Шар в игре…';let settled=null;
 try{const r=await api('plinko',{bet:bt,risk,edge});if(!here())return;if(r.reprice){edge=r.edge;draw();stats('Выплаты обновились','Ставка не списана. Проверь таблицу и подтверди бросок.');return;}settled=r;stage.innerHTML=arena(plTable(risk,edge));await fall(r.path,r.slot);if(!here())return;const net=r.win-bt;stats(`Карман ${r.slot+1} · ×${nf(r.mult)}`,`Ставка ${nf(bt)} · выплата ${nf(r.win)} · итог ${net>0?'+':''}${nf(net)}`);if(!document.hidden){snd(net>0?'win':net===0?'click':'lose');}history.unshift(`×${nf(r.mult)}`);history.length=Math.min(history.length,5);q('.recent48').textContent='Последние: '+history.join(' · ');
 }catch(e){if(here()){stats(settled?'Бросок рассчитан':'Бросок не показан',settled?'Выплата: '+nf(settled.win):'При обрыве связи проверь историю перед повтором');msg.textContent=e.message;}}
 finally{window.RS?.set('pl48',false);busy=false;controls.forEach((b,i)=>b.disabled=disabled[i]);go.textContent='Бросить шар';quote();}});
};
