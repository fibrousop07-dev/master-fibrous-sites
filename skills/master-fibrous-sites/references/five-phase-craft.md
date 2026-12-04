# Five-phase craft layer (master-fibrous-sites)

Applies to every build and revision stage of `master-fibrous-sites`. It sits under the plain-language workflow and the Design quality contract in SKILL.md and decides **how** the site is built. Precedence when rules collide: owner and project instructions (AGENTS.md or CLAUDE.md, the approved palette and fonts, any approval workflow) > the Aesthetic Anchor > this file > the companion skills (`design-taste-frontend`, `impeccable`, `gsap-*`, `threejs-*`). Sources: tasteskill.dev and Leonxlnx/taste-skill (2.5.x), 21st.dev/mcp, gsap.com docs v3.15, threeui.com. Re-check vendor docs when you install, because these tools change quickly.

---

## Phase 1: Direction and anti-slop guardrails

Lock these before any styling. Record them in `DESIGN.md` as tokens.

**Layout**
- Use one idea per screen. The hero fills the first viewport by itself. Other sections run about 1 to 2 viewports tall at 1440×900. Make a long section earn its height.
- Use one content wrapper (`.wrap` or a container token) with **equal left and right edges** on every section. Full-bleed media is allowed, but the text inside it still aligns to the wrap.
- Set a 12-column grid with fixed gutters (a token, such as `--gutter`). Use asymmetric compositions on purpose. Don't default to three centred cards.
- Keep one fixed or sticky nav that stays readable over every section it crosses. Use a solid or blurred backing, or swap the colour on scroll. Don't let it become transparent over busy imagery.
- Mobile is a single column with full-width primary buttons. Every tap target is at least 44px.
- Give flex and grid children that hold text `min-width: 0`, and never set `white-space: nowrap` on display headings. Otherwise long words stretch the column past the viewport on mobile.

**Typography**
- Use the approved project fonts first. If none are set yet, choose one display and one text face and record why. Don't use Inter, Roboto or the system UI font as the display face. A named serif or system stack chosen on purpose (for example `"Iowan Old Style", Palatino, Georgia, serif`) and recorded in `DESIGN.md` counts as deliberate; self-host webfonts or use a CDN the gate can load without failed requests.
- Use a fluid type scale with `clamp()`, at most 5 or 6 steps. Keep body text at 16–18px minimum, measure 60–75ch, and display line-height 0.95–1.1.
- Headings name the thing. Buttons are a verb plus an object. Use at most two hero actions.

**Spacing and colour**
- Use one spacing scale (4 or 8px base) as tokens. No magic numbers in components.
- Colour comes from the approved palette only, through CSS variables. Body text contrast must be at least 4.5:1.
- **Override of Taste Skill:** Taste Skill bans violet and lavender. An approved brand palette always wins over that ban; a brand built on purple keeps its purple. What still applies everywhere: no generic purple-to-blue SaaS gradients, no neon glow on dark navy, and no unlabelled default Tailwind palettes.

**Banned patterns** (from Taste Skill, `de-ai-design` and `impeccable`)
- Generic hero layouts: centred headline, gradient blob and two buttons; a bento grid of identical cards; emoji icons; glassmorphism everywhere; "Trusted by" rows with fake logos.
- Captions under every image. Put credits in one footer line or in the provenance file.
- Empty grounds, or visuals that disappear at some width. Every visual must render at every width.
- Invented reviews, quotes, customer counts, prices or savings. Use clearly marked placeholders until the owner supplies verified figures.
- Stock filler phrases such as "elevate", "seamless", "unlock" or "in today's fast-paced world". Run `de-ai-copy`.
- Every link, button and photo gets a hover state. Cards lift about 2px and photos scale 1.02–1.03 inside their frame.

**Where Taste Skill motion rules diverge:** Taste Skill bans scroll-linked motion and scroll fade-ins outright. Here, use scroll choreography only where it carries the story (Phase 3). Never use generic fade-up-on-every-section. Anything that moves for longer than 5 s needs a pause control.

---

## Phase 2: Component sourcing (21st.dev)

**Search 21st first when** the piece is a standard UI primitive with real interaction complexity: command menu, combobox, dialog, tabs, accordion, pricing toggle, marquee, data table, carousel, file drop, or a nav with mega-menu. It also helps when you need inspiration for a pattern you haven't solved before.

