/* DECKWAVE.FM • Channel 63 • AGPL-3.0-or-later
   Four 4-bit measurements every 40 ms. Playback belongs to one YouTube embed.
   No local media, extra audible source, microphone, page-time beat or tab capture. */
window.StationDuet=(()=>{
 'use strict';
 const get=id=>document.getElementById(id);
 const pad=get('transport'),label=get('readout'),canvas=get('vuRail'),listen=get('listen-now');
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const covers=new Set(['1oEPRGE4S7w','ITGpO9ZisXE','3I7EX4MoADI','c4xcABrCkhg']);
 // A one-octave display of the mix, including vocals. One nibble per
 // pitch class from C to B per 40 ms, derived from the matching performance.
 function keyboard(id,signal,refresh){
   if(!covers.has(id))return;
   const cabinet=get('cabinet');
   let keys,strip,notes,ms,last=-1;
   fetch('keys.json?v=1',{credentials:'omit',signal}).then(r=>r.ok?r.json():null).then(data=>{
     if(signal.aborted||!data?.[id])return;
     const [length,text]=data[id],raw=atob(text);
     if(!Number.isSafeInteger(length)||length<=0||raw.length!==6*Math.ceil(length/40))return;
     ms=length;notes=raw;refresh();
   }).catch(()=>{});
   return (t,duration)=>{
     if(!keys){
       strip=cabinet.querySelector('.dw-piano');
       if(!strip)return;
       const bed=strip.querySelector('.dw-keys');
       const alert=document.createElement('b');
       alert.className='siren';alert.textContent='Red alert';
       strip.prepend(alert);
       strip.title='Vendula Subert · Keys follow the strongest pitches in the full mix, including voices.';
       keys=Array.from({length:12},(_,i)=>{
         const k=document.createElement('i');
         k.className=[1,3,6,8,10].includes(i)?'sharp':'white';
         return k;
       });
       bed.replaceChildren(...keys);
       strip.classList.add('override');
     }
     const frame=notes&&Number.isFinite(t)&&Math.abs(duration-ms/1000)<=1.1&&t*1000<ms?Math.floor(t*25):-1;
     if(frame===last)return;
     last=frame;
     keys.forEach((key,n)=>{
       const v=frame<0?0:(notes.charCodeAt(frame*6+(n>>1))>>(n%2?0:4))&15;
       key.style.setProperty('--touch',(v/15).toFixed(3));
     });
   };
 }
 let listings,lockers={},current;
 function programme(map){
   listings=map;
   fetch('lockers.json?v=4efb590d5ad3',{credentials:'omit'}).then(r=>r.ok?r.json():{}).then(data=>{
     lockers=data;if(current)cards(current);
   }).catch(()=>{});
 }
 // The artist is a credit. A character is a separately indexed Locker entry.
 function cards(id){
   const box=get('locker-cards');
   box.replaceChildren();
   for(const [path,title] of lockers[id]||[]){
     if(!/^[a-z0-9_-]+\.html$/.test(path))continue;
     const a=document.createElement('a');
     a.href='https://claudia.locker/locker/'+path;
     a.target='_blank';a.rel='noopener noreferrer';
     const number=document.createElement('small');
     number.textContent='Locker '+title.split(' ')[0];
     a.append(number,' '+title.slice(title.indexOf(' ')+1)+' ↗');
     box.append(a);
   }
   box.hidden=!box.childElementCount;
 }
 function sign(host,by){
   const key=by.normalize('NFC').toLowerCase();
   let h=17;
   for(const ch of key)h=(Math.imul(31,h)+ch.codePointAt(0))>>>0;
   const hue=({deckwave:19,slopcore:176,wickedai:42,telosapien:265,'astra blue':199})[key]??h%360;
   host.style.setProperty('--artist','hsl('+hue+' 89% 75%)');
   host.style.setProperty('--duo','hsl('+(hue+56)%360+' 82% 58%)');
   host.dataset.press=['rings','cut','night','steps'][h%4];
 }
 function credit(x,by,runtime){
   current=x.id;
   const art=get('art'),sleeve=art.parentNode;
   sign(sleeve,x.by);
   const names=by.match(/[\p{L}\p{N}]+/gu)||[];
   const monogram=names.length>1?[...names[0]][0]+[...names[1]][0]:[...by].slice(0,2).join('');
   art.textContent=[...monogram.toUpperCase()].slice(0,2).join('');
   art.dataset.photo=({'s8Fh_LgNX3A':'bell','XWq-simOvvs':'city'})[x.id]||'';
   const handle=listings?.get(x.id)?.handle;
   const link=/^@[\p{L}\p{M}\p{N}_.-]+$/u.test(handle||'');
   const name=document.createElement(link?'a':'strong');
   name.textContent=by;
   if(link){
     name.href='https://www.youtube.com/@'+encodeURIComponent(handle.slice(1));
     name.rel='noopener noreferrer';name.target='_blank';name.title=handle+' on YouTube';
   }
   const extra=[x.note,runtime].filter(Boolean).join(' · ');
   get('maker').replaceChildren(name,extra?' · '+extra:'');
   cards(x.id);
 }
 async function fetchBand(id,signal){
   const bucket=(id.charCodeAt(0)*31+id.charCodeAt(1))%128;
   const r=await fetch('readings/'+bucket+'.json?v='+(bucket===17?'cool1':bucket===56||bucket===123?'jxd1':'1'),{credentials:'omit',signal});
   if(!r.ok)return null;
   const entry=(await r.json())[id];
   if(!entry)return null;
   const [ms,b64]=entry;
   if(!(Number.isSafeInteger(ms)&&ms>0&&ms<7200000&&typeof b64==='string'))return null;
   const bytes=atob(b64);
   if(bytes.length%2||Math.abs(bytes.length*20-ms)>41)return null;
   return {seconds:ms/1000,bytes};
 }
 function title(text){
   if(label.textContent!==text)label.textContent=text;
 }
 // Scale the same measured display, including clock fallback and standby.
 let inset;
 function mirror(){
   if(!inset)return;
   inset.clearRect(0,0,inset.canvas.width,inset.canvas.height);
   inset.drawImage(canvas,0,0,inset.canvas.width,inset.canvas.height);
 }
 function ink(l=0,r=0,mask=false){
   const ctx=canvas.getContext('2d');if(!ctx)return;
   const w=canvas.width,h=canvas.height,step=w/64;
   ctx.clearRect(0,0,w,h);
   for(let side=0;side<2;side++){
     const v=side?r:l;
     for(let j=0;j<32;j++){
       const on=j<Math.round(32*v)&&!(mask&&side);
       ctx.fillStyle=!on?'#262437':j>=28?'#fff1cf':side?'#ff9667':'#64e7e7';
       const x=(side?32+j:31-j)*step;
       for(let y=0;y<4;y++)ctx.fillRect(x+1,y*h/4,step-2,h/4-2);
     }
   }
   mirror();
 }
 // Missing or incompatible measurements get a time ruler, never a simulated VU.
 function ruler(fraction){
   const ctx=canvas.getContext('2d');if(!ctx)return;
   const w=canvas.width,h=canvas.height,x=Math.round((w-8)*fraction);
   ctx.clearRect(0,0,w,h);
   ctx.fillStyle='#45445c';ctx.fillRect(0,h/2-2,w,4);
   ctx.fillStyle='#67e5ea';ctx.fillRect(0,h/2-2,x,4);
   for(let j=0;j<=20;j++){
     const mark=Math.round((w-3)*j/20),height=j%5?10:20;
     ctx.fillStyle=mark<=x?'#67e5ea':'#817d99';
     ctx.fillRect(mark,(h-height)/2,3,height);
   }
   ctx.fillStyle='#fff1cf';ctx.fillRect(x,0,8,h);mirror();
 }
 function lift(a=0,b=0){
   get('back').style.setProperty('--lift',a.toFixed(3));
   get('forward').style.setProperty('--lift',b.toFixed(3));
 }
 function clear(state,text){
   pad.dataset.mode=state;delete pad.dataset.line;
   listen.hidden=state!=='muted';title(text);lift();ink();
 }
 // Editorial mask/answers on the faceplate only. Never blank the video,
 // actual controls, captions or the four independent scope panes.
 function answer(id,t,remaining){
   if(covers.has(id))return ['red',t<3?'Human input':t<8?'Override':'Human lead'];
   if(id==='Z6_ENp_fO_Y' && t>=221.50 && t<222.90)return ['glint','I fell for it.'];
   if(id==='BuoZUM4UUXA'){
     if(t<2)return ['wait','Reboot'];
     if(t>=37.6&&t<41.4)return ['back','DEL ▮'];
     if(t>=153&&t<160)return ['back','DEL▮IA'];
     if(t>=167&&t<176)return ['last',''];
     if(t>=176&&t<180)return ['back','Name saved'];
   }
   if(id==='FOBLP2u5JS8'){
     if(t>=168.45)return ['last','▮'];
     if(t>=131.84&&t<135.6)return ['back','Still here.'];
     if(t>=126&&t<131.84)return ['wait',t<128.8?'▮':'▮  ▮'];
     if(t>=108.42&&t<126)return ['lost','No reply'];
     if(t>=106.64&&t<108.42)return ['call','▮'];
     if(t>=1&&t<4.5)return ['call','Hello. ▮'];
   }
   if(id==='s8Fh_LgNX3A'){
     if(t>=22&&t<25.6)return ['call','Line one'];
     if(t>=25.6&&t<29)return ['back','Every line'];
     if(t>=186&&t<190)return ['call','Just me.'];
   }
   if(remaining<3)return ['send','Over to you'];
   if(t<2)return ['call','Tuned in'];
   return ['', 'On air'];
 }
 function cue(id,position,meter){
   inset=meter?.getContext('2d');
   const abort=new AbortController();
   let bank,player,closed=false,request,timer,last='',shared=false,previous;
   const piano=keyboard(id,abort.signal,refresh);
   clear('waiting','Tuning');
   function cancel(){cancelAnimationFrame(request);clearTimeout(timer)}
   function update(p){
     if(closed)return;
     previous=p;
     position?.(p);
     const running=p?.state===1;
     let mode='',line='';
     if(document.hidden){mode='away';line='Standby'}
     else if(!running){
       mode='rest';line=({0:'End',2:'Paused',3:'Buffering'})[p?.state]||'Ready';
     }else if(p.muted||p.volume===0){mode='muted';line='Muted'}
     else if(p.id!==id||!Number.isFinite(p.time)||p.time<0||!Number.isFinite(p.duration)||p.duration<=0){
       mode='waiting';line='Tuning';
     }else if(!bank||Math.abs(bank.seconds-p.duration)>1.1||p.time>=bank.seconds){
       const left=Math.max(0,Math.ceil(p.duration-p.time));
       const fraction=Math.min(1,p.time/p.duration);
       const text=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' left';
       const key=text+' '+Math.round(fraction*canvas.width);
       if(key===last)return;
       if(pad.dataset.mode!=='clock'){piano?.();clear('clock',text)}
       else title(text);
       ruler(fraction);last=key;
       return;
     }else if(calm.matches){mode='calm';line='On air'}
     if(mode){
       piano?.();
       if(last!==line){clear(mode,line);last=line}
       return;
     }
     const i=Math.min(bank.bytes.length-2,2*Math.floor(p.time*25)),bytes=bank.bytes;
     if(i===last)return;
     last=i;
     piano?.(p.time,p.duration);
     const lr=bytes.charCodeAt(i);
     // A transient and its short decay are a function of the preceding
     // recording frames, so a seek lands on exactly the same gesture.
     function kick(shift){
       const value=j=>j>=0?(bytes.charCodeAt(j+1)>>shift)&15:0;
       let hit=0;
       for(let j=0;j<5;j++){
         const pos=i-2*j,level=value(pos);
         const rise=Math.max(0,level-(value(pos-2)+value(pos-4)+value(pos-6))/3);
         hit=Math.max(hit,Math.min(1,rise/7)*[1,.91,.66,.37,.14][j]);
       }
       return hit;
     }
     const [part,words]=answer(id,p.time,bank.seconds-p.time);
     if(pad.dataset.mode!=='live'){pad.dataset.mode='live';listen.hidden=true}
     if(pad.dataset.line!==part)pad.dataset.line=part;
     title(words);
     const lost=part==='lost'||part==='wait';
     const l=(lr>>4)/15,r=(lr&15)/15;
     ink(l,r,lost);
     if(part==='last')lift(0,0);
     else lift(l||r?kick(4):0,lost||!(l||r)?0:kick(0));
   }
   function tick(){
     cancel();
     if(closed||shared||!player)return;
     let p;
     try{p={id:player.getVideoData()?.video_id,time:player.getCurrentTime(),duration:player.getDuration(),
       state:player.getPlayerState(),muted:player.isMuted(),volume:player.getVolume()}}catch{}
     update(p);
     if(document.hidden)return;
     if(bank&&!calm.matches&&p?.state===1&&!p.muted&&p.volume>0)request=requestAnimationFrame(tick);
     else timer=setTimeout(tick,160);
   }
   function refresh(){
     last='';
     if(shared)update(previous);else tick();
   }
   function detached(){
     shared=false;tick();
   }
   listen.onclick=()=>{
     if(!player||closed)return;
     if(player.getVolume()===0)player.setVolume(60);
     player.unMute();tick();
   };
   fetchBand(id,abort.signal).catch(()=>null).then(data=>{
     if(!closed){bank=data;refresh()}
   });
   document.addEventListener('visibilitychange',refresh);
   calm.addEventListener('change',refresh);
   return {
     bind(target){player=target;tick()},
     share(){shared=true;cancel();return {update,detached,moving:()=>!!bank&&!calm.matches}},
     update:tick,
     destroy(){
       position?.();
       piano?.();
       closed=true;cancel();abort.abort();listen.onclick=null;
       document.removeEventListener('visibilitychange',refresh);
       calm.removeEventListener('change',refresh);
       inset=null;clear('standby','Standby');bank=player=previous=null;
     }
   };
 }
 ink();
 return {programme,credit,sign,cue};
})();
