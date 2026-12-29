// Keep the same leaf when changing language, including from a facing spread.
const switcher=document.getElementById('language');
const edition=switcher.getAttribute('href');
const pages=Array.from(document.querySelectorAll('.page'));
function updateLeaf(){
 const limit=innerHeight*.44;
 const visible=pages.filter(p=>{const b=p.getBoundingClientRect();return b.top<=limit&&b.bottom>limit});
 const leaf=visible.find(p=>'#'+p.id===location.hash)||visible[0]||pages.find(p=>p.getBoundingClientRect().bottom>0)||pages[0];
 switcher.href=edition+'#'+leaf.id;
}
addEventListener('scroll',updateLeaf,{passive:true});
addEventListener('resize',updateLeaf);
addEventListener('hashchange',updateLeaf);
updateLeaf();
