// Simple interactions: edit/save letter, add souvenirs (localStorage), add hopes
const letterText = document.getElementById('letter-text');
const editBtn = document.getElementById('edit-letter');
const saveBtn = document.getElementById('save-letter');
const resetBtn = document.getElementById('reset-letter');

// Load saved letter
const savedLetter = localStorage.getItem('magalie_letter');
if (savedLetter && letterText) letterText.innerHTML = savedLetter;

// Only wire edit/save/reset if the buttons exist (some were removed)
if (editBtn && saveBtn && letterText) {
  editBtn.addEventListener('click', ()=>{
    const current = letterText.textContent;
    const textarea = document.createElement('textarea');
    textarea.value = current;
    textarea.style.width = '100%';
    textarea.style.minHeight = '120px';
    letterText.replaceWith(textarea);
    saveBtn.classList.remove('hidden');
    editBtn.classList.add('hidden');
  });

  saveBtn.addEventListener('click', ()=>{
    const textarea = document.querySelector('textarea');
    if(!textarea) return;
    const content = textarea.value;
    const p = document.createElement('p');
    p.id = 'letter-text';
    p.innerHTML = content.replace(/\n/g,'<br>');
    textarea.replaceWith(p);
    saveBtn.classList.add('hidden');
    editBtn.classList.remove('hidden');
    localStorage.setItem('magalie_letter', p.innerHTML);
  });
}

if (resetBtn) {
  resetBtn.addEventListener('click', ()=>{
    if(confirm('Réinitialiser la lettre ?')){
      localStorage.removeItem('magalie_letter');
      location.reload();
    }
  });
}

// Souvenirs
const form = document.getElementById('souvenir-form');
const list = document.getElementById('souvenir-list');

function loadSouvenirs(){
  const raw = localStorage.getItem('magalie_souvenirs');
  const arr = raw ? JSON.parse(raw) : [];
  if(list) list.innerHTML = '';
  arr.forEach((s, i)=>{
    const card = document.createElement('div');
    card.className = 'souvenir-card';
    card.innerHTML = `\n      <img src="${s.image||''}" alt="">\n      <h4>${s.title}</h4>\n      <small>${s.date||''}</small>\n      <p>${s.text||''}</p>\n      <button data-index="${i}" class="remove">Supprimer</button>\n    `;
    list && list.appendChild(card);
  });
}

if (form) {
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const titleEl = document.getElementById('souvenir-title');
    const dateEl = document.getElementById('souvenir-date');
    const textEl = document.getElementById('souvenir-text');
    const fileEl = document.getElementById('souvenir-image');
    const title = titleEl ? titleEl.value : '';
    const date = dateEl ? dateEl.value : '';
    const text = textEl ? textEl.value : '';
    const file = fileEl && fileEl.files ? fileEl.files[0] : null;
    let dataUrl = '';
    if(file){
      dataUrl = await readFileAsDataURL(file);
    }
    const raw = localStorage.getItem('magalie_souvenirs');
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift({title,date,text,image:dataUrl});
    localStorage.setItem('magalie_souvenirs', JSON.stringify(arr));
    form.reset();
    // refresh both the list and the carousel
    refreshSouvenirsAndCarousel();
  });
}

if (list) {
  list.addEventListener('click', (e)=>{
    if(e.target.classList.contains('remove')){
      const idx = Number(e.target.dataset.index);
      const raw = localStorage.getItem('magalie_souvenirs');
      const arr = raw ? JSON.parse(raw) : [];
      arr.splice(idx,1);
      localStorage.setItem('magalie_souvenirs', JSON.stringify(arr));
      // refresh both the list and the carousel
      refreshSouvenirsAndCarousel();
    }
  });
}

function readFileAsDataURL(file){
  return new Promise((resolve)=>{
    const r = new FileReader();
    r.onload = ()=>resolve(r.result);
    r.readAsDataURL(file);
  });
}

// Espoirs
const hopeForm = document.getElementById('hope-form');
const hopeInput = document.getElementById('hope-input');
const hopesList = document.getElementById('hopes-list');

