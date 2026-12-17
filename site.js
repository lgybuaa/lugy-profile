(() => {
'use strict';
const progress=document.querySelector('.reading-progress');let scheduled=false;
function updateProgress(){const height=document.documentElement.scrollHeight-innerHeight;progress.style.width=(height>0?Math.min(100,scrollY/height*100):0)+'%';scheduled=false;}
if(progress){addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(updateProgress);}},{passive:true});addEventListener('resize',updateProgress);updateProgress();}
const marquee = document.querySelector('.marquee');
if (marquee) {
  const track = marquee.querySelector('.marquee-track');
  const group = track.querySelector('.marquee-group');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pixelsPerSecond = 42;

  function updateMarquee() {
    if (reducedMotion.matches) {
      marquee.classList.remove('is-running');
      track.querySelectorAll('[aria-hidden="true"].marquee-group').forEach(copy => copy.remove());
      return;
    }

    marquee.classList.add('is-running');
    const cycleWidth = group.getBoundingClientRect().width;
    if (!cycleWidth) return;

    const groupCount = Math.ceil(marquee.clientWidth / cycleWidth) + 1;
    while (track.children.length > groupCount) track.lastElementChild.remove();
    while (track.children.length < groupCount) {
      const copy = group.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.append(copy);
    }
    track.style.setProperty('--marquee-distance', -cycleWidth + 'px');
    track.style.setProperty('--marquee-duration', cycleWidth / pixelsPerSecond + 's');
  }

  const observer = new ResizeObserver(updateMarquee);
  observer.observe(marquee);
  observer.observe(group);
  reducedMotion.addEventListener('change', updateMarquee);
  updateMarquee();
}
const photoViewer = document.querySelector('.context-viewer');
if (typeof photoViewer?.showModal === 'function') {
  const photo = document.createElement('img');
  photoViewer.append(photo);

  for (const thumbnail of document.querySelectorAll('a.context-photo')) {
    thumbnail.setAttribute('aria-haspopup', 'dialog');
    thumbnail.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      photo.alt = thumbnail.querySelector('img').alt;
      photo.src = thumbnail.href;
      photoViewer.showModal();
    });
  }

  photoViewer.addEventListener('click', event => {
    if (event.target === photoViewer) photoViewer.close();
  });
}
const print=document.querySelector('#print-resume');if(print)print.addEventListener('click',()=>window.print());

})();
