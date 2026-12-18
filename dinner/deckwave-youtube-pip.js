'use strict';
// Public Quick Play accepts one known YouTube ID. Let Deckwave own the player and its clock.
const get=id=>document.getElementById(id);
const songs=Array.from(document.querySelectorAll('a.track'));
let selected,win,frame;
// Keep the source document (including any floating player) alive during a visit elsewhere.
function browseSeparately(on){
 for(const a of document.querySelectorAll('header a,footer a')){
  if(on){a.target='_blank';a.rel='noopener';a.title='Opens in a new tab to keep dinner playing'}
  else{a.removeAttribute('target');a.removeAttribute('title')}
 }
}
const statusText=s=>get('tip').textContent=s;
const defaultText='Pick a song, then press Play in Deckwave.';
function select(a){
 selected=a;
 const course = '#' + a.closest('section').id;
 document.querySelectorAll('a.track, nav a').forEach(link=>{
  if(link===a || link.hash===course)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 });
 get('title').textContent=a.querySelector('b').textContent;
 get('artist').textContent=a.querySelector('small').textContent;
 get('direct').href=a.href;
 get('source').href='https://youtu.be/'+a.dataset.id;
 get('cap').textContent=(a===songs[0]?'First pour':a===songs[4]?'Bell’s pick':'Your pick')+'   /   '+a.querySelector('i').textContent;
}
function makeFrame(doc){
 const f=doc.createElement('iframe');
 f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture; display-capture';
 f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
 return f;
}
function tune(){
 browseSeparately(true);
 frame.title=get('title').textContent+' in Deckwave';
 if(frame.src!==selected.href)frame.src=selected.href;
}
function pin(on){
 document.body.classList.toggle('pinned',on);
 get('pin').setAttribute('aria-pressed',String(on));get('pin').textContent=on?'Return':'Float';
}
function inPage(floating=false){
 if(!frame){
  frame=makeFrame(document);get('screen').append(frame);get('stage').hidden=false;
  document.body.classList.add('active');
  pin(floating);
 }
 tune();
 if(!document.body.classList.contains('pinned')&&!win)get('stage').scrollIntoView({block:'nearest'});
 statusText(win?'Ready in the PiP window. Press Play in Deckwave.':'Press Play in Deckwave. Float keeps your place while you browse.');
}
function reset(){
 browseSeparately(false);
 frame=null;win=null;pin(false);get('screen').replaceChildren();
 get('stage').hidden=true;document.body.classList.remove('active','outside');statusText(defaultText);
}
async function picture(){
 if(frame)return;
 const api=window.documentPictureInPicture;
 if(api){
  try{
   const pop=await api.requestWindow({width:640,height:565});
   if(frame){pop.close();return}
   const d=pop.document;
   d.title='Table 63 · Deckwave';
   const css=d.createElement('link');css.rel='stylesheet';css.href=new URL('dinner.css',location.href).href;d.head.append(css);
   d.body.className='detached';win=pop;frame=makeFrame(d);d.body.append(frame);tune();
   document.body.classList.add('active','outside');
   statusText('Press Play in PiP. Choose another title here to switch songs.');
   pop.addEventListener('pagehide',()=>{if(win===pop)reset()},{once:true});return;
  }catch(e){if(frame)reset()}
 }
 inPage(true);statusText('Floating on this page. Choose Return for the full player.');
}
get('launch').onclick=()=>inPage();
get('pip').onclick=picture;
get('pin').onclick=()=>{pin(!document.body.classList.contains('pinned'));if(!document.body.classList.contains('pinned'))get('stage').scrollIntoView({block:'nearest'})};
get('close').onclick=()=>{reset();get('launch').focus()};
songs.forEach(a=>a.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();select(a);inPage();
}));
const id=new URLSearchParams(location.search).get('v');
select(songs.find(s=>s.dataset.id===id)||songs[0]);
