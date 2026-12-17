/* DECKWAVE.FM · single-player handoffs. AGPL-3.0-or-later. */
(() => {
 'use strict';
 // Only one visible YouTube player at a time. Use its public volume API.
 // Never start a second stream, extract audio or unmute on a song change.
 window.deckwaveHandoff = status => {
   let ramp=0,deadline=0,owner=null,level=null,muted=false,phase='',next,hold=0;
   function cue(state){
     clearTimeout(hold);
     document.documentElement.dataset.cue=state;
     document.dispatchEvent(new Event('deckwavecue'));
   }
   const label = busy => {
     status.hidden=!busy;
     status.textContent=busy?'Please hold — Deckwave is cueing your next track.':'';
     document.documentElement.classList.toggle('dw-cueing',busy);
   };
   function finish(){
     const settled=phase==='in';
     clearInterval(ramp);clearTimeout(deadline);
     if(owner&&level!=null&&phase!=='waiting'){
       try{owner.setVolume(level)}catch{}
     }
     label(false);
     owner=next=level=null;phase='';
     if(settled)hold=setTimeout(()=>cue(''),1200);
     else cue('');
   }
   function fade(player,from,to,ms,done){
     const start=performance.now();
     const tick=()=>{
       const t=Math.min(1,(performance.now()-start)/ms);
       try{player.setVolume(Math.round(from+(to-from)*(.5-.5*Math.cos(t*Math.PI))))}
       catch{clearInterval(ramp);done();return}
       if(t>=1){clearInterval(ramp);done()}
     };
     ramp=setInterval(tick,32);
   }
   function change(player,open){
     // A quick second pick replaces the destination of the current fade.
     if(phase==='out'){next=open;return}
     if(phase==='waiting'){next=open;return swap()}
     if(phase==='ready'||phase==='in'){
       clearInterval(ramp);owner=player;next=open;return swap();
     }
     finish();
     if(!player?.getVolume)return open();
     let fadeOut;
     try{
       muted=player.isMuted();level=player.getVolume();
       if(!Number.isFinite(level))throw Error('No volume');
       next=open;
       fadeOut=!muted&&level>0&&player.getPlayerState()===1;
     }catch{finish();return open()}
     cue('out');
     if(!fadeOut)return swap();
     owner=player;phase='out';label(true);
     fade(player,level,1,440,swap);
   }
   function swap(){
     const open=next;
     // Restore the outgoing volume after pausing so the user's setting
     // survives even if the next embed fails or blocks autoplay.
     if(owner)try{owner.pauseVideo();owner.setVolume(level)}catch{}
     owner=null;next=null;phase='waiting';label(true);
     clearTimeout(deadline);
     deadline=setTimeout(finish,8000);
     open();
     cue('in');
   }
   function ready(player){
     if(phase!=='waiting')return;
     owner=player;phase='ready';
     try{
       if(muted)player.mute();
       player.setVolume(muted?level:Math.min(1,level));
       if(player.getPlayerState()===1)playing(player);
     }catch{finish()}
   }
   function playing(player){
     if(phase!=='ready'||owner!==player)return;
     phase='in';
     if(muted||!level||player.isMuted()){finish();return}
     fade(player,1,level,540,finish);
   }
   return {change,ready,playing,finish};
 };
})();
