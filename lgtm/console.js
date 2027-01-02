// DECKWAVE.FM · AGPL-3.0-or-later. Instrument drawings shared with the WAI single player.
window.lgtmRack=(()=>{
'use strict';
const $=id=>document.getElementById(id),clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const bands=[1,4,7,13,23,46,93,185,371];
let bank;
  // Recording-only versions of the DECKWAVE.FM history instruments.
  // Index once, using the same 25 Hz frames as the register. No live DSP or
  // extra requests. Every chart reads by absolute position, even on a seek.
  const historyRows=[];
  const palette=['#ffb170','#7ff2de','#c2acff','#8dccff','#ff8979'];
  function indexLevels({freq,vu},i) {
    const mean=(a,b)=>{
      let sum=0;
      for(let j=a;j<b;j++) sum+=freq[j];
      return sum/((b-a)*255);
    };
    const row=[mean(0,12),mean(12,90),mean(90,1024),vu.L,vu.R];
    row.push(row[0]-(historyRows[i-1]?.[0]??row[0]));
    for(let j=0;j<8;j++){
      let value=0;
      for(let k=bands[j];k<bands[j+1];k++) value=Math.max(value,freq[k]);
      row.push(value/255);
    }
    historyRows[i]=row;
  }

  let waterfall;
  function heatmap() {
    if(waterfall) return waterfall;
    const map=document.createElement('canvas');
    map.width=historyRows.length;
    map.height=72;
    const c=map.getContext('2d'), pixels=c.createImageData(map.width,map.height);
    const edges=Array.from({length:map.height+1},(_,j)=>Math.floor(1024*(j/map.height)**2.35));
    const scale=[[9,11,22],[20,32,70],[35,82,111],[80,210,201],[252,181,93],[255,242,214]];
    for(let x=0;x<map.width;x++) {
      const {freq}=bank.frame((x+.001)/25);
      for(let j=0;j<map.height;j++) {
        let high=freq[edges[j]];
        for(let k=edges[j]+1;k<edges[j+1];k++) high=Math.max(high,freq[k]);
        const v=high*(scale.length-1)/255, lo=Math.min(scale.length-2,Math.floor(v));
        const at=((map.height-1-j)*map.width+x)*4;
        for(let k=0;k<3;k++) pixels.data[at+k]=scale[lo][k]+(scale[lo+1][k]-scale[lo][k])*(v-lo);
        pixels.data[at+3]=255;
      }
    }
    c.putImageData(pixels,0,0);
    return waterfall=map;
  }

  function drawHistory(c,w,h,key,t) {
    const now=Math.min(historyRows.length-1,Math.floor(t*25)), span=200, first=Math.max(0,now-span+1);
    const grid='#334054', white='#f9eee0', end=historyRows.length-1;
    const line=(x,y,a,b,ink,weight=1)=>{
      c.beginPath(); c.moveTo(x,y); c.lineTo(a,b);
      c.strokeStyle=ink; c.lineWidth=weight; c.stroke();
    };
    const text=(label,x,y,ink,px=10,align='left')=>{
      c.font='bold '+px+'px Consolas, monospace';
      c.textAlign=align;c.textBaseline='middle';c.fillStyle=ink;c.fillText(label,x,y);
    };
    const trail=(track,left,base,gain,color,full=false)=>{
      const start=full?0:first, stop=full?end:now;
      const points=full?Math.ceil(w):stop-start;
      c.beginPath();
      for(let j=0;j<=points;j++) {
        const i=full?Math.round(end*j/points):start+j;
        const x=left+(w-left-3)*(full?j/points:1-(now-i)/(span-1));
        const y=base-gain*historyRows[i][track];
        if(j) c.lineTo(x,y); else c.moveTo(x,y);
      }
      c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
      if(!full) {
        c.fillStyle=white;c.beginPath();c.arc(w-3,base-gain*historyRows[now][track],2,0,Math.PI*2);c.fill();
      }
    };
    c.fillStyle='#090f19';c.fillRect(0,0,w,h);
    if(key==='waterfall'){
      const width=now-first+1, slice=width*w/span;
      c.drawImage(heatmap(),first,0,width,72,w-slice,0,slice,h-14);
      text('LOW',3,h-6,palette[0]);text('8 SEC',w-3,h-6,white,10,'right');
      return;
    }
    if(key==='position'){
      const x=w/2,y=h/2,r=Math.min(x,y)*.91;
      const ring=(radius,pct,color,width)=>{
        c.strokeStyle=color;c.lineWidth=width;c.beginPath();
        c.arc(x,y,radius,-Math.PI/2,-Math.PI/2+Math.PI*2*pct);c.stroke();
      };
      ring(r,1,grid,4);ring(r,t/bank.duration,palette[1],4);
      for(let j=0;j<60;j++) {
        const a=j*Math.PI/30;
        const inner=r*(j%5?.86:.78);
        line(x+inner*Math.sin(a),y-inner*Math.cos(a),x+r*.91*Math.sin(a),y-r*.91*Math.cos(a),j%5?grid:palette[0]);
      }
      text(clock(t),x,y-r*.16,white,Math.max(12,r*.41),'center');
      text('−'+clock(Math.ceil(bank.duration-t)),x,y+r*.27,palette[0],Math.max(9,r*.24),'center');
      return;
    }
    if(key==='bands'){
      const width=w/8;
      for(let i=0;i<8;i++){
        const value=historyRows[now][6+i], x=i*width+2;
        for(let k=0;k<16;k++){
          c.fillStyle=value*16>k?(k<11?palette[1]:k<14?palette[0]:palette[4]):grid;
          c.fillRect(x,h-14-(k+1)*(h-16)/16,width-4,Math.max(1,(h-16)/16-1));
        }
        text(String(i+1),x+width/2-2,h-6,white,10,'center');
      }
      return;
    }
    for(let i=1;i<=7;i++) line(w*i/8,2,w*i/8,h-3,'#1b2b3a');
    if(key==='drops'){
      line(0,h*.47,w,h*.47,grid);
      text('BASS',2,h*.27,white);text('Δ',12,h*.73,white,14);
      trail(0,31,h*.45,h*.42,palette[0]);
      line(31,h*.73,w,h*.73,grid);
      for(let i=first;i<=now;i++){
        const x=w-3-(now-i)*(w-34)/(span-1), v=historyRows[i][5];
        line(x,h*.73,x,h*.73-h*.24*Math.sign(v)*Math.sqrt(Math.abs(v)),v>0?palette[1]:palette[4],1.6);
      }
      return;
    }
    const full=key==='timeline';
    const tracks=full?[0,1,2]:key==='stereo'?[3,4]:[0,1,2,3,4];
    const size=(h-4)/tracks.length;
    tracks.forEach((k,i)=>{
      const y=2+i*size;
      text(['BASS','MID','HIGH','L','R'][k],3,y+size*.5,palette[k],size<16?9:11);
      line(32,y+size,w,y+size,grid);
      trail(k,32,y+size-1,size-2,palette[k],full);
    });
    if(full){
      const x=32+(w-35)*now/end;
      c.fillStyle='#0608137a';c.fillRect(x,0,w-x,h);line(x,0,x,h,white,2);
    }
  }
  function draw(canvas,key,data,t) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (w<2 || h<2) return;
    const scale=Math.min(Math.max(devicePixelRatio||1,96/w),3);
    if (canvas.width!==Math.round(w*scale)) canvas.width=Math.round(w*scale);
    if (canvas.height!==Math.round(h*scale)) canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d');
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    c.clearRect(0,0,w,h);
    if (['waterfall','polygraph','drops','stereo','timeline','position','bands'].includes(key)) {
      if(data!=null && t!=null) {
        c.save();
        drawHistory(c,w,h,key,t);
        c.restore();
      }
      return;
    }
    if (key==='peaks') {
      const count=Math.floor(w/3), step=bank.peaks.length/count;
      for(let j=0;j<count;j++) {
        let peak=0;
        for(let k=Math.floor(j*step); k<Math.floor((j+1)*step); k++) peak=Math.max(peak,bank.peaks[k]);
        const height=Math.max(2,(h-3)*peak/255);
        c.fillStyle=j/count<t/bank.duration?'#ffbe80':'#47828a';
        c.fillRect(j*3,(h-height)/2,2,height);
      }
      if(data){c.fillStyle='#fff4db'; c.fillRect(t/bank.duration*(w-2),0,2,h);}
      return;
    }
    if (key==='levels') {
      const dx=(w-17)/22;
      ['L','R'].forEach((side,i)=>{
        const y=h*(.25+i*.5);
        c.font='bold 11px Consolas,monospace';c.fillStyle='#c3dbdf';c.fillText(side,0,y+4);
        const peak=data?.vu['pk'+side]||0;
        for(let j=0;j<22;j++){
          c.fillStyle=peak>0&&Math.round(peak*21)===j?'#fff4db':j>=22*(data?.vu[side]||0)?'#233039':j>18?'#fa7357':i?'#ffbb7c':'#79e3df';
          const rows=Math.max(2,Math.floor(h*.25/5));
          for(let r=0;r<rows;r++) c.fillRect(16+j*dx,y-rows*2.5+r*5,dx-1.5,4);
        }
      });
      return;
    }
    const theme={...DWMETERS.defaults,bg:'#0c1116',line:'#35454e',ac:'#78eee2',ac2:'#ffb170',dim:'#beccd3',bad:'#ff7751'};
    const factor=key==='spectrum'?1.65:1;
    const height=key==='vu'?Math.min(h,w*.64):h;
    c.save();
    c.translate(0,(h-height)/2);c.scale(1/factor,1);
    DWMETERS.draw(key,c,w*factor,height,data,theme);
    c.restore();
  }

const choices=[
 {spectrum:'Spectrum',waterfall:'Spectrogram',bands:'Eight bands'},
 {vu:'Stereo VU',polygraph:'Polygraph',position:'Time left'},
 {levels:'Channels',drops:'Bass change',timeline:'Band timeline'},
 {chroma:'Pitch classes',stereo:'Stereo history',peaks:'Track peaks'}
];
// Match the Deckwave pitch-class panel. Sum each class across octaves.
// LGTM are ink on four naturals, not a note sequence.
const piano=Array.from($('keys').children);
const bins=Array.from({length:230},(_,k)=>{
 const f=(k+3)*44100/2048;
 return (Math.round(69+12*Math.log2(f/440))%12+12)%12;
});
// DECKWAVE.FM · AGPL-3.0-or-later. Register from wai/single.js.
// Index the colour in time order once so a seek lands on the same hue.
let register;
function indexRegister(recording) {
  const colors=new Uint16Array(recording.peaks.length);
  let target=.5, from=.5, to=.5, at=0;
  for(let i=0;i<colors.length;i++) {
    const data=recording.frame((i+.001)/25);
    if(!data) continue;
    indexLevels(data,i);
    const {freq}=data;
    let num=0,den=0;
    for(let j=1;j<freq.length;j++){const m=freq[j]/255;num+=j*m;den+=m;}
    const hz=den?(num/den)*22050/freq.length:0;
    const value=Math.min(1,(Math.log2(Math.max(180,hz))-Math.log2(180))/(Math.log2(9000)-Math.log2(180)));
    const now=i*40;
    target=target*.985+value*(1-.985);
    if(Math.abs(target-to)>.055 && now-at>2500){from=to;to=target;at=now;}
    const p=Math.min(1,(now-at)/1800);
    const s=from+(to-from)*(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2);
    colors[i]=Math.round(s<.33?285+s/.33*40:s<.66?(325+(s-.33)/.33*70)%360:35+(s-.66)/.34*155);
  }
  return colors;
}
const signHeader=document.querySelector('header');
const dwSign=signHeader.querySelector('.dw'),tvSign=signHeader.querySelector('.brand');
const signLevel=x=>Math.max(0,Math.min(1,x)).toFixed(3);
function stationSigns(i,freq,vu){
 signHeader.classList.toggle('on-signal',i>=0);
 if(i<0){
  dwSign.style.removeProperty('--tone');
  dwSign.style.removeProperty('--bass');
  tvSign.style.removeProperty('--beam');
  return;
 }
 // WAI's first stem uses bins [1,5), floor 120, ceiling 221.
 const mean=(freq[1]+freq[2]+freq[3]+freq[4])/4;
 dwSign.style.setProperty('--tone','hsl('+register[i]+' 79% 72%)');
 dwSign.style.setProperty('--bass',signLevel((mean-120)/101));
 tvSign.style.setProperty('--beam',signLevel((vu.L+vu.R-1.10)*2.05));
}
const tv=$('tvBars');
let shown=-1;
function signs(t,active){
 const i=bank&&active?Math.min(historyRows.length-1,Math.floor(t*25)):-1;
 if(i===shown)return;
 shown=i;

 if(i<0){
  stationSigns(-1);
  drawStationTV(tv,null);
  piano.forEach(k=>k.style.removeProperty('--strength'));
  return;
 }
 const {freq,vu}=bank.frame((i+.001)/25);
 stationSigns(i,freq,vu);
 const weights=new Float32Array(12);
 for(let k=0;k<bins.length;k++)weights[bins[k]]+=freq[k+3]/255;
 const peak=Math.max(2,...weights);
 piano.forEach((k,j)=>k.style.setProperty('--strength',(weights[j]/peak)**4));
 drawStationTV(tv,vu,historyRows[i].slice(6));
}
let last=-1,at=0,live=false;
const displays=choices.map((list,i)=>{
 const label=document.createElement('label'),sel=document.createElement('select'),canvas=document.createElement('canvas');
 sel.setAttribute('aria-label','Instrument '+(i+1));canvas.setAttribute('aria-hidden','true');
 Object.entries(list).forEach(([v,name])=>sel.add(new Option(name,v)));
 sel.onchange=()=>{last=-1;paint(at)};
 label.append(sel,canvas);$('panels').append(label);return {sel,canvas};
});
function paint(t,active=live){
 live=active;
 at=t;
 signs(t,active);
 if(!bank||$('panels').hidden)return;
 const s=Math.min(t,bank.duration-.001),i=Math.floor(s*25);
 if(last===i)return;
 last=i;
 const sample=bank.frame(s);
 displays.forEach(x=>draw(x.canvas,x.sel.value,sample,s));
}
const presets={reset:[0,0,0,0],lab:[1,1,1,1],flight:[2,2,2,0]};
for(const [id,selected] of Object.entries(presets))$(id).onclick=()=>{
 displays.forEach((x,i)=>x.sel.selectedIndex=selected[i]);last=-1;paint(at)
};
$('fold').onclick=()=>{
 const hide=!$('panels').hidden;
 $('panels').hidden=$('presets').hidden=hide;
 $('fold').textContent=hide?'Show panels':'Hide panels';$('fold').setAttribute('aria-expanded',String(!hide));
 last=-1;paint(at);
};
const resize=new ResizeObserver(()=>{last=-1;paint(at)});
displays.forEach(({canvas})=>resize.observe(canvas));
if(!location.search.includes('party=off'))fetch('meters.json',{credentials:'omit'}).then(r=>r.json()).then(d=>{
 bank=DWMETERS.decode(d,'3TNpOD6bov8');
 if(!bank||Math.abs(bank.duration-305.006)>.2){bank=null;throw Error('Unmatched display')}
 register=indexRegister(bank);
 $('loadStatus').textContent='25 Hz · original video';paint(at);
}).catch(()=>{$('loadStatus').textContent='Panels unavailable. Video still plays.'});
return paint;
})();
