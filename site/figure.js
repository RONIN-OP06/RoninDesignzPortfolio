// The person walking to the door. The body comes from figure.bin (sculpted by tools/figure.py); the walk is worked out here,
// step by step, so the feet stay where they land. window.makeFigure(THREE, matcap, light) returns { group, walk(metres) }.
window.makeFigure = (T, matcap, light) => {
  const { sin, cos, exp, max, PI } = Math, group = new T.Group(), api = { group, walk: () => {} };
  fetch('figure.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(buf => {
    const [nb, nv, ni] = new Uint32Array(buf, 0, 3); let o = 12; const head = new Float32Array(buf, o, nb * 4); o += nb * 16;
    const at = new Float32Array(new Int16Array(buf, o, nv * 3)).map(v => v / 16000); o += nv * 6; o += -o & 3;
    const si = new Uint8Array(buf, o, nv * 4); o += nv * 4; const sw = new Uint8Array(buf, o, nv * 4); o += nv * 4;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, o, ni), 1)); g.computeVertexNormals();
    const b = Array.from({ length: nb }, () => new T.Bone()); b.forEach((x, i) => { const [p, X, Y, Z] = head.subarray(i * 4, i * 4 + 4); if (p < 0) x.position.set(X, Y, Z); else { x.position.set(X - head[p * 4 + 1], Y - head[p * 4 + 2], Z - head[p * 4 + 3]); b[p].add(x); } });
    const body = new T.SkinnedMesh(g, new T.MeshMatcapMaterial({ matcap, fog: false })); body.add(b[0]); body.updateMatrixWorld(true); const bones = new T.Skeleton(b); body.bind(bones); body.frustumCulled = false; group.add(body);
    // the shadow is the same body pressed flat onto the floor, away from the light in the doorway
    const flat = new T.MeshBasicMaterial({ color: '#04060a', fog: false, side: T.DoubleSide }); flat.onBeforeCompile = s => { s.uniforms.lamp = { value: light }; s.vertexShader = 'uniform vec3 lamp;\n' + s.vertexShader.replace('#include <project_vertex>', 'vec4 q = modelMatrix * vec4(transformed, 1.); q.xyz = lamp + (q.xyz - lamp) * lamp.y / (lamp.y - max(q.y, 0.)); q.y = .02; vec4 mvPosition = viewMatrix * q; gl_Position = projectionMatrix * mvPosition;'); };
    const shade = new T.SkinnedMesh(g, flat); shade.bind(bones, body.bindMatrix); shade.frustumCulled = false; group.add(shade);
    const [hips, spine, chest, neck, top] = b, bump = (x, c, w) => { const d = Math.atan2(sin(x - c), cos(x - c)); return exp(-d * d / (w * w)); }, rest = head[2];
    api.walk = s => {
      const a = s / 1.38 * 2 * PI; let low = 9;   // one full cycle, left and right, covers 1.38 m
      for (const [k, ph] of [[5, a], [12, a + PI]]) {
        const hip = .40 * cos(ph) + .06, knee = .07 + .13 * bump(ph, .6, .5) + .98 * bump(ph, 4.35, .8), foot = .16 * bump(ph, 0, .7) - .34 * bump(ph, 3.45, .5) + .05, bend = .30 * bump(ph, 2.95, .5), lean = hip - knee + foot;
        b[k + 3].rotation.x = -hip; b[k + 4].rotation.x = knee; b[k + 5].rotation.x = -foot; b[k + 6].rotation.x = -bend;
        const sw = -cos(ph), side = k === 5 ? 1 : -1; b[k].rotation.set(-.36 * sw + .04, 0, side * .03); b[k + 1].rotation.set(-.24 - .2 * max(0, sw), 0, 0); b[k + 2].rotation.set(-.12, 0, side * -.05);
        const ankle = -.415 * cos(hip) - .42 * cos(hip - knee); for (const [z, y] of [[-.05, -.085], [.11, -.085], [.15, -.085]]) low = Math.min(low, ankle + y * cos(lean) + z * sin(lean));   // heel, ball, toe
      }
      hips.position.y = .03 - low; hips.rotation.set(.03, .09 * cos(a), .03 * sin(a)); hips.position.x = -.018 * sin(a); spine.rotation.set(.02, -.07 * cos(a), -.03 * sin(a)); chest.rotation.y = -.1 * cos(a); neck.rotation.set(.05, .04 * cos(a), 0); top.rotation.set(-.06, .04 * cos(a), 0);
    };
    api.walk(0);
  }).catch(e => console.error('figure', e));
  return api;
};
