#!/usr/bin/env node
// Phase 5 visual finish gate (master-fibrous-sites). Needs: npm i -D playwright && npx playwright install chromium
// Usage: node finish_gate.mjs <url> [<url> ...] [--wrap=".wrap"] [--section="section"] [--nav="nav"]
//        [--tokens="--color-ink,--color-paper"] [--out=evidence] [--allow-mobile-canvas]
// Exit code 0 = GATE: PASS, 1 = GATE: OPEN, 2 = GATE: ERROR (checks did not run).
import fs from 'node:fs';
let chromium;
import { createRequire } from 'node:module';
import path from 'node:path';
try { ({ chromium } = createRequire(path.join(process.cwd(), 'noop.js'))('playwright')); }
catch { try { ({ chromium } = await import('playwright')); } catch {} }
if (!chromium) try { throw 0; }
catch { console.log('GATE: ERROR playwright is not installed (npm i -D playwright && npx playwright install chromium)'); process.exit(2); }

const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.length ? v.join('=') : true]; }));
const urls = args.filter(a => !a.startsWith('--'));
if (!urls.length) { console.log('GATE: ERROR no URL given'); process.exit(2); }
const WRAP = opt.wrap || '.wrap', SECTION = opt.section || 'section', NAV = opt.nav || 'nav';
const TOKENS = (opt.tokens || '').split(',').map(s => s.trim()).filter(Boolean);
const OUT = opt.out || 'evidence'; fs.mkdirSync(OUT, { recursive: true });
const VP = [['1440', 1440, 900], ['820', 820, 1180], ['390', 390, 844], ['320', 320, 700]];
const fails = [], tokenSets = new Map();

