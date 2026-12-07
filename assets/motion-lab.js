/*
 * Reduced motion page (motion.html): "Wrap my CSS" and copy buttons.
 *
 * The browser parses the pasted CSS (CSSOM), so we don't need our own parser.
 * Motion = animation*, transition*, scroll-behavior. Everything else stays put.
 */
(function () {
  "use strict";

  var EXAMPLE = [
    "html { scroll-behavior: smooth; }",
    "",
    ".card {",
    "  background: #fff;",
    "  border: 1px solid #ddd6c8;",
    "  border-radius: 8px;",
    "  padding: 1rem;",
    "  transition: transform 0.4s, box-shadow 0.4s;",
    "}",
    ".card:hover {",
    "  transform: translateY(-6px) rotate(-1deg);",
    "  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);",
    "}",
    "",
    ".banner {",
    "  background: #f2b632;",
    "  animation: slide-in 1s ease-out;",
    "}",
    ".ticker span {",
    "  display: inline-block;",
    "  animation: scroll 8s linear infinite;",
    "}",
    ".spinner {",
    "  width: 1.5rem; height: 1.5rem;",
    "  border: 3px solid #ccc; border-top-color: #1d1630; border-radius: 50%;",
    "  animation: spin 1s linear infinite;",
    "}",
    "",
    "@keyframes slide-in { from { transform: translateX(-100%); } }",
    "@keyframes scroll { from { transform: translateX(100%); } to { transform: translateX(-100%); } }",
    "@keyframes spin { to { transform: rotate(1turn); } }"
  ].join("\n");

  var SAMPLE_HTML = '<div class="banner">Members’ week: save 20%</div>' +
    '<p class="ticker"><span>Now showing: The Lighthouse Keeper · Paper Moons · Northern Lights Live</span></p>' +
    '<div class="card"><strong>The Lighthouse Keeper</strong><br>Drama · 1 h 52 min</div>' +
    '<p><span class="spinner" style="display:inline-block;vertical-align:middle"></span> Loading seats…</p>';

  var MOTION = /^(animation|transition|scroll-behavior)/;
  var $ = function (id) { return document.getElementById(id); };
  var input = $("mo-in"), output = $("mo-out"), frame = $("mo-frame");

  // A small text parser, so your CSS comes back exactly as you wrote it.
  // Items: { type: "comment" | "rule" | "at" | "raw", ... }
  function parse(text) {
    var items = [], i = 0, n = text.length;
    function skipWs() { while (i < n && /\s/.test(text[i])) i++; }
    while (i < n) {
      skipWs();
      if (i >= n) break;
      if (text.startsWith("/*", i)) {
        var e = text.indexOf("*/", i + 2);
        e = e < 0 ? n : e + 2;
        items.push({ type: "comment", text: text.slice(i, e) });
        i = e;
        continue;
      }
      // Read the prelude up to { or ;
      var j = i, depth = 0, quote = null;
      while (j < n) {
        var c = text[j];
        if (quote) { if (c === quote && text[j - 1] !== "\\") quote = null; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === "(") depth++;
        else if (c === ")") depth--;
        else if (depth === 0 && (c === "{" || c === ";")) break;
        j++;
      }
      var prelude = text.slice(i, j).trim();
      if (j >= n || text[j] === ";") { items.push({ type: "raw", text: prelude + ";" }); i = j + 1; continue; }
      // Find the matching closing brace.
      var k = j + 1, d = 1; quote = null;
      while (k < n && d > 0) {
        var ch = text[k];
        if (quote) { if (ch === quote && text[k - 1] !== "\\") quote = null; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "{") d++;
        else if (ch === "}") d--;
        k++;
      }
      var body = text.slice(j + 1, k - 1);
      if (prelude[0] === "@") items.push({ type: "at", prelude: prelude, body: body });
      else items.push({ type: "rule", selector: prelude, body: body });
      i = k;
    }
    return items;
  }

  // Split a declaration block on top-level semicolons, keeping comments.
  function declarations(body) {
    var out = [], cur = "", depth = 0, quote = null;
    for (var i = 0; i < body.length; i++) {
      var c = body[i];
      if (quote) { if (c === quote && body[i - 1] !== "\\") quote = null; }
      else if (c === '"' || c === "'") quote = c;
      else if (c === "(") depth++;
      else if (c === ")") depth--;
      else if (c === ";" && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ""; continue; }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function propOf(decl) {
    var m = decl.replace(/\/\*[\s\S]*?\*\//g, "").trim().match(/^([-\w]+)\s*:/);
    return m ? m[1].toLowerCase() : "";
  }

  function pad(n) { return new Array(n + 1).join("  "); }
  function block(head, lines, indent) {
    return pad(indent) + head + " {\n" + lines.map(function (l) { return pad(indent + 1) + l; }).join("\n") + "\n" + pad(indent) + "}";
  }
  function reindent(text, indent) {
    return text.split("\n").map(function (l) { return pad(indent) + l.trim(); }).join("\n");
  }

  function walk(items, indent, stats) {
    var kept = [], moved = [];
    items.forEach(function (it) {
      if (it.type === "comment" || it.type === "raw") { kept.push(pad(indent) + it.text); return; }
      if (it.type === "rule") {
        var keep = [], move = [];
        declarations(it.body).forEach(function (d) {
          var p = propOf(d);
          if (MOTION.test(p)) {
            move.push(d + ";");
            if (/^animation/.test(p)) stats.anim.add(it.selector);
            else if (/^transition/.test(p)) stats.trans.add(it.selector);
            else stats.scroll.add(it.selector);
            stats.count++;
          } else keep.push(/^\/\*/.test(d) && !propOf(d) ? d : d + ";");
        });
        if (keep.length || !move.length) kept.push(block(it.selector, keep, indent));
        if (move.length) moved.push(block(it.selector, move, indent));
        return;
      }
      // At-rules: recurse into @media / @supports / @layer, leave the rest alone.
      var nested = /^@(media|supports|layer|container)\b/i.test(it.prelude) && !/prefers-reduced-motion/.test(it.prelude);
      if (nested) {
        var inner = walk(parse(it.body), indent + 1, stats);
        if (inner.kept.length) kept.push(pad(indent) + it.prelude + " {\n" + inner.kept.join("\n") + "\n" + pad(indent) + "}");
        if (inner.moved.length) moved.push(pad(indent) + it.prelude + " {\n" + inner.moved.join("\n") + "\n" + pad(indent) + "}");
      } else {
        kept.push(pad(indent) + it.prelude + " {" + it.body.replace(/\s+$/, "") + (/\n/.test(it.body) ? "\n" + pad(indent) : " ") + "}");
      }
    });
    return { kept: kept, moved: moved };
  }

  function transform(css, mode) {
    var stats = { count: 0, anim: new Set(), trans: new Set(), scroll: new Set() };
    var res = walk(parse(css), 0, stats);
    var out;
    if (mode === "nopref") {
      out = res.kept.join("\n\n");
      if (res.moved.length) {
        out += "\n\n/* Motion: only for people who haven’t asked for less. */\n" +
          "@media (prefers-reduced-motion: no-preference) {\n" +
          res.moved.map(function (t) { return t.replace(/^/gm, "  "); }).join("\n\n") + "\n}";
      }
    } else {
      var lines = [];
      var sel = function (set) { return Array.from(set).join(",\n  "); };
      if (mode === "reduce") {
        if (stats.anim.size) lines.push(block(sel(stats.anim), ["animation: none;"], 1));
        if (stats.trans.size) lines.push(block(sel(stats.trans), ["transition: none;"], 1));
      } else {
        if (stats.anim.size) lines.push(block(sel(stats.anim), ["animation-name: fade-in;", "animation-duration: 0.2s;", "animation-iteration-count: 1;"], 1));
        if (stats.trans.size) lines.push(block(sel(stats.trans), ["transition-property: opacity, color, background-color, border-color, box-shadow;", "transform: none !important;"], 1));
      }
      if (stats.scroll.size) lines.push(block(sel(stats.scroll), ["scroll-behavior: auto;"], 1));
      out = css.trim();
      if (lines.length) {
        out += "\n\n/* Less motion for people who asked for it. */\n@media (prefers-reduced-motion: reduce) {\n" + lines.join("\n\n") + "\n}";
        if (mode === "fade") out += "\n@keyframes fade-in { from { opacity: 0; } }";
      }
    }
    return { css: out, stats: stats };
  }

  function preview(css, pref) {
    // Fake the user's setting: turn the media queries into always-true / always-false.
    var on = pref === "reduce";
    var faked = css
      .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g, on ? "not all" : "all")
      .replace(/\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/g, on ? "all" : "not all")
      .replace(/\(\s*prefers-reduced-motion\s*\)/g, on ? "all" : "not all");
    frame.srcdoc = "<!doctype html><html lang='en'><head><meta charset='utf-8'><style>" +
      "body{font:1rem/1.5 system-ui,sans-serif;margin:1rem;color:#17131f;background:#fffdf8;overflow:hidden}.ticker{overflow:hidden;white-space:nowrap}.banner{padding:.5rem .75rem;border-radius:6px;margin-bottom:.5rem}" +
      faked.replace(/<\/style/gi, "") + "</style></head><body>" + SAMPLE_HTML + "</body></html>";
  }

  frame.addEventListener("load", function () {
    setTimeout(function () {
      var doc = frame.contentDocument;
      if (!doc || !doc.getAnimations) return;
      var running = doc.getAnimations().filter(function (a) { return a.playState === "running"; });
      var names = running.map(function (a) {
        var t = a.effect && a.effect.target;
        return (t ? (t.className ? "." + t.className : t.tagName.toLowerCase()) : "") + " " + (a.animationName || a.transitionProperty || "");
      });
      $("mo-running").textContent = running.length
        ? "Moving in the preview now: " + names.join(", ") + "."
        : "Nothing is moving in the preview.";
    }, 300);
  });

  var lastCss = "";
  function run() {
    var mode = document.querySelector("[name=mo-mode]:checked").value;
    var pref = document.querySelector("[name=mo-pref]:checked").value;
    var r = transform(input.value, mode);
    output.value = r.css;
    lastCss = r.css;
    var s = r.stats;
    $("mo-summary").textContent = s.count
      ? "Found " + s.anim.size + " rule(s) with animations, " + s.trans.size + " with transitions" + (s.scroll.size ? ", and smooth scrolling" : "") + ". " +
        "Check the list: essential motion, like a loading spinner, can stay."
      : "No animations, transitions or smooth scrolling found.";
    preview(lastCss, pref);
  }

  input.value = EXAMPLE;
  var t;
  input.addEventListener("input", function () { clearTimeout(t); t = setTimeout(run, 300); });
  document.querySelectorAll("[name=mo-mode], [name=mo-pref]").forEach(function (r) { r.addEventListener("change", run); });

  function copied(b) { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); }
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText($(b.getAttribute("data-copy")).textContent).then(function () { copied(b); }, function () {});
    });
  });
  document.querySelectorAll("[data-copy-value]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText($(b.getAttribute("data-copy-value")).value).then(function () { copied(b); }, function () {});
    });
  });

  run();
})();
