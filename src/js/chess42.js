/* 0=a8. Uppercase pieces are white. Pure rules, no DOM. */
const Chess42 = (() => {
 const start=()=>({b:[...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'],w:true,rights:'KQkq',ep:-1,clock:0});
 const side=p=>p!=='.'&&p===p.toUpperCase(), diag=[[1,1],[-1,1],[1,-1],[-1,-1]], straight=[[1,0],[0,1],[-1,0],[0,-1]], knights=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]];
 const step=(i,x,y)=>{const a=i%8+x,b=(i>>3)+y;return a>=0&&a<8&&b>=0&&b<8?a+8*b:-1};
 function moves(s,i,attack=false){const p=s.b[i],w=side(p),k=p.toLowerCase(),out=[],dir=w?-1:1;
 if(k==='p'){for(const x of [-1,1]){const j=step(i,x,dir);if(j>=0&&(attack||j===s.ep||s.b[j]!=='.'&&side(s.b[j])!==w))out.push(j)}if(!attack){const j=step(i,0,dir);if(j>=0&&s.b[j]==='.'){out.push(j);if((i>>3)===(w?6:1)&&s.b[j+8*dir]==='.')out.push(j+8*dir)}}return out}
 const dirs=k==='n'?knights:k==='b'?diag:k==='r'?straight:[...straight,...diag];for(const [x,y] of dirs){let j=i;while((j=step(j,x,y))>=0){if(attack||s.b[j]==='.'||side(s.b[j])!==w)out.push(j);if(s.b[j]!=='.'||k==='k'||k==='n')break}}
 if(!attack&&k==='k'&&i===(w?60:4)&&!threat(s,i,!w)){for(const dx of [-1,1]){const r=i+(dx===1?3:-4),tag=dx===1?'K':'Q';if(s.rights.includes(w?tag:tag.toLowerCase())&&s.b[r]===(w?'R':'r')&&s.b[i+dx]==='.'&&s.b[i+2*dx]==='.'&&(dx===1||s.b[i-3]==='.')&&!threat(s,i+dx,!w))out.push(i+2*dx)}}return out}
 function threat(s,i,w){return s.b.some((p,j)=>p!=='.'&&side(p)===w&&moves(s,j,true).includes(i))}
 function apply(s,i,j,prom='q'){const p=s.b[i],k=p.toLowerCase(),b=s.b.slice(),w=s.w;let rights=s.rights;
 if(k==='k')rights=rights.replace(w?/[KQ]/g:/[kq]/g,''); for(const [n,c] of [[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(i===n||j===n)rights=rights.replace(c,'');
 if(k==='k'&&Math.abs(j-i)===2){const rook=j>i?i+3:i-4;b[(i+j)/2]=b[rook];b[rook]='.'}if(k==='p'&&j===s.ep)b[j+(w?8:-8)]='.';
 b[i]='.';b[j]=k==='p'&&(j<8||j>=56)?(w?prom.toUpperCase():prom):p;return {b,w:!w,rights,ep:k==='p'&&Math.abs(i-j)===16?(i+j)/2:-1,clock:k==='p'||s.b[j]!=='.'?0:s.clock+1}}
 const check=(s,w=s.w)=>threat(s,s.b.indexOf(w?'K':'k'),!w);
 const legal=(s,i)=>s.b[i]==='.'||side(s.b[i])!==s.w?[]:moves(s,i).filter(j=>!check(apply(s,i,j),s.w));
 return {start,apply,check,legal,side};
})();
