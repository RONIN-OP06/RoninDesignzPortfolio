// node check.mjs: every file the page names exists, and every picture hung in the scene has its button on the page.
import { readFileSync as r, existsSync as e } from 'node:fs';
const page = r('index.html', 'utf8'), scene = r('scene.js', 'utf8'), bad = [];
for (const [, u] of page.matchAll(/(?:src|href|data-video)="(?!https?:|mailto:|#)([^"]+)"/g)) if (!e(u)) bad.push('missing file ' + u);
for (const [, id] of page.matchAll(/href="#([^"]+)"/g)) if (!page.includes(`id="${id}"`)) bad.push('missing section ' + id);
for (const [, f] of scene.slice(scene.indexOf('const hang'), scene.indexOf('const button')).matchAll(/\['([\w-]+)', [\d.]+,/g)) if (!page.includes(`data-art="${f}"`)) bad.push('no button for ' + f);
if (/<script(?![^>]*src=)|<style| style=| on\w+=/.test(page)) bad.push('inline code, which the security header blocks');
console.log(bad.length ? bad.join('\n') : 'ok'); process.exit(bad.length ? 1 : 0);
