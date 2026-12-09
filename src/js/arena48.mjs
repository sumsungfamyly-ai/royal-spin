// All coordinates, including the pockets and ball, are in the SAME SVG viewBox.
const X=210, DX=30, TOP=40, DY=22;
export function pin(row,rights){return {x:X+(rights-row/2)*DX,y:TOP+row*DY};}
export function pocket(slot){return {x:X+(slot-6)*DX,y:316};}
export function course(path){
 if (!Array.isArray(path)||path.length!==12||!path.every(v=>v===0||v===1))throw Error('Некорректная траектория');
 let rights=0;const nodes=[{x:X,y:12}];
 path.forEach((b,r)=>{const p=pin(r,rights); nodes.push({x:p.x,y:p.y-6.4,row:r,col:rights});rights+=b;});
 nodes.push(pocket(rights));return nodes;
}
export function position(nodes,t){const u=Math.max(0,Math.min(1,t))*13,i=Math.min(12,Math.floor(u)),f=u-i,a=nodes[i],b=nodes[i+1];
 const bow=i===0?0:i===12?12:10;
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f*f-4*bow*f*(1-f),contact:Math.min(11,Math.floor(u)-1)};
}
export function arena(mults){
 let pins='',slots='',lines='';
 for(let r=0;r<12;r++){let y=pin(r,0).y; if(r%3===0)lines+=`<path d="M14 ${y}h392" stroke="#24445a" stroke-width=".6" stroke-dasharray="2 5"/>`;
 for(let k=0;k<=r;k++){let {x,y}=pin(r,k);pins+=`<circle data-pin="${r}-${k}" cx="${x}" cy="${y}" r="2.6" fill="url(#p48Metal)"/>`;}}
 const tones=['#80d3cf','#7cc4d2','#85adcb','#baa7cd','#deb07d','#e99a69','#f5c267'];
 mults.forEach((m,i)=>{let {x}=pocket(i);slots+=`<g data-bin="${i}"><rect x="${x-14}" y="306" width="28" height="40" rx="5" fill="${tones[Math.abs(i-6)]}"/><path d="M${x-10} 311h20" stroke="#182c42" opacity=".45"/><text x="${x}" y="337" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${String(m).length>4?8:9}" fill="#142434">${m}</text></g>`;});
 return `<svg class="board48" viewBox="0 0 420 356" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Плинко: 12 рядов, 13 карманов"><defs><linearGradient id="p48Bg" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#142b40"/><stop offset="1" stop-color="#0b1827"/></linearGradient><radialGradient id="p48Metal" cx="35%" cy="25%" r="80%"><stop stop-color="#fff1c6"/><stop offset=".48" stop-color="#cba979"/><stop offset="1" stop-color="#675d5a"/></radialGradient><radialGradient id="p48Ball" cx="30%" cy="25%" r="80%"><stop stop-color="#fffedd"/><stop offset=".43" stop-color="#ffd573"/><stop offset="1" stop-color="#d48d37"/></radialGradient></defs><rect x="1" y="1" width="418" height="354" rx="15" fill="url(#p48Bg)" stroke="#39516a"/>${lines}<path d="M202 33L19 299M218 33l183 266" fill="none" stroke="#53798b" stroke-width="2"/><path d="M201 7v10l6 8h6l6-8V7" fill="none" stroke="#c1a175" stroke-width="2"/>${pins}${slots}<circle data-ball="" cx="210" cy="12" r="4" fill="url(#p48Ball)" stroke="#fff0b1" stroke-width=".8"/></svg>`;
}
