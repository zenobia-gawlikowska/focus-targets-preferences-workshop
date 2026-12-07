/*
 * Playground: edit a broken exercise page and see the preview and
 * report update. Uses window.ftpCheck from inspector.js.
 */
(function () {
  "use strict";

  var editor = document.getElementById("pg-editor");
  var frame = document.getElementById("pg-frame");
  var starter = document.getElementById("pg-starter");
  var auto = document.getElementById("pg-auto");
  var tabIndent = document.getElementById("pg-tab");
  var report = document.getElementById("pg-report-body");
  var count = document.getElementById("pg-count");
  var status = document.getElementById("pg-status");

  var whole = document.getElementById("pg-whole");
  var editorLabel = document.getElementById("pg-editor-label");
  var editHint = document.getElementById("pg-edit-hint");

  var originals = {};
  // The full page being edited. The editor shows either all of it or just
  // the <style id="exercise"> block.
  var page = "";
  var STYLE = /(<style id="exercise">)([\s\S]*?)(<\/style>)/;
  var lastAnnounced = null;
  var pendingScroll = 0;

  // ---------- storage (best effort) ----------

  function storeKey() { return "ftp-playground:" + starter.value; }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function forget(key) { try { localStorage.removeItem(key); } catch (e) {} }

  // ---------- starter pages ----------

  // Strip the workshop banner and scripts so students edit only the page itself.
  function cleanStarter(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    // The block students edit. The big broken page's first <style> is its exercise.
    var first = doc.querySelector("head style");
    if (first && !doc.getElementById("exercise")) first.id = "exercise";
    doc.querySelectorAll(".demo-banner, script").forEach(function (n) {
      var prev = n.previousSibling;
      if (prev && prev.nodeType === 3 && !prev.nodeValue.trim()) prev.remove();
      n.remove();
    });
    // The parser drops the whitespace around <head> and <body>; put line breaks back.
    var out = doc.documentElement.outerHTML
      .replace(/^(<html[^>]*>)<head>/, "$1\n<head>")
      .replace("</head><body>", "</head>\n<body>");
    return "<!doctype html>\n" + out + "\n";
  }

  function fetchStarter(name) {
    if (originals[name]) return Promise.resolve(originals[name]);
    return fetch(name)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      })
      .then(function (html) {
        originals[name] = cleanStarter(html);
        return originals[name];
      });
  }

  function openStarter(fresh) {
    var saved = fresh ? null : load(storeKey());
    if (saved && STYLE.test(saved)) {
      page = saved;
      showInEditor();
      update(true);
      return;
    }
    fetchStarter(starter.value).then(function (html) {
      page = html;
      showInEditor();
      forget(storeKey());
      pendingScroll = 0;
      update(true);
    }).catch(function () {
      report.innerHTML = "";
      report.appendChild(el("p", { class: "pg-problem" },
        "Couldn’t load " + starter.value + ". Open this page through a web server " +
        "(for example: python3 -m http.server 8000), not as a file."));
    });
  }

  // ---------- preview ----------

  function update(announce) {
    try { pendingScroll = frame.contentWindow.scrollY || 0; } catch (e) {}
    frame.dataset.announce = announce ? "1" : "";
    frame.srcdoc = page;
  }

  function topic() { return starter.selectedOptions[0].getAttribute("data-topic") || "all"; }
  function shows(t) { return topic() === "all" || topic() === t; }

  function cssOf(html) { var m = html.match(STYLE); return m ? m[2].replace(/^\n/, "").replace(/\s+$/, "\n") : ""; }
  function showInEditor() {
    editor.value = whole.checked ? page : cssOf(page);
    editorLabel.textContent = whole.checked ? "HTML source of the page" : "CSS of the exercise";
    editHint.textContent = whole.checked
      ? "The whole page. Only the <style id=\"exercise\"> block at the top needs changing."
      : "You only need to change this. Work through the TODOs from the top.";
  }
  // Put the editor's text back into the page.
  function takeFromEditor() {
    if (whole.checked) page = editor.value;
    else page = page.replace(STYLE, function (m, a, b, c) { return a + "\n" + editor.value.replace(/\s+$/, "") + "\n  " + c; });
  }

  frame.addEventListener("load", function () {
    var doc = frame.contentDocument;
    if (!doc || !doc.body) return;
    frame.contentWindow.scrollTo(0, pendingScroll);
    if (stopLive) stopLive();
    stopLive = C.liveFocus(doc, showLive);
    stopsOut.textContent = "";
    // Let animations start before counting them.
    setTimeout(function () { renderReport(doc, frame.dataset.announce === "1"); }, 150);
  });

  // ---------- report ----------

  var C = window.ftpCheck;
  var liveOut = document.getElementById("pg-live");
  var stopsOut = document.getElementById("pg-stops-out");
  var stopLive = null;

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  function flash(target) {
    target.scrollIntoView({ block: "center" });
    var old = target.style.outline, oldOffset = target.style.outlineOffset;
    target.style.outline = "4px solid #ff7a00";
    target.style.outlineOffset = "3px";
    setTimeout(function () { target.style.outline = old; target.style.outlineOffset = oldOffset; }, 1600);
  }

  // Blank out comments so text mentioned in them isn't matched.
  function maskComments(src) {
    return src.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, function (m) { return m.replace(/[^\n]/g, " "); });
  }

  function select(start, end) {
    var src = editor.value;
    editor.focus();
    editor.setSelectionRange(start, end);
    var line = src.slice(0, start).split("\n").length - 1;
    var lh = parseFloat(getComputedStyle(editor).lineHeight) || 20;
    editor.scrollTop = Math.max(0, line * lh - editor.clientHeight / 3);
  }

  // Find the start tag of `target` in the source: the nth <tag in document order.
  function goToElement(target) {
    if (!whole.checked) { whole.checked = true; showInEditor(); }
    var tag = target.tagName.toLowerCase();
    var all = Array.prototype.indexOf.call(target.ownerDocument.getElementsByTagName(tag), target);
    var re = new RegExp("<" + tag + "\\b[^>]*>", "gi");
    var src = maskComments(editor.value), m, i = 0;
    while ((m = re.exec(src))) if (i++ === all) return select(m.index, m.index + m[0].length);
    editor.focus();
  }

  // Find a CSS rule by its selector in the <style> block.
  function goToRule(selector) {
    var src = maskComments(editor.value);
    var first = selector.split(",")[0].trim();
    var i = src.indexOf(first + " {");
    if (i < 0) i = src.indexOf(first);
    if (i >= 0) select(i, i + first.length);
    else editor.focus();
  }

  function item(cls, text, sub, onShow, onCode, codeLabel) {
    var li = el("li", { class: "pg-item" });
    var show = el("button", { type: "button", class: "pg-show " + (cls || "") }, text);
    if (onShow) show.addEventListener("click", onShow);
    li.appendChild(show);
    var code = el("button", { type: "button", class: "pg-goto", "aria-label": "Go to code: " + (codeLabel || text) }, "Code");
    code.addEventListener("click", onCode);
    li.appendChild(code);
    if (sub && sub.length) {
      var ul = el("ul", { class: "pg-issues" });
      sub.forEach(function (m) { ul.appendChild(el("li", null, m)); });
      li.appendChild(ul);
    }
    return li;
  }

  function section(title, problems, okText, items) {
    report.appendChild(el("h3", null, title));
    if (!items.length) { report.appendChild(el("p", { class: "pg-ok" }, okText)); return; }
    var ul = el("ul", { class: "pg-list" });
    items.forEach(function (i) { ul.appendChild(i); });
    report.appendChild(ul);
  }

  function rulesItems(list, why) {
    return list.map(function (sel) {
      var text = typeof sel === "string" ? sel : sel.selector;
      return item("", text, [typeof why === "function" ? why(sel) : why], null, function () { goToRule(text.replace(/\s*\{[\s\S]*$/, "")); });
    });
  }

  function renderReport(doc, announce) {
    report.textContent = "";
    // The focus tools only matter for focus exercises.
    liveOut.hidden = !shows("focus");
    document.getElementById("pg-stops").parentElement.hidden = !shows("focus");
    stopsOut.hidden = !shows("focus");
    var problems = 0;
    var f = C.fonts(doc), m = C.motion(doc), t = C.targets(doc);

    if (shows("focus")) {
    // Focus (from the CSS; the live check covers the rest)
    var outline = f.sheet.outlineNone.filter(function (o) { return !o.replaced; });
    problems += outline.length;
    section("Focus: CSS that removes the outline", outline.length, "No rules remove the outline without a replacement.",
      rulesItems(outline, "Removes the focus outline with nothing in its place (2.4.7)."));
    var weak = f.sheet.outlineNone.filter(function (o) { return o.replaced; });
    if (weak.length) {
      problems += weak.length;
      section("Focus: outline replaced by something else", weak.length, "", rulesItems(weak, "Removes the outline and sets a colour instead. Check it is clearly visible (the live check will tell you)."));
    }
    report.appendChild(el("p", { class: "pg-empty" }, "Most focus problems only show when you Tab: use the live check and “Check every tab stop” above."));
    }

    if (shows("targets")) {
    // Targets
    var fails = t.filter(function (x) { return x.status === "fail"; });
    problems += fails.length;
    section("Targets too small (2.5.8)", fails.length, "No target size failures.", fails.map(function (x) {
      var sub = [Math.round(x.w) + " × " + Math.round(x.h) + " px" + (x.clash ? ", too close to " + C.describe(x.clash.el) : "")];
      return item("", C.describe(x.el), sub, function () { flash(x.box); }, function () { goToElement(x.el); });
    }));
    var spaced = t.filter(function (x) { return x.status === "spacing"; }).length;
    var inline = t.filter(function (x) { return x.status === "inline"; }).length;
    report.appendChild(el("p", { class: "pg-empty" }, spaced + " smaller but well spaced (pass) · " + inline + " inline links (exception)"));
    }

    if (shows("text")) {
    // Text size
    var textItems = [];
    if (f.sheet.rootPx.length) textItems = textItems.concat(rulesItems(f.sheet.rootPx, "Font size in px on html or body: the page ignores the user’s font size setting."));
    f.clipped.forEach(function (c) {
      textItems.push(item("", C.where(c), ["Text is cut off at this font size."], function () { flash(c); }, function () { goToElement(c); }));
    });
    problems += textItems.length;
    section("Text size", textItems.length, "Follows the font size setting and nothing is cut off at this size.", textItems);
    var hints = [];
    if (f.sheet.fontPx.length) hints.push(f.sheet.fontPx.length + " font sizes in px");
    if (f.sheet.fixedHeights.length) hints.push(f.sheet.fixedHeights.length + " fixed heights with overflow: hidden");
    if (f.sheet.pxMedia.length) hints.push(f.sheet.pxMedia.length + " breakpoints in px");
    if (hints.length) report.appendChild(el("p", { class: "pg-problem" }, "Will break when text grows: " + hints.join(", ") + "."));
    if (Math.abs(f.defaultPx - 16) < 0.5) report.appendChild(el("p", { class: "pg-problem" }, "Your browser’s font size is 16px, the standard. Set it to Very large (24px) and reload this page to see what really breaks."));
    }

    if (shows("motion")) {
    // Motion
    var motionItems = [];
    if (m.reduce) m.running.forEach(function (r) {
      motionItems.push(item("", C.where(r.el) + " · " + r.name, ["Still moving with reduced motion on."], function () { flash(r.el); }, function () { goToElement(r.el); }));
    });
    if (m.long.length && !m.pause) motionItems.push(item("", m.long.length + " animation(s) longer than 5 s", ["No pause control found (2.2.2)."], null, function () { goToRule("@keyframes"); }, "keyframes"));
    if (!m.sheet.reduceRules && (m.running.length || m.smooth)) motionItems.push(item("", "No prefers-reduced-motion rules", ["Nothing in the CSS reacts to the setting."], null, function () { goToRule("</style>"); }, "end of style block"));
    if (m.reduce && m.smooth) motionItems.push(item("", "scroll-behavior: smooth", ["Still on with reduced motion."], null, function () { goToRule("scroll-behavior"); }));
    m.sheet.hoverMotion.forEach(function (s) {
      motionItems.push(item("", s, ["Moves on hover or focus outside prefers-reduced-motion: no-preference."], null, function () { goToRule(s); }));
    });
    problems += motionItems.length;
    section("Motion" + (m.reduce ? " (reduced motion is on)" : " (reduced motion is off)"), motionItems.length, "No motion problems found.", motionItems);
    if (!m.reduce) report.appendChild(el("p", { class: "pg-problem" }, "Reduced motion is off in your browser. Turn it on (or emulate it in DevTools) to check what still moves."));
    }

    count.textContent = problems ? problems + (problems === 1 ? " problem" : " problems") : "all clear";
    count.className = "pg-count " + (problems ? "bad" : "good");
    if (announce || problems !== lastAnnounced) {
      status.textContent = problems ? "Preview updated. " + count.textContent + " found." : "Preview updated. No problems found.";
      lastAnnounced = problems;
    }
  }

  function showLive(res) {
    liveOut.textContent = "";
    liveOut.appendChild(el("strong", null, C.describe(res.el) + ": "));
    var lines = res.issues.map(function (i) { return (i.sev === "fail" ? "✗ " : i.sev === "warn" ? "⚠ " : "ℹ ") + (i.sc ? i.sc + " · " : "") + i.text; })
      .concat(res.ok.map(function (t) { return "✓ " + t; }));
    liveOut.appendChild(document.createTextNode(lines.join(" ")));
  }

  document.getElementById("pg-stops").addEventListener("click", function () {
    var doc = frame.contentDocument;
    if (!doc || !doc.body) return;
    C.snapshot(doc);
    var res = C.checkAllStops(doc);
    stopsOut.textContent = "";
    var bad = res.stops.filter(function (r) { return r.issues.some(function (i) { return i.sev !== "info"; }); });
    stopsOut.appendChild(el("p", { class: bad.length ? "pg-problem" : "pg-ok" }, bad.length
      ? bad.length + " of " + res.stops.length + " tab stops have a problem:"
      : "All " + res.stops.length + " tab stops look fine."));
    if (res.noFocusVisible) stopsOut.appendChild(el("p", { class: "pg-empty" }, "Start this check with Enter, not a click, so the browser shows keyboard focus styles."));
    var ul = el("ul", { class: "pg-list" });
    bad.forEach(function (r) {
      ul.appendChild(item("", C.describe(r.el), r.issues.map(function (i) { return (i.sc ? i.sc + " · " : "") + i.text; }),
        function () { flash(r.el); }, function () { goToElement(r.el); }));
    });
    stopsOut.appendChild(ul);
    status.textContent = stopsOut.firstChild.textContent;
  });

  // ---------- editor ----------

  var timer;
  editor.addEventListener("input", function () {
    takeFromEditor();
    save(storeKey(), page);
    if (!auto.checked) return;
    clearTimeout(timer);
    timer = setTimeout(function () { update(false); }, 500);
  });

  var escaped = false;
  editor.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { escaped = true; return; }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); update(true); return; }
    if (e.key !== "Tab" || !tabIndent.checked || e.shiftKey || escaped) { escaped = false; return; }
    e.preventDefault();
    // insertText keeps the browser's undo history.
    if (!document.execCommand || !document.execCommand("insertText", false, "  ")) {
      editor.setRangeText("  ", editor.selectionStart, editor.selectionEnd, "end");
      editor.dispatchEvent(new Event("input"));
    }
  });

  // ---------- full-screen preview ----------

  var full = document.getElementById("pg-full");
  var fullFrame = document.getElementById("pg-full-frame");

  document.getElementById("pg-full-open").addEventListener("click", function () {
    fullFrame.srcdoc = page;
    full.showModal();
  });
  document.getElementById("pg-full-close").addEventListener("click", function () { full.close(); });
  full.addEventListener("close", function () { fullFrame.srcdoc = ""; });

  fullFrame.addEventListener("load", function () {
    var doc = fullFrame.contentDocument;
    if (!doc || !doc.body || !full.open) return;
    // Esc pressed inside the page doesn't reach the dialog, so listen for it there too.
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") full.close(); });
    // Start inside the page, so screen reader navigation begins there.
    fullFrame.focus();
  });

  // ---------- toolbar ----------

  document.getElementById("pg-run").addEventListener("click", function () { update(true); });

  document.getElementById("pg-reset").addEventListener("click", function () {
    if (page !== originals[starter.value] &&
        !confirm("Throw away your changes and start this topic again?")) return;
    openStarter(true);
  });

  document.getElementById("pg-download").addEventListener("click", function () {
    var blob = new Blob([page], { type: "text/html" });
    var a = el("a", { href: URL.createObjectURL(blob), download: starter.value.replace(".html", "-mine.html") });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  });

  whole.addEventListener("change", function () { showInEditor(); });

  starter.addEventListener("change", function () {
    try { history.replaceState(null, "", "?page=" + encodeURIComponent(starter.value)); } catch (e) {}
    pendingScroll = 0;
    openStarter(false);
  });

  try { tabIndent.checked = load("ftp-playground:tab") === "1"; } catch (e) {}
  tabIndent.addEventListener("change", function () { save("ftp-playground:tab", tabIndent.checked ? "1" : "0"); });

  var wanted = new URLSearchParams(location.search).get("page");
  if (wanted && starter.querySelector("option[value='" + wanted.replace(/'/g, "") + "']")) starter.value = wanted;
  // Load the original too, so Reset can tell whether anything changed.
  fetchStarter(starter.value).catch(function () {});
  openStarter(false);
})();
