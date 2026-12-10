// Exercise the shipping handler instead of the retired window.tile43 helper.
import test from 'node:test';import assert from 'node:assert/strict';import {table} from './block-ui-fixture.mjs';
test('Блок Бласт: угол, отмена, занятая клетка и ход касанием',async()=>{
 const bd=Array(64).fill(0);bd[0]=1;const {calls,tray,grid,btn,selectTarget}=await table([[0,0],[0,1],[1,0]],bd);
 const ev=x=>({target:btn,pointerId:1,clientX:x,clientY:x,isPrimary:true,button:0});selectTarget(63);tray.onpointerdown(ev(0));tray.onpointermove(ev(60));tray.onpointerup(ev(60));await new Promise(setImmediate);
 assert.deepEqual(JSON.parse(JSON.stringify(calls[1])),['bb_move',{i:0,x:6,y:6}]);
 tray.onpointerdown(ev(0));tray.onpointermove(ev(60));tray.onpointercancel(ev(60));tray.onpointerup(ev(60));assert.equal(calls.length,2);
 tray.onclick(ev(0));grid.onclick({target:grid.children[0]});assert.equal(calls.length,2);grid.onclick({target:grid.children[18]});assert.deepEqual(JSON.parse(JSON.stringify(calls[2])),['bb_move',{i:0,x:2,y:2}]);
});
