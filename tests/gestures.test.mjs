import test from 'node:test';import assert from 'node:assert/strict';import {table} from './block-ui-fixture.mjs';
test('Ввод: отмена, blur и чужой указатель не ставят фигуру; один явный сброс отправляет один ход',async()=>{
 const {calls,tray,btn,listeners}=await table();
 const ev=(id,x)=>({target:btn,pointerId:id,clientX:x,clientY:x,isPrimary:true,button:0});const start=()=>{tray.onpointerdown(ev(1,0));tray.onpointermove(ev(1,40));};start();tray.onpointercancel(ev(1,40));tray.onpointerup(ev(1,40));start();listeners.blur();tray.onpointerup(ev(1,40));assert.equal(calls.length,1);start();tray.onpointerup(ev(2,40));assert.equal(calls.length,1);tray.onpointerup(ev(1,40));tray.onpointerup(ev(1,40));assert.equal(calls.length,2);assert.equal(calls[1][0],'bb_move');assert.equal(JSON.stringify(calls[1][1]),'{"i":0,"x":0,"y":0}');
});
