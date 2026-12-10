// Project the same six rigid faces for both tables. No WebView preserve-3d dependency.
;(()=>{
 const S=window.V43.S45, pi=Math.PI, rad=pi/180;
 const faces=[[0,0],[0,90],[-90,0],[90,0],[0,-90],[0,180]];
 const dots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
 function turn([x,y,z],a,b){let c=Math.cos(b),s=Math.sin(b),u=x*c+z*s,v=z*c-x*s;return [u,y*Math.cos(a)-v*Math.sin(a),y*Math.sin(a)+v*Math.cos(a)];}
 const axes=faces.map(([a,b])=>[[1,0,0],[0,1,0],[0,0,1]].map(v=>turn(v,a*rad,b*rad)));
 function pose(i,a,b){const [u,v,n]=axes[i].map(p=>turn(turn(p,a,b),-.21,.29));return {z:n[2],matrix:`matrix(${[u[0],u[1],v[0],v[1],50+25*n[0],50+25*n[1]].join(' ')})`,fill:`hsl(43,26%,${69+24*n[2]-6*n[1]}%)`};}
 function rest(n){const [a,b]=faces[n-1];return [-a*rad,-b*rad];}
 S.die=(n=1,cls='')=>{const [a,b]=rest(n);return `<div class="dc45 die49 ${cls}" data-value="${n}"><div class="dcsh45"></div><div class="dcw45"><svg viewBox="0 0 100 100" role="img" aria-label="Кубик: ${n}">${faces.map((_,i)=>{const p=pose(i,a,b);return `<g transform="${p.matrix}" visibility="${p.z>0?'visible':'hidden'}"><rect x="-25" y="-25" width="50" height="50" rx="1.4" fill="${p.fill}" stroke="#ad9d85" stroke-width="1.1"/><rect x="-23.7" y="-23.7" width="47.4" height="47.4" rx="3" fill="none" stroke="#fff9e5" stroke-width=".85"/>${dots[i].map(k=>`<circle cx="${(k%3-1)*14}" cy="${(Math.floor(k/3)-1)*14}" r="${i?4.1:6}" fill="${i?'#272939':'#b53a4c'}"/>`).join('')}</g>`}).join('')}</svg></div></div>`;};
 S.roll=async(el,n,ms=1900,k=0)=>{if(!el)return;const svg=el.querySelector('svg'),gs=Array.from(svg.children),[sa,sb]=rest(+el.dataset.value),[ea,eb]=rest(n);const w=el.querySelector('.dcw45'),sh=el.querySelector('.dcsh45');let hits=0;
 const frame=t=>{const e=1-(1-t)**2, hop=Math.abs(Math.sin(t*pi*3))*(1-t);w.style.transform=`translate(${(k?1:-1)*12*(1-t)}%,${-48*hop}%)`;sh.style.opacity=String(.75-hop*.4);gs.forEach((g,i)=>{const p=pose(i,sa+(ea-sa+pi*4)*e,sb+(eb-sb+pi*6)*e);g.setAttribute('visibility',p.z>.00001?'visible':'hidden');g.setAttribute('transform',p.matrix);g.firstChild.setAttribute('fill',p.fill);});};
 if(!S.calm())await new Promise(resolve=>{const start=performance.now();function tick(now){if(!el.isConnected||document.hidden||el.closest('[hidden]'))return resolve();let t=Math.min(1,(now-start)/ms);frame(t);if(Math.floor(t*3)>hits){hits++;try{snd('tick')}catch{}}if(t<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});frame(1);el.dataset.value=n;svg.setAttribute('aria-label','Кубик: '+n);};
})();
