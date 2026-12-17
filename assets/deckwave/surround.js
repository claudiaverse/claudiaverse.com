/* DECKWAVE.FM · Mike / illustrated films in the home and station players, 2026-12-16.
   AGPL-3.0-or-later · See LICENSE.txt and NOTICE.txt. */
(() => {
 'use strict';
 const base = new URL('.', document.currentScript.src);
 const supported = id => id==='s8Fh_LgNX3A'||id==='XWq-simOvvs';
 const tint = {bg:'#0c1016',ac:'#69e8eb',ac2:'#ffbc6b',bad:'#ff7956',line:'#35424c',dim:'#a5adae'};
 const sets = new Map();
 let expanded = !matchMedia('(prefers-reduced-motion: reduce)').matches;
 async function load(id) {
   if(sets.has(id))return sets.get(id);
   const res=await fetch(new URL('meters-'+id+'.json',base),{credentials:'omit'});
   if(!res.ok)throw Error('Meter data unavailable');
   const bank=DWMETERS.decode(await res.json(),id);
   if(!bank)throw Error('Recording mismatch');
   sets.set(id,bank);
   return bank;
 }
 const cell=(cls,txt='',tag='div')=>{
   const el=document.createElement(tag);el.className='dw-'+cls;el.textContent=txt;return el;
 };
 const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function fit(canvas) {
   const ratio=Math.min(devicePixelRatio||1,3);
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(w<2||h<2)return null;
   const W=Math.round(w*ratio),H=Math.round(h*ratio);
   if(canvas.width!==W)canvas.width=W;
   if(canvas.height!==H)canvas.height=H;
   const c=canvas.getContext('2d');
   c.setTransform(W/w,0,0,H/h,0,0);
   c.clearRect(0,0,w,h);
   return {c,w,h};
 }
 function history(canvas,bank,t) {
   const m=fit(canvas);if(!m||!bank)return;
   const {c,w,h}=m,point=Math.max(0,Math.min(1,t/bank.duration))*w;
   const count=Math.floor(w/3),peaks=bank.peaks;
   for(let n=0;n<count;n++){
     let pk=0;
     const end=Math.floor((n+1)*peaks.length/count);
     for(let j=Math.floor(n*peaks.length/count);j<end;j++)pk=Math.max(pk,peaks[j]);
     const x=n*w/count,y=Math.max(1,pk/255*(h-5));
     c.fillStyle=x<=point?tint.ac2:'#367079';c.fillRect(x,(h-y)/2,1.8,y);
   }
   if(Number.isFinite(t)){c.fillStyle='#ffeed5';c.fillRect(Math.min(w-2,point),0,2,h)}
 }
 function pair(canvas,D){
   const m=fit(canvas);if(!m||!D?.vu)return;
   const {c,w,h}=m,rh=h/2,bw=(w-17)/23;
   const rows=Math.max(2,Math.floor(rh*.56/5));
   for(const [i,k] of ['L','R'].entries()){
     const y=i*rh+rh/2;
     c.font='bold 10px Consolas,monospace';c.fillStyle=tint.dim;c.fillText(k,0,y+3);
     for(let j=0;j<23;j++){
       const active=j<23*D.vu[k],peak=j===Math.round(D.vu['pk'+k]*22)&&D.vu['pk'+k]>0;
       c.fillStyle=peak?'#fff1d5':active?(j>=20?tint.bad:i?tint.ac2:tint.ac):'#263139';
       for(let r=0;r<rows;r++) c.fillRect(15+j*bw,y-rows*2.5+r*5,Math.max(1,bw-1.25),4);
     }
   }
 }
 function setup({screen,id,pulse}) {
   if(!supported(id)||!window.DWMETERS||!window.ResizeObserver)return null;
   let bank=null,clock=null,closed=false,prev=-1,playing=false,job=0,slow=0;
   const was=screen.parentNode;
   if(was.classList.contains('dw-bypass'))was.replaceWith(screen);
   const wrap=cell('rack'),rail=cell('rail'),toggle=cell('switch','','button');
   toggle.type='button';
   const sign=cell('brand','DECKWAVE.FM','span'),mark=cell('mark');
   for(let j=0;j<5;j++)mark.append(document.createElement('i'));
   const status=cell('state','Waiting for video','span'),track=cell('trace','','canvas'),timer=cell('time','–:––','span');
   track.setAttribute('aria-label','Recording peaks and playback position');
   const buttonText=cell('word','Panels','span');
   toggle.append(buttonText,cell('chevron','','span'));
   const legend=cell('credit');legend.append(mark,sign);
   legend.title='Measured from the recording. Follows the video clock.';
   mark.setAttribute('aria-hidden','true');
   rail.setAttribute('role','group');rail.setAttribute('aria-label',legend.title);
   rail.append(legend,track,timer,status,toggle);
   const plots={};
   for(const [key,title] of [['spectrum','Spectrum'],['vu','Stereo VU'],['chroma','Pitch classes'],['pair','Channels']]){
     const fig=cell('gauge dw-'+key),cap=cell('cap',title);
     const cv=cell('chart','','canvas');
     cv.setAttribute('role','img');cv.setAttribute('aria-label',title);
     fig.append(cap,cv);plots[key]=cv;wrap.append(fig);
   }
   // Setup happens before the iframe is attached. Never move or reload a playing iframe.
   screen.parentNode.insertBefore(wrap,screen);wrap.prepend(screen);wrap.append(rail);
   const modal=wrap.closest('#panel');
   function layout(){
     wrap.classList.toggle('dw-folded',!expanded);
     modal?.classList.toggle('dw-wide',expanded);
     toggle.setAttribute('aria-pressed',String(expanded));
     toggle.setAttribute('aria-label',expanded?'Hide DECKWAVE.FM panels':'Show DECKWAVE.FM panels');
     toggle.title=toggle.getAttribute('aria-label');
     toggle.querySelector('.dw-word').textContent=expanded?'Hide panels':'Show panels';
   }
   layout();
   function idle(text) {
     if(status.textContent!==text)status.textContent=text;
   }
   function draw(t,force=false) {
     const n=Number.isFinite(t)?Math.floor(t*25):-1;
     if(!force&&prev===n)return;
     prev=n;
     const D=bank?.frame(t);
     const stamp=Number.isFinite(t)?time(t)+' / '+time(Math.ceil(bank.duration)):'–:––';
     if(timer.textContent!==stamp)timer.textContent=stamp;
     pulse?.(playing?D:null);
     if(!expanded)return;
     for(const k of ['spectrum','vu','chroma']){
       const ref=fit(plots[k]);if(!ref)continue;
       const {c,w,h}=ref;
       const theme={...DWMETERS.defaults,...tint};
       if(k==='vu'&&h>w*.72) {
         const dial=w*.59;
         c.translate(0,(h-dial)*.40);
         DWMETERS.draw(k,c,w,dial,D,theme);
         if(D&&h-dial>48){
           c.font='bold 10px Consolas,monospace';c.textAlign='center';
           c.fillStyle=tint.ac;c.fillText('L',w*.42,dial+19);
           c.fillStyle=tint.ac2;c.fillText('R',w*.58,dial+19);
         }
       }else if(k==='spectrum'){
         c.scale(.625,1);DWMETERS.draw(k,c,w*1.6,h,D,theme);
       }else DWMETERS.draw(k,c,w,h,D,theme);
     }
     pair(plots.pair,D);history(track,bank,t);
   }
   function cancel(){cancelAnimationFrame(job);clearTimeout(slow);job=slow=0}
   function sync(force=false){
     cancel();
     if(closed||!bank||!clock||document.hidden||(!expanded&&!modal?.classList.contains("sound-off")))return;
     let p;playing=false;
     try{p=clock()}catch{}
     if(p?.id&&p.id!==id){destroy();return}
     if(p?.duration>0&&Math.abs(bank.duration-p.duration)>1.1){destroy();return}
     if(!p||!Number.isFinite(p.time)||![1,2,3].includes(p.state)){
       idle(p?.state===0?'Ended':'Waiting for video');draw(null,force);playing=false;
     }else{
       playing=p.state===1;
       idle(playing?'Synced':p.state===2?'Paused':'Buffering');
       draw(Math.min(Math.max(0,p.time),bank.duration-.001),force);
     }
     if(playing)job=requestAnimationFrame(()=>sync());
     else slow=setTimeout(sync,180);
   }
   const visible=()=>sync(true);
   const deadline=setTimeout(()=>{if(!clock||!bank)destroy()},20000);
   const observer=new ResizeObserver(visible);observer.observe(wrap);
   document.addEventListener('visibilitychange',visible);
   toggle.onclick=()=>{expanded=!expanded;layout();visible()};
   load(id).then(value=>{
     if(closed)return;
     if(!value||value.id!==id){destroy();return}
     bank=value;draw(null,true);visible();
   }).catch(destroy);
   function destroy(){
     if(closed){if(!screen.childElementCount&&wrap.contains(screen))wrap.replaceWith(screen);return}
     closed=true;pulse?.(null);cancel();clearTimeout(deadline);observer.disconnect();
     document.removeEventListener('visibilitychange',visible);
     modal?.classList.remove('dw-wide');
     // On failure keep the iframe in place. Disposing an empty station restores its original markup.
     if(screen.childElementCount){for(const child of [...wrap.children])if(child!==screen)child.remove();wrap.className='dw-bypass'}
     else wrap.replaceWith(screen);
     bank=clock=null;
   }
   return {
     bind(player){
       if(closed)return;
       clock=()=>({id:player.getVideoData?.()?.video_id,time:player.getCurrentTime(),duration:player.getDuration(),state:player.getPlayerState()});
       visible();
     },
     dispose:destroy,
     update:visible,
     destroy
   };
 }
 window.DWTV=Object.freeze({supported,setup});
})();
