import test from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import {spawn} from 'node:child_process'; import {once} from 'node:events'; import {BBS} from '../lib/board.js';
const port=21749, base='http://127.0.0.1:'+port; let proc;
test.before(async()=>{proc=spawn(process.execPath,['--require','./tests/tg-stub.cjs','dev/server.mjs'],{env:{...process.env,PORT:String(port),WEBHOOK_SECRET:'fixture',BOT_USERNAME:' @FixtureBot ',MINI_APP_SHORT_NAME:'club',CRON_SECRET:'fixture',ADMIN_PASSWORD:'fixture'},cwd:new URL('../',import.meta.url),stdio:['ignore','pipe','inherit']});await once(proc.stdout,'data');});test.after(()=>proc.kill());
async function post(path,body,headers={}){return fetch(base+path,{method:'POST',body:JSON.stringify(body),headers});}
async function call(id,action,data={},ref){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'Test'})});if(ref)p.set('start_param','ref_'+ref);const key=crypto.createHmac('sha256','WebAppData').update('dev:token').digest();p.set('hash',crypto.createHmac('sha256',key).update([...p].map(([k,v])=>k+'='+v).sort().join('\n')).digest('hex'));return (await post('/api/game',{initData:String(p),action,...data})).json();}

test('Дуэль: полный банк один раз при 2:0, 2:1, ничьей и сдаче',async()=>{
 const A=49001,B=49002;await call(A,'me');await call(B,'me',{},A);
 for(const moves of [['s','s'],['s','p','s'],Array(7).fill('r'),[]]){
  const before=await Promise.all([A,B].map(async u=>(await call(u,'me')).me.balance));
  assert.ok((await call(A,'of_send',{game:'rps',bet:100.9,friend:String(B)})).error);
  const offer=(await call(A,'of_send',{game:'rps',bet:100,friend:String(B)})).offer;
  const id=(await call(B,'of_accept',{id:offer.id})).offer.start.id;
  for(const [i,u] of [A,B].entries())assert.equal((await call(u,'me')).me.balance,before[i]-100);
  for(const move of moves){await call(A,'pv_act',{id,inp:{move:'r'}});await call(B,'pv_act',{id,inp:{move}});}
  if(!moves.length)await call(B,'pv_resign',{id});
  const v=(await call(A,'pv_state',{id})).pv,draw=moves.length===7;assert.equal(v.status,'done');assert.equal(v.w,draw?'draw':'a');assert.equal(v.fee,0);assert.equal(v.paid,draw?100:200);
  if(moves.length===2)assert.deepEqual(v.r.sc,{me:2,op:0});
  await call(B,'pv_resign',{id});for(const [i,u] of [A,B].entries()){const r=await call(u,'history');assert.equal(r.me.balance,before[i]+(draw?0:i?-100:100));assert.equal(r.hist[0].b,100);assert.equal(r.hist[0].w,draw?100:i?0:200);}
 }
});
