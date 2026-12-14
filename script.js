document.documentElement.classList.add('js');
const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.nav-toggle');
function closeMenu() {header?.classList.remove('menu-open');menuButton?.setAttribute('aria-expanded','false');menuButton?.setAttribute('aria-label','Open navigation');}
menuButton?.addEventListener('click',()=>{const open=header.classList.toggle('menu-open');menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation');});
document.querySelectorAll('#main-nav a').forEach(link=>link.addEventListener('click',closeMenu));
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
  const filter=button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
  let count=0;document.querySelectorAll('.publication').forEach(item=>{item.hidden=filter!=='all'&&item.dataset.type!==filter;if(!item.hidden)count++;});
  const counter=document.querySelector('#output-count');if(counter)counter.textContent=`${count} ${count===1?'output':'outputs'}`;
}));
document.querySelectorAll('[data-citation]').forEach(button=>button.addEventListener('click',async()=>{
  try {await navigator.clipboard.writeText(button.dataset.citation);button.textContent='Copied';document.querySelector('#citation-status').textContent='Citation copied to clipboard.';setTimeout(()=>{button.textContent='Cite';},2200);}catch{window.prompt('Copy this citation:',button.dataset.citation);}
}));
document.querySelectorAll('[data-bibtex]').forEach(button=>button.addEventListener('click',async()=>{
  try {await navigator.clipboard.writeText(button.dataset.bibtex);button.textContent='Copied';document.querySelector('#citation-status').textContent='BibTeX copied to clipboard.';setTimeout(()=>{button.textContent='BibTeX';},2200);}catch{window.prompt('Copy this BibTeX entry:',button.dataset.bibtex);}
}));
const year=document.querySelector('#year');if(year)year.textContent=new Date().getFullYear();
