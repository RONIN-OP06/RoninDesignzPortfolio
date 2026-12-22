"""Sculpts the walking figure for the entrance and writes site/figure.bin (scene.js reads it).
Run: /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/figure.py
A smooth body is grown from measured shapes (metres, 1.8 m tall, facing +z, y up), then turned into one skinned mesh."""
import bpy, numpy as np, struct, pathlib, openvdb
# bone: parent, joint position. Left is +x; every limb is mirrored.
B = [('hips', -1, (0, .95, 0)), ('spine', 0, (0, 1.10, 0)), ('chest', 1, (0, 1.26, 0)), ('neck', 2, (0, 1.49, -.012)), ('head', 3, (0, 1.60, .005))]
for s in (1, -1):
    b = len(B)
    B += [('arm', 2, (s*.182, 1.42, -.01)), ('fore', b, (s*.232, 1.13, -.015)), ('hand', b+1, (s*.258, .885, .03)), ('thigh', 0, (s*.088, .92, 0)), ('shin', b+3, (s*.094, .505, .004)), ('foot', b+4, (s*.098, .085, -.012)), ('toe', b+5, (s*.108, .025, .095))]
H = .005; lo = np.array([-.36, -.02, -.22]); n = np.array([145, 372, 90])
X, Y, Z = np.meshgrid(*[np.arange(c, dtype='f4')*H + l for c, l in zip(n, lo)], indexing='ij')
def cone(a, ra, b, rb):
    a, b = np.array(a), np.array(b); d = b - a; t = np.clip(((X-a[0])*d[0] + (Y-a[1])*d[1] + (Z-a[2])*d[2]) / (d@d), 0, 1)
    return np.sqrt((X-a[0]-t*d[0])**2 + (Y-a[1]-t*d[1])**2 + (Z-a[2]-t*d[2])**2) - (ra + (rb-ra)*t)
def ball(c, r):
    x, y, z = X-c[0], Y-c[1], Z-c[2]; k0 = np.sqrt((x/r[0])**2 + (y/r[1])**2 + (z/r[2])**2); k1 = np.sqrt((x/r[0]**2)**2 + (y/r[1]**2)**2 + (z/r[2]**2)**2)
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def join(a, b, k): h = np.maximum(k - np.abs(a-b), 0)/k; return np.minimum(a, b) - h*h*k*.25
near = [None]*len(B)   # distance to each bone's own shapes, for the skin weights
def part(bone, k, d, body=None):
    near[bone] = d if near[bone] is None else np.minimum(near[bone], d); return d if body is None else join(body, d, k)
t = part(1, 0, ball((0, 1.09, .002), (.116, .15, .082))); t = part(2, .07, ball((0, 1.27, -.004), (.143, .185, .1)), t); t = part(0, .07, ball((0, .955, -.004), (.143, .1, .094)), t)
t = part(2, .06, cone((-.13, 1.425, -.015), .048, (.13, 1.425, -.015), .048), t); t = part(3, .05, cone((0, 1.44, -.018), .056, (0, 1.60, .008), .05), t)
for s in (1, -1):
    t = part(2, .04, ball((s*.068, 1.345, .058), (.072, .052, .038)), t); t = part(2, .05, ball((s*.085, 1.33, -.07), (.058, .09, .032)), t); t = part(2, .05, cone((0, 1.525, -.02), .036, (s*.13, 1.44, -.02), .034), t); t = part(0, .04, ball((s*.066, .90, -.052), (.072, .08, .062)), t)
