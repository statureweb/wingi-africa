'use strict';
(() => {
  const track = document.querySelector('.speaker-track');
  const controls = document.querySelector('.speaker-controls');
  if(track && controls) {
    const prev = controls.querySelector('.speaker-prev'), next = controls.querySelector('.speaker-next');
    function update(){
      const max = track.scrollWidth - track.clientWidth;
      controls.hidden = max <= 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
    }
    function move(direction){
      const card = track.querySelector('.speaker-card');
      if (!card) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({left:direction*(card.getBoundingClientRect().width+gap),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
    track.addEventListener('scroll',update,{passive:true});
    track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}});
    window.addEventListener('resize',update);
    if('ResizeObserver' in window)new ResizeObserver(update).observe(track);
    if ('MutationObserver' in window) new MutationObserver(update).observe(track, {childList:true});
    update();
  }
  const reasons = document.querySelectorAll('.scroll-reasons li');
  if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const io = new IntersectionObserver(entries=>{
      const entering=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.target.offsetTop-b.target.offsetTop);
      entering.forEach((entry,i)=>{
        entry.target.style.animationDelay = Math.min(i,3)*100+'ms';
        entry.target.classList.add('reason-enter');io.unobserve(entry.target);
      });
    }, {threshold:.2});
    reasons.forEach(el=>io.observe(el));
  }
})();
