'use strict';
const $=id=>document.getElementById(id);
const book=JSON.parse($('leaves').textContent);
const total=book.length;
let page=1;
const two=n=>String(n).padStart(2,'0');
const src=n=>'p'+two(n)+'.webp';
const hashPage=()=>Number(location.hash.match(/^#p(\d{1,2})$/)?.[1]||1);
book.forEach((leaf,i)=>$('jump').add(new Option(two(i+1)+'  /  '+leaf.title,String(i+1))));
function go(n){
  page=Math.max(1,Math.min(total,n));
  const leaf=book[page-1];
  $('image').src=src(page);
  $('image').alt=leaf.alt;
  $('number').textContent='PAGE '+two(page)+' / '+total;
  $('title').textContent=leaf.title;
  $('jump').value=String(page);
  $('jump').setAttribute('aria-label','Contents, page '+page+' of '+total);
  $('before').disabled=page===1;
  $('after').disabled=page===total;
  $('progress').style.width=(page/total*100)+'%';
  $('copy').textContent='Copy page link';
  const words=$('text');
  const heading=document.createElement('h2');
  heading.textContent=leaf.title;
  words.replaceChildren(heading);
  for(const s of [leaf.alt,...leaf.blocks]){
    const p=document.createElement('p');p.textContent=s;words.appendChild(p);
  }
  words.scrollTop=0;
  if(location.hash||page!==1)history.replaceState(null,'','#p'+page);
  if(page<total){const next=new Image();next.src=src(page+1)}
}
$('before').onclick=()=>go(page-1);
$('after').onclick=()=>go(page+1);
$('jump').onchange=()=>go(Number($('jump').value));
$('read').onclick=()=>{
  const active=$('text').hidden;
  $('image').hidden=active;
  $('text').hidden=!active;
  $('read').setAttribute('aria-pressed',String(active));
  $('read').textContent=active?'See artwork':'Read text';
  if(active)$('text').focus({preventScroll:true});
};
$('copy').onclick=async()=>{
  const link=new URL(location.href);link.hash='p'+page;
  try{await navigator.clipboard.writeText(link.href);$('copy').textContent='Link copied'}
  catch{window.prompt('Copy this page link',link.href)}
};
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input,textarea'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();go(page+(e.key==='ArrowRight'?1:-1));
  }
});
let start;
$('image').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
$('image').addEventListener('touchcancel',()=>{start=null});
$('image').addEventListener('touchend',e=>{
  if(!start||e.touches.length||window.visualViewport?.scale>1)return;
  const touch=e.changedTouches[0],dx=touch.clientX-start.clientX,dy=touch.clientY-start.clientY;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35)go(page+(dx<0?1:-1));
  start=null;
},{passive:true});
window.addEventListener('hashchange',()=>go(hashPage()));
go(hashPage());
