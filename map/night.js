'use strict';
const {doors,films}=LIBRARY;
const $=id=>document.getElementById(id);
const route=[
 ['Call me','#ff805e',['s8Fh_LgNX3A','Z6_ENp_fO_Y','XQWjvp3wjpo','XWq-simOvvs','MG__120uBL8'],['By Name','Working as Intended','YES TO ALL','Citywalker','Listening?']],
 ['On the clock','#9aead5',['C9F8SOhStEU','5GgNIOJFb_g','XQWjvp3wjpo','jEz1Y_diyIA','_p9hQcXDBoI'],['Single Source','Trade Secrets','YES TO ALL','M.U.S.E.','Checkmate']],
 ['Love letters','#eebf5c',['77YnCNNSr-Q','8vIMTMwqH0E','XQWjvp3wjpo','W-HTU4Inzbg','1IqUmnq3mJ4'],['Please','By Heart','YES TO ALL','Tomorrow','Dance Floor']]
];
const home='https://claudia.locker/locker/';
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'');
const all=Object.keys(films),wall=Object.keys(doors);
const entries=[...wall.map(d=>({d,search:norm(doors[d].join(' '))})),...all.map(v=>({v,search:norm(films[v].slice(0,2).join(' '))}))];
const byDoor=new Map(wall.map(d=>[d,all.filter(v=>films[v][2].includes(d))]));
const label=(d)=>[doors[d][0],doors[d][1],doors[d][2]].filter(Boolean).join(' · ');
function node(tag,text,parent,cls=''){
 const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.append(el);return el;
}
function link(text,url,parent,cls=''){
 const el=node('a',text,parent,cls);el.href=url;return el
}
let line=0,station=0,current='',limit=12;
function goto(l,s){location.hash='line/'+l+'/'+s}
function mobile(){if(innerWidth<951)$('now').scrollIntoView({block:'nearest'})}
route.forEach(([name,color,ids,titles],j)=>{
 const b=node('button',name,$('line')); b.style.setProperty('--c',color);
 b.onclick=()=>goto(j,station===2?2:0);
 ids.forEach((v,k)=>{
  if(k===2&&j!==0)return;
  const point=node('button','',$('pins'),'stop '+(['start','','hub','','finish'][k]));
  point.dataset.song=v;point.style.setProperty('--c',k===2?'#fff4dc':color);point.style.left=[7.5,28,50,72,92.5][k]+'%';
  point.style.top=(k===2?50:[17.5,50,82.5][j])+'%';
  point.setAttribute('aria-label',films[v][0]+' · '+films[v][1]);
  const words=node('span',titles[k],point);
  const short=[['By Name','Working','','That One','Earth'],['Source','Trade','','M.U.S.E.','Chess'],['Please','By Heart','','Next Day','Dance']][j][k];
  if(short)words.dataset.short=short;
  node('i','',point);
  point.onclick=()=>{goto(k===2?line:j,k);mobile()};
 });
});
function render(){
 const [,kind,key,num]=location.hash.split(/[#/]/);
 let d='',v='',onMap=true,ids;
 if(kind==='door'&&wall.includes(key)){
  d=key;ids=byDoor.get(d);station=(Number.isInteger(+num)&&+num>=0&&+num<ids.length)?+num:0;v=ids[station];onMap=false;
 }else if(kind==='film'&&all.includes(key)){v=key;onMap=false;station=-1}
 else{
  line=kind==='line'&&/^[012]$/.test(key)?Number(key):0;
  station=kind==='line'&&/^[0-4]$/.test(num)?Number(num):0;v=route[line][2][station];
 }
 current=v;
 const [name,color]=route[line],wrap=$('now');wrap.replaceChildren();
 document.body.style.setProperty('--tone',onMap?color:'#f3ca85');
 [...$('line').children].forEach((b,n)=>b.setAttribute('aria-pressed',String(onMap&&n===line)));
 for(const p of $('pins').children)p.setAttribute('aria-current',String(p.dataset.song===v));
 $('ride').replaceChildren();
 node('b',onMap?name:'From the wall',$('ride'));
 node('span',onMap?'STOP 0'+(station+1)+' / 05':'Pick a line to return',$('ride'));
 const title=onMap?name+'  /  0'+(station+1):d&&ids.length?doors[d][0]+'   /   '+(station+1)+' of '+ids.length:'From the wall';
 node('small',title.toUpperCase(),wrap);
 const [song,maker,refs,date]=v?films[v]:[doors[d][0],doors[d][1],[d],''];
 node('h3',song,wrap,song.length>44?'long':'');
 node('p',maker+(date?'   ·   '+date:''),wrap,'maker');
 if(v)link('▶　Watch on YouTube ↗','https://www.youtube.com/watch?v='+v,wrap,'action');
 else node('p','This character has a locker. No film is linked in this index yet.',wrap);
 const credits=node('div','',wrap,'credits');
 for(const x of refs)link(label(x)+' ↗',home+x+'.html',credits,'credit');
 const buttons=node('div','',wrap,'buttons');
 const next=(s,cb)=>node('button',s,buttons).onclick=cb;
 if(onMap){
  next('← Back',()=>goto(line,(station+4)%5));
  next(station===4?'Ride again ↻':'Next stop →',()=>goto(line,(station+1)%5));
 }else if(d&&ids.length>1){
  next('← Back',()=>location.hash='door/'+d+'/'+((station+ids.length-1)%ids.length));
  next('Next film →',()=>location.hash='door/'+d+'/'+((station+1)%ids.length));
 }else if(v&&byDoor.get(refs[0]).length>1)next('All films in this locker →',()=>location.hash='door/'+refs[0]+'/0');
 else next('Back to the line →',()=>goto(line,0));
}
function results(){
 const q=norm($('search').value),hits=entries.filter(a=>a.search.includes(q));
 if(q)hits.sort((a,b)=>Number(b.search.startsWith(q))-Number(a.search.startsWith(q)));
 $('count').textContent=hits.length?('Showing '+Math.min(limit,hits.length)+' of '+hits.length+' matches'):'No matches yet. Try a name or a few digits.';
 $('results').replaceChildren();
 for(const {d,v} of hits.slice(0,limit)){
  const b=node('button','',$('results'));
  const txt=d?doors[d][0]:films[v][0];
  b.title=txt;node('b',txt,b);node('small',d?[doors[d][1],doors[d][2],byDoor.get(d).length+' linked'].filter(Boolean).join(' · '):films[v][1]+' · '+films[v][3],b);
  b.onclick=()=>{location.hash=d?'door/'+d+'/0':'film/'+v;$('now').scrollIntoView({block:'nearest'});$('now').setAttribute('tabindex','-1');$('now').focus({preventScroll:true})};
 }
 $('more').hidden=hits.length<=limit;
}
$('random').onclick=()=>{const remain=all.filter(v=>v!==current);location.hash='film/'+remain[Math.floor(Math.random()*remain.length)];mobile()};
$('search').oninput=()=>{limit=12;results()};
$('clear').onclick=()=>{$('search').value='';limit=12;results();$('search').focus()};
$('more').onclick=()=>{limit+=24;results()};
$('stats').textContent=wall.length+' lockers   /   '+all.length+' linked films   /   Search by name, song or number';
window.addEventListener('hashchange',render);render();results();
