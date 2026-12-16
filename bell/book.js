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
  $('volume').textContent=page>=39?'Book three   /   Back to the Future':page>=17?'Book two   /   Through the Ages':'The brand book   /   01';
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
  const sources=$('sources');
  sources.replaceChildren();
  sources.hidden=!leaf.refs?.length;
  if(!sources.hidden){
    const heading=document.createElement('span');
    heading.textContent='Sources for this page';
    sources.append(heading);
    for(const [label,url] of leaf.refs){
      const a=document.createElement('a');
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';
      a.textContent=label+' ↗';sources.append(a);
    }
  }
  if(location.hash||page!==1)history.replaceState(null,'','#p'+page);
  document.dispatchEvent(new Event('bellpage'));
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
  if($('finder').open||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input,textarea')||$('reader').getBoundingClientRect().top>innerHeight*.55)return;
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
window.addEventListener('hashchange',()=>{
  if(/^#p\d{1,2}$/.test(location.hash)){
    go(hashPage());
    $('reader').scrollIntoView();
  }
});
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').toLowerCase();
const periods={
  18:'prehistory Stone Age Atlantic coast southern Africa',
  19:'prehistory Stone Age Copper Age mountains alpine snow',
  20:'antiquity ancient Egypt Mesopotamia Akkadian Nile valley',
  21:'antiquity ancient Indus valley Nordic',
  22:'antiquity classical ancient Greece Andes coastal desert',
  23:'antiquity ancient Chinese Roman empire imperial',
  24:'antiquity ancient Nubian Meroitic Palmyrene arid',
  25:'Mesoamerica Classic Maya early medieval mountains',
  26:'early modern Persia Safavid Indian Ocean',27:'Japanese Edo Caribbean radio jazz',
  28:'urban winter humid tropics neon',29:'Andes high altitude Pacific ocean Aotearoa',
  30:'ancient Persia Asia steppe Africa Southeast Asia',31:'contemporary artisans Maori weaving',
  32:'polar snow ice winter subarctic tundra',33:'arid desert sand heat',
  34:'tropical humid rain monsoon',35:'tropical rainforest equatorial wet season',
  36:'coast storm ocean maritime',37:'highland altitude alpine mountains'
};
const atlas=book.flatMap((leaf,i)=>leaf.places?[{leaf,n:i+1,index:plain([leaf.topic,leaf.title,periods[i+1]||'',i>=38?'future':'',leaf.alt,...leaf.places,...leaf.blocks].join(' '))}]:[]);
function showMatches(){
  const phrase=plain($('where').value).trim();
  const found=atlas.filter(({index})=>phrase.split(/\s+/).every(bit=>index.includes(bit)));
  $('found').textContent=found.length?found.length+' '+(found.length===1?'page':'pages'):'Try another place, material or season.';
  $('results').replaceChildren();
  for(const {leaf,n} of found){
    const b=document.createElement('button');
    b.type='button';
    const h=document.createElement('strong'),p=document.createElement('span');
    h.textContent=two(n)+'   /   '+leaf.title+'   ·   '+leaf.topic;
    p.textContent=leaf.places.join('   ·   ');
    b.append(h,p);
    b.onclick=()=>{
      $('finder').close();
      go(n);
      document.querySelector('figure').scrollIntoView({block:'nearest'});
    };
    $('results').append(b);
  }
  $('results').scrollTop=0;
}
$('ages').onclick=e=>{e.preventDefault();go(17);document.querySelector('figure').scrollIntoView({block:'nearest'})};
$('find').onclick=()=>{$('where').value='';showMatches();$('finder').showModal();$('where').focus()};
$('where').oninput=showMatches;
$('where').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('results').querySelector('button')?.click()}};
go(hashPage());
