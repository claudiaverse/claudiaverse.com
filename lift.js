'use strict';
(()=>{
const v=document.querySelector('#tower'),g=v.getContext('2d',{alpha:false});
const cream='#fff4d5',navy='#0b1723',gold='#ffbf24',pink='#ff694f',sea='#60deca',fog='#355366',dusk='#1e3441',pale='#8ca9a2',grape='#412636';
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const label=(s,x,y,h,c=cream)=>{g.textAlign='center';g.fillStyle=c;g.font='900 '+h+'px monospace';g.fillText(s,x,y)};
const head=[
'.....bbbbbbb..h..','...bbbhhhhhbbb...', '..bbhhhhhhhhbb...', '.bbhhhhhhhhhhbb..',
'.bhhhhhhohhhhhb..', 'bhhhhooohhohhhhb.', 'bhhhooffhhhohhhb.','bhhooffffohohhhb.',
'bhhofffffffohohb.','bhfbbffffbbffhhb.', 'bhfwwbffwwbffhhb.', 'bbfwwbffwwbffhbg.',
'gbfffffffffffhgg.', 'gghfffooffffhhgg.', '.ghhfffrfffohhg..','..hhhffrrfohhh...',
'...hhhooohhhhgg..', '..aggbfoffbggga..','..aaaggaaggaaaa..','aaaaahgaaghaaaaa.'
];
function sprite(rows,x,y,n,map,blink=false){
 rows.forEach((r,i)=>r.split('').forEach((a,j)=>{if(a!=='.')rect(x+n*j,y+n*i,n,n,blink&&(i===10||i===11)&&j>2&&j<12?(i===11?map.b:map.f):map[a])}))
}
const hair={b:navy,h:'#362036',o:'#c86836',f:'#ffad62',w:cream,r:'#bb271e',g:gold,a:'#08888c'};
function person(x,y,hero,step){
 if(hero){
 sprite(head.slice(0,17),x-8,y-26,1,hair);rect(x-5,y-11,10,7,sea);rect(x-6,y-10,2,5,cream);rect(x+4,y-11,3,6,gold);
 }else{
 rect(x-5,y-24,10,13,navy);rect(x-6,y-22,14,6,pale);rect(x-6,y-20,14,3,navy);rect(x+2,y-19,4,1,pink);rect(x-7,y-13,14,8,'#48596b');rect(x-5,y-11,9,2,cream)
 }
 for(let i of [-1,1]){let d=i*(step?5:3);rect(x+d-1,y-5,3,4,navy);rect(x+d-1,y-2,5,2,hero?gold:pink)}
}
const floors=[...document.querySelectorAll('[data-floor]')],msg=document.getElementById('answer'),audio=document.getElementById('music'),pause=document.getElementById('pause');
let t=0,prev=0,last=-1,ctx=null,play=!matchMedia('(prefers-reduced-motion: reduce)').matches,sound=false,pressed=[],at=-1,old=0;
function ping(n,len=.09,vol=.03,delay=0,voice='triangle'){
 if(!ctx||!sound)return;const a=ctx.createOscillator(),f=ctx.createGain(),now=ctx.currentTime+delay;
 a.type=voice;a.frequency.value=440*Math.pow(2,(n-69)/12);a.connect(f);f.connect(ctx.destination);f.gain.setValueAtTime(vol,now);f.gain.exponentialRampToValueAtTime(.00001,now+len);a.start(now);a.stop(now+len+.01)
}
function draw(time){
 const cyc=(time%12)/12,seq=time%12,march=Math.floor(time*6)%2,tail=pressed.length===4;
 g.imageSmoothingEnabled=false;rect(0,0,368,208,navy);
 const age=at<0?4:time-at,active=pressed[pressed.length-1],offset=6+116*(3-active)/3;
 const auto=64-58*Math.cos(2*Math.PI*cyc);
 const ease=x=>(1-Math.cos(Math.PI*Math.max(0,Math.min(1,x))))/2;
 const h=age<3?auto+(offset-auto)*ease(age*2)*ease(3-age):auto,floor=3-Math.round((h-6)/39);
 rect(6,5,242,198,fog);
 for(let i=0;i<4;i++){
  let b=51+i*48;
  rect(9,b-43,236,43,dusk);rect(9,b,236,3,cream);rect(9,b+3,236,2,navy);
  for(let j=0;j<6;j++){
   if(j===2)continue;
   let x=14+j*38,lit=!!((i+j*3+Math.floor(time/3))%4===0||pressed.includes(3-i)),d=j===4&&i%2||j===0&&!(i%2);
   rect(x,b-34,29,34,navy);rect(x+2,b-32,25,32,lit?gold:fog)
   if(d){
     rect(x+2,b-32,25,32,lit?pink:sea);rect(x+5,b-28,19,11,navy);label('0'+(4-i),x+14,b-19,9,cream);rect(x+20,b-13,4,3,cream)
   }else{
     rect(x+13,b-33,2,29,navy);rect(x+2,b-19,25,2,navy);rect(x,b-7,29,7,navy)
     if(lit){rect(x+7,b-10,13,3,grape);rect(x+10,b-14,7,5,grape)}
   }
  }
 }
 for(let i=0;i<3;i++){
   const b=51+i*48,x=i%2?45:133;
   for(let n=0;n<12;n++){rect(x+n*3,b+n*4,5,4,navy);rect(x+n*3,b+n*4,5,2,cream);rect(x+n*3,b+n*4-10,4,2,i%2?sea:pink)}
 }
 rect(86,4,43,200,navy);rect(88,7,2,193,sea);rect(125,7,2,193,sea);
 for(let j=0;j<11;j++)rect(107,j*20+(time*12)%20,2,9,fog)
 let y=51+(h-6)*144/116;
 rect(90,y-42,35,42,gold);rect(93,y-39,29,35,grape);rect(95,y-37,25,33,'#a23c31');rect(95,y-37,25,3,cream);
 person(107,y-4,false,march);
 let xx=160+Math.abs((time*17)%124-62)
 if(!tail&&seq<4.65)person(xx,51,true,march);
 if(!tail&&seq>=8.7)person(32+(time%12-8.7)*12,195,true,march);
 rect(255,5,107,198,cream);rect(258,8,101,192,navy);
 label('LIFT  /  06.3',308,22,11,cream);
 rect(263,29,91,91,tail?sea:gold);rect(266,32,85,85,tail?'#3ab8a3':pink);
 for(let i=0;i<13;i++)rect(266,34+6*i,85,1,'#10101020');
 if(tail||seq>=4.65&&seq<8.7){
    sprite(head,275,36,4,hair,(seq%2.7)<.22);
 }else{
    label('0'+(floor+1),308,89,54,navy);
    for(let i=0;i<5;i++)rect(308-i*3,(seq<6?52-3*i:96+3*i),3+i*6,3,navy)
 }
 label(tail?'SHE GOT OUT':seq>=4.65&&seq<8.7?'NO SIGNAL':'IN SERVICE',308,134,12,tail?sea:cream);
 for(let j=0;j<4;j++){
   let x=267+22*j;
   rect(x,142,18,19,pressed.includes(j)?sea:(j===floor?gold:fog));label(j+1,x+9,156,12,pressed.includes(j)||j===floor?navy:cream)
 }
 if(tail)label('DIDN’T SEE HER',308,186,11,gold);
 else{
  for(let j=0;j<13;j++){let l=3+Math.floor(9*Math.pow(Math.sin(j*.75+time*4),2));rect(272+j*6,182-l,3,2*l,j%2?sea:gold)}
 }
}
function frame(now){
 const d=Math.min(.09,(now-prev)/1000);prev=now;
 if(play&&!document.hidden){
 t+=d;
 const tick=Math.floor(t*8);
 if(tick!==last){last=tick;let l=[43,55,62,65,48,60,67,70,41,53,60,64,38,50,57,60];
 if(!(tick%2))ping(l[(tick/2)%16],.21,.042);
 if([3,7,13].includes(tick%16))ping([77,76,74,69][Math.floor(tick/16)%4],.13,.008,0,'square')}
 if(Math.floor(t*20)!==old){draw(t);old=Math.floor(t*20)}
 }
 requestAnimationFrame(frame)
}
const words=['One wrong floor. The inspector took the stairs.','Two calls for water. Listen to the pipes.','Three for stay. A neighbour holds the door.','She slipped out through the floor indicator. All eight witnesses saw absolutely nothing.'];
floors.forEach(b=>b.onclick=()=>{
 if(pressed.length===4){pressed=[];floors.forEach(f=>f.setAttribute('aria-pressed','false'));document.body.classList.remove('won')}
 const j=Number(b.dataset.floor)-1;if(pressed.includes(j)){msg.textContent='That alibi is taken. Try another floor.';return}
 pressed.push(j);at=t;b.setAttribute('aria-pressed','true');ping(60+j*5,.32,.07);msg.textContent=words[pressed.length-1];
 if(pressed.length===4){document.body.classList.add('won');[72,76,79,84].forEach((q,i)=>ping(q,.32,.05,i*.12))}
 if(!play)at=t-1;draw(t)
});
function controls(){pause.textContent=play?'Pause':'Play';audio.textContent=sound?'Sound off':'Sound on'}
pause.onclick=()=>{play=!play;controls()};
audio.onclick=async()=>{if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();sound=!sound;controls();ping(64)};
document.getElementById('reset').onclick=()=>{pressed=[];t=0;at=-1;floors.forEach(b=>b.setAttribute('aria-pressed','false'));document.body.classList.remove('won');msg.textContent='Give the inspector four wrong floors.';draw(0)};
draw(5.65);controls();requestAnimationFrame(frame);
})();
