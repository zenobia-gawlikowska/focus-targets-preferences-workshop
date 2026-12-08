# Focus, Targets & Preferences: workshop

Hands-on material for testing and building four things:

- **Keyboard focus you can see**: WCAG 2.2 **2.4.11 Focus Not Obscured (Minimum)** and **2.4.7 Focus Visible**
- **Targets you can hit**: **2.5.8 Target Size (Minimum)**
- **User preference: font size**. Does the page follow the browser's default font size?
- **User preference: reduced motion**. Does the page respect `prefers-reduced-motion`, and can moving content be paused (2.2.2)?

**Live site:** https://zenobia-gawlikowska.github.io/focus-targets-preferences-workshop/

A companion to the [Headings & Landmarks workshop](https://github.com/zenobia-gawlikowska/headings-and-landmarks-workshop).

## What's inside

One page per topic, each with an interactive lab, how to build it, how to test it, and exercises:

| Page | What it is |
| --- | --- |
| [`focus.html`](focus.html) | **Focus outlines: Focus Quest.** A game with eight levels of increasing difficulty: removed outline, same-colour outline (add a gap), dark header, brand colour on a brand banner (go inset), photo background (two-tone ring), `overflow: hidden` (inset, wider for 2.4.13), sticky header and cookie banner hiding focus (2.4.11). Played with controls only; medals (AA, AAA, bonus star), points and four badges (Basic ✓, AA, AAA, WCAG 2.2), saved in the browser. |
| [`target-size.html`](target-size.html) | **Target size.** Lab: size, gap and hit-area expansion, with the 24px spacing circles drawn 3× bigger. |
| [`font-size.html`](font-size.html) | **Font size.** Lab: the same page built four ways (px, rem text in px boxes, vw, robust), with a simulated browser font size and zoom side by side. |
| [`motion.html`](motion.html) | **Reduced motion.** Copy-paste recipes (CSS, tokens, Sass, Tailwind, JS, React, `<picture>`, video, pause control) and a “Wrap my CSS” tool with a preview for both settings. |
| [`index.html`](index.html) | The hub: who it's for, your current settings, the checks panel, and the exercises. |
| [`cheatsheet.html`](cheatsheet.html) | Keyboard keys, and where the font size and reduced motion settings live in every OS and browser (including DevTools emulation for locked-down laptops). |
| [`exercises/playground.html`](exercises/playground.html) | Pick a topic and fix a short block of CSS with numbered TODOs. Live preview and report; the report only shows the chosen topic. “Show the whole page” is there for anyone who wants it. |
| `exercises/*-start.html` | The four playground starters, one topic each. |
| [`exercises/broken.html`](exercises/broken.html), [`fixed.html`](exercises/fixed.html) | A cinema page with every problem at once, and the same page fixed. For the final audit. |
| [`exercises/worksheet.html`](exercises/worksheet.html), [`answers.html`](exercises/answers.html) | Audit checklist and answers for the broken page. |
| [`assets/inspector.js`](assets/inspector.js) | The checks panel: focus, targets, text size and motion. Also used by the playground and the tests. |
| [`tests/`](tests/) | Playwright tests for each topic. |

## Exercises

For each topic: try the lab and its exercises, fix the starter in the playground, then check it for real (Tab, a large font size, reduced motion). To finish: audit the broken cinema page, run the tests, and audit your own work.

## Before the session

- A laptop with Chrome, Edge or Firefox (Safari works after turning on keyboard navigation: see the cheat sheet).
- Check you can change the default font size and turn on reduced motion. If your OS settings are locked, DevTools emulation works (Chrome/Edge: Rendering panel; Firefox: `about:config` → `ui.prefersReducedMotion` = `1`).
- For exercise 6: Node.js 18 or later.

## The checks panel

Use it on any page:

- **Bookmarklet:** drag the "Focus & targets checks" button from the workshop page to your bookmarks bar.
- **Console:** paste the contents of `assets/inspector.js` into DevTools.

It shows a live note next to each element you Tab to (focus style found? covered by a sticky or fixed element?), an overlay of targets under 24×24 px with the spacing exception, whether the page follows your default font size and cuts text off, and what is still animating with reduced motion on. It's a teaching aid: always confirm with your own keyboard and eyes.

## Run locally

No build step. Serve the folder (the playground needs a server):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Run the tests

```bash
npm install
npx playwright install   # first time only
npm test                 # runs against exercises/fixed.html: all pass
npm run test:broken      # runs against exercises/broken.html: see what fails
```

To test your own fix from the playground, save the downloaded file in `exercises/` and run, for example:

```bash
PAGE=exercises/focus-start-mine.html npx playwright test
```

| Test | Checks |
| --- | --- |
| `tests/focus.spec.ts` | Presses Tab and Shift+Tab through the page. Every stop must change visibly when focused (2.4.7) and must not be entirely covered (2.4.11). |
| `tests/target-size.spec.ts` | axe's `target-size` rule and the workshop's own check (2.5.8). |
| `tests/font-size.spec.ts` | Chromium only. Sets the browser default font size to 32px. The page must follow it, cut no text off and not scroll sideways. |
| `tests/reduced-motion.spec.ts` | With reduced motion on, nothing animates and smooth scrolling is off. With it off, anything that moves longer than 5 s has a working pause control (2.2.2). |

## License

MIT