function loadHopes(){
  const raw = localStorage.getItem('magalie_hopes');
  const arr = raw ? JSON.parse(raw) : [];
  if(!hopesList) return;
  hopesList.innerHTML = '';
  arr.forEach((h,i)=>{
    const li = document.createElement('li');
    li.innerHTML = `${h} <button data-index="${i}" class="remove-hope">Supprimer</button>`;
    hopesList.appendChild(li);
  });
}

if(hopeForm && hopeInput){
  hopeForm.addEventListener('submit',(e)=>{
    e.preventDefault();
    const text = (hopeInput.value || '').trim();
    if(!text) return;
    const raw = localStorage.getItem('magalie_hopes');
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift(text);
    localStorage.setItem('magalie_hopes', JSON.stringify(arr));
    hopeInput.value = '';
    loadHopes();
  });
}

if(hopesList){
  hopesList.addEventListener('click',(e)=>{
    if(e.target.classList.contains('remove-hope')){
      const idx = Number(e.target.dataset.index);
      const raw = localStorage.getItem('magalie_hopes');
      const arr = raw ? JSON.parse(raw) : [];
      arr.splice(idx,1);
      localStorage.setItem('magalie_hopes', JSON.stringify(arr));
      loadHopes();
    }
  });
}

// --- Carousel automatique pour les souvenirs ---
const carouselTrack = document.getElementById('carousel-track');
const carouselIndicators = document.getElementById('carousel-indicators');
let carouselIndex = 0;
let carouselTimer = null;

function buildCarousel(){
  const raw = localStorage.getItem('magalie_souvenirs');
  const arr = raw ? JSON.parse(raw) : [];
  const track = document.getElementById('carousel-track');
  const indicators = document.getElementById('carousel-indicators');
  if(track) track.innerHTML = '';
  if(indicators) indicators.innerHTML = '';
  if(!arr.length){
    // placeholder slide
    if(track){
      const s = document.createElement('div');
      s.className = 'carousel-slide';
      s.innerHTML = '<div style="color:var(--muted);padding:20px">Aucun souvenir pour l\'instant</div>';
      track.appendChild(s);
    }
    return;
  }
  arr.forEach((s,i)=>{
    if(!track) return;
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.innerHTML = `<img src="${s.image||''}" alt="${s.title||'souvenir'}">`;
    track.appendChild(slide);
    if(indicators){
      const btn = document.createElement('button');
      btn.dataset.index = i;
      if(i===0) btn.classList.add('active');
      btn.addEventListener('click', ()=>{
        goToSlide(i);
        resetCarouselTimer();
      });
      indicators.appendChild(btn);
    }
  });
}

function goToSlide(i){
  carouselIndex = i;
  if(!carouselTrack) return;
  const slides = carouselTrack.children.length || 1;
  // compute container width (one slide width)
  const containerWidth = carouselTrack.parentElement ? carouselTrack.parentElement.clientWidth : (carouselTrack.clientWidth / slides);
  carouselTrack.style.transform = `translateX(-${i * containerWidth}px)`;
  // update indicators
  document.querySelectorAll('.carousel-indicators button').forEach(b=>b.classList.toggle('active', Number(b.dataset.index)===i));
}

function nextSlide(){
  const slides = carouselTrack ? carouselTrack.children.length : 0;
  if(slides<=1) return;
  carouselIndex = (carouselIndex+1) % slides;
  goToSlide(carouselIndex);
}

function resetCarouselTimer(){
  if(carouselTimer) clearInterval(carouselTimer);
  carouselTimer = setInterval(nextSlide, 4000);
}

// keep carousel position correct on resize
window.addEventListener('resize', ()=>{ goToSlide(carouselIndex); });

// rebuild carousel when souvenirs change
function refreshSouvenirsAndCarousel(){
  loadSouvenirs();
  buildCarousel();
  // ensure slide positions
  setTimeout(()=>{ goToSlide(0); resetCarouselTimer(); }, 120);
}

// call once on load

