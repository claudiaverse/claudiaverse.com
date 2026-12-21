// Claudiaverse TV — one creator-owned YouTube player, only after an explicit choice.
(() => {
 const valid = id => /^[A-Za-z0-9_-]{11}$/.test(id);
 const source = id => 'https://www.youtube.com/watch?v=' + id;
 // Generated from the Locker catalogue. No network check is needed before the first click.
 const directOnly = new Set(["J7opxeN2P7A","nZD75EyB_Eo","7xOe9ALd8UM","tMUW2UDl-40"]);
 const youtubeOnly = id => directOnly.has(id);
 function tune(mount, id, title, start=0, clock=false, autoplay=true) {
   if (!valid(id)) throw new Error('Invalid film ID');
   if (youtubeOnly(id)) throw new Error('Watch this film on YouTube.');
   const video=document.createElement('iframe');
   video.title='YouTube · '+title;
   video.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   video.referrerPolicy='strict-origin-when-cross-origin';
   video.allowFullscreen=true;
   const params=new URLSearchParams({playsinline:'1',rel:'0',autoplay:autoplay?'1':'0'});
   if (start>0) params.set('start',Math.floor(start));
   if (clock) {params.set('enablejsapi','1');params.set('origin',location.origin);}
   video.src='https://www.youtube-nocookie.com/embed/'+id+'?'+params;
   mount.replaceChildren(video);
   return video;
 }
 window.ClaudiaTV=Object.freeze({tune,source,valid,youtubeOnly});
})();
