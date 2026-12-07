# Focus, Targets & Preferences: workshop

Hands-on material for testing and building four things:

- **Keyboard focus you can see**: WCAG 2.2 **2.4.11 Focus Not Obscured (Minimum)** and **2.4.7 Focus Visible**
- **Targets you can hit**: **2.5.8 Target Size (Minimum)**
- **User preference: font size**. Does the page follow the browser's default font size?
- **User preference: reduced motion**. Does the page respect `prefers-reduced-motion`, and can moving content be paused (2.2.2)?

**Live site:** https://zenobia-gawlikowska.github.io/focus-targets-preferences-workshop/

A companion to the [Headings & Landmarks workshop](https://github.com/zenobia-gawlikowska/headings-and-landmarks-workshop).

## What's inside

| Page | What it is |
| --- | --- |
| [`index.html`](index.html) | The workshop: each topic with what breaks it, how to build it and how to test it, then the exercises. |
| [`cheatsheet.html`](cheatsheet.html) | Keyboard keys, and where the font size and reduced motion settings live in every OS and browser (including DevTools emulation for locked-down laptops). |
| [`exercises/broken.html`](exercises/broken.html) | A cinema listings page with broken focus, targets, text sizing and motion (on purpose). |
| [`exercises/fixed.html`](exercises/fixed.html) | The **same HTML**, fixed. Almost all differences are in one `<style>` block, with comments. |
| [`exercises/worksheet.html`](exercises/worksheet.html) | Audit checklist. |
| [`exercises/playground.html`](exercises/playground.html) | An editor with live preview and report, loaded with the broken page. Includes a live focus check while you Tab through the preview. |
| [`exercises/answers.html`](exercises/answers.html) | Every problem on the broken page, what the user sees, and the fix. |
| [`assets/inspector.js`](assets/inspector.js) | The checks panel: focus, targets, text size and motion. Also used by the tests. |
| [`tests/`](tests/) | Playwright tests for each topic. |

## Exercises

1. **Find your focus**: Tab and Shift+Tab through the broken page. Where is focus invisible, cut off, or hidden under the sticky header or cookie banner?
2. **Measure the targets**: find the small ones, measure them, decide which pass by spacing.
3. **Make the text bigger**: set a large default font size and compare both pages.
4. **Reduce motion**: turn it on (OS setting or DevTools) and list what still moves.
5. **Fix it in the playground**: until the report is clean.
6. **Test it automatically**: run the Playwright tests against your fix.
7. **Audit your own work.**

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

To test your own fix from the playground, save the downloaded file in `exercises/` and run:

```bash
PAGE=exercises/broken-mine.html npx playwright test
```

| Test | Checks |
| --- | --- |
| `tests/focus.spec.ts` | Presses Tab and Shift+Tab through the page. Every stop must change visibly when focused (2.4.7) and must not be entirely covered (2.4.11). |
| `tests/target-size.spec.ts` | axe's `target-size` rule and the workshop's own check (2.5.8). |
| `tests/font-size.spec.ts` | Chromium only. Sets the browser default font size to 32px. The page must follow it, cut no text off and not scroll sideways. |
| `tests/reduced-motion.spec.ts` | With reduced motion on, nothing animates and smooth scrolling is off. With it off, anything that moves longer than 5 s has a working pause control (2.2.2). |

## License

MIT
