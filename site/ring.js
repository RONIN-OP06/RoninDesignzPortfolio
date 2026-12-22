// The emerald ring. The stone is a real round brilliant: 57 facets, and the shader follows each ray of light as it bends in,
// bounces off the facets inside and comes out again. window.makeRing(THREE, renderer, lite) returns the ring, about 2 units tall.
window.makeRing = (T, gl, lite) => {
  const { PI, sin, cos, tan, min, abs } = Math, rad = PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), ring = new T.Group();
  /* ---- The cut: every facet is a plane [normal, distance], stone radius 1, girdle at y = 0 ---- */
  const cut = [], G = .022, facet = (n, from, tilt, up, r, y) => { for (let i = 0; i < n; i++) { const a = (from + i * 360 / n) * rad, t = tilt * rad; cut.push(new T.Vector4(cos(a) * sin(t), up * cos(t), sin(a) * sin(t), r * sin(t) + y * up * cos(t))); } };
  const top = G + .44 * tan(35 * rad); cut.push(new T.Vector4(0, 1, 0, top));
  facet(8, 0, 35, 1, 1, G); facet(8, 22.5, 21, 1, .56 * cos(22.5 * rad), top); facet(16, 11.25, 41, 1, 1, G); facet(8, 0, 40.8, -1, 1, -G); facet(16, 11.25, 42.4, -1, 1, -G);
  const sides = Array.from({ length: 64 }, (_, i) => new T.Vector4(cos(i * PI / 32), 0, sin(i * PI / 32), 1)), all = [...cut, ...sides], P = [], N = [];
  for (const f of all) { // each facet: a big square on its plane, trimmed by every other plane
    const n = V(f.x, f.y, f.z), u = (abs(n.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(n).normalize(), w = n.clone().cross(u); let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => n.clone().multiplyScalar(f.w).addScaledVector(u, a).addScaledVector(w, b));
    for (const g of all) { if (g === f) continue; const d = poly.map(p => p.x * g.x + p.y * g.y + p.z * g.z - g.w), out = []; poly.forEach((p, i) => { const j = (i + 1) % poly.length; if (d[i] <= 1e-7) out.push(p); if ((d[i] < -1e-7 && d[j] > 1e-7) || (d[i] > 1e-7 && d[j] < -1e-7)) out.push(p.clone().lerp(poly[j], d[i] / (d[i] - d[j]))); }); poly = out; }
    for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  const gem = new T.ShaderMaterial({ defines: { FACETS: cut.length, BOUNCES: lite ? 4 : 6 }, uniforms: { cut: { value: cut } },
    vertexShader: `varying vec3 p, n, eye; void main() { p = position; n = normal; eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec4 cut[FACETS]; uniform mat4 modelMatrix; varying vec3 p, n, eye;
      float lamp(vec3 d, vec3 at, float size) { return smoothstep(size - .05, size + .03, dot(d, normalize(at))); }
      vec3 room(vec3 l) { // the light around the ring
        vec3 d = normalize(mat3(modelMatrix) * l); float s = .10 + .30 * smoothstep(-.3, 1., d.y);
        s += 5. * lamp(d, vec3(-.5, .8, .6), .93) + 3.4 * lamp(d, vec3(.8, .55, .5), .95) + 2.6 * lamp(d, vec3(.1, .9, -.6), .94) + 2.2 * lamp(d, vec3(-.9, .15, .1), .96) + 1.8 * lamp(d, vec3(.25, .12, 1.), .975) + 1.5 * lamp(d, vec3(.9, .2, -.5), .96);
        return vec3(.93, 1., .98) * s; }
      float schlick(float c, float r0) { return r0 + (1. - r0) * pow(1. - c, 5.); }
      void main() {
        const float ior = 1.62; vec3 v = normalize(p - eye), m = normalize(n), o = p, tint = vec3(2.9, .42, 1.75); float f = schlick(max(0., -dot(v, m)), .07);
        vec3 col = room(reflect(v, m)) * f, d = refract(v, m, 1. / ior), left = vec3(1. - f);
        for (int b = 0; b < BOUNCES; b++) {
          float t = 9.; vec3 h = m; for (int i = 0; i < FACETS; i++) { float k = dot(d, cut[i].xyz); if (k > 1e-4) { float s = (cut[i].w - dot(o, cut[i].xyz)) / k; if (s < t && s > -1e-3) { t = s; h = cut[i].xyz; } } }
          t = max(t, 0.); o += d * t; left *= exp(-tint * t * .62); vec3 q = refract(d, -h, ior);
          if (dot(q, q) > 0.) { float r = schlick(dot(q, h), .07); col += left * (1. - r) * room(q); left *= r; }
          d = reflect(d, h);
        }
        gl_FragColor = vec4(col + left * vec3(.02, .3, .1), 1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  const R = .54, stone = new T.Mesh(geo, gem); stone.scale.setScalar(R); stone.position.y = 1.3; ring.add(stone);

  /* ---- The gold: a wide band with a stepped edge, a collar, and four flat claws ---- */
  const sky = document.createElement('canvas'); sky.width = 1024; sky.height = 512; { // what the gold reflects: a soft studio, light above and dark cards between the lamps
    const c = sky.getContext('2d'), l = c.createLinearGradient(0, 0, 0, 512); [[0, '#e8e4dc'], [.3, '#8f8d8a'], [.5, '#4a4b4f'], [.56, '#1c1d21'], [.8, '#3a3631'], [1, '#6b6358']].forEach(([a, b]) => l.addColorStop(a, b)); c.fillStyle = l; c.fillRect(0, 0, 1024, 512); c.filter = 'blur(14px)';
    for (const [x, y, w, h, k] of [[60, 60, 70, 300, '#fff'], [250, 110, 26, 260, '#fff'], [330, 40, 120, 130, '#fff'], [520, 90, 60, 280, '#fff6e6'], [690, 130, 24, 240, '#fff'], [800, 50, 130, 150, '#fff'], [170, 60, 50, 330, '#0c0c0e'], [450, 180, 44, 220, '#0c0c0e'], [610, 60, 46, 330, '#0c0c0e'], [950, 120, 40, 260, '#0c0c0e'], [380, 400, 300, 30, '#d8c8a8']]) { c.fillStyle = k; c.fillRect(x, y, w, h); }
  }
  const tex = new T.CanvasTexture(sky); tex.mapping = T.EquirectangularReflectionMapping; tex.encoding = T.sRGBEncoding; const pm = new T.PMREMGenerator(gl), studio = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
  const gold = new T.MeshStandardMaterial({ color: '#ffc861', roughness: .13, metalness: 1, envMap: studio, envMapIntensity: 1.75 }), add = (g, x = 0, y = 0, z = 0) => { const m = new T.Mesh(g, gold); m.position.set(x, y, z); ring.add(m); return m; };
  const turn = (pts, steps, seg) => new T.LatheGeometry(new T.CatmullRomCurve3([...pts, pts[0]].map(p => V(p[0], p[1], 0)), false, 'catmullrom', .35).getPoints(steps).map(p => new T.Vector2(p.x, p.y)), seg);
  const half = [[.665, 0], [.668, .12], [.685, .2], [.725, .225], [.757, .205], [.768, .168], [.79, .15], [.822, .11], [.834, .05]], band = turn([...half, [.836, 0], ...half.slice(1).reverse().map(([x, y]) => [x, -y])], 110, lite ? 128 : 224); band.rotateX(PI / 2);
  { const p = band.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - .34 * T.MathUtils.smoothstep(p.getY(i), -.3, .8))); }   // slimmer at the shoulders
  band.setIndex([...band.index.array].reverse()); band.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; });   // the profile runs the other way round, so face it outwards
  add(band); add(turn([[.02, -.06], [.15, -.06], [.178, -.045], [.186, 0], [.2, .045], [.19, .068], [.16, .07], [.02, .05]], 60, 72), 0, .86, 0);
  for (let q = 0; q < 4; q++) {
    const a = q * PI / 2, arm = new T.Group(); arm.rotation.y = a; ring.add(arm); const from = V(.15, .88, 0), to = V(R * 1.045, 1.3, 0), long = from.distanceTo(to);
    const bar = new T.Mesh(new T.CapsuleGeometry(.05, long, 12, 32), gold); bar.position.copy(from).lerp(to, .5); bar.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize()); bar.scale.set(.62, 1, 1.25); arm.add(bar);
    const claw = new T.Mesh(new T.CapsuleGeometry(.047, .07, 14, 32), gold); claw.position.set(R * 1.01, 1.345, 0); claw.rotation.z = .85; claw.scale.z = 1.25; arm.add(claw);
  }
  return ring;
};
