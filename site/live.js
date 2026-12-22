// Before the page draws: the 3D rooms only where they can work and are wanted. Otherwise the same page is a plain gallery.
let plain = false; try { plain = sessionStorage.plain; } catch (e) {}   // set by scene.js on a machine too slow for it
if (!plain && window.WebGL2RenderingContext && location.protocol !== 'file:' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  document.documentElement.classList.add('live');
