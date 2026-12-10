import {weights} from './arcade48.js';
// Exact integer payouts over 4096 equiprobable paths, not rounded multipliers.
const profiles={low:[230,175,145,125,114,105,65],mid:[1100,550,300,190,145,85,50],high:[9000,1500,640,230,65,40,12]};
const masses=[2,24,132,440,990,1584,924];
export function payouts(risk,bet){
 if(!Object.prototype.hasOwnProperty.call(profiles,risk)||!Number.isSafeInteger(bet)||bet<1||bet>1e9)throw Error('Некорректные параметры Плинко');
 const p=profiles[risk],norm=p.reduce((s,v,i)=>s+v*masses[i],0),total=bet*4096;
 const half=p.map(v=>Math.floor(total/norm)*v+Math.floor((total%norm)*v/norm));
 let rest=total-half.reduce((s,v,i)=>s+v*masses[i],0);
 // Spend rounding remainder in symmetric pocket pairs. All masses are even,
 // outermost pair costs two units. Keep bins monotone from centre to edge.
 for(const i of [5,4,6,3,2,1,0]){const add=Math.min(Math.floor(rest/masses[i]),i?half[i-1]-half[i]:Infinity);half[i]+=add;rest-=add*masses[i];}
 return [...half,...half.slice(0,6).reverse()];
}
export function odds(table,bet){const sum=fn=>table.reduce((a,v,i)=>a+(fn(v)?weights[i]:0),0)/4096;return {profit:sum(v=>v>bet),push:sum(v=>v===bet),loss:sum(v=>v<bet)};}
