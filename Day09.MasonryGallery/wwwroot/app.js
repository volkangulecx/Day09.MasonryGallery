const els = {
  gallery: document.getElementById('gallery'),
  tmpl: document.getElementById('cardTmpl'),
  tagsBar: document.querySelector('.tags'),
  searchForm: document.getElementById('searchForm'),
  q: document.getElementById('q'),
  clear: document.getElementById('clear'),
  empty: document.getElementById('empty')
};

let items = [];        // full dataset
let filtered = [];     // current view
let activeTags = new Set();
let io = null;         // IntersectionObserver for lazy

async function load(){
  const res = await fetch('/images.json');
  if(!res.ok) throw new Error('Görseller yüklenemedi');
  const data = await res.json();
  if(!Array.isArray(data)) throw new Error('Geçersiz veri');
  items = data;
  const allTags = new Set(items.flatMap(x=>x.tags));
  renderTags([...allTags].sort());
  applyFilter();
}

function renderTags(tags){
  els.tagsBar.innerHTML = '';
  tags.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tag';
    b.type = 'button';
    b.textContent = `#${t}`;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', ()=>{
      if(activeTags.has(t)) activeTags.delete(t); else activeTags.add(t);
      b.setAttribute('aria-pressed', activeTags.has(t) ? 'true' : 'false');
      applyFilter();
    });
    els.tagsBar.appendChild(b);
  });
}

function applyFilter(){
  const q = els.q.value.trim().toLowerCase();
  filtered = items.filter(x => {
    const matchText = !q || x.title.toLowerCase().includes(q) || x.tags.some(t=>t.includes(q));
    const matchTags = activeTags.size===0 || x.tags.some(t=> activeTags.has(t));
    return matchText && matchTags;
  });
  render();
}

function render(){
  els.gallery.innerHTML = '';
  if(filtered.length === 0){ els.empty.hidden = false; return; } else { els.empty.hidden = true; }
  filtered.forEach(x => els.gallery.appendChild(makeCard(x)));
  setupLazy();
}

function makeCard(x){
  const clone = els.tmpl.content.cloneNode(true);
  const fig = clone.querySelector('.card');
  const thumb = clone.querySelector('.thumb');
  const img = clone.querySelector('img');
  const title = clone.querySelector('.title');
  const tags = clone.querySelector('.tags');

  // Reserve aspect ratio to reduce CLS
  fig.style.aspectRatio = `${x.w} / ${x.h}`; // helps reserve space
  img.setAttribute('width', x.w);
  img.setAttribute('height', x.h);
  img.alt = x.alt || x.title;
  img.dataset.src = x.src;

  title.textContent = x.title;
  tags.textContent = x.tags.map(t=>'#'+t).join(' ');
  return clone;
}

function setupLazy(){
  if(io){ io.disconnect(); }
  io = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{
      if(!en.isIntersecting) return;
      const img = en.target;
      img.src = img.dataset.src;
      img.addEventListener('load', ()=> img.closest('.thumb')?.classList.remove('skeleton'), { once:true });
      io.unobserve(img);
    });
  }, { rootMargin: '200px 0px' });

  document.querySelectorAll('img[data-src]').forEach(img => io.observe(img));
}

// Search form
els.searchForm.addEventListener('submit', (e)=>{ e.preventDefault(); applyFilter(); });
els.clear.addEventListener('click', ()=>{ els.q.value=''; activeTags.clear(); document.querySelectorAll('.tag').forEach(t=> t.setAttribute('aria-pressed','false')); applyFilter(); });

load().catch(err => alert(err.message || 'Bir hata oluştu'));