const b = await chromium.launch();
for (const url of urls) {
  const slug = (new URL(url).pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home');
  for (const [name, w, h] of VP) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
    const p = await ctx.newPage(); const errs = [], bad = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    p.on('response', r => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await p.goto(url, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
    const F = (ok, msg) => { if (!ok) fails.push(`[${slug} ${name}] ${msg}`); };
    const r = await p.evaluate(({ WRAP, SECTION, TOKENS, NAV }) => {
      const W = innerWidth, o = {};
      o.hscroll = document.documentElement.scrollWidth > W;
      o.edges = [...document.querySelectorAll(WRAP)].filter(e => e.offsetParent).map(e => { const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return [Math.round(b.left + parseFloat(cs.paddingLeft)), Math.round(W - b.right + parseFloat(cs.paddingRight))]; });
      o.clipped = [...document.querySelectorAll('h1,h2,h3,h4,button,.btn,a[class*=btn],nav a')].filter(e => e.offsetParent).filter(e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); const clipsX = s.overflowX !== 'visible', clipsY = s.overflowY !== 'visible'; return (clipsX && e.scrollWidth > e.clientWidth + 2) || (clipsY && e.scrollHeight > e.clientHeight + 2) || b.right > W + 1 || b.left < -1; }).map(e => e.textContent.trim().slice(0, 40));
      o.empty = [...document.querySelectorAll(SECTION)].filter(s => s.offsetHeight < 50).length;
      o.unstyled = getComputedStyle(document.body).fontFamily.replace(/"/g, '').trim().toLowerCase() === 'times new roman';
      const cs = getComputedStyle(document.documentElement);
      o.tokens = TOKENS.map(k => `${k}:${cs.getPropertyValue(k).trim()}`).join('|') + '|font:' + getComputedStyle(document.body).fontFamily;
      o.missingTokens = TOKENS.filter(k => !cs.getPropertyValue(k).trim());
      o.inlineColour = [...document.querySelectorAll('[style]')].filter(e => /(^|;)\s*(color|background(-color)?|border-color)\s*:\s*(#|rgb|hsl)/i.test(e.getAttribute('style'))).length;
      o.canvases = [...document.querySelectorAll('canvas')].filter(c => c.offsetParent && c.clientWidth).map(c => ({ ratio: +(c.width / c.clientWidth).toFixed(2), mobileOk: c.hasAttribute('data-allow-mobile') }));
      // text contrast: every visible element with its own text node
      const parse = c => { const m = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return { rgb: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
      const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const bgOf = e => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') return null; const c = parse(s.backgroundColor); if (c.a >= .9) return c.rgb; } return [255, 255, 255]; };
      o.lowContrast = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!e.offsetParent || ['SCRIPT', 'STYLE', 'SVG', 'svg', 'CANVAS'].includes(e.tagName)) continue;
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
        const s = getComputedStyle(e); if (+s.opacity < .5 || s.visibility === 'hidden') continue;
        const bg = bgOf(e); if (!bg) continue;
        const fg = parse(s.color); const [hi, lo] = [lum(fg.rgb), lum(bg)].sort((p, q) => q - p); const ratio = (hi + .05) / (lo + .05);
        const size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5) - 0.05) o.lowContrast.push(`"${e.textContent.trim().slice(0, 28)}" ${ratio.toFixed(2)}:1`);
      }
      // nav: links must sit on one row (or be collapsed behind a toggle)
      const nav = document.querySelector(NAV);
      if (nav) { const links = [...nav.querySelectorAll('a')].filter(a => a.offsetParent && a.getBoundingClientRect().width);
        const boxes = links.map(a => a.getBoundingClientRect()).sort((p, q) => p.top - q.top);
        let rows = 0, rowTop = -Infinity;
        for (const r of boxes) { if (r.top - rowTop > Math.min(r.height, 24) * 0.5) { rows++; rowTop = r.top; } }
        o.navRows = rows; o.navHeight = Math.round(nav.getBoundingClientRect().height); }
      return o;
    }, { WRAP, SECTION, TOKENS, NAV });
    F(!r.hscroll, 'horizontal scroll');
    if (name !== '320') {
      F(r.edges.length > 0, `no visible ${WRAP} found; pass --wrap`);
      r.edges.forEach(([l, rr], i) => F(Math.abs(l - rr) <= 1, `asymmetric margins on ${WRAP}[${i}]: left ${l}px, right ${rr}px`));
      F(!r.clipped.length, 'clipped or overflowing text: ' + r.clipped.join(' | '));
      F(!r.empty, `${r.empty} zero-height ${SECTION}`);
      F(!r.unstyled, 'body is in the browser default font (CSS missing?)');
      F(!errs.length, 'console errors: ' + errs.join(' ; ').slice(0, 200));
      F(!bad.length, 'failed requests: ' + bad.join(', ').slice(0, 200));
      F(!r.missingTokens.length, 'undefined tokens: ' + r.missingTokens.join(', '));
      F(!r.lowContrast.length, `low text contrast (${r.lowContrast.length}): ` + r.lowContrast.slice(0, 5).join(' | '));
      if (r.navRows !== undefined) F(r.navRows <= 1 && r.navHeight <= (w < 820 ? 96 : 120), `nav wraps or is too tall (${r.navRows} rows, ${r.navHeight}px); collapse it behind a menu button`);
      F(!r.inlineColour, `${r.inlineColour} inline colour literal(s); use tokens`);
      r.canvases.forEach((c, i) => {
        F(c.ratio <= 2.01, `canvas[${i}] DPR not capped (ratio ${c.ratio})`);
        if (w < 820) F(c.mobileOk, `canvas[${i}] live at ${w}px; show a poster or add data-allow-mobile`);
      });
      tokenSets.set(`${slug} ${name}`, r.tokens);
      // nav readability over each section
      const n = await p.evaluate(S => document.querySelectorAll(S).length, SECTION);
      for (let i = 0; i < Math.min(n, 12); i++) {
        await p.evaluate(([S, i]) => { const e = document.querySelectorAll(S)[i]; scrollTo(0, e.getBoundingClientRect().top + scrollY + 10); }, [SECTION, i]);
        await p.waitForTimeout(250);
        const c = await p.evaluate(NAV => {
          const nav = document.querySelector(NAV); if (!nav) return null;
          const a = [...nav.querySelectorAll('a,button')].find(e => e.offsetParent); if (!a) return null;
          const parse = s => { const m = (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return { rgb: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
          const L = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
          const fg = parse(getComputedStyle(a).color);
          let x = a, bg = null;
          while (x) { const c = parse(getComputedStyle(x).backgroundColor); if (c.a >= .5) { bg = c; break; } x = x.parentElement; }
          if (!bg || !nav.contains(x)) { const r = a.getBoundingClientRect(); const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).filter(e => !nav.contains(e));
            bg = { rgb: [255, 255, 255] }; for (let e of under) { let y = e; while (y) { const c = parse(getComputedStyle(y).backgroundColor); if (c.a >= .5) { bg = c; break; } y = y.parentElement; } if (bg.a) break; } }
          const [hi, lo] = [L(fg.rgb), L(bg.rgb)].sort((p, q) => q - p); return (hi + .05) / (lo + .05);
        }, NAV);
        if (c === null) { if (i === 0) F(false, `no ${NAV} with links found; pass --nav`); break; }
        F(c >= 4.5, `nav contrast ${c.toFixed(2)}:1 over ${SECTION}[${i}] (needs 4.5)`);
      }
      await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
      await p.screenshot({ path: `${OUT}/${slug}-${name}.png` });
    }
    if (name === '320') { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/${slug}-320.png` }); }
    await ctx.close();
  }
  // reduced motion: content must be visible and canvases replaced
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
  const hidden = await p.evaluate(() => [...document.querySelectorAll('h1,h2,h3,p,img')].filter(e => { const s = getComputedStyle(e); return e.offsetParent && (+s.opacity < .05 || s.visibility === 'hidden'); }).map(e => (e.textContent || e.alt || e.tagName).trim().slice(0, 30)));
  if (hidden.length) fails.push(`[${slug} reduced-motion] content left invisible: ${hidden.join(' | ')}`);
  await p.screenshot({ path: `${OUT}/${slug}-reduced.png` }); await ctx.close();
}
await b.close();
const distinct = new Set(tokenSets.values());
if (distinct.size > 1) fails.push('theme tokens differ across routes/viewports:\n    ' + [...tokenSets].map(([k, v]) => `${k} -> ${v}`).join('\n    '));
console.log(fails.length ? `GATE: OPEN\n - ${fails.join('\n - ')}` : `GATE: PASS (${urls.length} route(s), 1440/820/390/320 + reduced motion; screenshots in ${OUT}/)`);
process.exit(fails.length ? 1 : 0);
