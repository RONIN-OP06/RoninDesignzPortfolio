// The portfolio in 3D. First the hall from the Doorway render: scroll and you walk through the light. Behind it hang the
// rooms of work, one per <section data-stop>. The pictures come from the page itself (.wall in index.html), and clicking
// one here clicks its button there, so the page and this scene never disagree. Without WebGL the plain gallery shows (live.js).
(() => {
const root = document.documentElement; if (!root.classList.contains('live')) return;
let dead = false; const fail = () => { dead = true; root.classList.remove('live', 'ready'); document.querySelectorAll('.stage, .flash').forEach(e => e.remove()); };
if (!window.THREE) return fail();
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), { PI, sin, cos, abs, min, max, exp, floor, random } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
T.ColorManagement.enabled = true; T.ColorManagement.legacyMode = false;
const canvas = document.createElement('canvas'), flash = document.createElement('div'); canvas.className = 'stage'; flash.className = 'flash'; canvas.setAttribute('aria-hidden', 'true');
const lite = matchMedia('(pointer: coarse)').matches || innerWidth < 800; let gl;
try { gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return fail(); }
document.body.prepend(canvas, flash); canvas.addEventListener('webglcontextlost', fail);
gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
const BG = new T.Color('#0b0d10'), GAP = 18, small = () => innerWidth < 800;
const scene = new T.Scene(); scene.background = BG; scene.fog = new T.Fog(BG, 14, 34); const cam = new T.PerspectiveCamera(34, 1, .1, 90);

{ // what metal and glass reflect: a dark room, the tall door and two lamps
  const room = new T.Scene(), box = (w, h, d, x, y, z, c, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); room.add(m); };
  box(30, 16, 30, 0, 4, 0, '#2a323d', 1.3); box(2.4, 12, .2, -4, 5, 13, '#dfeaff', 14); box(8, .2, 5, 5, 11, 2, '#fff3e0', 9); box(.2, 7, 3, 13, 5, -3, '#bcd2ff', 5); box(.2, 5, 2, -13, 4, 2, '#ffffff', 4);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .02).texture; pm.dispose();
}
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
const flat = (o) => new T.MeshBasicMaterial(o), add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
const glowMat = (t, c = '#dfeaff', opacity = 1) => flat({ map: t, color: c, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false });
const pool = paint(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#8a8a8a'); r.addColorStop(.7, '#1c1c1c'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

const stops = [...document.querySelectorAll('[data-stop]')], kind = stops.map(s => s.dataset.stop), N = stops.length, side = i => i === 0 || i === N - 1 ? 1 : i % 2 ? 1 : -1, Z = i => -i * GAP;
const hall = new T.Group(), rooms = new T.Group(), picks = []; scene.add(hall, rooms); rooms.visible = false;

/* ---- The hall: a wall, a tall lit doorway, the light it throws, and someone walking in ---- */
const DOOR = { x: 1.5, w: 1.75, h: 7.4, z: -5 };
const doorway = (to, z, lit) => { // a dark wall with an opening and white light behind it
  const s = new T.Shape(); s.moveTo(-40, 0); s.lineTo(40, 0); s.lineTo(40, 24); s.lineTo(-40, 24); s.closePath(); const o = new T.Path(), { x, w, h } = DOOR; o.moveTo(x - w / 2, 0); o.lineTo(x - w / 2, h); o.lineTo(x + w / 2, h); o.lineTo(x + w / 2, 0); o.closePath(); s.holes.push(o);
  add(to, new T.ShapeGeometry(s), flat({ color: '#0d1116', fog: false }), 0, 0, z);
  add(to, new T.PlaneGeometry(w * 1.02, h * 1.01), flat({ color: new T.Color(lit).multiplyScalar(3), fog: false }), x, h / 2, z - .7);
  add(to, new T.BoxGeometry(.03, h, .7), flat({ color: new T.Color(lit).multiplyScalar(.5), fog: false }), x + w / 2 + .01, h / 2, z - .36);
  add(to, new T.PlaneGeometry(9, 15), glowMat(pool, '#5f86c9', .5), x, h * .48, z + .06);
  // the light on the floor widens towards you
  const beam = paint(256, 512, (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#ffffff'); l.addColorStop(.35, '#7f8fa8'); l.addColorStop(1, '#000000'); g.fillStyle = l; g.fillRect(0, 0, W, H); });
  const L = 11, near = [x - 4.6, x + 2.4], g = new T.BufferGeometry(), P = [], U = [], I = [], n = 24; for (let i = 0; i <= n; i++) { const t = i / n; P.push(lerp(x - w / 2, near[0], t), .012, z + t * L, lerp(x + w / 2, near[1], t), .012, z + t * L); U.push(0, 1 - t, 1, 1 - t); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const b = add(to, g, glowMat(beam, lit, .85)); b.material.side = T.DoubleSide;
  add(to, new T.PlaneGeometry(26, 26).rotateX(-PI / 2), glowMat(pool, '#24405f', .55), x - 1, .006, z + 3);
};
const walker = (() => {
  const g = new T.Group(), m = flat({ color: '#07090c', fog: false }), limb = (l, r, x, y) => { const p = new T.Group(); p.position.set(x, y, 0); add(p, new T.CapsuleGeometry(r, l, 4, 8), m, 0, -l / 2, 0); g.add(p); return p; };
  add(g, new T.CylinderGeometry(.13, .185, .72, 16), m, 0, .98, 0).scale.z = .7; add(g, new T.SphereGeometry(.135, 16, 10), m, 0, 1.33, 0).scale.set(1, .5, .7); add(g, new T.CylinderGeometry(.045, .055, .12, 10), m, 0, 1.42, 0); add(g, new T.SphereGeometry(.09, 16, 12), m, 0, 1.53, 0).scale.y = 1.15; g.scale.setScalar(.86); const a = limb(.66, .055, -.07, .715), b = limb(.66, .055, .07, .715), c = limb(.5, .04, -.165, 1.29), d = limb(.5, .04, .165, 1.29);
  const sh = paint(64, 256, (q, w, h) => { const l = q.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(0,0,0,.95)'); l.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = l; q.beginPath(); q.moveTo(w * .36, 0); q.lineTo(w * .64, 0); q.lineTo(w * .86, h); q.lineTo(w * .14, h); q.fill(); });
  const s = add(g, new T.PlaneGeometry(.95, 4.4).rotateX(-PI / 2), flat({ map: sh, transparent: true, depthWrite: false, fog: false }), -.33, .02, 2.1); s.rotation.y = -.16; s.renderOrder = 3; hall.add(g);
  return (t, go) => { const k = t * 4.6; g.position.set(DOOR.x - .5 + go * .45, abs(sin(k)) * .018, DOOR.z + 5 - go * 4.6); a.rotation.x = sin(k) * .5; b.rotation.x = -sin(k) * .5; c.rotation.x = -sin(k) * .4; d.rotation.x = sin(k) * .4; };
})();
doorway(hall, DOOR.z, '#e4eeff');
const DUST = lite ? 260 : 700, dust = (() => { const p = new Float32Array(DUST * 3); for (let i = 0; i < DUST; i++) p.set([(random() - .5) * 22, random() * 8, (random() - .5) * 26], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const d = new T.Points(g, new T.PointsMaterial({ map: pool, color: '#9fb6d8', size: .05, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); d.frustumCulled = false; scene.add(d); return d; })();

/* ---- The rooms: framed work over a polished floor. The floor is dark glass with the same things upside down under it ---- */
const frameMat = new T.MeshStandardMaterial({ color: '#161a20', roughness: .35, metalness: .8 }), mats = new Map(), loader = new T.TextureLoader();
const art = f => { // one material per picture, loaded when its room comes near
  if (!mats.has(f)) { const m = flat({ color: '#1a1f26' }); m.go = () => { m.go = null; loader.load(`art/${f}.webp`, t => { t.encoding = T.sRGBEncoding; t.anisotropy = lite ? 2 : 8; t.generateMipmaps = true; gl.initTexture(t); m.map = t; m.color.set('#ffffff').multiplyScalar(1.12); m.needsUpdate = true; }); }; mats.set(f, m); } return mats.get(f);
};
const hang = [
  // file, height, x, y, z, turn: one list per room
  { hands: [['hand-01', 2.5, .1, 2.35, .5, 0], ['hand-04', 1.9, -2.35, 2.2, -.7, .32], ['hand-03', 2, 2.35, 2.5, -.6, -.3], ['hand-02', 1.55, -1.5, 4.25, -1.6, .15], ['hand-08', 1.6, 1.35, 4.5, -1.7, -.12], ['hand-05', 1.25, 1.75, .85, .5, -.25]],
    manga: [0, 1, 2, 3, 4, 5, 6].map(n => { const x = n < 4 ? (n - 1.5) * 1.6 : (n - 5) * 1.65; return ['manga-' + n, n < 4 ? 1.8 : 1.9, x, n < 4 ? 4.05 : 1.75, (n < 4 ? -.9 : .3) + x * x * .12, -x * .13]; }),
    paint: [['bias-self', 3.3, 0, 2.5, .3, 0], ['street', 2.1, -2.35, 2.9, -.5, .28], ['moonlight', 2.1, 2.3, 3.1, -.5, -.28], ['sunset', 1.35, 2.1, 1, .4, -.3], ['stairs', 1.4, -2.15, 1.05, .4, .3]],
    models: [['can', 1.75, 1.45, 4.05, -2.4, -.12], ['bed-1', 1.5, -2.1, 3.75, -1.8, .22], ['doorway', 1.6, -2.35, 1.45, -1, .35], ['cupboard-2', 1.9, 2.25, 1.5, -1, -.3]],
    software: [['shot-game', 2.5, .2, 3.35, -.2, 0], ['shot-kunektor', 1.7, -1.75, 1.35, .9, .25], ['shot-unaforge', 1.1, 1.6, 1.25, 1, -.25]] }
][0];
const button = f => document.querySelector(`[data-art="${f}"]`), video = {};
const build = kind.map((k, i) => {
  if (i === 0) return null; const g = new T.Group(); g.position.z = Z(i); rooms.add(g); const swing = [];
  for (const [f, h, x, y, z, ry] of hang[k] || []) {
    const b = button(f), im = b.querySelector('img'), w = h * im.getAttribute('width') / im.getAttribute('height'), p = new T.Group(); p.position.set(x, y, z); p.rotation.y = ry; p.base = { y, z, ry, w: random() * 6 }; p.lift = 0; g.add(p);
    add(p, new T.BoxGeometry(w + .1, h + .1, .07), frameMat, 0, 0, -.045); const face = add(p, new T.PlaneGeometry(w, h), art(f)); face.pick = { b, p }; picks.push(face);
    if (y > 2.6 && z < 0) for (const s of [-1, 1]) add(p, new T.BoxGeometry(.008, 9, .008), flat({ color: '#2c343e' }), s * w * .32, h / 2 + 4.5, -.05);   // the wires it hangs from
    swing.push(p);
  }
  let ring = null;
  if (k === 'models') { // the emerald ring again, this time live
    ring = new T.Group(); ring.position.set(.05, 1.72, 1.6); g.add(ring); const gold = new T.MeshStandardMaterial({ color: '#ffc04a', roughness: .16, metalness: 1, envMapIntensity: 1.9 }), gem = new T.MeshStandardMaterial({ color: '#19c26b', roughness: .04, metalness: .92, flatShading: true, envMapIntensity: 2.6, emissive: '#035a2c', emissiveIntensity: .5 });
    const band = add(ring, new T.TorusGeometry(.74, .085, 20, 96), gold); band.scale.z = 1.5; add(ring, new T.CylinderGeometry(.17, .1, .12, 24), gold, 0, .8, 0);
    const stone = new T.Group(); stone.position.y = 1.2; ring.add(stone); add(stone, new T.CylinderGeometry(.3, .52, .17, 12), gem, 0, .09, 0); add(stone, new T.CylinderGeometry(.52, .02, .42, 12), gem, 0, -.21, 0).rotation.y = PI / 12;
    for (let q = 0; q < 4; q++) { const a = q * PI / 2 + PI / 4, c = new T.CatmullRomCurve3([V(cos(a) * .1, .82, sin(a) * .1), V(cos(a) * .36, 1.0, sin(a) * .36), V(cos(a) * .5, 1.24, sin(a) * .5)]); add(ring, new T.TubeGeometry(c, 12, .034, 8), gold); add(ring, new T.SphereGeometry(.052, 12, 10), gold, cos(a) * .49, 1.26, sin(a) * .49); }
    add(g, new T.CylinderGeometry(.62, .62, .72, 64), new T.MeshStandardMaterial({ color: '#1a1f26', roughness: .3, metalness: .4 }), .05, .36, 1.6);
  }
  add(g, new T.PlaneGeometry(13, 13).rotateX(-PI / 2), glowMat(pool, '#51698c', .34), 0, .01, .6).keep = true; add(g, new T.PlaneGeometry(12, 9), glowMat(pool, '#3a5375', .26), 0, 2.9, -4).keep = true;
  // the reflection: a copy, upside down, moved together with the original every frame
  const m = g.clone(true); m.scale.y = -1; rooms.add(m); const pairs = [], twin = (a, b) => { a.children.forEach((c, j) => { pairs.push([c, b.children[j]]); if (c === ring) twin(c, b.children[j]); }); }; twin(g, m); g.children.forEach((c, j) => { if (c.keep) m.children[j].visible = false; });
  return { g, m, swing, ring, pairs };
});
const floorM = add(rooms, new T.PlaneGeometry(90, N * GAP + 60).rotateX(-PI / 2), flat({ color: '#090b0e', transparent: true, opacity: .86, depthWrite: false }), 0, 0, -N * GAP / 2 + 5); floorM.renderOrder = -1;
{ const end = new T.Group(); end.position.set(-DOOR.x, 0, Z(N - 1) - 3); rooms.add(end); build.end = end; doorway(end, 0, '#ffe9c9'); build[N - 1].m.visible = false; }   // the way out, in warm light

/* ---- Scroll, pointer, camera ---- */
let w = 0, h = 0, dpr = min(devicePixelRatio || 1, lite ? 1.25 : 1.75), sized = '', tops = [];
const measure = () => { tops = stops.map(s => { const r = s.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); };
const size = () => { w = innerWidth; h = canvas.clientHeight || innerHeight; if (sized === (sized = [w, h, dpr].join())) return measure(); gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = small() ? 48 : 34; measure(); };
const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, spin = { a: 0, v: 0, drag: null }, ray = new T.Raycaster(); let over = null, down = null, P = 0, first = true, last = 0, began = 0, slow = 0, frames = 0, t = 0;
const under = () => { if (P < .6) return null; ray.setFromCamera({ x: ptr.x, y: -ptr.y }, cam); const c = ray.intersectObjects(picks.filter(p => p.pick.p.parent.visible), false)[0]; return c ? c.object.pick : null; };
const at = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; }, ours = e => !e.target.closest('a, button, dialog');
addEventListener('pointermove', e => { at(e); if (spin.drag !== null) { spin.v = (e.clientX - spin.drag) * .009; spin.a += spin.v; spin.drag = e.clientX; } else if (e.pointerType === 'mouse') { over = ours(e) ? under() : null; root.classList.toggle('pick', !!over); } }, { passive: true });
addEventListener('pointerdown', e => { if (!ours(e)) return; at(e); down = [e.clientX, e.clientY]; if (kind[Math.round(P)] === 'models' && !under()) { spin.drag = e.clientX; if (e.pointerType === 'mouse') e.preventDefault(); } });
addEventListener('click', e => { if (!ours(e) || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; at(e); const p = under(); if (p) p.b.click(); });
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { spin.drag = null; });

const pose = i => { // where you stand for stop i, and what you look at
  const far = small() ? 1.2 : max(1, 1.5 / cam.aspect);
  if (i === 0) return [V(-1.6, 2.1, 9.5 * (small() ? 1.15 : 1)), V(DOOR.x - .2, 2.9, DOOR.z)];
  if (i === N - 1) return [V(-1.2, 2, Z(i) + 10.5 * far), V(0, 2.9, Z(i))];
  return [V(-side(i) * 2.1, 2.3, Z(i) + 11.4 * far), V(0, 2.55, Z(i))];
};
const shift = i => small() ? [0, i === N - 1 ? .08 : .17] : [side(i) * (i === 0 ? .1 : .19), 0];
const frame = now => {
  if (dead) return; requestAnimationFrame(frame); if (document.hidden || document.querySelector('dialog[open]')) { last = now; return; }
  const real = (now - last) / 1000 || .016, dt = min(.05, real); last = now; t += dt; began ||= now;
  if (now - began > 1500 && real < 3) { slow += min(real, .15); if (++frames >= 6 && slow > .7) { const each = slow / frames; frames = slow = 0; if (each > .024 && dpr > .75) { dpr = max(.7, dpr * (each > .045 ? .6 : .8)); size(); } else if (each > .055) { try { sessionStorage.plain = 1; } catch (e) {} return fail(); } } }
  // each section holds its view while its words are pinned, then travels to the next
  let i = 0; while (i < N - 1 && scrollY >= tops[i + 1][0]) i++;
  const stay = max(0, tops[i][1] - innerHeight) * .55, goal = i >= N - 1 ? N - 1 : i + smooth(clamp((scrollY - tops[i][0] - stay) / max(1, tops[i][1] - stay)));
  P = first ? goal : P + (goal - P) * (1 - exp(-dt * 7)); first = false;
  ptr.sx += (ptr.x - ptr.sx) * (1 - exp(-dt * 5)); ptr.sy += (ptr.y - ptr.sy) * (1 - exp(-dt * 5));
  const k = min(N - 2, floor(P)), u = P - k, inside = P >= .5; hall.visible = !inside; rooms.visible = inside;
  let [p0, l0] = pose(k); const [p1, l1] = pose(k + 1);
  if (k === 0) { // through the doorway, white out, and into the first room
    if (!inside) { const q = smooth(clamp(u * 2)); cam.position.lerpVectors(p0, V(DOOR.x, 1.7, DOOR.z + .4), q); l0.lerp(V(DOOR.x, 1.9, DOOR.z - 6), min(1, q * 1.6)); } else { const q = 1 - (1 - (u - .5) * 2) ** 3; cam.position.lerpVectors(V(p1.x * .3, 2, p1.z + 7), p1, q); l0 = l1; }
  } else { cam.position.lerpVectors(p0, p1, u); l0.lerp(l1, u); cam.position.x += sin(PI * u) * side(k) * 3.4; }
  flash.style.opacity = k === 0 ? clamp(1 - abs(u - .5) * 6.5) : 0;
  cam.position.x += ptr.sx * .5; cam.position.y -= ptr.sy * .25; cam.lookAt(l0);
  const A = shift(k), B = shift(k + 1), s = k === 0 ? (inside ? 1 : 0) : u, fade = k === 0 && !inside ? 1 - smooth(clamp(u * 2)) : 1; cam.setViewOffset(w, h, -lerp(A[0], B[0], s) * w * fade, lerp(A[1], B[1], s) * h * fade, w, h); cam.updateMatrixWorld();
  if (!inside) walker(t, clamp(u * 1.9)); dust.position.set(0, sin(t * .2) * .2, cam.position.z - 9); dust.rotation.y = t * .012;
  build.end.visible = P > N - 1.95;
  build.forEach((r, j) => {
    if (!r) return; const d = j - P, on = d < 1.7 && d > -.62; r.g.visible = on; if (j < N - 1) r.m.visible = on; if (d < 2.2) r.swing.forEach(p => { const m = p.children[1].material; if (m.go) m.go(); }); if (!on) return;
    r.swing.forEach(p => { const me = over && over.p === p; p.lift += ((me ? 1 : 0) - p.lift) * (1 - exp(-dt * 9)); p.position.z = p.base.z + p.lift * .55; p.position.y = p.base.y + sin(t * .6 + p.base.w) * .025; p.rotation.y = lerp(p.base.ry, 0, p.lift * .7) + sin(t * .45 + p.base.w) * .025; });
    if (r.ring) { if (spin.drag === null) { spin.a += dt * .35 + spin.v; spin.v *= .94; } r.ring.rotation.y = spin.a; }
    for (const [a, b] of r.pairs) { b.position.copy(a.position); b.quaternion.copy(a.quaternion); }
  });
  const c = !lite && video.can; if (c) (abs(kind.indexOf('models') - P) < .8 ? c.paused && c.play().catch(() => {}) : c.paused || c.pause());
  gl.render(scene, cam); root.classList.add('ready');
};
if (!lite) { // the can turns on its own screen
  const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none', src: 'video/can.mp4' }); video.can = v;
  v.addEventListener('playing', () => { const m = art('can'); m.go = null; m.map = new T.VideoTexture(v); m.map.encoding = T.sRGBEncoding; m.color.set('#fff'); m.needsUpdate = true; }, { once: true });
}
addEventListener('resize', size); addEventListener('load', measure);
document.fonts.ready.then(() => { size(); requestAnimationFrame(frame); });
})();
