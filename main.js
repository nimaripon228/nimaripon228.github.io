'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const nav = one('.navigation');
const toggle = one('.menu-toggle');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(a => one(a.hash));
const available = one('.available');
const narrow = matchMedia('(max-width: 46rem)');
const compact = matchMedia('(max-width: 55rem)');

function setMenu(isOpen) {
  nav.classList.toggle('open', isOpen);
  toggle.setAttribute('aria-expanded', String(isOpen));
  toggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
}
function arrange() {
  setMenu(false);
  if (narrow.matches) one('.actions').before(available);
  else toggle.before(available);
}
arrange();
narrow.addEventListener('change', arrange);
compact.addEventListener('change', arrange);
toggle.addEventListener('click', () => {
  const opening = !nav.classList.contains('open');
  setMenu(opening);
  if (opening) links[0].focus({preventScroll:true});
});
document.addEventListener('click', e => {
  if (!toggle.contains(e.target) && nav.classList.contains('open')) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.bar')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
const header = one('.site-header');
function highlight() {
  header.classList.toggle('scrolled', scrollY > 24);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const casesInView = one('#cases').getBoundingClientRect().top >= one('.bar').offsetHeight - 2;
  const last = location.hash === '#cases' && casesInView ? sections.length - 2 : sections.length - 1;
  const active = atEnd ? last :
    sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .3);
  links.forEach((a,i) => {
    if (i === active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlight, {passive:true});
window.addEventListener('resize', highlight);
window.addEventListener('hashchange', highlight);

const list = one('.projects');
const view = one('#case-view');
const gallery = one('.gallery');
const close = one('.case-bar .close');
const next = one('.next');
const zoom = one('#photo-view');
const zoomImage = one('img', zoom);
const caseNumber = n => String(n).padStart(2, '0');
let current = 0;
next.hidden = projects.length < 2;
projects.forEach((p,index) => {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'project';
  row.setAttribute('aria-haspopup','dialog');
  row.setAttribute('aria-controls','case-view');
  row.innerHTML = '<img class="project-cover" alt="" width="1600" height="1152" loading="lazy" decoding="async"><span class="project-number"></span><b></b><span class="type"></span><svg class="icon" aria-hidden="true"><use href="#out"/></svg>';
  one('.project-cover',row).src = p.cover;
  one('.project-number',row).textContent = caseNumber(index + 1);
  one('b',row).textContent = p.name;
  one('.type',row).textContent = p.type;
  row.addEventListener('click', () => {
    history.pushState({work:index},'', '#case-' + (index+1));
    openProject(index);
  });
  list.append(row);
});

function clearMedia() {
  if (zoom.open) zoom.close();
  gallery.replaceChildren();
}
function addVideo({src, width, height}, title) {
  const player = document.createElement('div');
  player.className = 'player';
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.width = width;
  frame.height = height;
  frame.style.aspectRatio = width + ' / ' + height;
  frame.style.maxWidth = (80 * width / height) + 'svh';
  frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer; clipboard-write; screen-wake-lock;';
  frame.allowFullscreen = true;
  frame.src = src + '?autoplay=0';
  const direct = document.createElement('a');
  direct.href = src;
  direct.target = '_blank';
  direct.rel = 'noopener noreferrer';
  direct.textContent = 'Открыть в Kinescope ↗';
  player.append(frame, direct);
  gallery.append(player);
}
function addPhotos(photos, paired = false) {
  const group = document.createElement('div');
  group.className = paired ? 'case-photos paired' : 'case-photos';
  photos.forEach(({image, alt}, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-label','Увеличить — ' + alt);
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = photos[i].width ?? 2200;
    img.height = photos[i].height ?? 1237;
    img.alt = alt;
    if (image.endsWith('.jpg')) {
      img.sizes = (i === 0 || (!paired && (i === photos.length - 1 || (photos.length % 2 && i === photos.length - 5)))) ?
        'min(92vw, 1664px)' : '(max-width: 46rem) 90vw, min(46vw, 832px)';
      img.srcset = image.replace('.jpg', '-sm.jpg') + ' 960w, ' + image + ' ' + img.width + 'w';
    }
    img.src = image;
    button.append(img);
    button.addEventListener('click', () => {
      album = photos;
      showPhoto(i);
      zoom.showModal();
    });
    group.append(button);
  });
  gallery.append(group);
}
let album = [], currentPhoto = 0, touchStart = null;
const photoNav = one('.photo-nav', zoom);
function showPhoto(index) {
  currentPhoto = (index + album.length) % album.length;
  const {image, alt} = album[currentPhoto];
  zoomImage.alt = alt;
  zoomImage.src = image;
  photoNav.hidden = album.length < 2;
  one('output', photoNav).textContent = (currentPhoto + 1) + ' / ' + album.length;
}
zoom.addEventListener('click', e => {
  const arrow = e.target.closest('[data-step]');
  if (arrow) showPhoto(currentPhoto + Number(arrow.dataset.step));
  else if (!photoNav.contains(e.target)) zoom.close();
});
zoom.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  showPhoto(currentPhoto + (e.key === 'ArrowLeft' ? -1 : 1));
});
zoom.addEventListener('touchstart', e => {
  touchStart = e.touches.length === 1 && (window.visualViewport?.scale ?? 1) === 1 ? e.touches[0] : null;
}, {passive:true});
zoom.addEventListener('touchcancel', () => { touchStart = null; });
zoom.addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.clientX;
  const dy = e.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  if (e.cancelable) e.preventDefault();
  showPhoto(currentPhoto + (dx < 0 ? 1 : -1));
}, {passive:false});
zoom.addEventListener('close', () => {
  touchStart = null;
  zoomImage.removeAttribute('src');
});

function openProject(index) {
  const p = projects[index];
  if (!p) return;
  current = index;
  clearMedia();
  one('.case-count').textContent = caseNumber(index+1) + ' / ' + caseNumber(projects.length);
  one('.case-mini').textContent = p.shortName || p.name;
  one('#case-name').textContent = p.title;
  const summary = one('.case-summary');
  summary.classList.toggle('bold', Boolean(p.bold));
  summary.replaceChildren(...p.description.map(text => {
    const paragraph = document.createElement('p');
    text.split(/\*([^*]+)\*/g).forEach((part, i) => {
      if (i % 2 === 0) paragraph.append(part);
      else {
        const emphasis = document.createElement('em');
        emphasis.textContent = part;
        paragraph.append(emphasis);
      }
    });
    return paragraph;
  }));
  if (p.video) addVideo(p.video, p.title);
  if (p.photos) addPhotos(p.photos, p.paired);
  one('.behance').href = p.url;
  if (!view.open) view.showModal();
  view.scrollTop = 0;
  close.focus({preventScroll:true});
}
function fromURL() {
  const index = Number(location.hash.match(/^#case-(\d+)$/)?.[1])-1;
  if (projects[index]) openProject(index);
  else if (view.open) { view.close(); clearMedia(); }
}
function closeProject() {
  if (history.state?.work != null) history.back();
  else {
    history.replaceState(null,'','#cases');
    fromURL();
    one('#cases').scrollIntoView();
  }
}
next.addEventListener('click',() => {
  const index = (current+1) % projects.length;
  history.replaceState(history.state?.work != null ? {work:index} : null,'','#case-'+(index+1));
  openProject(index);
});
view.querySelectorAll('.close').forEach(button => button.addEventListener('click',closeProject));
view.addEventListener('cancel',e => { e.preventDefault(); closeProject(); });
window.addEventListener('popstate',fromURL);
fromURL();
highlight();
