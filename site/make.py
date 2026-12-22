#!/usr/bin/env python3
"""Writes index.html. To add a picture: put a .webp in art/, add a line below, run ./make.py."""
import subprocess, html, pathlib
here = pathlib.Path(__file__).parent
A = lambda f, t: (f, t, None)
ROOMS = [
 ('hands', 'Hands', 'Eleven studies in pen and pencil.', [
  A('hand-01', 'Open hand, pencil and pen'), A('hand-02', 'Reaching hand, pen'), A('hand-03', 'Hand holding a stone, pen'), A('hand-04', 'Hands making a cup, pen'), A('hand-05', 'Hand and smoke, pen'),
  A('hand-06', 'Hands and roots, pen'), A('hand-07', 'Hands and roots, before the ink'), A('hand-08', 'Child in cupped hands, pencil'), A('hand-09', 'Child in cupped hands, detail'), A('hand-10', 'Child in cupped hands, in progress'), A('hand-11', 'Child in cupped hands, first pass')]),
 ('manga', 'Streamers', 'Pages from a manga, drawn by hand.', [A(f'manga-{n}', 'Streamers, opening page' if n == 0 else f'Streamers, page {n}') for n in range(7)]),
 ('paint', 'Paint and ink', 'Paintings, places that do not exist, and a self-portrait with the strings showing. I take commissions.', [
  A('bias-self', 'Bias Self, self-portrait'), A('street', 'Street, white on black'), A('moonlight', 'Moonlight, painting'), A('sunset', 'Sunset, painting'), A('stairs', 'Stairs, perspective study in pen'), A('cove', 'Cove, digital painting'), A('monster', 'Creature sketch')]),
 ('models', '3D models', 'Modelled and rendered in Blender. The bunk bed was for The Makers Shed, a carpentry company in Durbanville. Drag the ring to turn it.', [
  ('can', 'Red Bull can, animation', 'video/can.mp4'), ('ring', 'Emerald ring, animation', 'video/ring.mp4'), A('doorway', 'Doorway'), A('bed-1', 'Bunk bed for The Makers Shed'), A('bed-2', 'Bunk bed, from above'), A('bed-3', 'Bunk bed in wood'),
  A('cupboard-1', 'Cupboard'), A('cupboard-2', 'Cupboard with glass doors'), A('cupboard-3', 'Cupboard, handle detail'), A('cupboard-4', 'Cupboard, before materials'), A('shelf-1', 'Bookshelf, painted'), A('shelf-2', 'Bookshelf, wood'), A('grinder', 'Inside a grinder')]),
 ('software', 'Software', 'I also build engineering tools, study software and a physics game. They live on their own site, Ikarus, and you can try them there.', [
  A('shot-unaforge', 'Unaforge, a stress simulation'), A('shot-kunektor', 'Kunektor, a circuit and its waveform'), A('shot-game', 'Physics Playground'), A('shot-bench', 'The NGI Bench')]),
]
def size(f):
    return subprocess.run(['magick', 'identify', '-format', '%w %h', str(here / f'art/{f}.webp')], capture_output=True, text=True, check=True).stdout.split()
def item(f, t, v):
    w, h = size(f); t = html.escape(t)
    return f'        <li><button type="button" data-art="{f}"{f" data-video={chr(34)}{v}{chr(34)}" if v else ""}><img src="art/{f}.webp" alt="{t}" width="{w}" height="{h}" loading="lazy"></button></li>'
def room(i, k, title, text, arts):
    more = {'software': '      <a class="go" href="https://ikarus-studio.pages.dev/?from=portfolio">Open Ikarus</a>\n', 'paint': '      <a class="go" href="mailto:ronindesignz123@gmail.com?subject=Art%20commission">Commission art</a>\n'}.get(k, '')
    return f'''  <section class="room" id="{k}" data-stop="{k}">
    <div class="words">
      <h2>{title}</h2>
      <p>{text}</p>
{more}      <button type="button" class="{'quiet' if more else 'go'} all">See all {len(arts)}</button>
    </div>
    <ul class="wall">
''' + '\n'.join(item(*a) for a in arts) + '\n    </ul>\n  </section>'
page = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ronin Beerwinkel | Drawing, 3D and software</title>
<meta name="description" content="Drawings, manga, paintings, 3D models and software by Ronin Beerwinkel, Cape Town. Open to art commissions.">
<meta name="theme-color" content="#0b0d10">
<link rel="canonical" href="https://ronindesignz.netlify.app/">
<meta property="og:title" content="Ronin Beerwinkel">
<meta property="og:description" content="Drawings, manga, paintings, 3D models and software. Open to art commissions.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ronindesignz.netlify.app/img/share.jpg">
<link rel="icon" type="image/svg+xml" href="img/icon.svg">
<link rel="preload" href="fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
<script src="live.js"></script>
<script defer src="vendor/three.min.js"></script>
<script defer src="viewer.js"></script>
<script defer src="ring.js"></script>
<script defer src="figure.js"></script>
<script defer src="scene.js"></script>
</head>
<body>
<header>
  <a class="name" href="#top">Ronin Beerwinkel</a>
  <nav aria-label="Site"><a href="#hands">Drawing</a><a href="#models">3D</a><a href="#software">Software</a><a href="#contact">Contact</a></nav>
</header>
<main>
  <section class="hero" id="top" data-stop="door">
    <div class="words">
      <h1>I draw it, model it, then build it.</h1>
      <p>Ronin Beerwinkel. Drawing, 3D and software, from Cape Town.</p>
      <a class="go" href="#hands">Come in</a>
    </div>
    <img class="door" src="art/doorway.webp" alt="A small figure walking towards a tall, bright doorway." width="1080" height="1080">
  </section>
''' + '\n'.join(room(i, *r) for i, r in enumerate(ROOMS)) + '''
  <section class="contact" id="contact" data-stop="out">
    <div class="words">
      <h2>Work with me</h2>
      <p>I am open to art commissions, freelance projects and full-time work.</p>
      <div class="ways"><a class="go" href="mailto:ronindesignz123@gmail.com">Email me</a><a class="quiet" href="mailto:ronindesignz123@gmail.com?subject=Art%20commission">Commission art</a><a class="quiet" href="https://wa.me/27657365099">WhatsApp</a><a class="quiet" href="resume/Ronin-Beerwinkel-CV.pdf">Read my CV</a></div>
      <p class="plain">ronindesignz123@gmail.com<br>+27 65 736 5099</p>
    </div>
  </section>
</main>
<dialog class="viewer" aria-label="Picture viewer">
  <figure><div class="hold"></div><figcaption><span class="title"></span> <span class="count"></span></figcaption></figure>
  <button type="button" class="shut" aria-label="Close">&times;</button><button type="button" class="step back" aria-label="Previous">&#8592;</button><button type="button" class="step next" aria-label="Next">&#8594;</button>
</dialog>
</body>
</html>
'''
(here / 'index.html').write_text(page)
