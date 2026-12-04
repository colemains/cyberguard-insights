(() => {
  'use strict';
  const root = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => fine.matches && !reduced.matches && !root.classList.contains('motion-paused') && !document.body.classList.contains('motion-paused');
  const visual = document.querySelector('.hero-visual');
  if (visual) {
    let frame = 0, x = 0, y = 0;
    const paint = () => {
      frame = 0;
      visual.style.setProperty('--pointer-x', enabled() ? x.toFixed(3) : '0');
      visual.style.setProperty('--pointer-y', enabled() ? y.toFixed(3) : '0');
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    visual.addEventListener('pointermove', e => {
      if (!enabled()) return;
      const b = visual.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, 2*(e.clientX-b.left)/b.width-1));
      y = Math.max(-1, Math.min(1, 2*(e.clientY-b.top)/b.height-1));
      schedule();
    }, {passive:true});
    visual.addEventListener('pointerleave', () => { x=0; y=0; schedule(); });
  }
  document.querySelectorAll('.project').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (!enabled()) return;
      const b = card.getBoundingClientRect();
      card.style.setProperty('--card-x', (100*(e.clientX-b.left)/b.width).toFixed(1)+'%');
      card.style.setProperty('--card-y', (100*(e.clientY-b.top)/b.height).toFixed(1)+'%');
    }, {passive:true});
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--card-x'); card.style.removeProperty('--card-y');
    });
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle('in-view', entry.isIntersecting);
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
      });
    }, {threshold:0.07, rootMargin:'0px 0px 12px 0px'});
    const targets = document.querySelectorAll('.section-heading, .project, .evidence-console, .lab-panel, .signal-instrument, .journal-entry, .principles > *, .terminal, .journey-next, .signal-heading');
    targets.forEach((el,i) => {
      if (!reduced.matches) {
        el.classList.add('reveal-ready');
        el.style.setProperty('--reveal-delay', Math.min(i%3,2)*55+'ms');
      }
      observer.observe(el);
    });
  } else {
    document.querySelectorAll('.project').forEach(card=>card.classList.add('in-view'));
  }
  const bar = document.querySelector('.journey-progress span');
  if (bar) {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight-window.innerHeight;
      bar.style.transform='scaleX('+Math.max(0,Math.min(1,max>0?window.scrollY/max:0)).toFixed(5)+')';
    };
    const schedule = () => { if (!frame) frame=requestAnimationFrame(draw); };
    addEventListener('scroll',schedule,{passive:true});
    addEventListener('resize',schedule,{passive:true});
    document.addEventListener('toggle',schedule,true);
    draw();
  }
})();
