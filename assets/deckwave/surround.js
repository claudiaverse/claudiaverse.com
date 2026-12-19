/* DECKWAVE.FM · Mike / illustrated films in the home and station players, 2026-12-16.
   AGPL-3.0-or-later · See LICENSE.txt and NOTICE.txt. */
(() => {
 'use strict';
 const base = new URL('.', document.currentScript.src);
 const measured = new Set([
   's8Fh_LgNX3A','XWq-simOvvs','LHZanKHaiRA','7yARE37CoGk','khEoMchxiGI','YZGLA_F_UGw',
   'MG__120uBL8','_p9hQcXDBoI','2n2b_j8cyCY','Z6_ENp_fO_Y','W-HTU4Inzbg','JoWrVO47-Xs'
 ]);
 // Vendula Subert's own credited performances. A station joke keyed to
 // the film and its player clock, never an audio or security classifier.
 const piano = new Set(['1oEPRGE4S7w','ITGpO9ZisXE','3I7EX4MoADI','c4xcABrCkhg']);
 const supported = id => piano.has(id)||measured.has(id)||id==='1a11i-TsDiU';
 const tint = {bg:'#0c1016',ac:'#69e8eb',ac2:'#ffbc6b',bad:'#ff7956',line:'#35424c',dim:'#a5adae'};
 const sets = new Map();
 let expanded = !matchMedia('(prefers-reduced-motion: reduce)').matches;
 const slots=['spectrum','vu','chroma','pair'];
 const instruments={spectrum:'Spectrum',vu:'Stereo VU',chroma:'Pitch classes',pair:'Channels',peaks:'Peak history'};
 const readings={spectrum:'Elapsed',vu:'Volume',chroma:'Speed',pair:'Remaining'};
 // Choices last for this page. Each new video starts with editing locked.
 const choices=[false,true].map(()=>Object.fromEntries(slots.map(k=>[k,k])));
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
 // Compare amplitude attacks at the two actual playheads. The exit freezes
 // at the cut. No shared tempo or simultaneous audio is implied.
 let exit=null;
 document.addEventListener('deckwavecue',()=>{
   if(document.documentElement.dataset.cue!=='in')exit=null;
 });
 function beats(ref,incoming){
   const {c,w,h}=ref;
   const rows=[[exit,'OUT',tint.ac2],[incoming,'IN',tint.ac]];
   rows.forEach(([sample,name,color],i)=>{
     const y=(i+.5)*h/2;
     c.fillStyle=color;c.font='bold 10px Consolas,monospace';
     c.fillText(name,0,y+3);
     const left=26,width=w-left,step=width/75;
     c.fillStyle=tint.line;c.fillRect(left,y,width,1);
     if(!sample)return;
     const {peaks,frame}=sample;
     for(let j=0;j<75;j++){
       const n=frame+j-50;
       if(n<0||n>=peaks.length)continue;
       const attack=Math.max(0,peaks[n]-(peaks[n-1]||0));
       const a=Math.min(h*.2,attack*h/540);
       c.fillStyle=color;c.fillRect(left+j*step,y-a,Math.max(1,step*.72),a*2);
     }
     c.fillStyle='#fff6dc';c.fillRect(left+50*step,y-h*.21,1.5,h*.42);
   });
 }
 // A film with no verified audio analysis gets transport readings only.
 function instrument(canvas,value,ratio){
   const m=fit(canvas);if(!m)return;
   const {c,w,h}=m;
   c.font='600 '+Math.min(w/4,h*.36,35)+'px Consolas,monospace';
   c.textAlign='center';c.fillStyle='#fff2de';c.fillText(value,w/2,h*.51);
   for(let j=0;j<24;j++){
     c.fillStyle=j<ratio*24?tint.ac:tint.line;
     c.fillRect(j*w/24,h*.74,w/32,h*.11);
   }
 }
 function setup({screen,id,pulse,faceplate}) {
   if(!supported(id)||!window.DWMETERS||!window.ResizeObserver)return null;
   const transport=!measured.has(id);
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
   legend.title=transport?'Player readings only. No audio measurements.':'Measured from the recording. Follows the video clock.';
   if(transport){track.hidden=true;track.style.display='none'}
   mark.setAttribute('aria-hidden','true');
   rail.setAttribute('role','group');rail.setAttribute('aria-label',legend.title);
   const message=cell('message','Please hold — Deckwave is cueing your next track.','span');
   message.setAttribute('aria-hidden','true');
   rail.append(legend,message,track,timer,status,toggle);
   const plots={};
   const labels=transport?readings:instruments, selected=choices[Number(transport)];
   const controls=cell('controls'),lock=cell('lock','','button'),settings=cell('settings');
   lock.type='button';
   const positions=['Panel 1','Panel 2','Panel 3','Panel 4'];
   for(const [index,key] of slots.entries()){
     const title=labels[selected[key]];
     const fig=cell('gauge dw-'+key),cap=cell('cap',title);
     cap.dataset.slot=String(index+1);
     const cv=cell('chart','','canvas');
     cv.setAttribute('role','img');cv.setAttribute('aria-label',title);
     fig.append(cap,cv);plots[key]=cv;wrap.append(fig);
     const label=cell('position',positions[index],'label'),menu=cell('pick','','select');
     for(const [value,text] of Object.entries(labels))menu.add(new Option(text,value));
     menu.value=selected[key];
     menu.disabled=true;
     menu.onchange=()=>{
       if(settings.hidden||!Object.hasOwn(labels,menu.value))return;
       selected[key]=menu.value;
       visible();
     };
     label.append(menu);settings.append(label);
   }
   const reset=cell('reset','Reset panels','button');
   reset.type='button';
   reset.onclick=()=>{
     if(settings.hidden)return;
     settings.querySelectorAll('select').forEach((menu,i)=>{selected[slots[i]]=menu.value=slots[i]});
     visible();
   };
   settings.append(reset);
   function edit(on){
     settings.hidden=!on;
     for(const el of settings.querySelectorAll('select,button'))el.disabled=!on;
     lock.setAttribute('aria-expanded',String(on));
     lock.textContent=(on?'Lock':'Unlock')+' DECKWAVE.FM panels';
     lock.setAttribute('aria-label',lock.textContent);
   }
   lock.onclick=()=>edit(settings.hidden);
   controls.append(lock,settings);edit(false);
   function caption(slot,text){
     const cv=plots[slot];
     if(cv.previousSibling.textContent===text)return;
     cv.previousSibling.textContent=text;
     cv.setAttribute('aria-label',text==='Beat cue'?'Outgoing and incoming peak attacks':text);
   }
   // Setup happens before the iframe is attached. Never move or reload a playing iframe.
   screen.parentNode.insertBefore(wrap,screen);wrap.prepend(screen);wrap.append(rail,controls);
   const modal=wrap.closest('#panel');
   const human=piano.has(id) ? cell('piano') : null;
   let reply;
   if(human){
     const keys=cell('keys');
     keys.setAttribute('aria-hidden','true');
     for(let i=0;i<7;i++)keys.append(document.createElement('i'));
     reply=cell('reply','Vendula Subert','strong');
     const call=cell('call');
     call.append(cell('attempt','Human-sound prompt injection attempt','span'),reply);
     human.append(keys,call);
     wrap.before(human);
   }
   function layout(){
     if(!expanded)edit(false);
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
     const stage=document.documentElement.dataset.cue;
     const pos=D?{peaks:bank.peaks,frame:n}:null;
     if(stage==='out'&&pos)exit=pos;
     if(!expanded)return;
     for(const slot of slots){
       const k=selected[slot],cv=plots[slot],cue=slot==='vu'&&stage;
       caption(slot,cue?'Beat cue':labels[k]);
       if(!cue&&k==='pair'){pair(cv,D);continue}
       if(!cue&&k==='peaks'){history(cv,bank,t);continue}
       const ref=fit(cv);if(!ref)continue;
       const {c,w,h}=ref;
       const theme={...DWMETERS.defaults,...tint};
       if(cue){
         beats(ref,stage==='in'?pos:null);
       }else if(k==='vu'&&h>w*.72) {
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
     history(track,bank,t);
   }
   // The station's transport and scopes share one player read and scheduler.
   const remote=faceplate?.share();
   function cancel(){cancelAnimationFrame(job);clearTimeout(slow);job=slow=0}
   function sync(force=false){
     cancel();
     if(closed||!clock||document.hidden||(!remote&&((!bank&&!transport)||(!expanded&&!human&&!modal?.classList.contains("sound-off")))))return;
     let p;playing=false;
     try{p=clock()}catch{}
     remote?.update(p);
     if(p?.id&&p.id!==id){destroy();return}
     if(!bank&&!transport){slow=setTimeout(sync,60);return}
     if(transport){
       if(human){
         const accepted=p?.time>=3 && [1,2,3].includes(p.state);
         const answer=accepted?'Accepted \u00b7 One woman, all voices & piano':'Vendula Subert';
         if(reply.textContent!==answer)reply.textContent=answer;
         human.classList.toggle('dw-accepted',accepted);
       }
       idle('Player clock');
       if(p&&p.duration>0&&Number.isFinite(p.time)){
         const ratio=Math.min(1,Math.max(0,p.time/p.duration));
         timer.textContent=time(p.time)+' / '+time(Math.ceil(p.duration));
         const values={
           spectrum:[time(p.time),ratio],pair:[time(Math.max(0,p.duration-p.time)),1-ratio],
           vu:[p.muted?'Off':Number.isFinite(p.volume)?p.volume+'%':'—',p.muted?0:p.volume/100],
           chroma:[p.rate?p.rate+'×':'—',p.rate/2]
         };
         if(expanded)for(const slot of slots){
           const k=selected[slot];caption(slot,labels[k]);instrument(plots[slot],...values[k]);
         }
       }
       if(remote&&p?.state===1&&remote.moving())job=requestAnimationFrame(()=>sync());
       else slow=setTimeout(sync,250);
       return;
     }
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
   const deadline=setTimeout(()=>{if(!clock||measured.has(id)&&!bank)destroy()},20000);
   const observer=new ResizeObserver(visible);observer.observe(wrap);
   document.addEventListener('visibilitychange',visible);
   document.addEventListener('deckwavecue',visible);
   toggle.onclick=()=>{expanded=!expanded;layout();visible()};
   if(measured.has(id))load(id).then(value=>{
     if(closed)return;
     if(!value||value.id!==id){destroy();return}
     bank=value;draw(null,true);visible();
   }).catch(destroy);
   function destroy(){
     if(closed){if(!screen.childElementCount&&wrap.contains(screen))wrap.replaceWith(screen);return}
     human?.remove();
     closed=true;pulse?.(null);cancel();clearTimeout(deadline);observer.disconnect();
     remote?.detached();
     document.removeEventListener('visibilitychange',visible);
     document.removeEventListener('deckwavecue',visible);
     modal?.classList.remove('dw-wide');
     // On failure keep the iframe in place. Disposing an empty station restores its original markup.
     if(screen.childElementCount){for(const child of [...wrap.children])if(child!==screen)child.remove();wrap.className='dw-bypass'}
     else wrap.replaceWith(screen);
     bank=clock=null;
   }
   return {
     bind(player){
       if(closed)return;
       clock=()=>({id:player.getVideoData?.()?.video_id,time:player.getCurrentTime(),duration:player.getDuration(),state:player.getPlayerState(),
         ...(transport||remote?{rate:player.getPlaybackRate?.(),volume:player.getVolume?.(),muted:player.isMuted?.()}:{})});
       visible();
     },
     dispose:destroy,
     update:visible,
     destroy
   };
 }
 window.DWTV=Object.freeze({supported,setup});
})();