**Build from scratch when** the piece is the signature interaction, the hero, or anything that defines the brand story, or when a pulled component would add a new framework or animation library. Two Phase 3 rules hold: never add a second animation library, and if a 21st component uses framer-motion, re-implement its motion with GSAP or CSS.

**Workflow**
1. Search with the 21st MCP `search` tool, which is free and returns metadata only, or with `get_inspiration`, which reranks against the project's design context. With no MCP, browse 21st.dev in the browser. `get_component` (code) and `generate` are paid, so ask before using them.
2. Shortlist in `_research/<site-slug>/research.md` under the heading `21st.dev components`. Record the name, URL, placement, licence, dependencies, and the accessibility and motion risks.
3. Check the licence and attribution terms before copying. Record what you reuse in the provenance file.
4. **Strict token remap (mandatory).** Before a pulled component is merged:
   - Replace every hard-coded colour, including hex, rgb, Tailwind colour classes, and shadcn `--primary` and similar variables, with project tokens.
   - Replace the fonts, font sizes, line heights and letter-spacing with the project type scale.
   - Replace the padding, gaps, radii, shadows and borders with spacing, radius and elevation tokens.
   - Replace its motion durations and easings with the project motion tokens. Remove the library animation.
   - Rewrite the copy in the house voice. No demo text survives.
   - Run `grep` for leftover literals (`#[0-9a-f]{3,6}`, `rgb(`, `text-(slate|zinc|gray|blue|purple)-`) and fix every hit.
5. Verify at 1440, 820 and 390px with keyboard and focus, reduced motion and console checks. It must look native, not pasted.

---

## Phase 3: Motion and scroll choreography (GSAP)

GSAP is the single animation engine for coordinated and scroll motion. Use CSS for simple hovers. `animejs` is only for library-selection advice; don't ship two engines. GSAP's plugins, including ScrollTrigger and SplitText, ship in the public `gsap` package and have been free to use since the Webflow acquisition. Confirm the current terms at gsap.com/pricing before a client launch.

**React setup**
```tsx
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export function Chapter() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({
      motion: "(prefers-reduced-motion: no-preference)",
      reduce: "(prefers-reduced-motion: reduce)",
      desktop: "(min-width: 820px)",
    }, (ctx) => {
      const { motion, desktop } = ctx.conditions!;
      if (!motion) { gsap.set(".reveal", { clearProps: "all" }); return; } // static, fully visible
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current, start: "top top",
          end: desktop ? "+=150%" : "+=80%",
          scrub: 1, pin: desktop, anticipatePin: 1, invalidateOnRefresh: true,
        },
      });
      tl.from(".panel", { yPercent: 20, autoAlpha: 0, stagger: 0.15 });
    });
    // mm and everything created inside useGSAP revert automatically on unmount
  }, { scope: root });
  return <section ref={root}>…</section>;
}
```

**Rules**
- Always use `useGSAP()` with `scope`, never a bare `useEffect`. Wrap event-driven tweens in `contextSafe`. Vanilla code uses `gsap.context()` and calls `ctx.revert()` on teardown, or `ScrollTrigger.killAll()` on client-side route change.
- **Static multi-page sites (plain HTML/JS):** load GSAP once per page (vendor it locally so it works offline, or use a CDN and keep the reduced-motion end state visible without JS), wrap setup in `gsap.matchMedia()` with a `(prefers-reduced-motion: no-preference)` branch, and let full page loads handle teardown. No React patterns needed.
- Use `gsap.matchMedia()` for breakpoints and reduced motion. Don't use the deprecated `ScrollTrigger.matchMedia`.
- Scrub with a number (`scrub: 0.5`–`1`) for smoothing. Use `true` only for direct 1:1 coupling.
- Pinning: pin a wrapper, not the element you animate. Use `anticipatePin: 1`. Add `invalidateOnRefresh: true` when the values depend on the viewport. Call `ScrollTrigger.refresh()` after fonts, images or async content change the layout. Create triggers in page order, or set `refreshPriority`.
- Pin desktop only by default. On mobile, shorten the timeline or play it once on enter. Avoid long pins, and don't fight the address-bar resize; consider `ScrollTrigger.config({ ignoreMobileResize: true })`.
- Animate only `transform` and `opacity` (`x`, `yPercent`, `scale`, `autoAlpha`). Don't animate layout properties.
- Remove `markers` before review.

