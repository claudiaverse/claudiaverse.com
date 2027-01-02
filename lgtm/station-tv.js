// ClaudiaVerse.TV · test-pattern bars 01 · AGPL-3.0-or-later
// Host supplies the clock. Pass null to return to the resting mark.
function drawStationTV(canvas,vu,bands){
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 const active=!!(vu&&bands?.length===8&&Number.isFinite(vu.L)&&Number.isFinite(vu.R));
 canvas.classList.toggle('live',active);
 if(!active)return;
 const ink=['#fff5d3','#ffdc53','#42eeff','#78fa8e','#fa82ff','#ff6860','#6398ff'];
 const pair=i=>Math.max(bands[i],bands[i+1]);
 const strength=[pair(6),pair(4),pair(2),pair(0),pair(2),pair(4),pair(6)];
 ctx.save();
 ctx.scale(canvas.width/112,canvas.height/76);
 for(let j=0;j<7;j++){
  const volume=j<3?vu.L:j>3?vu.R:(vu.L+vu.R)/2;
  const level=volume*(.5+strength[j]);
  const h=2+Math.round(70*Math.max(0,Math.min(1,level||0)));
  ctx.fillStyle=ink[j];ctx.fillRect(1+16*j,75-h,14,h);
  ctx.fillStyle='#fff8e1';ctx.fillRect(1+16*j,74-h,14,2);
 }
 ctx.restore();
}
