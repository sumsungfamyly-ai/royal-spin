// All coordinates, including the pockets and ball, are in the SAME SVG viewBox.
const X=210, DX=30, TOP=48, DY=28;
export function pin(row,rights){return {x:X+(rights-row/2)*DX,y:TOP+row*DY};}
export function pocket(slot){return {x:X+(slot-6)*DX,y:404};}
export function course(path){
 if (!Array.isArray(path)||path.length!==12||!path.every(v=>v===0||v===1))throw Error('Некорректная траектория');
 let rights=0;const nodes=[{x:X,y:12}];
 path.forEach((b,r)=>{const p=pin(r,rights); nodes.push({x:p.x,y:p.y-6.4,row:r,col:rights});rights+=b;});
 nodes.push(pocket(rights));return nodes;
}
export function position(nodes,t){const u=Math.max(0,Math.min(1,t))*13,i=Math.min(12,Math.floor(u)),f=u-i,a=nodes[i],b=nodes[i+1];
 // Gravity between contacts, reduced rebound when direction changes, gentle landing.
 const turn=i>1 && (a.x-nodes[i-1].x)*(b.x-a.x)<0, lift=i===0?0:i===12?3:turn?4.5:6;
 const dx=b.x-a.x, travel=i===0?f:f*(1.16-.16*f);
 let y=a.y+(b.y-a.y)*f*f-4*lift*f*(1-f);
 if(i===12){const q=Math.min(1,f/.8);y=a.y+(b.y-a.y)*q*q-4*lift*q*(1-q);if(f>.8)y-=2.5*Math.sin(Math.PI*(f-.8)/.2);}
 return {x:a.x+dx*travel,y,contact:Math.min(11,Math.floor(u)-1)};
}
export function arena(mults){
 let pins='',slots='',lines='';
 for(let r=0;r<12;r++){let y=pin(r,0).y; if(r%3===0)lines+=`<path d="M14 ${y}h392" stroke="#24445a" stroke-width=".6" stroke-dasharray="2 5"/>`;
 for(let k=0;k<=r;k++){let {x,y}=pin(r,k);pins+=`<circle data-pin="${r}-${k}" cx="${x}" cy="${y}" r="2.6" fill="url(#p48Metal)"/>`;}}
 const tones=['#7df4df','#57dafa','#93bdff','#bc9eff','#ff9dcb','#ffb173','#ffe381'];
 mults.forEach((m,i)=>{let {x}=pocket(i);slots+=`<g data-bin="${i}"><rect x="${x-14}" y="394" width="28" height="40" rx="5" fill="${tones[Math.abs(i-6)]}"/><path d="M${x-10} 399h20" stroke="#182c42" opacity=".45"/><text x="${x}" y="426" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${String(m).length>4?8:9}" fill="#142434">${m}</text></g>`;});
 return `<svg class="board48" viewBox="0 0 420 444" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Плинко: 12 рядов, 13 карманов"><defs><radialGradient id="aur51"><stop stop-color="#345e85" stop-opacity=".85"/><stop offset="1" stop-color="#243155" stop-opacity="0"/></radialGradient><linearGradient id="side51" x2="100%" y2="100%"><stop stop-color="#2dadb2"/><stop offset=".5" stop-color="#7160aa"/><stop offset="1" stop-color="#ce6e91"/></linearGradient><linearGradient id="rail51" x2="0" y2="100%"><stop stop-color="#83faf3"/><stop offset=".55" stop-color="#a697ff"/><stop offset="1" stop-color="#ffa76d"/></linearGradient><linearGradient id="p48Bg" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#233256"/><stop offset="1" stop-color="#1d1437"/></linearGradient><radialGradient id="p48Metal" cx="35%" cy="25%" r="80%"><stop stop-color="#ffffff"/><stop offset=".48" stop-color="#a2e8ff"/><stop offset="1" stop-color="#547bd9"/></radialGradient><radialGradient id="p48Ball" cx="30%" cy="25%" r="80%"><stop stop-color="#fffedd"/><stop offset=".43" stop-color="#ffd573"/><stop offset="1" stop-color="#d48d37"/></radialGradient></defs><rect x="1" y="1" width="418" height="442" rx="15" fill="url(#p48Bg)" stroke="#39516a"/><ellipse cx="210" cy="205" rx="189" ry="180" fill="url(#aur51)"/><g fill="url(#side51)" opacity=".28"><path d="M6 28Q6 8 28 8h160L6 350Z"/><path d="M414 28Q414 8 392 8H232l182 342Z"/></g><g stroke="#e3cbff" fill="none" opacity=".34"><path d="M24 60h24l11-12h26m246 0h26l11 12h28M24 72h13m345 0h13"/></g>${lines}<path d="M198 42Q136 170 16 386M222 42Q284 170 404 386" fill="none" stroke="url(#rail51)" stroke-width="2"/><path d="M201 7v10l6 8h6l6-8V7" fill="none" stroke="#c1a175" stroke-width="2"/>${pins}${slots}<circle data-ball="" cx="210" cy="12" r="4" fill="url(#p48Ball)" stroke="#fff0b1" stroke-width=".8"/></svg>`;
}