**SplitText reveals**
```ts
SplitText.create(el, {
  type: "lines, words", mask: "lines", autoSplit: true, // re-splits on font load or resize
  onSplit: (self) => gsap.from(self.lines, { yPercent: 100, stagger: 0.08, duration: 0.9, ease: "expo.out" }),
});
```
- Always return the animation from `onSplit` so that a re-split reverts and re-syncs it. Use `autoSplit` or `document.fonts.ready`. Never split before fonts load.
- Split only the units you animate. Keep `aria: "auto"`, or use `"hidden"` plus a screen-reader copy when the text contains links. Avoid `text-wrap: balance` on split text, and never split SVG `<text>`.
- Use at most one SplitText headline reveal per screen. Body copy is never split by characters.

**Reduced motion:** every sequence needs a static end state that is fully readable. Signature interactions must still be operable with motion reduced, as instant state changes. Respect the motion-pass contract and keep keyboard access.

---

## Phase 4: 3D, WebGL and shaders (ThreeUI and Three.js)

**Gate first:** 3D is allowed only when it is tied to the brand story or the product, such as a real product, a material, a process or data, and when the Aesthetic Anchor calls for it. **No decorative generic 3D**: no floating crystals, blobs, torus knots, particle galaxies or random noise orbs. If you can't say in one sentence why this object belongs to this brand, use photography and type instead.

**Choose the source**
- **ThreeUI** (`@designcodeio/threeui`, threeui.com): use it for a known effect class, such as a WebGL background, shader text, a hero effect or a material, when a catalog item fits after the token remap. The ThreeUI MCP needs an authenticated Pro membership; without one, browse the catalog and use free items. Apply the Phase 2 rules: check the licence, remap tokens, and never ship demo colours.
- **Custom R3F** (`@react-three/fiber` + `drei`): use it for React sites with a bespoke scene, product models (GLB/Draco) or scroll-driven cameras. Drive the scroll with GSAP ScrollTrigger timelines that write to refs. Don't add a second scroll library.
- **Vanilla Three.js**: use it for static or non-React pages and for single-canvas effects.
- **Prefer no 3D** when a still render, a video loop or CSS can tell the same story.

**Hard performance rules**
- Cap the DPR at 2: `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`, or `<Canvas dpr={[1, 2]}>`. Use about 1.5 on mobile or low-tier GPUs, and use `PerformanceMonitor` to degrade.
- Allow at most one to two live WebGL contexts per page, and four across the site.
- Render on demand (`frameloop="demand"` or `invalidate()`) when the scene is static. Pause when the canvas is off-screen (IntersectionObserver) or the tab is hidden.
- Compress assets: Draco or meshopt GLB, KTX2/Basis textures, and power-of-two sizes of 2048px or less. Keep the hero model at 2 MB or less, gzipped.
- **Dispose on unmount**: geometries, materials, textures, render targets, `renderer.dispose()` and `forceContextLoss()` for vanilla, plus the event listeners and the RAF loop. R3F disposes the objects it owns; manually dispose anything you created imperatively or loaded with `useLoader` outside the tree, and call `useGLTF.clear` when switching routes.
- **Mobile and fallback**: under 820px, on `prefers-reduced-motion`, with `saveData`, or with no WebGL2, show a designed poster image or video of the same scene, never an empty box. Detect before you mount the canvas.
- Lazy-load the 3D chunk (`dynamic import` or `React.lazy`) after the LCP element. The canvas must not be the LCP.
- Measure in the gate: aim for 50+ fps on a desktop trace and no long tasks over 200 ms on mobile. Record what you measured; don't guess.

---

## Phase 5: Mandatory visual finish gate

A section is not finished until this passes. At Studio and above it runs alongside the Step 6 hard gate, `audit_artifact.py`, `QUALITY_EVIDENCE.json` and `validate_run.py`. At Starter it is the whole gate. When the project approves work section by section, gate only the section under review, then show it to the owner and wait for approval.

Run the bundled checker first, then look at the screenshots yourself:

```bash
npm i -D playwright && npx playwright install chromium   # once per project
node "<skill-dir>/scripts/finish_gate.mjs" http://localhost:5173/ http://localhost:5173/about   --wrap=".wrap" --nav="nav" --section="section" --tokens="--color-ink,--color-paper,--color-accent" --out=evidence
```

