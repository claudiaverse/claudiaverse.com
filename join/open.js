(() => {
 'use strict';
 const el=id=>document.getElementById(id);
 const form=el('page'),msg=t=>{el('status').textContent=t};
 function reset(){el('result').hidden=true;el('output').value='';msg('')}
 form.addEventListener('input',e=>{reset();if(e.target!==el('agree'))el('agree').checked=false});
 form.addEventListener('submit',e=>{
   e.preventDefault();reset();
   const fields=['who','credit','want','tell','line','source'];
   const a=fields.map(id=>el(id).value.trim().replace(/\s+/g,' '));
   const [who,by,want,tell,line,source]=a;
   if(a.slice(0,5).some(x=>!x)||a.some(x=>/[<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]|\S+@\S+\.\S+/u.test(x)))return msg('Use plain public text without control characters, angle brackets or email addresses.');
   if(source){
     try{const u=new URL(source);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error()}
     catch{return msg('Use a clean public HTTPS credit link without logins, query strings or fragments, or leave it blank.')}
   }
   if(!el('agree').checked)return msg('Choose the licence only if you control this writing and want it open to everyone.');
   el('output').value=[who,'Written by '+by,source,'','What she wants',want,'','With the sound off',tell,'','Her line',line,'','I license my original character writing on this sheet under Creative Commons Attribution 4.0 International.','https://creativecommons.org/licenses/by/4.0/','Credit '+by+'. Keep the licence link and indicate changes.','Only my original text is included. No rights in underlying third-party material, names, images, audio, voices or performances are offered here.'].join('\n');
   el('result').hidden=false;msg('Private preview on this device. Nothing sent or published.');el('output').focus();
 });
 el('save').onclick=()=>{
  if(!el('output').value)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([el('output').value],{type:'text/plain;charset=utf-8'}));a.download='Open-persona.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 };
 el('copy').onclick=async()=>{
  if(!el('output').value)return;
  try{await navigator.clipboard.writeText(el('output').value);msg('Copied. You choose where to publish.')}
  catch{el('output').select();msg('Text selected. Choose Copy on this device.')}
 };
})();
