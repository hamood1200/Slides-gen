#!/usr/bin/env node
// Arabic social post for a finished deck: one 1080×1350 image and the post text.
//   node tools/post.mjs ./<slug>
// Needs the built Arabic deck (./<slug>/out/<slug>-ar.html). Reads the "post" block in deck.json:
//   "post": {
//     "body": "تشرح الشرائح ... (one paragraph, humanized, what is inside + where it comes from)",
//     "line": "short line under the image title (optional, defaults to the cover subtitle)",
//     "headline": "image headline (optional, defaults to 'شرائح ' + cover title)",
//     "slides": [12, 24],           // two body slides shown behind the cover (optional)
//     "color": "#0E5B36",           // ground colour (optional, picked from the discipline)
//     "url": "najdeah.com/free/<slug>/"  // optional, defaults to this
//   }
// Writes <slug>-post.png and <slug>-post.txt next to the built deck.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const dir = resolve(process.argv[2] || '');
if (!process.argv[2] || !existsSync(join(dir, 'deck.json'))) { console.error('usage: node tools/post.mjs ./<slug>   (folder holding deck.json)'); process.exit(1); }
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const deck = JSON.parse(readFileSync(join(dir, 'deck.json'), 'utf8'));
const slug = deck.slug;
// Same rule as build.mjs: decks inside this repo build to out/<slug>/, anywhere else to <deck>/out/.
const out = dir.startsWith(join(ROOT, 'decks')) ? join(ROOT, 'out', slug) : join(dir, 'out');
const html = join(out, `${slug}-ar.html`);
if (!existsSync(html)) { console.error(`build the Arabic deck first: ${html} is missing`); process.exit(1); }
const p = deck.post || {};
if (!p.body) console.warn('  deck.json has no post.body; the post text will miss its middle paragraph');

const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!CHROME) { console.error('Google Chrome not found; set CHROME=/path/to/chrome'); process.exit(1); }
const shot = (url, png, size) => {
  const prof = mkdtempSync(join(tmpdir(), 'slides-chrome-'));
  try {
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${prof}`,
      '--allow-file-access-from-files', '--virtual-time-budget=20000', `--window-size=${size}`, `--screenshot=${png}`, url], { stdio: 'ignore' });
  } finally { rmSync(prof, { recursive: true, force: true }); }
};

const deckHtml = readFileSync(html, 'utf8');
const count = (deckHtml.match(/class="slide /g) || []).length;
const langs = deck.languages || ['ar'];
const both = langs.includes('ar') && langs.includes('en');
const ar = v => (typeof v === 'string' ? v : v?.ar) || '';
const title = ar(deck.cover?.title);
const url = (p.url || `najdeah.com/free/${slug}/`).replace(/^https?:\/\//, '');

// Pages behind the headline: the cover in front, two body slides behind it.
const pick = p.slides || [Math.round(count * 0.4), Math.round(count * 0.75)];
const pages = [1, ...pick].map(n => {
  const png = join(out, `${slug}-post-s${n}.png`);
  shot(pathToFileURL(html).href + '#slide=' + n, png, '1920,1080');
  return png;
});

const colors = { solar: '#0B4FD1', electrical: '#0E5B36', energy: '#0A2540', business: '#0A2540', 'project-management': '#0A2540', mechanical: '#5B0F42', civil: '#5B0F42', structural: '#5B0F42' };
const bg = p.color || colors[deck.discipline] || '#0A2540';
const headline = p.headline || `شرائح ${title}`;
const line = p.line || ar(deck.cover?.subtitle);
const chips = [`${count} شريحة`, both ? 'عربي و English' : 'PDF'];
const f = rel => pathToFileURL(join(ROOT, rel)).href;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap");
@font-face{font-family:"Madani";src:url("${f('brand/fonts/madani-arabic-demo-black.otf')}");font-weight:900;unicode-range:U+0-2F,U+3A-10FFFF}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;overflow:hidden}
body{background:${bg};color:#fff;font-family:"IBM Plex Sans Arabic",sans-serif;position:relative;
 background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:54px 54px}
.top{position:absolute;top:56px;right:70px;left:70px;display:flex;justify-content:space-between;align-items:center}
.logo{height:120px}
h1{position:absolute;top:225px;right:70px;left:70px;font-family:"Madani","IBM Plex Sans Arabic";font-weight:900;font-size:80px;line-height:1.25;text-wrap:balance}
.stage{position:absolute;top:470px;left:0;right:0;height:520px}
.pg{position:absolute;width:640px;border-radius:10px;box-shadow:0 30px 60px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.08);background:#fff}
.a{left:220px;top:110px;transform:rotate(-3deg);z-index:3}
.b{left:420px;top:30px;transform:rotate(5deg);z-index:2}
.c{left:60px;top:20px;transform:rotate(-9deg);z-index:1;filter:brightness(.92)}
.foot{position:absolute;bottom:60px;right:70px;left:70px}
.free{display:inline-block;background:#F5C518;color:#16181C;font-weight:700;font-size:28px;padding:8px 22px;border-radius:8px;margin-bottom:18px}
h2{font-size:36px;font-weight:700;line-height:1.3;margin-bottom:18px}
.chips{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:26px}
.chips span{border:2px solid rgba(255,255,255,.4);border-radius:40px;padding:5px 18px;font-size:24px;font-weight:500}
.url{direction:ltr;text-align:right;font-size:32px;font-weight:600;color:#F5C518;letter-spacing:.3px}
</style></head><body>
<div class="top"><img class="logo" src="${f('brand/logo/logo-white.png')}"></div>
<h1>${esc(headline)}</h1>
<div class="stage"><img class="pg c" src="${pathToFileURL(pages[2]).href}"><img class="pg b" src="${pathToFileURL(pages[1]).href}"><img class="pg a" src="${pathToFileURL(pages[0]).href}"></div>
<div class="foot"><div class="free">مجاناً · بدون تسجيل</div><h2>${esc(line)}</h2>
<div class="chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div><div class="url">${esc(url.replace(/\/$/, ''))}</div></div>
</body></html>`;
const postHtml = join(out, `${slug}-post.html`);
writeFileSync(postHtml, page);
const png = join(out, `${slug}-post.png`);
shot(pathToFileURL(postHtml).href, png, '1080,1350');
for (const s of pages) rmSync(s, { force: true });

const size = both ? `${count} شريحة بالعربية والإنجليزية` : `${count} شريحة`;
const text = [`ملف مجاني للتحميل: شرائح ${title}، ${size}.`, p.body || '', `التحميل مباشر، دون تسجيل:\n${url}`].filter(Boolean).join('\n\n') + '\n';
writeFileSync(join(out, `${slug}-post.txt`), text);
console.log(png);
console.log(join(out, `${slug}-post.txt`));
