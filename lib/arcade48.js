// Quoted multipliers have two decimal places. Never floor a binary product like 100 * 1.15.
export const paid = (bet,mult) => Math.floor(bet * Math.round(mult*100) / 100);
export const weights = [1,12,66,220,495,792,924,792,495,220,66,12,1];
export function plTable(risk,edge){
 const [a,p]={low:[6,2.5],mid:[40,3],high:[260,3.6]}[risk];
 const w=weights.map((_,i)=>.3+a*(Math.abs(i-6)/6)**p), total=w.reduce((s,v,i)=>s+v*weights[i]/4096,0);
 return w.map(v=>Math.floor(v/total*(1-edge/100)*100)/100);
}
export function diceQuote(mode,target,edge){
 let ways=0;for(let s=2;s<=12;s++) if(mode==='exact'?s===target:mode==='under'?s<target:s>target)ways+=6-Math.abs(s-7);
 const raw=ways?36/ways*(1-edge/100):0;
 return {ways,mult:Number(raw.toFixed(2)),ok:ways>0&&raw>=1.02};
}
