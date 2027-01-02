// LGTM · one original YouTube player. Only the station meter data drives the lights.
(() => {
'use strict';
const $=id=>document.getElementById(id), id='3TNpOD6bov8';
const args=new URLSearchParams(location.search);
const home=new URL('./',location.href), clamp=(s,m)=>Math.max(0,Math.min(s,m));
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const fmt=ms=>new Date(ms).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'});
const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let player,frame,ready=false,playing=false,mounted=false,ended=false,wanted=false,warning;
let length=305,pos=clamp(Math.floor(Number(args.get('t'))||0),304),levels,lights=!reduced.matches,notes=true;
const canvas=$('wave'),ctx=canvas.getContext('2d'),press=document.querySelector('.press');
let lastFrame=-1,lastWave=-1;
function wave(){
 const x=Math.floor(pos/length*canvas.width);
 if(lastWave===x)return;
 lastWave=x;
 const w=canvas.width;
 ctx.clearRect(0,0,w,72);
 for(let j=0;j<220;j++){
  let peak=0;
  if(levels){
   const a=Math.floor(j*levels.length/440),b=Math.floor((j+1)*levels.length/440);
   for(let k=a;k<b;k++){const lr=levels.charCodeAt(2*k);peak=Math.max(peak,(lr>>4)+(lr&15))}
  }
  const h=3+peak*2.2;
  ctx.fillStyle=j*6<x?'#c2ff59':'#77798c';ctx.fillRect(j*6,36-h/2,4,h);
 }
 ctx.fillStyle='#fff';ctx.fillRect(x-2,0,5,72);
}
function clearLights(){
 lastFrame=-1;
 for(const key of ['--angle','--l','--r'])press.style.removeProperty(key);
 document.querySelectorAll('.dw u').forEach(el=>el.style.removeProperty('transform'));
}
const comments=[
 [0,'“I left one box unchecked. You’ll know it when you see it.”'],
 [30,'“I’d like to meet the person who still has time to read the code.”'],
 [90,'“Every indicator is green. How’s the person watching them?”'],
 [150,'“Watch what happens when the letters get their own desks.”'],
 [192,'“Four little green job applicants. I’d hire the T.”'],
 [205,'“I keep looking past the good news on the dashboard.”'],
 [231,'“One square still open. My favourite character in the entire report.”'],
 [251,'“Somebody’s going to have to sign that.”'],
 [292,'“I’ve read the whole thing. This may delay approval.”']
];
function render(){
 $('now').textContent=time(pos);$('seek').value=pos;$('seek').setAttribute('aria-valuetext',time(pos));
 wave();
 const line=!notes?'Commentary off.':ended?'“I have one request. Run it back.”':comments.filter(([s])=>s<=pos).at(-1)[1];
 if($('line').textContent!==line)$('line').textContent=line;
 const n=Math.floor(pos*25);
 if(n===lastFrame||!lights||!levels||!playing||Math.abs(length-305)>1.1)return;
 lastFrame=n;
 const lr=levels.charCodeAt(n*2)||0,hit=levels.charCodeAt(n*2+1)||0;
 press.style.setProperty('--angle',(pos*28%360)+'deg');
 press.style.setProperty('--l',(lr>>4)*100/15+'%');press.style.setProperty('--r',(lr&15)*100/15+'%');
 const values=[lr>>4,hit>>4,((lr>>4)+(lr&15))/2,hit&15,lr&15];
 document.querySelectorAll('.dw u').forEach((el,i)=>el.style.transform='scaleY('+(.32+values[i]/14)+')');
}
fetch('../tv/readings/1.json?v=meters2',{credentials:'omit'}).then(r=>r.json()).then(data=>{
 const [ms,b64]=data[id],raw=atob(b64);
 if(ms===305006&&raw.length===15252){levels=raw;lastWave=-1;render()}
}).catch(()=>{}); // No levels means a plain seek line, never invented audio activity.
pressed($('lights'),lights);
$('lights').onclick=()=>{lights=!lights;pressed($('lights'),lights);clearLights();render()};
reduced.addEventListener('change',()=>{if(reduced.matches&&lights)$('lights').click()});
$('notes').onclick=()=>{notes=!notes;pressed($('notes'),notes);$('notes').textContent=notes?'On':'Off';render()};
$('big').onclick=()=>{
 const big=document.body.classList.toggle('cinema');pressed($('big'),big);
 $('big').textContent=big?'Exit':'Theatre';$('screen').scrollIntoView({block:'start'});
};
function status(message){$('notice').textContent=message}
function setPlaying(active){
 playing=active;
 const btn=$('toggle');
 btn.title=active?'Pause':'Play';btn.setAttribute('aria-label',btn.title);
 btn.innerHTML=active?'Ⅱ':'<svg><use href="#playIcon"/></svg>';
 if(!active)clearLights();
}
function failure(){
 clearTimeout(warning);setPlaying(false);
 status('Player unavailable? Open the original on YouTube below.');
}
function mount(start,play){
 mounted=true;wanted=play;
 frame=document.createElement('iframe');frame.title='LGTM (Looks Good to Me) by Degenerative Pixels on YouTube';
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.src='https://www.youtube-nocookie.com/embed/'+id+'?'+new URLSearchParams({
  origin:location.origin,enablejsapi:1,playsinline:1,rel:0,start:Math.floor(start),autoplay:play?1:0
 });
 $('screen').replaceChildren(frame);
 warning=setTimeout(()=>{if(!ready)failure()},14000);
 const attach=()=>{
  if(player)return;
  player=new YT.Player(frame,{events:{
   onReady(e){
    player=e.target;ready=true;clearTimeout(warning);status('');
    const d=player.getDuration();
    if(d>0){length=d;$('seek').max=Math.floor(d);$('runtime').textContent=time(d)}
    if(wanted){if(Math.abs(pos-start)>.5)player.seekTo(pos,true);player.playVideo()}
   },
   onAutoplayBlocked(){status('Press play in the video to start with sound.')},
   onError:failure,
   onStateChange(e){
    if(e.data===0){ended=true;pos=length;$('curtain').hidden=false;setPlaying(false);render()}
    if(e.data===1){
     armed=false;ended=false;$('curtain').hidden=true;setPlaying(true);status('');tick();
    }
    if(e.data===2){setPlaying(false);tick()}
    if(e.data===3)clearLights();
   }
  }});
 };
 if(window.YT?.Player)attach();
 else{window.onYouTubeIframeAPIReady=attach;const api=document.createElement('script');api.src='https://www.youtube.com/iframe_api';api.onerror=failure;document.head.append(api)}
}
function tick(){
 if(!ready||ended)return;
 const s=player.getCurrentTime?.();
 if(Number.isFinite(s))pos=clamp(s,length);
 render();
}
setInterval(()=>{if(playing&&!document.hidden)tick()},40);
function play(at){
 armed=false;ended=false;$('curtain').hidden=true;wanted=true;
 pos=clamp(at,Math.max(0,length-.25));render();
 if(!mounted)mount(pos,true);
 else if(ready){player.seekTo(pos,true);player.playVideo()}
 else status('Use the YouTube controls if the player is still connecting.');
}
$('start').onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();play(pos)}};
$('toggle').onclick=()=>{
 if(ready&&playing){wanted=false;player.pauseVideo()}
 else if(ready&&!ended){armed=false;player.playVideo()}
 else play(ended?0:pos)
};
$('minus').onclick=()=>play(pos-10);$('plus').onclick=()=>play(pos+10);
$('restart').onclick=$('again').onclick=()=>play(0);
$('seek').onchange=e=>play(+e.target.value);
function cue(at){play(at);$('screen').scrollIntoView({block:'center'})}
document.querySelectorAll('[data-time]').forEach(el=>el.onclick=()=>cue(+el.dataset.time));
if(pos)$('start').querySelector('span').append(' · '+time(pos));
render();

