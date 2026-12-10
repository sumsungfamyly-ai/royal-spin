// One pending transform at most. No polling, idle loop, or global gesture listener.
;window.V43.inspectCoin50=function(surface,coin,hint){
 let active=true,id=null,x=0,y=0,px=0,py=0,frame=0;
 const paint=()=>{frame=0;coin.style.transform=`rotateX(${x}deg) rotateY(${y}deg)`;};
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(paint);};
 function release(){if(id===null)return;const p=id;id=null;if(surface.hasPointerCapture(p))surface.releasePointerCapture(p);surface.classList.remove('drag50');}
 surface.addEventListener('pointerdown',e=>{if(!active||id!==null||!e.isPrimary||e.button!==0)return;id=e.pointerId;px=e.clientX;py=e.clientY;surface.setPointerCapture(id);surface.classList.add('drag50');});
 surface.addEventListener('pointermove',e=>{if(!active||e.pointerId!==id)return;x=(x-(e.clientY-py)*.9)%360;y=(y+(e.clientX-px)*1.1)%360;px=e.clientX;py=e.clientY;schedule();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,e=>{if(e.pointerId===id)release();});
 surface.addEventListener('blur',release);
 surface.addEventListener('keydown',e=>{if(!active)return;switch(e.key){case 'ArrowLeft': y-=20;break;case 'ArrowRight':y+=20;break;case 'ArrowUp':x+=20;break;case 'ArrowDown':x-=20;break;case ' ':case 'Enter':x+=180;break;default:return;}e.preventDefault();schedule();});
 function toggle(v){active=v;surface.tabIndex=v?0:-1;surface.setAttribute('aria-disabled',String(!v));hint.hidden=!v;}
 toggle(true);
 return {lock(){release();if(frame)cancelAnimationFrame(frame);paint();toggle(false);return {x,y};},enable(angle){if(active)return;x=angle;y=0;paint();toggle(true);},settle(angle){x=angle;y=0;paint();}};
};
