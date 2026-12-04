'use strict';
// All interactions are local. No network services, tracking, or arbitrary shell commands.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Mobile navigation and current-section highlighting.
const menu = $('.menu-button');
const nav = $('#nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
$$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
if ('IntersectionObserver' in window) {
  const navLinks = $$('a', nav);
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => { const active = link.hash === '#' + entry.target.id; if (active) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
    });
  }, {rootMargin:'-15% 0px -65% 0px'});
  navLinks.forEach(link => {const target = $(link.hash); if (target) observer.observe(target);});
}

// Project index filters.
const filters = $$('.filter');
const projects = $$('.project');
filters.forEach(button => button.addEventListener('click', () => {
  const category = button.dataset.filter;
  filters.forEach(filter => {
    filter.classList.toggle('active', filter === button);
    filter.setAttribute('aria-pressed', String(filter === button));
  });
  let visible = 0;
  projects.forEach(project => { project.hidden = category !== 'all' && !project.dataset.category.split(' ').includes(category); if (!project.hidden) visible++; });
  $('#project-count').textContent = `${String(visible).padStart(2, '0')} ${visible === 1 ? 'record' : 'records'}`;
}));

// Simulated research demonstration; does not claim to perform cryptography.
const scenarios = {
  origin: {badge:'IDENTITY CREATED', title:'Start with an identity.', text:'A participating system assigns an identifier. Identity alone does not prove where every future copy goes.', nodes:['origin'], edges:[]},
  verified: {badge:'CLAIM VERIFIED', title:'Verify the custody claim.', text:'In a participating system, a signed transfer claim can be checked against a trusted key. A valid signature is evidence of a claim, not proof of every surrounding event.', nodes:['origin','verified'], edges:['signed']},
  unknown: {badge:'UNVERIFIED DESTINATION', title:'Unknown means unknown.', text:'If a system does not participate or produce evidence, the destination must remain unverified. The protocol must not invent a link or imply complete tracking.', nodes:['origin','verified','unknown'], edges:['signed','unknown']}
};
$$('.scenario').forEach(button => button.addEventListener('click', () => {
  const scenario = scenarios[button.dataset.scenario];
  if (!scenario) return;
  $$('.scenario').forEach(item => { item.classList.toggle('active',item === button); item.setAttribute('aria-pressed',String(item === button)); });
  $$('.graph-node').forEach(node => node.classList.toggle('active-node',scenario.nodes.includes(node.dataset.node)));
  $$('.graph-edge').forEach(edge => edge.classList.toggle('active-edge',scenario.edges.includes(edge.dataset.edge)));
  $('#scenario-badge').textContent = scenario.badge;
  $('#scenario-badge').className = 'badge ' + (button.dataset.scenario === 'unknown' ? 'concept' : 'prototype');
  $('#scenario-title').textContent = scenario.title;
  $('#scenario-text').textContent = scenario.text;
}));

// Browser-local terminal. User input is always appended as plain text.
const terminalOutput = $('#terminal-output');
const terminalInput = $('#terminal-input');
const commands = Object.freeze({
  help: 'Available commands:\n  whoami     — operator profile\n  projects   — research project index\n  research   — research methodology\n  skills     — focus areas\n  contact    — public contact route\n  clear      — clear terminal output\n  ls         — list portfolio sections',
  whoami: 'Cole Mains\nAI Support Specialist | Cybersecurity student | Independent systems researcher',
  projects: '001  Digital DNA / DataTrace — research prototype\n002  Dream 1 — neural sensing research direction\n003  Agent orchestration — architecture exploration\n004  Rework Lab — experimental AI efficiency lab\n\nExplore project details in the Work section.',
  research: 'Measure first. Make claims testable. Keep the human in control.\nThe DataTrace demonstration illustrates evidence states; it is not live telemetry.',
  skills: 'Focus areas: applied AI systems, cloud security operations, data provenance, agent architecture, machine learning research.',
  contact: 'Public profile: https://github.com/colemains\nUse Connect in the navigation to find the public profile.',
  ls: 'work/    research/    blog/    about/    terminal/    contact/'
});
const history = []; let historyIndex = 0;
function appendLine(text, style = '') {const line = document.createElement('p'); line.textContent = text; if (style) line.className = style; terminalOutput.append(line);}
function clearTerminal(){terminalOutput.replaceChildren(); appendLine('Terminal cleared. Type help for available commands.','dim');}
function execute(value){
  const raw = value.trim(); if (!raw) return;
  const command = raw.toLowerCase(); history.push(raw); if (history.length > 60) history.shift(); historyIndex = history.length;
  terminalInput.value = '';
  if (command === 'clear') {clearTerminal();return;}
  appendLine('visitor@cyberguard:~$ ' + raw,'terminal-accent');
  appendLine(Object.hasOwn(commands,command) ? commands[command] : `Unknown command: ${raw}. Type help.`);
  while (terminalOutput.children.length > 80) terminalOutput.firstElementChild.remove();
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}
$('#terminal-form').addEventListener('submit', event => {event.preventDefault();execute(terminalInput.value);});
$('#terminal-clear').addEventListener('click', clearTerminal);
$$('[data-command]').forEach(button => button.addEventListener('click', () => execute(button.dataset.command)));
terminalInput.addEventListener('keydown', event => {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); historyIndex = Math.min(history.length, Math.max(0, historyIndex + (event.key === 'ArrowUp' ? -1 : 1))); terminalInput.value = history[historyIndex] || ''; }
});

