'use strict';
(function () {
  const dialog = document.getElementById('portfolio-search');
  const trigger = document.getElementById('search-trigger');
  if (!dialog || !trigger || typeof dialog.showModal !== 'function') {if(trigger)trigger.hidden=true;return;}
  const input = document.getElementById('search-query');
  const resultList = document.getElementById('search-results');
  const sections = [
    ['work','Selected work','All four independent engineering projects','Section'],
    ['research','Research interface','DataTrace evidence mapping and engineering principles','Section'],
    ['evidence-lab','Cryptographic proof lab','Generate, verify, alter or omit signed custody records','Experiment'],
    ['neural-lab','Neural signal explorer','Synthetic waveforms, noise, frequency isolation and FFT','Experiment'],
    ['blog','CyberGuard journal','Technical field notes and research questions','Section'],
    ['about','About Cole Mains','Professional background and research interests','Profile'],
    ['resume','Career snapshot','Education and downloadable career profile','Profile'],
    ['terminal','Interactive terminal','Explore commands, projects and focus areas','Tool'],
    ['contact','Connect','Public professional contact and GitHub profile','Section']
  ].map(([id,title,desc,type])=>({id,title,desc,type,index:title+' '+desc+' '+type}));
  const projects=[...document.querySelectorAll('.project[id]')].map(el=>({id:el.id,title:el.querySelector('h3').textContent.trim(),desc:el.querySelector('.project-body > p').textContent.trim(),type:'Project',index:el.textContent}));
  const notes=[...document.querySelectorAll('.journal-entry[id]')].map(el=>({id:el.id,title:el.querySelector('h3').textContent.trim(),desc:el.querySelector('.journal-category').textContent.trim(),type:'Journal',index:el.textContent}));
  const entries=[...sections,...projects,...notes];
  let active=0, displayed=[];
  function highlight(index, scroll=false){
    active=Math.max(0,Math.min(displayed.length-1,index));
    [...resultList.querySelectorAll('.search-result')].forEach((item,i)=>{
      item.classList.toggle('selected',i===active);item.setAttribute('aria-selected',String(i===active));
      if(i===active) {input.setAttribute('aria-activedescendant',item.id);if(scroll)item.scrollIntoView({block:'nearest'});}
    });
  }
  function render(){
    const q=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    displayed=entries.filter(entry=>q.every(word=>entry.index.toLowerCase().includes(word))).sort((a,b)=>{
      if(!q.length)return 0;
      const titleScore = e => q.reduce((n,w)=>n+(e.title.toLowerCase().includes(w)?1:0),0);
      return titleScore(b)-titleScore(a);
    });
    resultList.replaceChildren();
    if(!displayed.length){const empty=document.createElement('p');empty.className='search-empty';empty.textContent='No matching results. Try “DataTrace”, “AI”, or “research”.';resultList.append(empty);input.removeAttribute('aria-activedescendant');return;}
    displayed.forEach((entry,i)=>{
      const item=document.createElement('button');item.id='search-result-'+i;item.type='button';item.className='search-result';item.setAttribute('role','option');
      for(const [tag,cls,txt] of [['strong','',entry.title],['span','search-type',entry.type],['small','',entry.desc]]){const child=document.createElement(tag);child.className=cls;child.textContent=txt;item.append(child);}
      item.addEventListener('mouseenter',()=>highlight(i));item.addEventListener('click',()=>go(entry));resultList.append(item);
    });
    highlight(0);
  }
  function go(entry){
    if(!entry)return;
    const target=document.getElementById(entry.id);
    if(!target)return;
    if(entry.type==='Project'){
      if(target.hidden)document.querySelector('[data-filter="all"]')?.click();
      const details=target.querySelector('details');if(details)details.open=true;
    } else if(entry.type==='Journal') {const details=target.querySelector('details');if(details)details.open=true;}
    dialog.close();location.hash=entry.id;target.scrollIntoView({block:'start'});target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
  }
  function open(){if(dialog.open)return;input.value='';dialog.showModal();render();input.focus();}
  trigger.addEventListener('click',open);
  document.getElementById('search-close').addEventListener('click',()=>dialog.close());
  input.addEventListener('input',render);
  input.addEventListener('keydown',event=>{
    if (event.key==='ArrowDown'||event.key==='ArrowUp') {event.preventDefault();highlight(active+(event.key==='ArrowDown'?1:-1),true);}
    else if (event.key==='Enter') {event.preventDefault();go(displayed[active]);}
  });
  document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();dialog.open?dialog.close():open();}});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
  const direct=()=>{const id=location.hash.slice(1); const target=document.getElementById(id); if(target&&(target.classList.contains('project')||target.classList.contains('journal-entry'))) {const details=target.querySelector('details');if(details)details.open=true;}};
  window.addEventListener('hashchange',direct);direct();
})();