It runs checks 1–6 at every viewport for every route, saves the screenshots, and exits 0 for `GATE: PASS`, 1 for `GATE: OPEN` or 2 for `GATE: ERROR`.
- `--wrap` must be the full-width content container of each section, not a left column inside a split layout. A site with no shared wrapper is already a Phase 1 deviation.
- `--nav` must be the element that holds the primary navigation links, such as `header nav` or `.site-nav`. Point it at the bar the visitor sees at the top, not a footer or a skip link. The default is the first `<nav>` on the page.
- The checker also measures text contrast for every visible text element (4.5:1, or 3:1 for large text) and fails a nav whose links wrap to a second row or grow taller than 96px on mobile. Fix the colour or collapse the links behind a menu button; don't waive these.
- Start any backend the page calls first, otherwise its API errors count as failures.
- A canvas that is meant to stay live on mobile needs `data-allow-mobile`.

The script can't judge taste, the dispose check (7) or pinned-section jumps. Do those yourself in the built-in browser pane (`preview_start`) or with Playwright.

**Written screenshot review (mandatory, goes in `REPORT.md`).** Open the 1440 and 390 screenshots of every page and answer each point in a sentence. A `GATE: PASS` without this review is not finished. Test builds passed the script while failing these:
- Does each page's main button match that page's purpose? A classes page leads with booking a class, not with a commission enquiry.
- Is any fact stated that the brief didn't give, such as times, durations, materials, "dishwasher safe" or group sizes? Replace it with a marked placeholder.
- Is the layout a generic template, such as every section centred, identical card rows or three placeholder boxes in a row? Phase 1 bans these, so restructure at least the hero and one more section.
- Does the hero carry the brand (a drawing, product, type treatment or photo spot with a clear role), or is it just a headline?
- Does every placeholder look intentional, labelled in `ASSETS.md` and sized like the final asset, without dominating the screen on mobile?

**Viewports:** 1440×900, 820×1180 and 390×844. Also check 320px for overflow only.

**For every route, or every section under review, check:**
1. **Margin symmetry.** Measure the left and right content edges with `getBoundingClientRect` on the wrap and the first text block. They must match within 1px of the gutter token. No horizontal scroll: `document.documentElement.scrollWidth <= innerWidth`.
2. **Nav readability on scroll.** Take screenshots with the nav over the hero, over the lightest section and over the darkest section. Its text contrast must be at least 4.5:1 in every state. The menu must open and close by keyboard at 390px.
3. **No unstyled or broken sections.** No raw default fonts, no missing CSS, no zero-height sections, no broken or 404 images or fonts (`read_network_requests`), and no console errors.
4. **No clipped text.** For headings, buttons and nav items, it is a failure if an element that clips (`overflow` is not `visible`) has `scrollWidth > clientWidth` or `scrollHeight > clientHeight`, or if the element's `getBoundingClientRect()` extends past the viewport (`right > innerWidth` or `left < 0`). Don't flag unclipped elements on scroll size alone: tight display line-heights let descenders spill a few pixels harmlessly. The bounding-box test catches text that overflows by stretching its parent, such as a `nowrap` heading inside a flex item, which the scroll-size test misses. Intentional truncation with a tooltip is the only exception. Check SplitText masks after the animation completes.
5. **Consistent theme tokens across routes.** Read the computed `--color-*`, font-family, base font size and wrap width on each route, and diff them. They should be identical unless a route themes itself on purpose and records that in `DESIGN.md`. Grep the source for stray hex values or Tailwind colour classes outside the token files. Exception: hex fills inside drawn SVG art are allowed when they match a token value listed in `DESIGN.md`.
6. **Motion checks.** With reduced motion emulated, every section must reach a readable static state. Scroll through every pinned section once to check for jumps, overlaps and leftover pin spacers.
7. **3D checks**, where present: the DPR cap is in effect, the fallback poster shows at 390px, and the heap and context count don't grow after a route change and back.

**Evidence:** `finish_gate.mjs` writes `<out>/<page-slug>-<viewport>.png` (for example `index-html-390.png`) for 1440, 820, 390 and 320, plus `<page-slug>-reduced.png`. Studio and above also add one `browserChecks` entry per viewport in `QUALITY_EVIDENCE.json`. Allow at most three fix rounds. The verdict is `GATE: PASS`, or `GATE: OPEN` with the remaining issues listed. A check that did not run is reported as not run, never as passed.
