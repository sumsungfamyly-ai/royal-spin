import test from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import {spawn} from 'node:child_process'; import {once} from 'node:events'; import {BBS} from '../lib/board.js';
const port=23510, base='http://127.0.0.1:'+port; let proc;
test.before(async()=>{proc=spawn(process.execPath,['--require','./tests/notify47.cjs','dev/server.mjs'],{env:{...process.env,PORT:String(port),WEBHOOK_SECRET:'fixture',BOT_USERNAME:' @FixtureBot ',MINI_APP_SHORT_NAME:'club',CRON_SECRET:'fixture',ADMIN_PASSWORD:'fixture'},cwd:new URL('../',import.meta.url),stdio:['ignore','pipe','inherit']});await once(proc.stdout,'data');});test.after(()=>proc.kill());
async function post(path,body,headers={}){return fetch(base+path,{method:'POST',body:JSON.stringify(body),headers});}
async function call(id,action,data={},ref){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'Test'})});if(ref)p.set('start_param','ref_'+ref);const key=crypto.createHmac('sha256','WebAppData').update('dev:token').digest();p.set('hash',crypto.createHmac('sha256',key).update([...p].map(([k,v])=>k+'='+v).sort().join('\n')).digest('hex'));return (await post('/api/game',{initData:String(p),action,...data})).json();}
const db=async(...args)=>(await(await fetch('http://127.0.0.1:'+(port+1),{method:'POST',body:JSON.stringify(args)})).json()).result;
const get=async k=>JSON.parse(await db('GET',k)), put=(k,v)=>db('SET',k,JSON.stringify(v));
const patch=async(id,fields)=>{const k='user:'+id;await put(k,{...await get(k),...fields});};
import {pvNew,pvAct,pvTick,pvView} from '../lib/pv.js';
test('Краш: два подтверждения, повторное нажатие, единый старт, нельзя забрать заранее',()=>{
  for(const opponent of ['bot','92']){const now=1000000,m=pvNew('id','crash','91',opponent,10,now); m.cr.cp=4;
    assert.equal(pvTick(m,{},now+15000),false);assert.equal(pvView(m,'a',now).cr.cp,null);assert.throws(()=>pvAct(m,'a','cash',{},null,now));
    pvAct(m,'a','ready',{},null,now+15000);if(opponent!=='bot'){assert.equal(m.cr.t0,null);assert.deepEqual(pvView(m,'b',now).cr.ready,{me:false,op:true});pvAct(m,'b','ready',{},null,now+16000);}
    const start=m.cr.t0;assert.ok(start>now+16000);pvAct(m,'a','ready',{},null,start);assert.equal(start,m.cr.t0);assert.throws(()=>pvAct(m,'a','cash',{},null,start-1));pvAct(m,'a','cash',{},null,start+500);assert.ok(m.s.a.cash>1);assert.throws(()=>pvAct(m,'a','cash',{},null,start+999));
  }
});
test('Дурак: бот взял сразу или после подкидывания — следующий заход игрока',async()=>{
 const u=6101;await call(u,'me');const id=(await call(u,'durak_bot',{bet:10})).durakId;const key='durak:'+id;
 for(const extra of [false,true]){let m=await get(key);Object.assign(m,{att:'a',turn:'a',phase:'attack',taking:false,limit:2,trump:3,deck:[30,31,32],hands:{a:extra?[5,14,7]:[5,7],b:[0,1]},table:[],status:'active'});await put(key,m);
 await call(u,'durak_move',{id,mv:{k:'attack',c:5}});m=await get(key);m.botAt=1;await put(key,m);let v=(await call(u,'durak_bot_tick',{id})).durak;
 if(extra){assert.ok(v.taking);assert.equal(v.turn,'a');v=(await call(u,'durak_move',{id,mv:{k:'attack',c:14}})).durak;}
 assert.equal(v.turn,'a');assert.equal(v.att,'a');assert.equal(v.table.length,0);assert.equal(v.phase,'attack');const tick=(await call(u,'durak_bot_tick',{id})).durak;assert.equal(tick.rev,v.rev);assert.ok(tick.legal.atk.length);
 }
});
test('Дурак: перевод меняет защитника; подкидной, отбой и короткая рука запрещают перевод',async()=>{
 const u=6102;await call(u,'me');const id=(await call(u,'durak_bot',{bet:10,opt:1})).durakId,key='durak:'+id;const base=await get(key);assert.equal(base.variant,'transfer');
 for(const [variant,table,opp,ok] of [['transfer',[[2,null]],[7,8],true],['throw',[[2,null]],[7,8],false],['transfer',[[2,null]],[7],false],['transfer',[[2,3],[11,null]],[7,8,9],false]]){
 await put(key,{...base,variant,table,att:'b',turn:'a',phase:'defend',hands:{a:[20,25],b:opp}});const before=(await call(u,'durak_state',{id})).durak;assert.equal(before.legal.transfer.includes(20),ok);const r=await call(u,'durak_move',{id,mv:{k:'transfer',c:20}});if(ok){assert.equal(r.durak.turn,'b');assert.equal(r.durak.att,'a');assert.deepEqual(r.durak.table,[[2,null],[20,null]]);}else assert.ok(r.error);}
});
test('Онлайн подбирает только одинаковые правила Дурака',async()=>{for(const u of [6200,6201,6202])await call(u,'me');assert.ok((await call(6200,'of_find',{game:'durak',bet:10,opt:1})).queued);assert.ok((await call(6201,'of_find',{game:'durak',bet:10,opt:0})).queued);const o=(await call(6202,'of_find',{game:'durak',bet:10,opt:1})).offer;assert.equal(o.opt,1);assert.equal((await call(6200,'durak_state',{id:o.start.id})).durak.variant,'transfer');});
test('Краш с другом: готовность сохраняется; отсутствие второго подтверждения возвращает обе ставки один раз',async()=>{const a=6301,b=6302;await call(a,'me');await call(b,'me',{},a);const initial=(await call(a,'me')).me.balance;const offer=(await call(a,'of_send',{game:'crash',friend:String(b),bet:20})).offer;const id=(await call(b,'of_accept',{id:offer.id})).offer.start.id;await call(a,'pv_act',{id,act:'ready'});assert.deepEqual((await call(b,'pv_state',{id})).pv.cr.ready,{me:false,op:true});const k='pv:'+id,m=await get(k);m.cr.until=1;await put(k,m);assert.equal((await call(a,'pv_state',{id})).pv.w,'draw');await call(b,'pv_state',{id});assert.equal((await call(a,'me')).me.balance,initial);});
