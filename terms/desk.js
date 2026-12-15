'use strict';
const get = id => document.getElementById(id);
const clean = str => str.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const topicButtons = [...document.querySelectorAll('.filters button')];
const lines = [...document.querySelectorAll('#directory article')].map((node,index)=>{
 const name = clean(node.querySelector('h2').textContent);
 const topic = node.querySelector('small').textContent;
 const keywords = clean([name,node.dataset.key,node.querySelector('.meaning').textContent].join(' '));
 return {node,index,topic,name,keywords,all:clean(keywords+' '+node.querySelector('.definition p').textContent)};
});
let current = 'All';
function filter(save) {
 const raw = get('term').value.trim();
 const q = clean(raw);
 const words = q.split(' ').filter(Boolean);
 const matches = [];
 topicButtons.forEach(b=>b.setAttribute('aria-pressed',String(current===b.textContent)));
 for (const row of lines){
  const wordMatch = text => words.every(w=>(' '+text).includes(' '+w));
  row.node.hidden = (current!=='All'&&row.topic!==current) || (raw!=='' && (!q || !wordMatch(row.all)));
  if (!row.node.hidden) {
   const rank = !q ? 0 : row.name===q ? 0 : (' '+row.keywords+' ').includes(' '+q+' ') ? 1 : wordMatch(row.keywords) ? 2 : 3;
   matches.push({...row,rank});
  }
 }
 matches.sort((a,b)=>a.rank-b.rank||a.index-b.index);
 matches.forEach(row=>get('directory').append(row.node));
 get('count').textContent = matches.length+' '+(matches.length===1?'term':'terms');
 get('empty').hidden = matches.length>0;
 get('wall').href='https://claudia.locker/wall.html?q='+encodeURIComponent(raw);
 if(save){
  const url=new URL(location.href);
  url.hash='';
  url.search='';
  if(raw)url.searchParams.set('q',raw);
  if(current!=='All')url.searchParams.set('topic',current);
  history.replaceState(null,'',url);
 }
}
function restore(){
 const {searchParams,hash}=new URL(location.href);
 const target = lines.find(row=>'#'+row.node.id===hash);
 get('term').value=target?'':(searchParams.get('q')||'').slice(0,120);
 current=target?'All':topicButtons.find(b=>b.textContent===searchParams.get('topic'))?.textContent||'All';
 filter(false);
 if(target)requestAnimationFrame(()=>target.node.scrollIntoView({behavior:'instant'}));
}
get('lookup').hidden=false;
get('term').oninput=()=>filter(true);
get('finder').onsubmit=e=>{e.preventDefault();document.querySelector('article:not([hidden]) h2 a')?.focus()};
get('finder').onreset=e=>{e.preventDefault();current='All';get('term').value='';filter(true);get('term').focus()};
topicButtons.forEach(b=>b.onclick=()=>{current=b.textContent;filter(true)});
for (const {node} of lines){
 const btn=node.querySelector('button');
 const url=new URL('#'+node.id,location.href.split(/[?#]/)[0]);
 node.querySelector('h2 a').setAttribute('href',url.href);
 if(navigator.clipboard?.writeText){
  btn.hidden=false;
  btn.onclick=async()=>{
   try{await navigator.clipboard.writeText(url.href);btn.textContent='Link copied';setTimeout(()=>btn.textContent='Copy link',1900)}
   catch{location.href=url.href}
  };
 }
}
window.addEventListener('hashchange',restore);
window.addEventListener('popstate',restore);
restore();

// A four-beat stenotype break, synthesized only after an explicit tap.
const play=get('play');
let ctx;
if(window.AudioContext)play.hidden=false;
play.onclick=async()=>{
 if(play.disabled)return;
 ctx ||= new AudioContext();
 await ctx.resume();
 play.disabled=true;play.textContent='●   On air';play.classList.add('playing');
 const start=ctx.currentTime+.04;
 for(const [i,n] of [52,0,76,76,47,0,71,0,49,76,78,0,42,0,71,76].entries()){
  if(!n)continue;
  const o=ctx.createOscillator(),v=ctx.createGain(),t=start+i*.13;
  o.type=n<60?'sine':'triangle';
  const freq=440*2**((n-69)/12);
  o.frequency.setValueAtTime(freq*1.65,t);o.frequency.exponentialRampToValueAtTime(freq,t+.025);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(n<60?.17:.064,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+(n<60?.29:.095));
  o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+.31);
 }
 setTimeout(()=>{play.classList.remove('playing');play.textContent='▶   Play the keys';play.disabled=false},2200);
};