// Binary rain and a generated 3D information sphere. Decorative, never telemetry.
const motionMedia = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = $('#motion');
let paused = motionMedia.matches;
let onScreen = true, frame = null, time = 0, last = 0;
const matrix = $('#matrix'), orb = $('#orb');
const mx = matrix.getContext('2d'), ox = orb.getContext('2d');
let mw = 0, mh = 0, ow = 0, oh = 0;
let columns = [];
const count = 245, points = [], edges = [];
const golden = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < count; i++) {
  const y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1-y*y), theta = i * golden;
  points.push({x:Math.cos(theta)*r,y,z:Math.sin(theta)*r,bit:i%2?'1':'0'});
}
for (let a=0;a<count;a++) {
  const near=[];
  for(let b=a+1;b<count;b++) {const p=points[a],q=points[b];const d=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2;if(d<.105)near.push([b,d]);}
  near.sort((p,q)=>p[1]-q[1]).slice(0,4).forEach(n=>edges.push([a,n[0]]));
}
function fit(canvas,ctx){const box=canvas.getBoundingClientRect();const scale=Math.min(2,devicePixelRatio||1);canvas.width=Math.max(1,Math.round(box.width*scale));canvas.height=Math.max(1,Math.round(box.height*scale));ctx.setTransform(scale,0,0,scale,0,0);return [box.width,box.height];}
function resize(){
  if(!mx||!ox)return;
  [mw,mh]=fit(matrix,mx);[ow,oh]=fit(orb,ox);
  columns=Array.from({length:Math.ceil(mw/16)},(_,i)=>({x:i*16+7,y:Math.random()*(mh+240)-120,speed:13+Math.random()*40,length:8+Math.floor(Math.random()*18),offset:Math.floor(Math.random()*31)}));
  draw(0);
}
function paintMatrix(dt){
  mx.clearRect(0,0,mw,mh);mx.font='12px monospace';mx.textAlign='center';
  for(const c of columns){
    c.y+=c.speed*dt;if(c.y-c.length*15>mh)c.y=-20-Math.random()*200;
    for(let j=0;j<c.length;j++){const y=c.y-j*15;if(y<0||y>mh)continue;const alpha=(1-j/c.length)*.33;mx.fillStyle=j===0?'rgba(255,207,164,.81)':`rgba(255,122,45,${alpha})`;mx.fillText((Math.floor(time*2+c.offset+j*1.6)%2)?'1':'0',c.x,y);}
  }
}
function paintOrb(){
  ox.clearRect(0,0,ow,oh);const cx=ow/2,cy=oh/2,R=Math.min(ow,oh)*.335;
  if(R<=1)return;
  ox.lineWidth=1;
  [1.12,1.23].forEach((scale,i)=>{ox.beginPath();ox.arc(cx,cy,R*scale,0,Math.PI*2);ox.strokeStyle=i?'rgba(255,139,61,.21)':'rgba(255,139,61,.37)';ox.setLineDash(i?[1,8]:[23,6,1,6]);ox.stroke();});ox.setLineDash([]);
  const angle=.6+time*.14, tilt=-.21;
  const projected=points.map(p=>{const x=p.x*Math.cos(angle)-p.z*Math.sin(angle),z=p.x*Math.sin(angle)+p.z*Math.cos(angle),y=p.y*Math.cos(tilt)-z*Math.sin(tilt),depth=p.y*Math.sin(tilt)+z*Math.cos(tilt);const scale=1/(1-depth*.17);return {x:cx+x*R*scale,y:cy+y*R*scale,z:depth,bit:p.bit};});
  for(const [a,b] of edges){const p=projected[a],q=projected[b],d=(p.z+q.z)/2;ox.strokeStyle=`rgba(255,142,64,${d>0?.09+d*.22:.045})`;ox.beginPath();ox.moveTo(p.x,p.y);ox.lineTo(q.x,q.y);ox.stroke();}
  projected.sort((a,b)=>a.z-b.z).forEach((p,i)=>{const a=(p.z+1)/2;ox.fillStyle=`rgba(${a>.65?'255,206,163':'255,126,49'},${.17+a*.78})`;if(i%4===0&&p.z>-.2){ox.font=`${Math.round(8+a*3)}px monospace`;ox.fillText(p.bit,p.x,p.y);}else{ox.beginPath();ox.arc(p.x,p.y,.55+a*1.05,0,Math.PI*2);ox.fill();}});
  orb.parentElement.classList.add('rendered');
}
function draw(dt){if(!mx||!ox)return; paintMatrix(dt);paintOrb();}
function tick(now){frame=null;if(paused||!onScreen||document.hidden)return;if(now-last>=33){const dt=last?Math.min(.08,(now-last)/1000):0;last=now;time+=dt;draw(dt);}frame=requestAnimationFrame(tick);}
function reconcile(){
  const active=!paused&&onScreen&&!document.hidden&&mx&&ox;
  if(active&&frame===null){last=0;frame=requestAnimationFrame(tick);}else if(!active&&frame!==null){cancelAnimationFrame(frame);frame=null;}
}
function setPaused(value){paused=value;document.documentElement.classList.toggle('motion-paused',paused);toggle.setAttribute('aria-pressed',String(paused));$('#motion-label').textContent=paused?'Motion off':'Motion on';toggle.title=paused?'Resume animations':'Pause animations';reconcile();}
if(mx&&ox){resize();if('ResizeObserver' in window)new ResizeObserver(resize).observe($('.hero-visual'));else window.addEventListener('resize',resize);if('IntersectionObserver' in window)new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;reconcile();}).observe($('.hero-visual'));document.addEventListener('visibilitychange',reconcile);toggle.addEventListener('click',()=>setPaused(!paused));motionMedia.addEventListener('change',event=>setPaused(event.matches));setPaused(paused);}else{toggle.hidden=true;}