function init(){
  // Masquer les sections au départ pour que l'intro vidéo prenne toute l'attention
  document.querySelectorAll('main .panel').forEach(p => p.style.display = 'none');

  const intro = document.getElementById('intro');
  const enterBtn = document.getElementById('enter-btn');
  const introVideo = document.getElementById('intro-video');

  function showSection(id){
    document.querySelectorAll('main .panel').forEach(p => p.style.display = (p.id === id) ? 'block' : 'none');
    document.querySelectorAll('.site-header nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#'+id));
    const el = document.getElementById(id);
    if(el) el.scrollIntoView({behavior:'smooth'});
  }

  function enterSite(){
    try{
      if(!intro) return;
      // animation class (CSS optional)
      intro.classList.add('fade-out');
      if(introVideo && typeof introVideo.pause === 'function') introVideo.pause();
      setTimeout(()=>{ if(intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 500);
      showSection(location.hash ? location.hash.replace('#','') : 'lettre');
    }catch(err){
      console.error('Erreur lors de l\'entrée sur le site:', err);
    }
  }

  // Attach listeners if elements exist
  if(enterBtn){
    enterBtn.addEventListener('click', (e)=>{ e.stopPropagation(); enterSite(); });
  }
  // Allow clicking the video or background to also enter (mobile friendly)
  if(introVideo){
    introVideo.addEventListener('click', (e)=>{ e.stopPropagation(); enterSite(); });
  }
  if(intro){
    intro.addEventListener('click', (e)=>{
      // if user clicks outside the button/video, also enter
      if(e.target === intro) enterSite();
    });
  }
  // Keyboard fallback: press Enter to enter the site
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Enter' && intro) enterSite();
  });

  // Navigation: afficher uniquement la catégorie sélectionnée
  document.querySelectorAll('.site-header nav a').forEach(a=>{
    a.addEventListener('click', (e)=>{
      e.preventDefault();
      const target = a.getAttribute('href').replace('#','');
      showSection(target);
    });
  });

  // Tabs for souvenirs categories
  const tabs = document.querySelectorAll('.souvenir-tabs .tab');
  const videoWindow = document.getElementById('video-window');

  function showSouvenirTab(name){
    const tabs = document.querySelectorAll('.souvenir-tabs .tab');
    const videoWindow = document.getElementById('video-window');
    const galleryEl = document.getElementById('gallery');
    const carouselEl = document.getElementById('carousel');

    tabs.forEach(t=>t.classList.toggle('active', t.dataset.tab===name));
    if(name==='started'){
      if(videoWindow) videoWindow.style.display = 'block';
      if(galleryEl) galleryEl.style.display = 'none';
      if(carouselEl) carouselEl.style.display = 'none';
    }else{
      if(videoWindow) videoWindow.style.display = 'none';
      if(galleryEl) galleryEl.style.display = 'grid';
      if(carouselEl) carouselEl.style.display = 'none';
    }
  }

  tabs.forEach(t=> t.addEventListener('click', ()=> showSouvenirTab(t.dataset.tab)));

  // When showing 'firsts' we want to load images from assets folder
  function loadFirstsFromAssets(){
    // list available assets hardcoded filenames from directory
    const assetFiles = [
      '372078482_844910370606388_6689318400114913489_n.jpg',
      'b1435b9c-5116-41d7-90e8-b32644e7eb2f.jpg',
      'cd1d85a7-ceb2-486b-a2fb-daa14d3a9f2a.jpg',
      'f095953b-4404-4f00-8536-11e5efec0300.jpg'
    ];
    const gallery = document.getElementById('gallery');
    const track = document.getElementById('carousel-track');
    const indicators = document.getElementById('carousel-indicators');
    if(gallery) gallery.innerHTML = '';
    if(track) track.innerHTML = '';
    if(indicators) indicators.innerHTML = '';

    assetFiles.forEach((f,i)=>{
      const src = `assets/${f}`;
      // fill gallery
      if(gallery){
        const img = document.createElement('img');
        img.src = src; img.alt = `photo-${i}`;
        gallery.appendChild(img);
      }
      // also populate carousel slides (in case used)
      if(track){
        const slide = document.createElement('div'); slide.className = 'carousel-slide';
        slide.innerHTML = `<img src="${src}" alt="photo">`;
        track.appendChild(slide);
      }
      if(indicators){ const btn=document.createElement('button'); btn.dataset.index=i; if(i===0) btn.classList.add('active'); btn.addEventListener('click', ()=>{ goToSlide(i); resetCarouselTimer(); }); indicators.appendChild(btn);}  
    });
    // ensure width calculations are in sync
    setTimeout(()=>{ carouselIndex=0; goToSlide(0); resetCarouselTimer(); }, 120);
  }

  // ensure default tab
  showSouvenirTab('started');
  // pre-load firsts images into carousel for when user clicks
  loadFirstsFromAssets();

  // Initialize souvenirs and carousel now DOM is ready
  refreshSouvenirsAndCarousel();
  // Initialize hopes list
  loadHopes();

  // --- YouTube URL -> embed helpers ---
  function parseTimeToSeconds(t){
    if(!t) return 0;
    // formats: 90, 1m30s, 1h2m3s, 90s
    if(/^\d+$/.test(t)) return Number(t);
    let s = 0; let m = 0; let h = 0;
    const hm = t.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if(hm){ h = Number(hm[1]||0); m = Number(hm[2]||0); s = Number(hm[3]||0); return h*3600 + m*60 + s; }
    // fallback: attempt to parse trailing number
    const num = t.match(/(\d+)/);
    return num ? Number(num[1]) : 0;
  }

  function youtubeWatchToEmbed(url){
    try{
      const u = new URL(url, location.href);
      const id = u.searchParams.get('v');
      if(!id) return null;
      const params = new URLSearchParams();
      const list = u.searchParams.get('list'); if(list) params.set('list', list);
      const t = u.searchParams.get('t') || u.searchParams.get('start');
      const start = parseTimeToSeconds(t);
      if(start) params.set('start', start);
      return params.toString() ? `https://www.youtube.com/embed/${id}?${params.toString()}` : `https://www.youtube.com/embed/${id}`;
    }catch(e){ return null; }
  }

  function youtubeToEmbed(url){
    try{
      const u = new URL(url, location.href);
      let id = '';
      // short youtu.be links
      if(u.hostname === 'youtu.be'){
        id = u.pathname.slice(1);
      }
      // youtube.com variants (watch, shorts, embed)
      else if(u.hostname.includes('youtube.com')){
        if(u.pathname.startsWith('/watch')) id = u.searchParams.get('v') || '';
        else if(u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2] || u.pathname.split('/')[1] || '';
        else if(u.pathname.startsWith('/embed/')) id = u.pathname.split('/')[2] || '';
      }
      if(!id) return null;
      const params = new URLSearchParams();
      const list = u.searchParams.get('list'); if(list) params.set('list', list);
      const t = u.searchParams.get('t') || u.searchParams.get('start');
      const start = parseTimeToSeconds(t);
      if(start) params.set('start', start);
      return params.toString() ? `https://www.youtube.com/embed/${id}?${params.toString()}` : `https://www.youtube.com/embed/${id}`;
    }catch(e){ return null; }
  }

  // Apply conversion to any .yt-embed blocks: if a fallback link exists, set iframe src to embed URL derived from that link
  document.querySelectorAll('.yt-embed').forEach(block =>{
    const iframe = block.querySelector('iframe');
    const fallback = block.querySelector('.yt-fallback a');
    if(fallback && iframe){
      console.log('[magalie] YouTube fallback href:', fallback.href);
      const embed = youtubeToEmbed(fallback.href) || youtubeWatchToEmbed(fallback.href);
      console.log('[magalie] Converted embed URL:', embed);
      if(embed){
        // ensure iframe has the recommended attributes for embeds
        iframe.setAttribute('allow','accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
        iframe.setAttribute('allowfullscreen','');
        iframe.title = fallback.textContent || 'YouTube video';
        // try to load embed with safe params
        iframe.src = embed + (embed.includes('?') ? '&' : '?') + 'rel=0&playsinline=1';

        // hide fallback link when iframe successfully fires load
        let loaded = false;
        iframe.addEventListener('load', ()=>{
          loaded = true;
          const fb = block.querySelector('.yt-fallback'); if(fb) fb.style.display = 'none';
        });

        // If not loaded after 2s, leave fallback visible and emphasise it
        setTimeout(()=>{
          if(!loaded){ const fb = block.querySelector('.yt-fallback'); if(fb){ fb.style.display='block'; fb.style.marginTop='8px'; fb.style.fontWeight='600'; } }
        }, 2000);
      }else{
        // cannot build embed URL, show fallback clearly
        const fb = block.querySelector('.yt-fallback'); if(fb){ fb.style.display='block'; fb.style.fontWeight='600'; }
      }
    }
  });
}

