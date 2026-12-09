/*
 * Target Quest (target-size.html): six levels, each a small page whose CSS
 * (and sometimes HTML) is chosen from a few options per line.
 *
 * Every change is tested in hidden iframes at two window widths: desktop
 * (640 CSS px) and phone (360 CSS px), because wrapping changes spacing.
 *   AA:  2.5.8. Every target is at least 24×24, or passes by spacing (a 24px
 *        circle on its centre touches no other target and no other small
 *        target's circle), or is a link inside a sentence. Hit areas must
 *        not overlap.
 *   AAA: 2.5.5. Every target (except inline links) is at least 44×44.
 * A ::after with position: absolute counts as part of the target's hit area.
 */
(function () {
  "use strict";

  var KEY = "ftp-target-quest:v1";
  var MIN = 24, BIG = 44, VIEW_H = 460;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- the page ----------
  var PARTS = {
    intro: '<p class="intro">Every screen has a hearing loop. Read the <a href="#">access guide</a> before you visit.</p>',
    pager: '<nav class="pager" aria-label="Pages"><a href="#" aria-label="Previous page">‹</a><a href="#" aria-current="page">1</a><a href="#">2</a><a href="#">3</a><a href="#">4</a><a href="#" aria-label="Next page">›</a></nav>',
    icons: '<article class="card"><h2>Paper Moons</h2><div class="tools">' +
      '<button type="button" class="icon" aria-label="Save">♥</button><button type="button" class="icon" aria-label="Share">↗</button>' +
      '<button type="button" class="icon" aria-label="Add to calendar">+</button><button type="button" class="icon" aria-label="More">⋯</button>' +
      '</div><p>An animated journey across a city made of paper.</p></article>',
    cookie: '<div class="cookie"><p>We use cookies to remember your seats.</p><div class="cookie-actions">' +
      '<button type="button" class="accept">Accept</button><button type="button" class="close" aria-label="Close">×</button></div></div>',
    chips: '<div class="chips" role="group" aria-label="Show only">' +
      ['Drama', 'Family', 'Comedy', 'Documentary', 'Captioned', 'Relaxed', 'Silent films'].map(function (c) { return '<button type="button" class="chip">' + c + '</button>'; }).join("") + '</div>',
    checks: '{CHECKS}'
  };
  var CHECK_ITEMS = ["Wheelchair space", "Aisle seat", "Hearing loop", "Captions"];

  // A page that gets everything right. Each level breaks part of it on purpose.
  var COMMON =
    "body{margin:0;font:1rem/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:#17131f;background:#fffdf8;padding:0 1rem 1rem}\n" +
    "h1{font-size:1.4rem;margin:.6em 0 .3em}.intro{margin:0 0 1rem}.intro a{color:#3b2a8a}\n" +
    "button{font:inherit;cursor:pointer}\n" +
    ".pager{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0}.pager a{display:inline-grid;place-items:center;min-width:2.75rem;min-height:2.75rem;color:#1d1630;border-radius:6px;font-size:.9rem}.pager a[aria-current]{background:#1d1630;color:#fff}\n" +
    ".card{background:#fff;border:1px solid #ddd6c8;border-radius:8px;padding:.75rem;margin:1rem 0}.card h2{font-size:1.1rem;margin:0 0 .4rem}.card p{margin:.4rem 0 0}\n" +
    ".tools{display:flex;gap:.5rem}.icon{display:inline-grid;place-items:center;width:2.75rem;height:2.75rem;padding:0;border:0;border-radius:6px;background:#1f5fa8;color:#fff;font-size:.9rem;line-height:1}\n" +
    ".cookie{background:#fff;border:2px solid #f2b632;border-radius:8px;padding:.6rem .8rem;margin:1rem 0;display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem}.cookie p{margin:0;flex:1 1 12rem}\n" +
    ".cookie-actions{display:flex;align-items:center;gap:.5rem}.accept{min-height:2.75rem;padding:0 1rem;border:0;border-radius:6px;background:#1d1630;color:#fff;font-weight:700}\n" +
    ".close{display:inline-grid;place-items:center;min-width:2.75rem;min-height:2.75rem;padding:0;border:0;background:none;font-size:1.25rem;line-height:1}\n" +
    ".chips{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0}.chip{min-height:2.75rem;padding:0 1rem;border:1px solid #1d1630;border-radius:999px;background:#fff;color:#1d1630;font-size:.85rem}\n" +
    ".prefs{margin:1rem 0}.prefs p{font-weight:700;margin:0 0 .25rem}.check{display:flex;align-items:center;gap:.5rem;min-height:2.75rem}\n";

  // ---------- reusable lines ----------
  var PAGER_SIZE = { id: "psize", label: "Page number size", options: [
    ["Just the digit, 3px padding", ".pager a { min-width: 0; min-height: 0; padding: 0 3px; }"],
    ["At least 24 × 24px", ".pager a { min-width: 24px; min-height: 24px; }"],
    ["At least 2.75rem (44px)", ".pager a { min-width: 2.75rem; min-height: 2.75rem; }"]
  ] };
  var PAGER_GAP = { id: "pgap", label: "Gap between page numbers", options: [
    ["2px", ".pager { gap: 2px; }"],
    ["6px", ".pager { gap: 6px; }"],
    ["0.75rem (12px)", ".pager { gap: 0.75rem; }"]
  ] };
  var ICON_SIZE = { id: "isize", label: "Icon button size", options: [
    ["16px, the size of the icon", ".icon { width: 16px; height: 16px; font-size: 0.7rem; }"],
    ["24px", ".icon { width: 24px; height: 24px; }"],
    ["2.75rem (44px)", ".icon { width: 2.75rem; height: 2.75rem; }"]
  ] };
  var ICON_HIT = { id: "ihit", label: "Extra hit area (same look)", options: [
    ["None", "/* no extra hit area */"],
    ["Grow by 4px with ::after", ".icon { position: relative; }\n.icon::after { content: \"\"; position: absolute; inset: -4px; }"],
    ["Grow by 14px with ::after", ".icon { position: relative; }\n.icon::after { content: \"\"; position: absolute; inset: -14px; }"]
  ] };
  var ICON_GAP = { id: "igap", label: "Gap between icons", options: [
    ["2px", ".tools { gap: 2px; }"],
    ["8px", ".tools { gap: 8px; }"],
    ["1rem (16px)", ".tools { gap: 1rem; }"]
  ] };
  var CLOSE_SIZE = { id: "csize", label: "Close button size", options: [
    ["16 × 16px", ".close { min-width: 0; min-height: 0; width: 16px; height: 16px; font-size: 1rem; }"],
    ["24 × 24px", ".close { min-width: 24px; min-height: 24px; }"],
    ["2.75rem (44px)", ".close { min-width: 2.75rem; min-height: 2.75rem; }"]
  ] };
  var CLOSE_PLACE = { id: "cplace", label: "Where the close button sits", options: [
    ["Right next to Accept (2px)", ".cookie-actions { gap: 2px; }"],
    ["0.75rem (12px) from Accept", ".cookie-actions { gap: 0.75rem; }"],
    ["Alone, in the top corner of the banner", ".cookie { position: relative; padding-right: 3.5rem; }\n.close { position: absolute; top: 0.25rem; right: 0.25rem; }"]
  ] };
  var CHIP_H = { id: "chiph", label: "Filter button height", options: [
    ["height: 18px", ".chip { min-height: 0; height: 18px; padding: 0 10px; font-size: 0.75rem; }"],
    ["min-height: 24px", ".chip { min-height: 24px; padding: 0 10px; }"],
    ["min-height: 2.75rem", ".chip { min-height: 2.75rem; padding: 0 1rem; }"]
  ] };
  var CHIP_GAP = { id: "chipgap", label: "Gap between filter buttons", options: [
    ["2px both ways", ".chips { gap: 2px; }"],
    ["2px between rows, 8px across", ".chips { gap: 2px 8px; }"],
    ["0.5rem both ways", ".chips { gap: 0.5rem; }"]
  ] };
  var CHECK_LABEL = { id: "clabel", label: "Checkbox labels (HTML)", html: true, options: [
    ["Text in a <span> next to it", '<span class="check"><input type="checkbox" id="c{i}"> <span>{t}</span></span>'],
    ["<label for> next to it", '<span class="check"><input type="checkbox" id="c{i}"> <label for="c{i}">{t}</label></span>'],
    ["<label> around both", '<label class="check"><input type="checkbox"> {t}</label>']
  ] };
  var CHECK_SIZE = { id: "csz", label: "Checkbox size and rows", options: [
    ["16px boxes, rows 18px apart", ".check { min-height: 0; height: 18px; }\n.check input { width: 16px; height: 16px; margin: 0; }"],
    ["16px boxes, rows 2.75rem tall", ".check { min-height: 2.75rem; }\n.check input { width: 16px; height: 16px; margin: 0; }"],
    ["1.5rem boxes, rows 2.75rem tall", ".check { min-height: 2.75rem; }\n.check input { width: 1.5rem; height: 1.5rem; margin: 0; }"]
  ] };

  var LEVELS = [
    {
      id: "pager", title: "Tiny page numbers", parts: ["pager"],
      story: "The page numbers are just the digits, 13px wide, packed 2px apart. People keep landing on page 3 when they wanted page 2.",
      lines: [PAGER_SIZE, PAGER_GAP], start: { psize: 0, pgap: 0 },
      hint: "Small targets can pass if they’re far enough apart: their centres need 24px between them. Or make them 24px.",
      bonus: { label: "Pass AA with tiny numbers, using only spacing", test: function (s) { return s.psize === 0; } }
    },
    {
      id: "icons", title: "Icon soup", parts: ["icons"],
      story: "The designer wants four small 16px icon buttons in a tight row. You can’t change how they look, but you can change what you can hit.",
      lines: [ICON_SIZE, ICON_HIT, ICON_GAP], start: { isize: 0, ihit: 0, igap: 0 },
      hint: "An absolutely positioned ::after with a negative inset makes the clickable area bigger without changing the look. But hit areas mustn’t overlap.",
      bonus: { label: "Keep the 16px look and pass with a bigger hit area", test: function (s) { return s.isize === 0 && s.ihit !== 0; } }
    },
    {
      id: "close", title: "Close call", parts: ["cookie"],
      story: "The cookie banner’s × is 16px and sits right next to “Accept”. Try to close it on a bumpy tram and you’ve accepted all cookies.",
      lines: [CLOSE_SIZE, CLOSE_PLACE], start: { csize: 0, cplace: 0 },
      hint: "Small next to big is hard: the 24px circle mustn’t touch the big button’s box at all. Move it away, or make it bigger.",
      bonus: { label: "Close button 2.75rem, away from Accept", test: function (s) { return s.csize === 2 && s.cplace === 2; } }
    },
    {
      id: "chips", title: "Fine on desktop", parts: ["chips"],
      story: "Seven filter buttons, 18px tall. On a wide screen they sit in one row and pass. On a phone they wrap into rows only 2px apart.",
      lines: [CHIP_H, CHIP_GAP], start: { chiph: 0, chipgap: 0 },
      hint: "Look at the phone row in the test results. When targets wrap, the gap between rows matters as much as the gap between buttons.",
      bonus: { label: "Comfortable on touch: 2.75rem tall", test: function (s) { return s.chiph === 2; } }
    },
    {
      id: "checks", title: "Click the words", parts: ["checks"],
      story: "Seat preferences: four 16px checkboxes, with the text in a plain <span>. Clicking the words does nothing, so you have to hit a 16px box.",
      lines: [CHECK_LABEL, CHECK_SIZE], start: { clabel: 0, csz: 0 },
      hint: "A <label> makes the text part of the target. Wrapping the checkbox in it makes one big target instead of two small ones.",
      bonus: { label: "One target per option: <label> around both", test: function (s) { return s.clabel === 2; } }
    },
    {
      id: "boss", title: "Everything at once", parts: ["pager", "icons", "cookie", "chips", "checks"],
      story: "The whole page, with every problem from the earlier levels. Make every target easy to hit, on desktop and on a phone.",
      lines: [PAGER_SIZE, PAGER_GAP, ICON_SIZE, ICON_HIT, ICON_GAP, CLOSE_SIZE, CLOSE_PLACE, CHIP_H, CHIP_GAP, CHECK_LABEL, CHECK_SIZE],
      start: { psize: 0, pgap: 0, isize: 0, ihit: 0, igap: 0, csize: 0, cplace: 0, chiph: 0, chipgap: 0, clabel: 0, csz: 0 },
      hint: "Work through it one component at a time, and keep an eye on the phone row.",
      bonus: { label: "Big enough without tricks: AAA everywhere, no ::after", test: function (s) { return s.ihit === 0; } }
    }
  ];

  var CONDITIONS = [
    { id: "desk", name: "Desktop, 640px wide", width: 640 },
    { id: "phone", name: "Phone, 360px wide", width: 360 }
  ];

  var BADGES = [
    { id: "A", name: "24", title: "Hit it", desc: "Pass the first level." },
    { id: "AA", name: "AA", title: "Conformant", desc: "Pass every level at AA: 2.5.8 on desktop and phone." },
    { id: "AAA", name: "44", title: "Thumb friendly", desc: "Pass every level at AAA: every target 44 × 44px." },
    { id: "boss", name: "★", title: "Sharpshooter", desc: "Beat the last level at AAA with the bonus star." }
  ];
  var POINTS = { AA: 100, AAA: 100, bonus: 50 };

  // ---------- progress ----------
  function loadProgress() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function saveProgress() {
    try { localStorage.setItem(KEY, JSON.stringify(progress)); }
    catch (e) { $("fq-storage").hidden = false; }
  }
  var progress = loadProgress();
  var current = 0, state = {}, view = { width: 640, overlay: true, magnify: 1 };

  function unlocked(i) { return i === 0 || (progress[LEVELS[i - 1].id] || {}).AA || (progress[LEVELS[i].id] || {}).AA; }
  function maxScore() { return LEVELS.length * (POINTS.AA + POINTS.AAA + POINTS.bonus); }
  function score() {
    if (typeof progress._score === "number") return progress._score;
    return LEVELS.reduce(function (t, l) { var p = progress[l.id] || {}; return t + (p.AA ? POINTS.AA : 0) + (p.AAA ? POINTS.AAA : 0) + (p.bonus ? POINTS.bonus : 0); }, 0);
  }
  function badgeEarned(id) {
    var all = function (k) { return LEVELS.every(function (l) { return (progress[l.id] || {})[k]; }); };
    if (id === "A") return !!(progress.pager || {}).AA;
    if (id === "AA") return all("AA");
    if (id === "AAA") return all("AAA");
    if (id === "boss") return !!((progress.boss || {}).AAA && (progress.boss || {}).bonus);
    return false;
  }

  // ---------- building a page ----------
  function levelCss(L, s) {
    if (typeof s.custom === "string") return s.custom;
    return L.lines.filter(function (l) { return !l.html; }).map(function (line) { return line.options[s[line.id]][1]; }).join("\n");
  }
  function levelHtml(L, s) {
    var checkLine = L.lines.filter(function (l) { return l.id === "clabel"; })[0];
    var checkTpl = checkLine ? checkLine.options[s.clabel][1] : CHECK_LABEL.options[2][1];
    var checks = '<form class="prefs"><p>Seat needs</p>' + CHECK_ITEMS.map(function (t, i) {
      return checkTpl.replace(/\{i\}/g, i).replace(/\{t\}/g, t);
    }).join("") + "</form>";
    return "<h1>What’s on</h1>" + PARTS.intro + L.parts.map(function (p) { return p === "checks" ? checks : PARTS[p]; }).join("");
  }
  // The HTML choice (level 5) isn't typed: show it read-only above the CSS box.
  function showHtml(L, s) {
    var h = L.lines.filter(function (l) { return l.html; })[0];
    $("tq-html-box").hidden = !h;
    if (h) $("tq-html").textContent = h.options[s[h.id]][1].replace(/\{i\}/g, "1").replace(/\{t\}/g, CHECK_ITEMS[0]);
  }
  function srcdoc(L, s) {
    return "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'>" +
      "<style>" + COMMON + levelCss(L, s) + "</style></head><body>" + levelHtml(L, s) + "</body></html>";
  }
  function load(frame, html) {
    return new Promise(function (resolve) {
      frame.onload = function () { resolve(frame.contentDocument); };
      frame.srcdoc = html;
    });
  }

  // ---------- measuring ----------
  function rectOf(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }
  function union(a, b) { return { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) }; }

  // The visible box plus an absolutely positioned ::after, if it reaches further.
  function hitArea(el, win) {
    var r = rectOf(el);
    var a = win.getComputedStyle(el, "::after");
    if (a.content && a.content !== "none" && a.position === "absolute") {
      var cs = win.getComputedStyle(el);
      var px = function (v) { return parseFloat(v) || 0; };
      var inner = { left: r.left + px(cs.borderLeftWidth), top: r.top + px(cs.borderTopWidth), right: r.right - px(cs.borderRightWidth), bottom: r.bottom - px(cs.borderBottomWidth) };
      r = union(r, { left: inner.left + px(a.left), top: inner.top + px(a.top), right: inner.right - px(a.right), bottom: inner.bottom - px(a.bottom) });
    }
    return r;
  }

  function nameOf(el) {
    var n = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
    if (el.type === "checkbox") {
      var l = el.closest("label") || (el.id && el.ownerDocument.querySelector("label[for='" + el.id + "']"));
      n = l ? l.textContent.trim() : (el.nextElementSibling ? el.nextElementSibling.textContent.trim() : "checkbox");
      return "checkbox “" + n + "”";
    }
    var kind = el.classList.contains("chip") ? "filter" : el.closest(".pager") ? "page link" : el.tagName === "A" ? "link" : "button";
    return kind + " “" + n + "”";
  }

  function targets(doc) {
    var win = doc.defaultView, list = [];
    doc.querySelectorAll("a[href], button, input").forEach(function (el) {
      var r = hitArea(el, win);
      if (el.type === "checkbox") {
        // A label is part of the target: it toggles the same checkbox.
        var wrapLabel = el.closest("label");
        var forLabel = el.id && doc.querySelector("label[for='" + el.id + "']");
        if (wrapLabel) r = rectOf(wrapLabel);
        else if (forLabel) r = union(r, rectOf(forLabel));
      }
      var inline = el.tagName === "A" && win.getComputedStyle(el).display === "inline" && el.closest("p");
      list.push({ el: el, r: r, w: r.right - r.left, h: r.bottom - r.top, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, inline: !!inline });
    });
    function distToRect(x, y, r) { return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); }
    list.forEach(function (t) { t.under = !t.inline && (t.w < MIN - 0.05 || t.h < MIN - 0.05); });
    list.forEach(function (t) {
      if (t.inline) { t.status = "inline"; t.big = true; return; }
      if (!t.under) { t.status = "pass"; }
      else {
        t.clash = null;
        list.some(function (o) {
          if (o === t) return false;
          // The circle mustn't touch the other target, nor (if that one is small too) its circle.
          var hitsBox = distToRect(t.cx, t.cy, o.r) < MIN / 2 - 0.05;
          var hitsCircle = o.under && Math.hypot(t.cx - o.cx, t.cy - o.cy) < MIN - 0.05;
          if (hitsBox || hitsCircle) { t.clash = o; return true; }
          return false;
        });
        t.status = t.clash ? "fail" : "spacing";
      }
      t.big = t.inline || (t.w >= BIG - 0.5 && t.h >= BIG - 0.5);
    });
    var overlaps = [];
    list.forEach(function (a, i) {
      list.forEach(function (b, j) {
        if (j <= i || a.el.contains(b.el) || b.el.contains(a.el)) return;
        var ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        var oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (ox > 0.5 && oy > 0.5) overlaps.push([a, b]);
      });
    });
    return { list: list, overlaps: overlaps };
  }

  function judge(res) {
    var fails = res.list.filter(function (t) { return t.status === "fail"; });
    var small = res.list.filter(function (t) { return !t.big; });
    return { res: res, fails: fails, small: small, aa: !fails.length && !res.overlaps.length, aaa: !fails.length && !res.overlaps.length && !small.length };
  }

  // Hidden iframes, one per window width.
  var testFrames = CONDITIONS.map(function (c) {
    var f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    f.title = "Test page";
    f.setAttribute("sandbox", "allow-same-origin");
    f.style.cssText = "position:absolute;left:-10000px;top:0;border:0;width:" + c.width + "px;height:" + VIEW_H + "px";
    document.body.appendChild(f);
    return f;
  });

  var run = 0;
  function testAll(L, s) {
    var mine = ++run, html = srcdoc(L, s);
    return Promise.all(CONDITIONS.map(function (c, i) {
      return load(testFrames[i], html).then(function (doc) { var j = judge(targets(doc)); j.cond = c; return j; });
    })).then(function (r) { return mine === run ? r : null; });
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
  function li(cls, text) { var e = el("li", { class: cls }); e.textContent = text; return e; }
  function size(t) { return Math.round(t.w) + " × " + Math.round(t.h) + "px"; }

  function renderBadges() {
    var shelf = $("fq-badges");
    shelf.textContent = "";
    BADGES.forEach(function (b) {
      var got = badgeEarned(b.id);
      var item = el("li", { class: "fq-badge" + (got ? " got" : "") });
      item.appendChild(el("span", { class: "fq-badge-mark", "aria-hidden": "true" }, b.name));
      var t = el("span", { class: "fq-badge-text" });
      t.appendChild(el("strong", null, b.title + (got ? " ✓" : " (locked)")));
      t.appendChild(el("span", null, b.desc));
      item.appendChild(t);
      shelf.appendChild(item);
    });
    $("fq-score").textContent = score();
    $("fq-max").textContent = maxScore();
  }

  function renderMap() {
    var map = $("fq-map");
    map.textContent = "";
    LEVELS.forEach(function (L, i) {
      var p = progress[L.id] || {};
      var item = el("li");
      var b = el("button", { type: "button", class: "fq-level-btn" });
      b.disabled = !unlocked(i);
      if (i === current) b.setAttribute("aria-current", "step");
      var medal = p.AAA ? "AAA" : p.AA ? "AA" : "";
      b.appendChild(el("span", { class: "fq-num" }, String(i + 1)));
      b.appendChild(el("span", null, L.title));
      b.appendChild(el("span", { class: "fq-medal" + (medal ? " " + medal : "") }, (medal || (b.disabled ? "🔒" : "–")) + (p.bonus ? " ★" : "")));
      b.setAttribute("aria-label", "Level " + (i + 1) + ": " + L.title + ". " + (b.disabled ? "Locked." : medal ? "Medal: " + medal + (p.bonus ? ", bonus earned." : ".") : "Not done yet."));
      b.addEventListener("click", function () { open(i); $("fq-level-h").focus(); });
      item.appendChild(b);
      map.appendChild(item);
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
        var r = el("input", { type: "radio", name: "tq-" + line.id, value: String(i) });
        r.checked = state[line.id] === i;
        r.addEventListener("change", function () {
          state[line.id] = i;
          if (!line.html && typeof state.custom === "string") {
            // Picking a CSS option rebuilds the CSS from the options again.
            delete state.custom;
            L.lines.forEach(function (l2) { if (!(state[l2.id] >= 0)) state[l2.id] = L.start[l2.id]; });
            $("fq-code-status").textContent = "Back to the options: your typed CSS was replaced.";
            buildControls(L);
          }
          evaluate();
        });
        lab.appendChild(r);
        var t = el("span");
        t.appendChild(el("strong", null, o[0]));
        t.appendChild(el("code", null, line.html ? o[1].replace(/\{i\}/g, "1").replace(/\{t\}/g, "Aisle seat") : o[1]));
        lab.appendChild(t);
        ch.appendChild(lab);
      });
      fs.appendChild(ch);
      box.appendChild(fs);
    });
  }

  // ---------- the preview ----------
  var preview = $("tq-preview"), wrap = $("tq-frame-wrap");
  var sizer = document.createElement("div"); // gives the scroll area the magnified size
  sizer.setAttribute("aria-hidden", "true");
  wrap.appendChild(sizer);
  var COLOURS = { pass: "#2e7d32", spacing: "#c98a00", fail: "#d93025", inline: "#5f6b7a" };

  function drawOverlay(doc, res) {
    var ov = doc.createElement("div");
    ov.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:10";
    var sx = doc.defaultView.scrollX, sy = doc.defaultView.scrollY;
    res.list.forEach(function (t) {
      var c = COLOURS[t.status];
      var box = doc.createElement("div");
      box.style.cssText = "position:absolute;box-sizing:border-box;left:" + (t.r.left + sx) + "px;top:" + (t.r.top + sy) + "px;width:" + t.w + "px;height:" + t.h + "px;border:2px " + (t.status === "pass" ? "dotted " : "solid ") + c + ";" + (t.status === "fail" ? "background:rgba(217,48,37,.18);" : "");
      ov.appendChild(box);
      if (t.under) {
        var ring = doc.createElement("div");
        ring.style.cssText = "position:absolute;box-sizing:border-box;width:24px;height:24px;border-radius:50%;border:1.5px dashed " + c + ";left:" + (t.cx + sx - 12) + "px;top:" + (t.cy + sy - 12) + "px";
        ov.appendChild(ring);
      }
    });
    res.overlaps.forEach(function (pair) {
      var a = pair[0].r, b = pair[1].r;
      var o = doc.createElement("div");
      o.style.cssText = "position:absolute;background:repeating-linear-gradient(45deg,#d93025 0 3px,transparent 3px 6px);left:" + (Math.max(a.left, b.left) + sx) + "px;top:" + (Math.max(a.top, b.top) + sy) + "px;width:" +
        (Math.min(a.right, b.right) - Math.max(a.left, b.left)) + "px;height:" + (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) + "px";
      ov.appendChild(o);
    });
    // Positioned against the whole document, so body margins can't shift it.
    doc.documentElement.appendChild(ov);
  }

  function renderPreview() {
    var L = LEVELS[current];
    var avail = wrap.clientWidth;
    // Magnified: real 2×, scroll sideways if needed. Otherwise fit the panel.
    var scale = view.magnify > 1 ? view.magnify : Math.min(window.fqPreviewMax || 1, avail / view.width);
    preview.style.width = view.width + "px";
    preview.style.height = VIEW_H + "px";
    preview.style.transform = "scale(" + scale + ")";
    sizer.style.width = view.width * scale + "px";
    sizer.style.height = VIEW_H * scale + "px";
    wrap.style.height = Math.min(VIEW_H * scale, window.fqPreviewMax > 1 ? window.innerHeight * 0.72 : 36 * 16) + "px";
    $("tq-sim-note").textContent = "Simulated window: " + view.width + " CSS px wide, shown at " + Math.round(scale * 100) + "%." +
      (scale > 1 ? " Magnified so you can see the circles; all sizes are real CSS px." : "");
    load(preview, srcdoc(L, state)).then(function (doc) {
      var j = judge(targets(doc));
      if (view.overlay) drawOverlay(doc, j.res);
      var out = $("tq-sim-out");
      out.textContent = "";
      var c = { pass: 0, spacing: 0, inline: 0, fail: 0 };
      j.res.list.forEach(function (t) { c[t.status]++; });
      out.appendChild(li(c.fail ? "fail" : "pass", c.fail ? "✗ " + c.fail + " target" + (c.fail === 1 ? "" : "s") + " too small and too close: " + j.fails.map(function (t) { return nameOf(t.el) + " (" + size(t) + ")"; }).join(", ") : "✓ No target fails 2.5.8"));
      if (c.spacing) out.appendChild(li("warn", c.spacing + " smaller than 24px but passing by spacing (amber)"));
      if (j.res.overlaps.length) out.appendChild(li("fail", "✗ Hit areas overlap (striped): " + j.res.overlaps.map(function (p) { return nameOf(p[0].el) + " and " + nameOf(p[1].el); }).join("; ")));
      if (c.inline) out.appendChild(li("info", c.inline + " link inside a sentence (grey): the inline exception"));
    });
  }

  document.querySelectorAll("[name=tq-width]").forEach(function (r) {
    r.addEventListener("change", function () { view.width = +r.value; renderPreview(); });
  });
  $("tq-overlay").addEventListener("change", function () { view.overlay = $("tq-overlay").checked; renderPreview(); });
  $("tq-magnify").addEventListener("change", function () { view.magnify = $("tq-magnify").checked ? 2 : 1; renderPreview(); });
  function setWidth(w) {
    view.width = w;
    document.querySelectorAll("[name=tq-width]").forEach(function (r) { r.checked = +r.value === w; });
    renderPreview();
  }

  // ---------- the test grid and goals ----------
  function renderGrid(res) {
    var body = $("tq-grid");
    body.textContent = "";
    res.forEach(function (r) {
      var tr = el("tr", { class: r.aa ? "pass" : "fail" });
      tr.appendChild(el("th", { scope: "row" }, r.cond.name));
      tr.appendChild(el("td", null, r.fails.length ? "✗ " + r.fails.length + " fail" : "✓"));
      tr.appendChild(el("td", null, r.res.overlaps.length ? "✗ " + r.res.overlaps.length : "✓"));
      tr.appendChild(el("td", null, r.small.length ? "– " + r.small.length + " under 44px" : "✓"));
      var td = el("td");
      var show = el("button", { type: "button", class: "fq-small" }, "Show");
      show.setAttribute("aria-label", "Show " + r.cond.name + " in the preview");
      show.addEventListener("click", function () { setWidth(r.cond.width); $("tq-preview-h").focus(); });
      td.appendChild(show);
      tr.appendChild(td);
      body.appendChild(tr);
    });
  }

  function why(r, aaa) {
    var w = [];
    r.fails.forEach(function (t) { w.push(nameOf(t.el) + " is " + size(t) + (t.clash ? " and its circle touches " + nameOf(t.clash.el) : "")); });
    r.res.overlaps.forEach(function (p) { w.push("hit areas of " + nameOf(p[0].el) + " and " + nameOf(p[1].el) + " overlap"); });
    if (aaa && !w.length) {
      var names = r.small.slice(0, 3).map(function (t) { return nameOf(t.el) + " (" + size(t) + ")"; });
      w.push("under 44px: " + names.join(", ") + (r.small.length > 3 ? " and " + (r.small.length - 3) + " more" : ""));
    }
    return w.slice(0, 4).join("; ") + (w.length > 4 ? "; and " + (w.length - 4) + " more" : "");
  }

  function evaluate() {
    var L = LEVELS[current];
    if (document.activeElement !== $("fq-code")) $("fq-code").value = levelCss(L, state);
    showHtml(L, state);
    renderPreview();
    $("fq-status").textContent = "Testing…";
    testAll(L, state).then(function (res) {
      if (!res) return;
      renderGrid(res);
      var desk = res[0], phone = res[1];
      var aa = desk.aa && phone.aa, aaa = desk.aaa && phone.aaa, bonus = aa && L.bonus.test(state);
      if (L.id === "boss") bonus = aaa && L.bonus.test(state);
      var goals = [
        { level: "AA", label: "Every target passes 2.5.8 on desktop, and no hit areas overlap", ok: desk.aa, note: desk.aa ? "" : why(desk) },
        { level: "AA", label: "The same on a phone, where things wrap", ok: phone.aa, note: phone.aa ? "" : why(phone) },
        { level: "AAA", label: "Every target is at least 44 × 44px on desktop (2.5.5)", ok: desk.aaa, note: desk.aaa ? "" : desk.aa ? why(desk, true) : "pass AA first" },
        { level: "AAA", label: "The same on a phone", ok: phone.aaa, note: phone.aaa ? "" : phone.aa ? why(phone, true) : "pass AA first" },
        { level: "★", label: "Bonus: " + L.bonus.label, ok: bonus }
      ];
      var list = $("fq-goals");
      list.textContent = "";
      goals.forEach(function (g) {
        var item = el("li", { class: g.ok ? "pass" : (g.level === "AA" ? "fail" : "info") });
        item.appendChild(goalMark(g));
        item.appendChild(document.createTextNode(g.label));
        if (g.note) { item.appendChild(el("br")); item.appendChild(el("span", { class: "fq-note" }, g.note.charAt(0).toUpperCase() + g.note.slice(1) + ".")); }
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
        $("fq-end").textContent = "That was the last level. Your final score: " + score() + " of " + maxScore() + " points. " +
          "Badges: " + (got.length ? got.join(", ") : "none yet") + " (" + got.length + " of " + BADGES.length + "). " +
          (score() < maxScore() ? "Missing medals or stars? Pick any level above to go back and get them." : "A perfect score: well done!");
      }
      $("fq-status").textContent = aaa && bonus ? "Perfect: AAA and the bonus." : aaa ? "AAA reached. Can you get the bonus?" : aa ? "AA reached: level passed. Go for AAA?" : "Not passing yet.";
    });
  }

  function open(i) {
    current = i;
    var L = LEVELS[i];
    state = JSON.parse(JSON.stringify(L.start));
    $("fq-level-h").textContent = "Level " + (i + 1) + ": " + L.title;
    $("fq-story").textContent = L.story;
    $("fq-hint").textContent = L.hint;
    $("fq-hint-box").open = false;
    $("fq-toast").hidden = true;
    $("fq-code-status").textContent = "";
    buildControls(L);
    renderMap();
    view.width = 640;
    document.querySelectorAll("[name=tq-width]").forEach(function (r) { r.checked = +r.value === 640; });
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
      if (line.html) return;
      var found = -1;
      line.options.forEach(function (o, i) { var c = norm(o[1]); if (c && n.indexOf(c) >= 0 && found < 0) found = i; });
      document.querySelectorAll("[name=tq-" + line.id + "]").forEach(function (r) { r.checked = +r.value === found && found >= 0; });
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
      var src = $(b.getAttribute("data-copy"));
      if (navigator.clipboard) navigator.clipboard.writeText("value" in src ? src.value : src.textContent).then(function () {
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
