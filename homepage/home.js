{ // full screen on the live page, normal block while editing in Squarespace
const w=document.getElementById('wsm'),home=document.createComment('wsm');w.before(home);
const place=()=>{const ed=document.body.classList.contains('sqs-edit-mode-active');
 if(ed&&w.parentNode===document.body){home.after(w);document.body.classList.remove('wsm-on')}
 else if(!ed&&w.parentNode!==document.body){document.body.append(w);document.body.classList.add('wsm-on')}};
place();new MutationObserver(place).observe(document.body,{attributes:true,attributeFilter:['class']});
}
{ // everything that works without 3D
const $=i=>document.getElementById('w-'+i);
$('mini').setAttribute('d',LOGO.ring+LOGO.wsm);$('big').setAttribute('d',LOGO.ring+LOGO.wsm);
$('bar').innerHTML='<i></i>'.repeat(8);
window.step=n=>[...$('bar').children].forEach((e,i)=>{if(i<n)e.className='on'});step(2);
$('logos').innerHTML=[['mayo','Mayo Clinic'],['espn','ESPN'],['rhymesayers','Rhymesayers Entertainment'],['umn','University of Minnesota'],['yum','Yum Kitchen and Bakery'],['cm','Collective Measures'],['niceride','Nice Ride'],['cgm','Clean Green Media']].map(([f,n])=>`<li role="img" aria-label="${n}" style="--m:url(https://cdn.jsdelivr.net/gh/cooperdylan/portfolio@main/homepage/c-${f}.png)"></li>`).join('');
$('play').onclick=()=>{const f=document.createElement('iframe');f.src='https://www.youtube.com/embed/9edi2QLQHwc?autoplay=1&rel=0&playsinline=1';f.title='The new reel';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.style.cssText='border:0;width:100%;height:100%;display:block';$('play').parentNode.replaceChildren(f)};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&!still)e.target.play().catch(()=>{});else e.target.pause()}));
document.querySelectorAll('#wsm .amb').forEach(v=>{v.muted=true;seen.observe(v)});
const tick=()=>$('clk').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'});tick();setInterval(tick,15000);
}
