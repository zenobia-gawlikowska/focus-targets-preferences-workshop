/*
 * Font Quest (font-size.html): six levels, each a little page whose CSS is
 * chosen from a few options per line.
 *
 * Every change is tested in hidden iframes under five conditions:
 *   standard (16px, 100%), font size setting 32px, zoom 200%,
 *   font size setting 48px, zoom 300%.
 *   - Font size setting: html { font-size: Npx } placed BEFORE the page's CSS,
 *     the same weak default a browser gives, so html { font-size: 16px } in the
 *     page overrides it, just like for real. em/rem in media queries are
 *     converted, because there they mean the user's default size.
 *   - Zoom: the iframe gets 1/zoom of the width (the page sees a narrower
 *     viewport in CSS px, like real zoom) and is scaled up with a transform.
 * AA: works at 32px and 200%. AAA: also at 48px and 300%.
 */
(function () {
  "use strict";

  var KEY = "ftp-font-quest:v1";
  var VIEW_W = 640, VIEW_H = 520; // the simulated browser window, in CSS px at 100%
  var $ = function (id) { return document.getElementById(id); };

  var HTML =
    '<header><a class="logo" href="#">Harbour Cinema</a>' +
    '<nav><a href="#">Films</a><a href="#">Events</a><a href="#">Accessibility</a><a href="#">Members</a></nav>' +
    '<a class="btn" href="#">Sign in</a></header>' +
    '<main><h1>What’s on this week</h1>' +
    '<p class="intro">Six films, three screens and a café that stays open late.</p>' +
    '<div class="cards">' +
    '<article class="card"><h2>Paper Moons</h2><p>An animated journey across a city made of paper.</p><a class="btn" href="#">Book tickets</a></article>' +
    '<article class="card"><h2>Salt and Iron</h2><p>A thriller set in the harbour’s old shipyard.</p><a class="btn" href="#">Book tickets</a></article>' +
    '<article class="card"><h2>Accessibility</h2><p>Guided tours with captions and a hearing loop.</p><a class="btn" href="#">Book tickets</a></article>' +
    '</div></main>';

  // A page that gets everything right. Each level breaks part of it on purpose.
  var COMMON =
    "body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#17131f;background:#fffdf8;line-height:1.5}\n" +
    "header{background:#1d1630;color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:.4em 1em;padding:.5em 1em}\n" +
    "header a{color:#fff;text-decoration:none}\n" +
    ".logo{font-weight:800;font-size:1.15rem}\n" +
    "nav{display:flex;flex-wrap:wrap;gap:.2em .9em}\nnav a{font-size:.95rem}\n" +
    ".btn{display:inline-block;background:#f2b632;color:#1d1630!important;border-radius:6px;font-weight:700;text-decoration:none;font-size:.9rem;padding:.45em .9em}\n" +
    "main{padding:0 1em 1em}\nh1{font-size:1.6rem;line-height:1.2;margin:.6em 0 .3em}\n.intro{font-size:1rem;margin:0 0 .8em}\n" +
    ".cards{display:grid;gap:.75em;grid-template-columns:repeat(auto-fill,minmax(min(12rem,100%),1fr))}\n" +
    ".card{background:#fff;border:1px solid #ddd6c8;border-radius:8px;padding:.75em}\n" +
    ".card h2{font-size:1.15rem;line-height:1.3;margin:0 0 .25em}\n.card p{font-size:.95rem;margin:0 0 .6em}\n";

  // ---------- reusable lines ----------
  var ROOT = { id: "root", label: "Root font size", options: [
    ["html { font-size: 16px; }", "html { font-size: 16px; }"],
    ["html { font-size: 100%; }", "html { font-size: 100%; }"],
    ["Nothing on html", "/* no font-size on html: 1rem is whatever the user chose */"]
  ] };
  var TYPE = { id: "type", label: "Font sizes", options: [
    ["px", "h1 { font-size: 26px; }\n.card h2 { font-size: 18px; }\n.card p, .intro { font-size: 15px; }\nnav a, .btn, .logo { font-size: 15px; }"],
    ["vw (size follows the window)", "h1 { font-size: 4vw; }\n.card h2 { font-size: 2.8vw; }\n.card p, .intro { font-size: 2.4vw; }\nnav a, .btn, .logo { font-size: 2.3vw; }"],
    ["rem", "h1 { font-size: 1.625rem; }\n.card h2 { font-size: 1.125rem; }\n.card p, .intro { font-size: 0.9375rem; }\nnav a, .btn, .logo { font-size: 0.9375rem; }"],
    ["rem, with a fluid clamp() heading", "h1 { font-size: clamp(1.5rem, 1.2rem + 1vw, 2.25rem); }\n.card h2 { font-size: 1.125rem; }\n.card p, .intro { font-size: 0.9375rem; }\nnav a, .btn, .logo { font-size: 0.9375rem; }"]
  ] };
  var LINEH = { id: "lh", label: "Line height", options: [
    ["px", "body { line-height: 24px; }\n.card h2 { line-height: 24px; }"],
    ["No unit", "body { line-height: 1.5; }\n.card h2 { line-height: 1.3; }"]
  ] };
  var BTN = { id: "btn", label: "Buttons", options: [
    ["Fixed height", ".btn { height: 32px; line-height: 32px; padding: 0 12px; overflow: hidden; white-space: nowrap; }"],
    ["min-height in px", ".btn { min-height: 32px; padding: 0 12px; }"],
    ["Padding in em", ".btn { padding: 0.45em 0.9em; }"]
  ] };
  var CARD = { id: "card", label: "Cards", options: [
    ["Fixed height", ".card { height: 170px; overflow: hidden; }"],
    ["min-height", ".card { min-height: 170px; }"],
    ["Height from the content", "/* .card: no height, it grows with its content */"]
  ] };
  var HWRAP = { id: "hwrap", label: "Header wrapping", options: [
    ["Never wrap", "header, nav { flex-wrap: nowrap; white-space: nowrap; }"],
    ["Wrap the header, not the menu", "header { flex-wrap: wrap; }\nnav { flex-wrap: nowrap; white-space: nowrap; }"],
    ["Wrap both", "header, nav { flex-wrap: wrap; }"]
  ] };
  var HHEIGHT = { id: "hheight", label: "Header height", options: [
    ["height: 56px", "header { height: 56px; padding-block: 0; }"],
    ["min-height: 56px", "header { min-height: 56px; padding-block: 0; }"],
    ["min-height: 3.5rem", "header { min-height: 3.5rem; }"]
  ] };
  var GRID = { id: "grid", label: "Card columns", options: [
    ["Always three", ".cards { grid-template-columns: repeat(3, 1fr); }"],
    ["As many as fit", ".cards { grid-template-columns: repeat(auto-fill, minmax(min(12rem, 100%), 1fr)); }"]
  ] };
  var BP = { id: "bp", label: "Breakpoint (one column on small screens)", options: [
    ["None", "/* no breakpoint */"],
    ["max-width: 600px", "@media (max-width: 600px) {\n  .cards { grid-template-columns: 1fr; }\n}"],
    ["max-width: 37.5em", "@media (max-width: 37.5em) {\n  .cards { grid-template-columns: 1fr; }\n}"]
  ] };

  var LEVELS = [
    {
      id: "root", title: "Stuck at 16",
      story: "The design system says “1rem is always 16px”, so someone put html { font-size: 16px } at the top. Everything is in rem, but nobody’s font size setting works any more. Try both simulators: why does zoom still work?",
      lines: [ROOT], start: { root: 0 },
      hint: "The setting works by changing the root font size. Anything you put on html wins over it.",
      bonus: { label: "Leave html alone completely", test: function (s) { return s.root === 2; } }
    },
    {
      id: "units", title: "Pixel perfect",
      story: "The designs came with sizes in px, so the CSS has them in px too, including the line heights. Zoom looks fine. A bigger font size does nothing, until you switch units: then the lines start to overlap.",
      lines: [TYPE, LINEH], start: { type: 0, lh: 0 },
      hint: "px never follows the setting, and vw follows only the window, not zoom. Line heights in px stay small when the text grows.",
      bonus: { label: "A fluid heading that still grows (clamp with rem)", test: function (s) { return s.type === 3; } }
    },
    {
      id: "clip", title: "Cut off",
      story: "The text is in rem now and it grows. But the buttons and the cards have fixed heights with overflow: hidden. Bigger text simply disappears off the bottom.",
      lines: [BTN, CARD], start: { btn: 0, card: 0 },
      hint: "Boxes with text should grow with it: min-height instead of height, or no height at all, and padding in em.",
      bonus: { label: "No fixed sizes at all: em padding and cards sized by their content", test: function (s) { return s.btn === 2 && s.card === 2; } }
    },
    {
      id: "edge", title: "Off the edge",
      story: "The header must stay on one line, at exactly 56px. With bigger text or zoom, the menu runs off the side of the screen and spills out of the header.",
      lines: [HWRAP, HHEIGHT], start: { hwrap: 0, hheight: 0 },
      hint: "Let things wrap. Once they wrap, the header has to be allowed to get taller.",
      bonus: { label: "Header height in rem, so it scales with the text", test: function (s) { return s.hheight === 2; } }
    },
    {
      id: "columns", title: "Three columns forever",
      story: "The cards are always in three columns, with a px breakpoint for phones. Zoom makes the window narrower, so the breakpoint kicks in. A bigger font size doesn’t: three tiny columns, and long words stick out.",
      lines: [GRID, BP], start: { grid: 0, bp: 1 },
      hint: "em in a media query means the user’s font size: 37.5em is 600px at 16px, but 1200px at 32px. Or let the grid decide how many columns fit.",
      bonus: { label: "No breakpoint needed: the grid works it out", test: function (s) { return s.grid === 1 && s.bp === 0; } }
    },
    {
      id: "boss", title: "Everything at once",
      story: "A real page, with every problem from the earlier levels. Fix it so it works at any font size and zoom level.",
      lines: [ROOT, TYPE, LINEH, BTN, CARD, HWRAP, GRID, BP], start: { root: 0, type: 0, lh: 0, btn: 0, card: 0, hwrap: 0, grid: 0, bp: 1 },
      hint: "Work from the top: the root, then units, then boxes, then layout. Check the test grid after each change.",
      bonus: { label: "Flawless: no px left in any choice", test: function (s) { return s.root === 2 && (s.type === 2 || s.type === 3) && s.lh === 1 && s.btn === 2 && s.card === 2 && s.hwrap === 2 && s.grid === 1 && s.bp !== 1; } }
    }
  ];

  var CONDITIONS = [
    { id: "base", name: "Standard: 16px, 100%", def: 16, zoom: 1, level: "base" },
    { id: "f32", name: "Font size 32px", def: 32, zoom: 1, level: "AA" },
    { id: "z200", name: "Zoom 200%", def: 16, zoom: 2, level: "AA" },
    { id: "f48", name: "Font size 48px", def: 48, zoom: 1, level: "AAA" },
    { id: "z300", name: "Zoom 300%", def: 16, zoom: 3, level: "AAA" }
  ];

  var BADGES = [
    { id: "A", name: "Aa", title: "It grows!", desc: "Make the page follow the user’s font size setting (level 1)." },
    { id: "AA", name: "AA", title: "Conformant", desc: "Pass every level at AA: works at a 32px font size and at 200% zoom." },
    { id: "AAA", name: "AAA", title: "Gold standard", desc: "Pass every level at AAA: still works at 48px and at 300% zoom." },
    { id: "boss", name: "★", title: "Bulletproof", desc: "Beat the last level at AAA with the bonus star." }
  ];
  var POINTS = { AA: 100, AAA: 100, bonus: 50 };

  // ---------- progress ----------
  function loadProgress() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function saveProgress() {
    try { localStorage.setItem(KEY, JSON.stringify(progress)); }
    catch (e) { $("fq-storage").hidden = false; }
  }
  var progress = loadProgress();
  var current = 0, state = {}, sim = { def: 16, zoom: 1 };

  function unlocked(i) { return i === 0 || (progress[LEVELS[i - 1].id] || {}).AA || (progress[LEVELS[i].id] || {}).AA; }
  function score() {
    if (typeof progress._score === "number") return progress._score;
    return LEVELS.reduce(function (t, l) { var p = progress[l.id] || {}; return t + (p.AA ? POINTS.AA : 0) + (p.AAA ? POINTS.AAA : 0) + (p.bonus ? POINTS.bonus : 0); }, 0);
  }
  function badgeEarned(id) {
    var all = function (k) { return LEVELS.every(function (l) { return (progress[l.id] || {})[k]; }); };
    if (id === "A") return !!(progress.root || {}).AA;
    if (id === "AA") return all("AA");
    if (id === "AAA") return all("AAA");
    if (id === "boss") return !!((progress.boss || {}).AAA && (progress.boss || {}).bonus);
    return false;
  }

  // ---------- building and measuring a page ----------
  function levelCss(L, s) {
    if (typeof s.custom === "string") return s.custom;
    return L.lines.map(function (line) { return line.options[s[line.id]][1]; }).join("\n");
  }

  // In media queries em and rem mean the user's default size, not the page's.
  function convertMediaEm(css, def) {
    return css.replace(/@media[^{]+/g, function (q) {
      return q.replace(/([\d.]+)r?em\b/g, function (m, n) { return (parseFloat(n) * def) + "px"; });
    });
  }

  // html { font-size: 100% } means "100% of the user's setting". In the simulator
  // the setting is a rule, not the real default, so turn % into that many px.
  function convertRoot(css, def) {
    return css.replace(/(html\s*\{[^}]*font-size:\s*)([\d.]+)%/g, function (m, a, n) { return a + (parseFloat(n) / 100 * def) + "px"; });
  }

  function srcdoc(css, def) {
    return "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'>" +
      "<style>html{font-size:" + def + "px}</style>" +
      "<style>" + COMMON + convertRoot(convertMediaEm(css, def), def) + "</style></head><body>" + HTML + "</body></html>";
  }

  function size(frame, cond, w, h) {
    frame.style.width = w / cond.zoom + "px";
    frame.style.height = h / cond.zoom + "px";
  }

  function load(frame, html) {
    return new Promise(function (resolve) {
      frame.onload = function () { resolve(frame.contentDocument); };
      frame.srcdoc = html;
    });
  }

  function measure(doc, cond) {
    var win = doc.defaultView;
    var p = doc.querySelector(".card p");
    var px = parseFloat(win.getComputedStyle(p).fontSize) * cond.zoom;
    var problems = [];
    // Text cut off by overflow (shared with the checks panel).
    var clipped = window.ftpCheck ? window.ftpCheck.clippedText(doc) : [];
    clipped.forEach(function (n) { problems.push({ el: n, text: "text cut off in " + name(n) }); });
    // Text spilling out of a box that didn't grow with it.
    doc.querySelectorAll("header, nav, .card, .btn").forEach(function (n) {
      var cs = win.getComputedStyle(n);
      if (/(hidden|clip)/.test(cs.overflowY)) return;
      if (n.scrollHeight > n.clientHeight + 2 && clipped.indexOf(n) < 0) problems.push({ el: n, text: "text spills out of " + name(n) });
    });
    // Lines on top of each other.
    var seen = false;
    doc.querySelectorAll("h1, h2, p, a").forEach(function (n) {
      if (seen) return;
      var cs = win.getComputedStyle(n), lh = parseFloat(cs.lineHeight), fs = parseFloat(cs.fontSize);
      // Line height smaller than the text, on something that wraps to two or more lines.
      if (!isNaN(lh) && lh < fs * 0.98 && n.offsetHeight > lh * 1.5) {
        seen = true; problems.push({ el: n, text: "lines overlap in " + name(n) });
      }
    });
    var sideways = doc.documentElement.scrollWidth > doc.documentElement.clientWidth + 1;
    return { px: px, problems: problems, sideways: sideways };
  }

  function name(n) {
    var t = n.tagName.toLowerCase(), c = (n.className || "").split(" ")[0];
    return { header: "the header", nav: "the menu", h1: "the heading" }[t] || (c === "btn" ? "a button" : c === "card" ? "a card" : t === "h2" ? "a card title" : c ? t + "." + c : t);
  }

  // Hidden iframes, one per condition, so a check never waits for the preview.
  var testFrames = CONDITIONS.map(function (c) {
    var f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    f.title = "Test page";
    f.setAttribute("sandbox", "allow-same-origin");
    f.style.cssText = "position:absolute;left:-10000px;top:0;border:0;";
    size(f, c, VIEW_W, VIEW_H);
    document.body.appendChild(f);
    return f;
  });

  var run = 0;
  function testAll(css) {
    var mine = ++run;
    return Promise.all(CONDITIONS.map(function (c, i) {
      return load(testFrames[i], srcdoc(css, c.def)).then(function (doc) { return measure(doc, c); });
    })).then(function (res) {
      if (mine !== run) return null; // a newer change is being tested
      var base = res[0].px;
      return res.map(function (r, i) {
        var c = CONDITIONS[i], factor = c.def / 16 * c.zoom;
        r.cond = c;
        r.wanted = base * factor;
        r.grows = factor === 1 || r.px >= r.wanted * 0.95;
        r.ok = r.grows && !r.problems.length && !r.sideways;
        return r;
      });
    });
  }

  // ---------- rendering ----------
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  // Goal status: ✓ done, ✗ AA not met yet, – optional (AAA, ★) not met yet.
  // Not circles: those look like radio buttons. Screen readers get words.
  function goalMark(g) {
    var st = el("strong");
    var sym = el("span", { "aria-hidden": "true" }, g.ok ? "✓ " : g.level === "AA" ? "✗ " : "– ");
    st.appendChild(sym);
    st.appendChild(el("span", { class: "visually-hidden" }, g.ok ? "Done: " : "Not done: "));
    st.appendChild(document.createTextNode(g.level + " "));
    return st;
  }

  function renderBadges() {
    var shelf = $("fq-badges");
    shelf.textContent = "";
    BADGES.forEach(function (b) {
      var got = badgeEarned(b.id);
      var li = el("li", { class: "fq-badge" + (got ? " got" : "") });
      li.appendChild(el("span", { class: "fq-badge-mark", "aria-hidden": "true" }, b.name));
      var t = el("span", { class: "fq-badge-text" });
      t.appendChild(el("strong", null, b.title + (got ? " ✓" : " (locked)")));
      t.appendChild(el("span", null, b.desc));
      li.appendChild(t);
      shelf.appendChild(li);
    });
    $("fq-score").textContent = score();
    $("fq-max").textContent = LEVELS.length * (POINTS.AA + POINTS.AAA + POINTS.bonus);
  }

  function renderMap() {
    var map = $("fq-map");
    map.textContent = "";
    LEVELS.forEach(function (L, i) {
      var p = progress[L.id] || {};
      var li = el("li");
      var b = el("button", { type: "button", class: "fq-level-btn" });
      b.disabled = !unlocked(i);
      if (i === current) b.setAttribute("aria-current", "step");
      var medal = p.AAA ? "AAA" : p.AA ? "AA" : "";
      b.appendChild(el("span", { class: "fq-num" }, String(i + 1)));
      b.appendChild(el("span", null, L.title));
      b.appendChild(el("span", { class: "fq-medal" + (medal ? " " + medal : "") }, (medal || (b.disabled ? "🔒" : "–")) + (p.bonus ? " ★" : "")));
      b.setAttribute("aria-label", "Level " + (i + 1) + ": " + L.title + ". " + (b.disabled ? "Locked." : medal ? "Medal: " + medal + (p.bonus ? ", bonus earned." : ".") : "Not done yet."));
      b.addEventListener("click", function () { open(i); $("fq-level-h").focus(); });
      li.appendChild(b);
      map.appendChild(li);
    });
  }

  function buildControls(L) {
    var box = $("fq-controls");
    box.textContent = "";
    L.lines.forEach(function (line) {
      var fs = el("fieldset");
      fs.appendChild(el("legend", null, line.label));
      var ch = el("div", { class: "fz-options" });
      line.options.forEach(function (o, i) {
        var lab = el("label", { class: "fz-option" });
        var r = el("input", { type: "radio", name: "fz-" + line.id, value: String(i) });
        r.checked = state[line.id] === i;
        r.addEventListener("change", function () {
          // Picking an option rebuilds the CSS from the options again.
          state[line.id] = i; delete state.custom;
          // Lines you had typed your own version of go back to the level's start.
          L.lines.forEach(function (l2) { if (!(state[l2.id] >= 0)) state[l2.id] = L.start[l2.id]; });
          $("fq-code-status").textContent = "Back to the options: your typed CSS was replaced.";
          buildControls(L); evaluate();
        });
        lab.appendChild(r);
        var t = el("span");
        t.appendChild(el("strong", null, o[0]));
        t.appendChild(el("code", null, o[1]));
        lab.appendChild(t);
        ch.appendChild(lab);
      });
      fs.appendChild(ch);
      box.appendChild(fs);
    });
  }

  // ---------- the preview (the simulators) ----------
  var preview = $("fz-preview"), wrap = $("fz-frame-wrap");
  function renderPreview() {
    var L = LEVELS[current], css = levelCss(L, state);
    var avail = wrap.clientWidth, fit = Math.min(window.fqPreviewMax || 1, avail / VIEW_W);
    var h = wrap.clientHeight;
    preview.style.width = VIEW_W / sim.zoom + "px";
    preview.style.height = h / fit / sim.zoom + "px";
    preview.style.transform = "scale(" + sim.zoom * fit + ")";
    $("fz-sim-note").textContent = "Simulated window: " + VIEW_W + " CSS px wide" +
      (sim.zoom > 1 ? ", zoomed to " + sim.zoom * 100 + "%, so the page thinks it is " + Math.round(VIEW_W / sim.zoom) + "px wide" : "") +
      ". Shown at " + Math.round(fit * 100) + "% to fit.";
    load(preview, srcdoc(css, sim.def)).then(function (doc) {
      var r = measure(doc, { zoom: sim.zoom });
      r.problems.forEach(function (p) { p.el.style.outline = "3px solid #d93025"; p.el.style.outlineOffset = "-3px"; });
      var out = $("fz-sim-out");
      out.textContent = "";
      var base = lastResults ? lastResults[0].px : r.px;
      var wanted = base * sim.def / 16 * sim.zoom;
      var grows = r.px >= wanted * 0.95;
      out.appendChild(li(grows ? "pass" : "fail", "Card text on screen: " + round(r.px) + "px" + (sim.def === 16 && sim.zoom === 1 ? " (standard size)" : grows ? " ✓ grew as asked" : " ✗ the user asked for about " + round(wanted) + "px")));
      out.appendChild(li(r.problems.length ? "fail" : "pass", r.problems.length ? "✗ " + cap(r.problems.map(function (p) { return p.text; }).join("; ")) + " (outlined in red)" : "✓ Nothing cut off or overlapping"));
      out.appendChild(li(r.sideways ? "fail" : "pass", r.sideways ? "✗ The page scrolls sideways" : "✓ No sideways scrolling"));
    });
  }
  function round(n) { return Math.round(n * 10) / 10; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function li(cls, text) { var e = el("li", { class: cls }); e.textContent = text; return e; }

  document.querySelectorAll("[name=fz-def], [name=fz-zoom]").forEach(function (r) {
    r.addEventListener("change", function () {
      sim.def = +document.querySelector("[name=fz-def]:checked").value;
      sim.zoom = +document.querySelector("[name=fz-zoom]:checked").value;
      renderPreview();
    });
  });
  function setSim(def, zoom) {
    sim.def = def; sim.zoom = zoom;
    document.querySelectorAll("[name=fz-def]").forEach(function (r) { r.checked = +r.value === def; });
    document.querySelectorAll("[name=fz-zoom]").forEach(function (r) { r.checked = +r.value === zoom; });
    renderPreview();
  }

  // ---------- the test grid and goals ----------
  var lastResults = null;
  function renderGrid(res) {
    var body = $("fz-grid");
    body.textContent = "";
    res.forEach(function (r) {
      var tr = el("tr", { class: r.ok ? "pass" : "fail" });
      var th = el("th", { scope: "row" });
      th.appendChild(document.createTextNode(r.cond.name + " "));
      th.appendChild(el("span", { class: "fq-medal " + (r.cond.level === "base" ? "" : r.cond.level) }, r.cond.level === "base" ? "" : r.cond.level));
      tr.appendChild(th);
      tr.appendChild(el("td", null, r.cond.id === "base" ? round(r.px) + "px" : (r.grows ? "✓ " : "✗ ") + round(r.px) + "px" + (r.grows ? "" : " (wanted " + round(r.wanted) + ")")));
      tr.appendChild(el("td", null, r.problems.length ? "✗ " + r.problems.length : "✓"));
      tr.appendChild(el("td", null, r.sideways ? "✗" : "✓"));
      var td = el("td");
      var show = el("button", { type: "button", class: "fq-small" }, "Show");
      show.setAttribute("aria-label", "Show " + r.cond.name + " in the preview");
      show.addEventListener("click", function () { setSim(r.cond.def, r.cond.zoom); $("fz-preview-h").focus(); });
      td.appendChild(show);
      tr.appendChild(td);
      body.appendChild(tr);
    });
  }

  function goalsFrom(res) {
    function at(id) { return res.filter(function (r) { return r.cond.id === id; })[0]; }
    function why(r) {
      var w = [];
      if (!r.grows) w.push("text stays " + round(r.px) + "px instead of about " + round(r.wanted) + "px");
      var counts = {};
      r.problems.forEach(function (p) { counts[p.text] = (counts[p.text] || 0) + 1; });
      Object.keys(counts).forEach(function (t) { w.push(counts[t] > 1 ? t + " (" + counts[t] + " places)" : t); });
      if (r.sideways) w.push("the page scrolls sideways");
      return w.join("; ");
    }
    var base = at("base"), f32 = at("f32"), z200 = at("z200"), f48 = at("f48"), z300 = at("z300");
    return [
      { level: "AA", label: "Looks right at the standard size", ok: base.ok, note: base.ok ? "" : why(base) },
      { level: "AA", label: "Follows a 32px font size setting", ok: f32.ok, note: f32.ok ? "" : why(f32) },
      { level: "AA", label: "Works at 200% zoom (1.4.4, and 1.4.10 Reflow: the page is now 320px wide)", ok: z200.ok, note: z200.ok ? "" : why(z200) },
      { level: "AAA", label: "Still works at a 48px font size", ok: f48.ok, note: f48.ok ? "" : why(f48) },
      { level: "AAA", label: "Still works at 300% zoom", ok: z300.ok, note: z300.ok ? "" : why(z300) }
    ];
  }

  function evaluate() {
    var L = LEVELS[current], css = levelCss(L, state);
    if (document.activeElement !== $("fq-code")) $("fq-code").value = css;
    renderPreview();
    $("fq-status").textContent = "Testing…";
    testAll(css).then(function (res) {
      if (!res) return;
      lastResults = res;
      renderGrid(res);
      var goals = goalsFrom(res);
      var aa = goals.filter(function (g) { return g.level === "AA"; }).every(function (g) { return g.ok; });
      var aaa = aa && goals.every(function (g) { return g.ok; });
      var bonus = aa && L.bonus.test(state);

      var list = $("fq-goals");
      list.textContent = "";
      goals.concat([{ level: "★", label: "Bonus: " + L.bonus.label, ok: bonus }]).forEach(function (g) {
        var item = el("li", { class: g.ok ? "pass" : (g.level === "AA" ? "fail" : "info") });
        item.appendChild(goalMark(g));
        item.appendChild(document.createTextNode(g.label));
        if (g.note) { item.appendChild(el("br")); item.appendChild(el("span", { class: "fq-note" }, cap(g.note) + ".")); }
        list.appendChild(item);
      });

      var p = progress[L.id] = progress[L.id] || {};
      var before = BADGES.filter(function (b) { return badgeEarned(b.id); }).map(function (b) { return b.id; });
      if (typeof progress._score !== "number") progress._score = score();
      var news = [];
      if (aa && !p.AA) { p.AA = true; progress._score += POINTS.AA; news.push("AA medal (+" + POINTS.AA + ")"); }
      if (aaa && !p.AAA) { p.AAA = true; progress._score += POINTS.AAA; news.push("AAA medal (+" + POINTS.AAA + ")"); }
      if (bonus && !p.bonus) { p.bonus = true; progress._score += POINTS.bonus; news.push("bonus star (+" + POINTS.bonus + ")"); }
      BADGES.forEach(function (b) { if (badgeEarned(b.id) && before.indexOf(b.id) < 0) news.push("badge: " + b.title); });
      if (news.length) {
        saveProgress();
        $("fq-toast").textContent = "🎉 You earned: " + news.join(", ") + ".";
        $("fq-toast").hidden = false;
        renderBadges();
        renderMap();
      }
      var last = current === LEVELS.length - 1;
      $("fq-next").hidden = last;
      $("fq-next").disabled = !p.AA;
      $("fq-end").hidden = !(last && p.AA);
      if (last && p.AA) {
        var got = BADGES.filter(function (b) { return badgeEarned(b.id); }).map(function (b) { return b.title; });
        var max = LEVELS.length * (POINTS.AA + POINTS.AAA + POINTS.bonus);
        $("fq-end").textContent = "That was the last level. Your final score: " + score() + " of " + max + " points. " +
          "Badges: " + (got.length ? got.join(", ") : "none yet") + " (" + got.length + " of " + BADGES.length + "). " +
          (score() < max ? "Missing medals or stars? Pick any level above to go back and get them." : "A perfect score: well done!");
      }
      $("fq-status").textContent = aaa && bonus ? "Perfect: AAA and the bonus." : aaa ? "AAA reached. Can you get the bonus?" : aa ? "AA reached: level passed. Go for AAA?" : "Not passing yet.";
    });
  }

  function open(i) {
    current = i;
    var L = LEVELS[i];
    state = JSON.parse(JSON.stringify(L.start));
    lastResults = null;
    $("fq-level-h").textContent = "Level " + (i + 1) + ": " + L.title;
    $("fq-story").textContent = L.story;
    $("fq-hint").textContent = L.hint;
    $("fq-hint-box").open = false;
    $("fq-toast").hidden = true;
    $("fq-code-status").textContent = "";
    buildControls(L);
    renderMap();
    setSim(16, 1);
    evaluate();
  }

  $("fq-next").addEventListener("click", function () { if (current < LEVELS.length - 1) { open(current + 1); $("fq-level-h").focus(); } });
  $("fq-restart").addEventListener("click", function () { open(current); });
  $("fq-reset").addEventListener("click", function () {
    if (!confirm("Forget all medals and badges and start again?")) return;
    progress = { _score: 0 }; saveProgress(); renderBadges(); open(0);
  });
  // ---------- typing CSS by hand ----------
  function norm(t) { return t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};:,])\s*/g, "$1").trim(); }
  function readCss(text) {
    var L = LEVELS[current], n = norm(text), unmatched = [];
    state.custom = text;
    // Where the text contains one of a line's options, select it, so the controls follow.
    L.lines.forEach(function (line) {
      var found = -1;
      line.options.forEach(function (o, i) { var c = norm(o[1]); if (c && n.indexOf(c) >= 0 && found < 0) found = i; });
      // A "no rule" option counts only if the CSS doesn't mention that selector at all.
      var sel = line.options.map(function (o) { var m = /^([^{@/]+)\{/.exec(o[1].trim()); return m ? m[1].trim().split(",")[0].trim() : null; }).filter(Boolean)[0];
      var mentioned = sel && new RegExp("(^|[\\s,}])" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*[,{]").test(n);
      if (found < 0 && !mentioned) line.options.forEach(function (o, i) { if (!norm(o[1]) && found < 0) found = i; });
      document.querySelectorAll("[name=fz-" + line.id + "]").forEach(function (r) { r.checked = +r.value === found && found >= 0; });
      if (found >= 0) state[line.id] = found; else { state[line.id] = -1; unmatched.push(line.label.toLowerCase()); }
    });
    $("fq-code-status").textContent = "Testing your CSS as you typed it." +
      (unmatched.length ? " Your own version of: " + unmatched.join(", ") + " (no option selected)." : "");
    evaluate();
  }
  var typing;
  $("fq-code").addEventListener("input", function () {
    clearTimeout(typing);
    typing = setTimeout(function () { readCss($("fq-code").value); }, 500);
  });

  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText($(b.getAttribute("data-copy")).value).then(function () {
        b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500);
      }, function () {});
    });
  });
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(renderPreview, 200); });

  renderBadges();
  var start = 0;
  while (start < LEVELS.length - 1 && (progress[LEVELS[start].id] || {}).AA) start++;
  open(start);
})();