// Simple translation embed (FR/EN)
// const translations = {
//   en: {
//     nav: {lettre: 'Letter', souvenirs: 'Memories', espoir: 'Hope', declaration: 'Song'},
//     letterTitle: 'January 1st — The hope of a new life',
//     letterBodyIntro: 'Magalie,',
//     declarationTitle: 'Declaration in song',
//     watchOnYT: 'Watch on YouTube'
//   },
//   fr: {
//     nav: {lettre: 'Lettre', souvenirs: 'Souvenirs', espoir: 'Espoir', declaration: 'Déclaration'},
//     letterTitle: '1er janvier – L’espoir d’une nouvelle vie',
//     letterBodyIntro: 'Magalie,',
//     declarationTitle: 'Déclaration en chanson',
//     watchOnYT: 'Regarder sur YouTube'
//   }
// };

// function applyLanguage(lang){
//   const t = translations[lang] || translations.fr;
//   // nav
//   document.querySelector('a[href="#lettre"]').textContent = t.nav.lettre;
//   document.querySelector('a[href="#souvenirs"]').textContent = t.nav.souvenirs;
//   document.querySelector('a[href="#espoir"]').textContent = t.nav.espoir;
//   document.querySelector('a[href="#declaration"]').textContent = t.nav.declaration;
//   // section titles if present
//   const lt = document.querySelector('#lettre h3'); if(lt) lt.textContent = t.letterTitle;
//   const decl = document.querySelector('#declaration h2'); if(decl) decl.textContent = t.declarationTitle;
//   // fallback links
//   document.querySelectorAll('.yt-fallback a').forEach(a=> a.textContent = t.watchOnYT);
// }

