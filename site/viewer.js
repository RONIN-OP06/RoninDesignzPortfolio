// The big view of one picture: click one, then arrows, swipe or the keyboard to go through its room.
(() => {
  const box = document.querySelector('.viewer'), hold = box.querySelector('.hold'), title = box.querySelector('.title'), count = box.querySelector('.count'); let list = [], at = 0, x0 = null, swiped = false;
  const show = i => {
    at = (i + list.length) % list.length; const b = list[at], im = b.querySelector('img'), v = b.dataset.video, el = document.createElement(v ? 'video' : 'img');
    if (v) Object.assign(el, { src: v, poster: im.src, controls: true, loop: true, muted: true, autoplay: true, playsInline: true }); else { el.src = im.src; el.alt = im.alt; }
    el.width = im.getAttribute('width'); el.height = im.getAttribute('height'); hold.replaceChildren(el); title.textContent = im.alt; count.textContent = `${at + 1} of ${list.length}`;
    if (list.length > 1) new Image().src = list[(at + 1) % list.length].querySelector('img').src;
  };
  const open = (room, i) => { list = [...room.querySelectorAll('.wall button')]; show(i); if (!box.open) box.showModal(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('.wall button'), all = e.target.closest('.all');
    if (b) open(b.closest('.room'), [...b.closest('.wall').querySelectorAll('button')].indexOf(b)); else if (all) open(all.closest('.room'), 0);
  });
  box.addEventListener('click', e => { if (swiped) { swiped = false; return; } if (e.target.closest('.next')) show(at + 1); else if (e.target.closest('.back')) show(at - 1); else if (e.target.closest('.shut') || !e.target.closest('img, video, figcaption')) box.close(); });
  box.addEventListener('close', () => hold.replaceChildren());
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  box.addEventListener('pointerdown', e => { swiped = false; x0 = e.target.closest('button, video') ? null : e.clientX; });
  box.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) { swiped = true; show(at + (e.clientX < x0 ? 1 : -1)); } x0 = null; });
})();
