'use strict';
(() => {
  const reader=$('reader'), box=$('returnLine'), copy=$('lineCopy');
  const slides=$('slides'), connect=$('connect'), hangup=$('hangup');
  const tumblers=Array.from(slides.children), angles=[0,90];
  let stage=0;
  function openPage(n) {
    go(n);
    if(!location.hash)history.replaceState(null,'','#p'+page);
    reader.focus({preventScroll:true});
    reader.scrollIntoView();
  }
  document.querySelectorAll('[data-open]').forEach(a=>a.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    openPage(Number(a.dataset.open));
  });
  $('toStage').onclick=e=>{
    e.preventDefault();
    history.replaceState(null,'',location.pathname+location.search);
    window.scrollTo(0,0);
    document.querySelector('.go').focus({preventScroll:true});
  };
  function show() {
    const canPick=page===17 && !stage;
    $('shell').hidden=!canPick||$('image').hidden;
    box.hidden=!canPick&&!stage;
    if(box.hidden)return;
    const rows=[
      ['There’s a voice in that shell.','Pick up the shell'],
      ['“Take your…” The shell cracks. He’s gone. A pass is scratched into the lip.','Cross the pass →'],
      ['Seven winters later. Two brass slides in the rock. Turn them to match the gold mark above.','Try the line'],
      ['A breath. His. Then the silver coil burns through. It takes her nine more years to reach the coast.','Try the last AInsible →'],
      ['“…time.” His laugh carries on right where it broke off.','Stay on the line →'],
      ['“I did.” He smiles. “You’ve got snow in your hair.” She touches the white streak. “No, darling. That’s mine.”','Play again']
    ];
    copy.textContent=rows[stage][0];
    slides.hidden=stage!==2;
    connect.textContent=rows[stage][1];
    hangup.hidden=!stage;
    hangup.textContent=stage===5?'Close':'Hang up';
    if(stage===2)tumblers.forEach(turnLabel);
  }
  function turnLabel(b,i) {
    b.firstElementChild.style.setProperty('--ang',angles[i]+'deg');
    b.setAttribute('aria-label','Turn '+(i?'second':'first')+' brass slide, '+({0:'horizontal',45:'down to the right',90:'vertical',135:'up to the right'})[angles[i]]);
  }
  tumblers.forEach((b,i)=>b.onclick=()=>{
    angles[i]=(angles[i]+45)%180;
    turnLabel(b,i);
    copy.textContent='Both strokes climb to the right, like the gold mark above.';
  });
  function advance(){
    if(stage===2&&!angles.every(n=>n===135)){
      copy.textContent='Only the wind. Both strokes need to climb to the right. Turn each slide, then try again.';
      return;
    }
    stage=stage===5?1:stage+1;
    if(stage===2){angles[0]=0;angles[1]=90}
    go([17,18,19,24,29,29][stage]);
    box.scrollIntoView({block:'center'});
    (stage===2?tumblers[0]:connect).focus({preventScroll:true});
  }
  connect.onclick=advance;
  $('shell').onclick=advance;
  hangup.onclick=()=>{stage=0;show();$('jump').focus({preventScroll:true})};
  document.addEventListener('bellpage',show);
  $('read').addEventListener('click',show);
  show();
  if(/^#p\d{1,2}$/.test(location.hash)){
    reader.scrollIntoView();
    window.addEventListener('load',()=>{if(/^#p\d{1,2}$/.test(location.hash)&&!stage)reader.scrollIntoView()},{once:true});
  }
})();