h = part(4, 0, ball((0, 1.712, -.006), (.075, .09, .094))); h = part(4, .035, ball((0, 1.655, .034), (.053, .078, .056)), h); h = part(4, .03, cone((-.022, 1.612, .055), .02, (.022, 1.612, .055), .02), h); h = part(4, .02, ball((0, 1.603, .07), (.02, .016, .016)), h)
h = part(4, .014, cone((0, 1.695, .088), .008, (0, 1.665, .106), .0115), h); h = part(4, .02, cone((-.03, 1.71, .078), .012, (.03, 1.71, .078), .012), h)
for s in (1, -1): h = part(4, .012, ball((s*.076, 1.678, -.004), (.008, .031, .018)), h)
body = join(t, h, .03); legs = []
for i, s in enumerate((1, -1)):
    b = 5 + i*7; q = lambda x, y, z: (s*x, y, z)
    a = part(b, 0, cone(q(.182, 1.415, -.01), .046, q(.232, 1.13, -.015), .036)); a = part(b, .04, ball(q(.19, 1.395, -.008), (.049, .075, .053)), a); a = part(b, .03, ball(q(.207, 1.27, .008), (.038, .085, .042)), a)
    a = part(b+1, .03, cone(q(.232, 1.13, -.015), .036, q(.258, .895, .028), .0225), a); a = part(b+1, .03, ball(q(.238, 1.06, -.002), (.041, .085, .043)), a)
    a = part(b+2, .02, ball(q(.261, .835, .036), (.0165, .058, .037)), a)
    for z, l in ((-.012, .06), (.012, .073), (.034, .078), (.056, .07)): f = q(.262, .80, z+.012); m = q(.258, .80-l*.55, z+.016); a = part(b+2, .008, cone(f, .0098, m, .0088), a); a = part(b+2, .006, cone(m, .0088, q(.247, .80-l, z+.022), .0072), a)
    a = part(b+2, .014, cone(q(.254, .86, .058), .0135, q(.247, .80, .086), .0095), a)
    l = part(b+3, 0, cone(q(.088, .915, 0), .08, q(.094, .51, .006), .05)); l = part(b+3, .05, ball(q(.095, .72, .025), (.066, .17, .06)), l); l = part(b+4, .035, cone(q(.094, .505, .004), .049, q(.098, .10, -.014), .031), l); l = part(b+4, .04, ball(q(.099, .37, -.03), (.047, .115, .045)), l); l = part(b+4, .02, ball(q(.094, .505, .036), (.03, .036, .02)), l)
    l = part(b+5, .035, cone(q(.098, .115, -.018), .027, q(.098, .036, -.034), .028), l); l = part(b+5, .035, cone(q(.099, .032, -.034), .029, q(.107, .029, .08), .027), l); l = part(b+5, .04, cone(q(.093, .08, .01), .026, q(.098, .04, .07), .026), l); l = part(b+5, .03, cone(q(.098, .085, -.01), .032, q(.106, .034, .085), .025), l); l = part(b+5, .02, cone(q(.09, .026, .07), .024, q(.125, .024, .065), .021), l)
    l = part(b+6, .02, cone(q(.09, .022, .09), .022, q(.096, .015, .155), .015), l); l = part(b+6, .02, cone(q(.128, .02, .08), .019, q(.134, .013, .125), .012), l); l = part(b+6, .015, cone(q(.108, .02, .09), .02, q(.114, .014, .148), .013), l)
    body = join(body, a, .004 + .05*np.clip((Y-1.33)/.06, 0, 1)); legs.append(l)
both = join(legs[0], legs[1], .006); body = join(body, both, .006 + .055*np.clip((Y-.80)/.06, 0, 1)); body = np.maximum(body, .003 - Y)   # flat soles
g = openvdb.FloatGrid(1.); g.copyFromArray(body.astype('f4')); pts, quads = g.convertToQuads(isovalue=0.)
assert body[0].min() > 0 and body[-1].min() > 0
me = bpy.data.meshes.new('f'); me.from_pydata((pts*H + lo).tolist(), [], quads[:, ::-1].tolist()); ob = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .4; m.iterations = 2; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 18000/(2*len(quads))); m = ob.modifiers.new('t', 'TRIANGULATE')
me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); co = np.empty(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); tri = np.empty(len(me.polygons)*3, 'i4'); me.polygons.foreach_get('vertices', tri)
v = co[tri.reshape(-1, 3)]; vol = np.einsum('ij,ij->i', v[:, 0], np.cross(v[:, 1], v[:, 2])).sum()/6
if vol < 0: tri = tri.reshape(-1, 3)[:, ::-1].ravel()
ix = np.clip(np.rint((co-lo)/H).astype(int), 0, n-1); D = np.stack([d[ix[:, 0], ix[:, 1], ix[:, 2]] for d in near], 1); W = np.exp(-(D - D.min(1, keepdims=True))/.014)
side = np.array([0]*5 + [1]*7 + [-1]*7); W[(side*co[:, :1] < -.004) & (side != 0)] = 0   # a left bone never pulls the right side
top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w = np.rint(w/w.sum(1, keepdims=True)*255).astype('u1')
assert len(co) < 65536
out = struct.pack('<3I', len(B), len(co), len(tri)) + np.array([[p, *c] for _, p, c in B], 'f4').tobytes() + np.rint(co*16000).astype('<i2').tobytes(); out += b'\0'*(-len(out) % 4)
out += top.astype('u1').tobytes() + w.tobytes() + tri.astype('<u2').tobytes(); p = pathlib.Path(__file__).parent.parent/'site/figure.bin'; p.write_bytes(out); print('## verts', len(co), 'tris', len(tri)//3, 'volume', abs(vol), 'bytes', len(out))