// // wire language toggle
// const langToggle = document.getElementById('lang-toggle');
// let currentLang = 'fr';
// if(langToggle){
//   langToggle.addEventListener('click', ()=>{
//     currentLang = currentLang === 'fr' ? 'en' : 'fr';
//     langToggle.textContent = currentLang === 'fr' ? 'EN' : 'FR';
//     applyLanguage(currentLang);
//   });
// }

// // apply default
// applyLanguage('fr');

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Fallback: ensure the Entrer button always works even if init() throws earlier
(function(){
  try{
    const enterBtnFallback = document.getElementById('enter-btn');
    if(!enterBtnFallback) return;
    enterBtnFallback.addEventListener('click', ()=>{
      try{
        const intro = document.getElementById('intro');
        const introVideo = document.getElementById('intro-video');
        if(intro){
          intro.classList.add('fade-out');
          if(introVideo && typeof introVideo.pause === 'function') introVideo.pause();
          setTimeout(()=>{
            if(intro && intro.parentNode) intro.parentNode.removeChild(intro);
            // show only lettre panel by default
            document.querySelectorAll('main .panel').forEach(p => p.style.display = (p.id==='lettre') ? 'block' : 'none');
            // update nav active state
            document.querySelectorAll('.site-header nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#lettre'));
            const el = document.getElementById('lettre');
            if(el) el.scrollIntoView({behavior:'smooth'});
          }, 300);
        }
      }catch(err){ console.error('Entrer fallback error:', err); }
    });
  }catch(e){ console.error('Entrer fallback attach failed', e); }
})();