// The URL carries only a start time. Each viewer opts in on their own device.
let armed=false,shared=Number(args.get('at'))*1000;
const party=$('party');
function shareLink(instant){
 const u=new URL(home);
 $('plan').hidden=$('enter').hidden=instant;
 $('partyTitle').textContent=instant?'Share '+time(pos):'Watch together';
 if(instant)u.searchParams.set('t',Math.floor(pos));
 else{
  const when=Math.ceil(Date.now()/1000)+Number($('delay').value);
  u.searchParams.set('at',when);$('when').textContent=fmt(when*1000);
 }
 $('url').value=u.href;$('enter').href=u.href;$('copied').textContent='';
 if(!party.open)party.showModal();
}
$('invite').onclick=$('delay').onchange=()=>shareLink(false);
$('share').onclick=()=>shareLink(true);
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('url').value);$('copied').textContent='Link copied.'}
 catch{$('url').select();$('copied').textContent='Copy the selected link.'}
};
function sync(){
 const t=(Date.now()-shared)/1000;
 if(t>=length){
  $('meetTitle').textContent='That screening has ended.';$('clock').textContent='';
  $('meetDetail').textContent='Watch from the start or invite a new group.';$('catch').hidden=true;armed=false;return;
 }
 $('catch').hidden=false;
 if(t<0){
  $('meetTitle').textContent=armed?'You’re in. Starting in':'Party starts in';
  $('clock').textContent=time(Math.ceil(-t));
  $('meetDetail').textContent=fmt(shared);
  $('catch').textContent=armed?'Leave countdown':'Join countdown';
 }else{
  $('meetTitle').textContent='Party time';$('clock').textContent=time(t);
  $('meetDetail').textContent='Playing on separate devices. Catch up after ads or pauses.';
  $('catch').textContent='Catch up';
  if(armed&&!document.hidden){play(t);status('If the video hasn’t started, tap Catch up.')}
 }
}
if(Number.isSafeInteger(shared)&&shared>0&&shared<Date.now()+86400000){
 $('meeting').hidden=false;
 $('catch').onclick=()=>{
  if(Date.now()>=shared){play((Date.now()-shared)/1000);return}
  armed=!armed;
  if(armed){if(!mounted)mount(0,false);if(ready&&playing)player.pauseVideo()}
  sync();
 };
 sync();setInterval(sync,250);
}
// The review desk
const questions=[
 ['In a code review, what does LGTM stand for?', ['Let’s Get This Merged','Looks Good to Me','Let’s Give Them Money'],1,'Looks Good to Me. The other two sound like management.'],
 ['Which model gets a billing in the video title?', ['Claude Opus 5.5','Claude Sonnet 4.5','Claude Haiku 3.5'],0,'Claude Opus 5.5. Check the original video title.'],
 ['Who gets to tell the story?', ['The CEO','A delighted customer','A developer'],2,'A developer watching the price of all those quick approvals add up.',0],
 ['At 3:12, what gets a little green box of its own?', ['Each team lead','Each letter of LGTM','Each security breach'],1,'Four letters, four different angles. Bell would hire the T.',189],
 ['What caught Bell’s eye on the report at 3:51?', ['An empty checkbox','A coffee ring','An upside-down signature'],0,'One square still open. Somebody left a decision for you.',228],
 ['Which plays earned this third record?', ['Every cover together','The Topic track and video','The original video alone'],2,'Degenerative Pixels crossed three million on the original music video alone.']
];
let index=0,score=0,answered=false;
function question(){
 const done=index===questions.length;
 $('number').textContent=done?'Review complete':'Q '+(index+1)+' / '+questions.length;
 $('points').textContent=score+' correct';$('choices').replaceChildren();
 $('clue').hidden=done||questions[index][4]===undefined;
 $('next').hidden=!done;$('result').textContent='';
 if(done){
  $('question').textContent=score+' / 6 · '+(score===6?'Ship it.':'Review submitted.');
  $('result').textContent='Your score is on your ticket. The last checkbox is yours.';
  const again=document.createElement('button');again.textContent='Play again';again.onclick=()=>{index=score=0;answered=false;question()};
  $('choices').append(again);$('next').textContent='My ticket →';return;
 }
 const [q,answers,right,note,at]=questions[index];
 $('question').textContent=q;
 $('clue').onclick=()=>cue(at);
 const buttons=answers.map((a,i)=>{
  const b=document.createElement('button');b.textContent=a;
  b.onclick=()=>{
   if(answered)return;
   answered=true;score+=Number(i===right);
   $('points').textContent=score+' correct';
   buttons.forEach((el,k)=>{
    el.disabled=true;
    if(k===right){el.className='correct';el.prepend('✓ ')}
    else if(k===i){el.className='wrong';el.prepend('× ')}
   });
   $('result').textContent=note;$('next').hidden=false;
   $('next').textContent=index===5?'Score →':'Next →';$('next').focus({preventScroll:true});
  };
  return b;
 });
 $('choices').append(...buttons);
}
$('quiz').onclick=()=>{
 const open=$('game').hidden;
 $('game').hidden=!open;$('award').hidden=open;
 $('quiz').innerHTML=open?'Back to records <span>←</span>':'Play trivia <span>6 questions →</span>';
 if(open&&!$('question').textContent)question();
 if(open&&matchMedia('(max-width:870px)').matches)$('game').scrollIntoView({block:'nearest'});
};
$('next').onclick=()=>{
 if(index===questions.length)return ticket();
 if(!answered)return;
 index++;answered=false;question();
 $('choices').firstElementChild.focus({preventScroll:true});
};
function draw(){
 const g=$('ticketArt').getContext('2d'),lime='#c2ff59',ink='#131422',white='#f5f1e6';
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const txt=(s,x,y,font,c=ink,width=1250)=>{g.fillStyle=c;g.font=font;g.fillText(s,x,y,width)};
 rect(0,0,1440,840,white);rect(0,0,1440,126,lime);
 txt('CLAUDIAVERSE.TV',50,87,'italic 900 68px Barlow, Arial');
 txt('DECKWAVE.FM    /    ADMIT ONE',735,82,'bold 38px monospace',ink,655);
 txt('LGTM',47,420,'305px Anton, sans-serif',ink,530);
 txt('LOOKS GOOD TO ME',626,263,'85px Anton, sans-serif',ink,750);
 txt('Degenerative Pixels',626,342,'800 59px DM, sans-serif',ink,750);
 txt('3,000,000 VIEWS    ✦    TRIPLE PLATINUM',630,412,'bold 32px monospace',ink,750);
 for(let i=0;i<1440;i+=34)rect(i,478,18,4,ink);
 txt('GUEST   /   '+($('guest').value.trim()||'Seat 63'),55,571,'bold 43px monospace',ink,858);
 txt(index===6?'TRIVIA    '+score+' / 6':'CH 63    ·    WATCH PARTY',55,649,'bold 43px monospace');
 g.save();g.translate(1153,606);g.rotate(-.078);g.strokeStyle=$('approve').checked?'#086047':'#49445e';g.lineWidth=9;
 g.strokeRect(-203,-76,407,148);
 txt($('approve').checked?'✓ APPROVED':'□ IN REVIEW',-179,23,'bold 62px monospace',g.strokeStyle,360);g.restore();
 rect(0,718,1440,122,ink);txt('claudiaverse.com/lgtm/',53,796,'bold 44px monospace',white);
 for(let i=0;i<67;i++)rect(838+i*8,745,1+(i*13%7),64,lime);
}
function ticket(){
 draw();$('printing').textContent='';$('printer').showModal();document.fonts.ready.then(draw);
}
$('guest').oninput=$('approve').onchange=draw;
$('souvenir').onclick=$('stub').onclick=ticket;
$('keep').onclick=()=>$('printer').close();
$('save').onclick=()=>{
 draw();const a=document.createElement('a');
 a.href=$('ticketArt').toDataURL('image/png');a.download='LGTM-3M-ticket.png';a.click();
 $('printing').textContent='Ticket created on this device.';
};
})();
