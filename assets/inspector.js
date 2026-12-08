/*
 * Focus, Targets & Preferences checker
 *
 * Checks a page for:
 *   - Focus:   is there a visible focus indicator (2.4.7)? Is the focused
 *              element hidden behind sticky or fixed content (2.4.11)?
 *   - Targets: are pointer targets at least 24 by 24 CSS pixels, or spaced
 *              well enough (2.5.8)?
 *   - Text:    does the page follow the browser's default font size, and does
 *              any text get cut off when it grows?
 *   - Motion:  what is still moving with reduced motion on, and can moving
 *              content be paused (2.2.2)?
 *
 * Use it three ways:
 *   1. On the demo pages (the "Show checks" button).
 *   2. As a bookmarklet on any page (see index.html).
 *   3. Paste this file into the DevTools console.
 *
 * Add data-ftp-ignore to any element the checks should skip.
 *
 * It is a teaching aid, not a conformance checker. It approximates what a
 * person sees; always confirm by pressing Tab yourself.
 */
(function () {
  "use strict";

  var ATTR = "data-ftp-inspector";
  if (window.ftpInspector && document.querySelector("div[" + ATTR + "=panel]")) {
    window.ftpInspector.toggle();
    return;
  }

  var MIN = 24;

  // ---------- helpers ----------

  function winOf(doc) { return doc.defaultView || window; }
  function cs(el, pseudo) { return winOf(el.ownerDocument).getComputedStyle(el, pseudo || null); }

  function ignored(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n.hasAttribute(ATTR) || n.hasAttribute("data-ftp-ignore")) return true;
    }
    return false;
  }

  function visible(el) {
    if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true })) return false;
    if (!el.getClientRects().length) return false;
    return cs(el).visibility !== "hidden";
  }

  function clean(s) { return (s || "").replace(/\s+/g, " ").trim(); }

  function nameOf(el) {
    var n = clean(el.getAttribute("aria-label"));
    if (!n && el.labels && el.labels[0]) n = clean(el.labels[0].textContent);
    if (!n) n = clean(el.textContent);
    if (!n) n = clean(el.value || el.getAttribute("placeholder") || el.getAttribute("title"));
    return n.length > 42 ? n.slice(0, 40) + "…" : n;
  }

  // "button “Accept all”"
  function describe(el) {
    var n = nameOf(el);
    return el.tagName.toLowerCase() + (n ? " “" + n + "”" : "");
  }

  // "header.cin-top"
  function where(el) {
    var t = el.tagName.toLowerCase();
    if (el.id) return t + "#" + el.id;
    var c = clean(typeof el.className === "string" ? el.className : "").split(" ")[0];
    return c ? t + "." + c : t;
  }

  // The thing a person sees and clicks: a checkbox inside a label is the label.
  function box(el) {
    if (el.tagName === "INPUT" && /^(checkbox|radio)$/.test(el.type)) {
      var l = el.closest("label");
      if (l) return l;
    }
    return el;
  }

  function contrast(a, b) {
    function lum(c) {
      var m = c.match(/[\d.]+/g);
      if (!m) return null;
      var v = m.slice(0, 3).map(function (x) {
        x = x / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    }
    var la = lum(a), lb = lum(b);
    if (la == null || lb == null) return null;
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  // Hide this tool's own UI while measuring, so it never counts as covering the page.
  function hideUi(doc) {
    var els = doc.querySelectorAll("[" + ATTR + "]");
    var old = [];
    els.forEach(function (e) { old.push(e.style.visibility); e.style.visibility = "hidden"; });
    return function () { els.forEach(function (e, i) { e.style.visibility = old[i]; }); };
  }

  // ---------- focus ----------

  var FOCUSABLE = "a[href], area[href], button, input:not([type=hidden]), select, textarea, summary, iframe, [tabindex], [contenteditable=''], [contenteditable=true], audio[controls], video[controls]";

  // Approximate tab order: positive tabindex first, then document order.
  function focusables(doc) {
    var list = Array.prototype.filter.call(doc.querySelectorAll(FOCUSABLE), function (el) {
      if (ignored(el) || el.disabled || el.closest("[inert]")) return false;
      var ti = el.getAttribute("tabindex");
      if (ti !== null && Number(ti) < 0) return false;
      if (el.tagName === "MAIN" && ti === null) return false;
      return visible(box(el));
    });
    var pos = list.filter(function (e) { return e.tabIndex > 0; }).sort(function (a, b) { return a.tabIndex - b.tabIndex; });
    return pos.concat(list.filter(function (e) { return !(e.tabIndex > 0); }));
  }

  var PROPS = ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset", "boxShadow",
    "borderTopColor", "borderBottomColor", "borderLeftColor", "borderTopWidth", "borderBottomWidth",
    "backgroundColor", "color", "textDecorationLine"];

  function read(el, pseudo) {
    var s = cs(el, pseudo), o = {};
    PROPS.forEach(function (p) { o[p] = s[p]; });
    if (pseudo) o.content = s.content;
    return o;
  }

  function readParts(el) {
    var parts = { self: read(el), before: read(el, "::before"), after: read(el, "::after") };
    var p = box(el) !== el ? box(el) : el.parentElement;
    for (var i = 1; p && i <= 2; i++, p = p.parentElement) parts["up" + i] = { el: p, s: read(p) };
    return parts;
  }

  var baseline = new WeakMap();

  // Record what every focusable element looks like before it gets focus.
  function snapshot(doc) {
    focusables(doc).forEach(function (el) {
      if (el !== doc.activeElement) baseline.set(el, readParts(el));
    });
  }

  function hasOutline(s) { return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0; }

  function ringExtent(s) {
    var ext = 0;
    if (hasOutline(s)) ext = parseFloat(s.outlineWidth) + Math.max(0, parseFloat(s.outlineOffset) || 0);
    if (s.boxShadow && s.boxShadow !== "none") {
      s.boxShadow.split(/,(?![^(]*\))/).forEach(function (sh) {
        if (/inset/.test(sh)) return;
        var n = (sh.replace(/rgba?\([^)]*\)/g, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
        if (n.length >= 3) ext = Math.max(ext, Math.max(Math.abs(n[0]), Math.abs(n[1])) + (n[2] || 0) + (n[3] || 0));
      });
    }
    return ext;
  }

  // Is the focus ring cut off by an ancestor with overflow: hidden?
  function clippedBy(el, ext) {
    if (ext <= 0.5) return null;
    var r = el.getBoundingClientRect();
    for (var p = el.parentElement; p && p !== el.ownerDocument.body; p = p.parentElement) {
      var s = cs(p);
      if (!/(hidden|clip|auto|scroll)/.test(s.overflowX + " " + s.overflowY)) continue;
      var pr = p.getBoundingClientRect();
      var l = pr.left + parseFloat(s.borderLeftWidth), t = pr.top + parseFloat(s.borderTopWidth);
      var rr = pr.right - parseFloat(s.borderRightWidth), b = pr.bottom - parseFloat(s.borderBottomWidth);
      if (r.left - ext < l - 0.5 || r.top - ext < t - 0.5 || r.right + ext > rr + 0.5 || r.bottom + ext > b + 0.5) return p;
    }
    return null;
  }

  function indicator(el) {
    var base = baseline.get(el);
    if (!base) return { state: "unknown", text: "No “before” picture of this element. Press Rescan, then try again." };
    var now = readParts(el);
    var strong = [], weak = [];
    Object.keys(now).forEach(function (part) {
      var a = base[part], b = now[part];
      if (!a || !b) return;
      var on = part.indexOf("up") === 0 ? " on " + where(b.el) : (part === "self" ? "" : " on ::" + part);
      a = a.s || a; b = b.s || b;
      if ((a.outlineStyle !== b.outlineStyle || a.outlineWidth !== b.outlineWidth || a.outlineColor !== b.outlineColor) && hasOutline(b))
        strong.push("outline " + b.outlineWidth + " " + b.outlineStyle + on);
      if (a.boxShadow !== b.boxShadow && b.boxShadow !== "none") strong.push("box-shadow" + on);
      if (a.borderTopColor !== b.borderTopColor || a.borderBottomColor !== b.borderBottomColor || a.borderTopWidth !== b.borderTopWidth || a.borderBottomWidth !== b.borderBottomWidth)
        strong.push("border" + on);
      if (a.textDecorationLine !== b.textDecorationLine && b.textDecorationLine !== "none") strong.push("underline" + on);
      if (a.content !== b.content && b.content !== "none" && b.content !== "normal") strong.push("::" + part + " content" + on);
      if (a.backgroundColor !== b.backgroundColor) weak.push({ what: "background colour" + on, ratio: contrast(a.backgroundColor, b.backgroundColor) });
      if (a.color !== b.color) weak.push({ what: "text colour" + on, ratio: contrast(a.color, b.color) });
    });
    if (strong.length) {
      var clip = clippedBy(el, ringExtent(cs(el)));
      return clip
        ? { state: "clipped", text: strong[0] + ", but it is cut off by overflow on " + where(clip), clip: clip }
        : { state: "ok", text: strong.join(", ") };
    }
    if (weak.length) {
      var best = weak.reduce(function (m, w) { return (w.ratio || 0) > (m.ratio || 0) ? w : m; });
      var ratio = best.ratio ? best.ratio.toFixed(1) + ":1" : "unknown";
      return {
        state: best.ratio && best.ratio >= 3 ? "ok" : "weak",
        text: "only a " + best.what + " change (" + ratio + " between focused and not focused)"
      };
    }
    return { state: "none", text: "nothing changes when it gets focus" };
  }

  // Who is painted on top of the element, if anyone? Samples a 3×3 grid of points.
  function obscured(el) {
    var doc = el.ownerDocument, b = box(el);
    var r = b.getBoundingClientRect();
    var vw = doc.documentElement.clientWidth, vh = doc.documentElement.clientHeight;
    if (!r.width && !r.height) return { state: "unknown" };
    var pts = [];
    // 20% in from each edge, so rounded corners (pills, circles) don't count as covered.
    [0.2, 0.5, 0.8].forEach(function (fx) {
      [0.2, 0.5, 0.8].forEach(function (fy) { pts.push([r.left + r.width * fx, r.top + r.height * fy]); });
    });
    var bad = 0, off = 0, by = new Map();
    var restore = hideUi(doc);
    pts.forEach(function (p) {
      if (p[0] < 0 || p[1] < 0 || p[0] >= vw || p[1] >= vh) { off++; return; }
      var hit = doc.elementFromPoint(p[0], p[1]);
      if (!hit || hit === b || b.contains(hit) || hit.contains(b) || el.contains(hit)) return;
      bad++;
      var c = hit;
      for (var n = hit; n && n.nodeType === 1; n = n.parentElement) {
        var pos = cs(n).position;
        if (pos === "fixed" || pos === "sticky") { c = n; break; }
      }
      by.set(c, (by.get(c) || 0) + 1);
    });
    restore();
    var total = bad + off;
    var top = null, max = 0;
    by.forEach(function (n, k) { if (n > max) { max = n; top = k; } });
    return {
      state: total === 0 ? "visible" : total === pts.length ? "hidden" : "partly",
      by: top,
      offscreen: off === pts.length
    };
  }

  function checkFocus(el) {
    var ind = indicator(el), obs = obscured(el), issues = [], ok = [];
    if (ind.state === "none") issues.push({ sev: "fail", sc: "2.4.7", text: "No visible focus indicator: " + ind.text + "." });
    else if (ind.state === "weak") issues.push({ sev: "warn", sc: "2.4.7", text: "Hard to see: " + ind.text + "." });
    else if (ind.state === "clipped") issues.push({ sev: "warn", sc: "2.4.7", text: "Focus style is " + ind.text + "." });
    else if (ind.state === "unknown") issues.push({ sev: "info", text: ind.text });
    else ok.push("Focus style: " + ind.text + ".");

    if (obs.state === "hidden") {
      issues.push({ sev: "fail", sc: "2.4.11", text: obs.offscreen
        ? "Focused element is off screen."
        : "Focused element is entirely hidden behind " + where(obs.by) + "." });
    } else if (obs.state === "partly") {
      issues.push({ sev: "warn", sc: "2.4.12", text: "Partly hidden behind " + (obs.by ? where(obs.by) : "the edge of the window") +
        ". Passes 2.4.11 (AA), fails 2.4.12 (AAA)." });
    } else if (obs.state === "visible") ok.push("Not covered by anything.");
    return { el: el, indicator: ind, obscured: obs, issues: issues, ok: ok };
  }

  // Focus every stop forwards, then backwards (like Shift+Tab), keep the worst result.
  function checkAllStops(doc) {
    var w = winOf(doc), html = doc.documentElement;
    var oldSB = html.style.scrollBehavior, sx = w.scrollX, sy = w.scrollY, prev = doc.activeElement;
    html.style.scrollBehavior = "auto";
    var stops = focusables(doc), results = new Map(), noFv = 0;
    function run(el, dir) {
      try { el.focus({ focusVisible: true }); } catch (e) { el.focus(); }
      if (doc.activeElement !== el) return;
      var fv = true;
      try { fv = el.matches(":focus-visible"); } catch (e) {}
      var r = checkFocus(el);
      if (!fv && r.indicator.state !== "ok") {
        noFv++;
        r.issues = r.issues.filter(function (i) { return i.sc !== "2.4.7"; });
        r.issues.unshift({ sev: "info", text: "Couldn’t switch on keyboard focus styles from a script. Check this one by pressing Tab." });
      }
      r.issues.forEach(function (i) { if (i.sc === "2.4.11" || i.sc === "2.4.12") i.text += dir === "back" ? " (moving backwards, Shift+Tab)" : ""; });
      var old = results.get(el);
      if (!old || rank(r) > rank(old)) results.set(el, r);
    }
    w.scrollTo(0, 0);
    stops.forEach(function (el) { run(el, "fwd"); });
    stops.slice().reverse().forEach(function (el) { run(el, "back"); });
    if (prev && prev.focus) prev.focus({ preventScroll: true });
    else if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
    w.scrollTo(sx, sy);
    html.style.scrollBehavior = oldSB;
    return { stops: stops.map(function (el) { return results.get(el); }).filter(Boolean), noFocusVisible: noFv };
  }
  function rank(r) {
    return r.issues.reduce(function (m, i) { return Math.max(m, i.sev === "fail" ? 3 : i.sev === "warn" ? 2 : 1); }, 0);
  }

  // Live check: call onResult every time keyboard focus moves (or the page scrolls).
  function liveFocus(doc, onResult) {
    var w = winOf(doc), keyboard = false, timer = null, hud = null;
    snapshot(doc);
    function hudEl() {
      if (hud && hud.isConnected) return hud;
      hud = doc.createElement("div");
      hud.setAttribute(ATTR, "hud");
      hud.setAttribute("aria-hidden", "true");
      hud.style.cssText = "position:fixed;z-index:2147483646;pointer-events:none;max-width:22rem;padding:.4rem .6rem;" +
        "border-radius:6px;background:#111317;color:#f2f2f4;font:13px/1.4 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.4);" +
        "border:2px solid #7bd389;text-align:left;";
      doc.body.appendChild(hud);
      return hud;
    }
    function place(res) {
      var h = hudEl();
      var colour = rank(res) === 3 ? "#f2827b" : rank(res) === 2 ? "#e0a82e" : "#7bd389";
      h.style.borderColor = colour;
      h.textContent = "";
      var head = doc.createElement("strong");
      head.textContent = describe(res.el);
      h.appendChild(head);
      res.issues.concat(res.ok.map(function (t) { return { sev: "ok", text: t }; })).forEach(function (i) {
        var d = doc.createElement("div");
        d.textContent = (i.sev === "fail" ? "✗ " : i.sev === "warn" ? "⚠ " : i.sev === "ok" ? "✓ " : "ℹ ") + (i.sc ? i.sc + " · " : "") + i.text;
        h.appendChild(d);
      });
      h.hidden = false;
      var r = box(res.el).getBoundingClientRect(), vh = doc.documentElement.clientHeight, vw = doc.documentElement.clientWidth;
      var hh = h.offsetHeight, hw = h.offsetWidth;
      var top = r.bottom + 8 + hh < vh ? r.bottom + 8 : r.top - 8 - hh;
      if (top < 0 || res.obscured.state === "hidden") top = Math.max(8, Math.min(vh - hh - 8, vh / 2 - hh / 2));
      h.style.top = top + "px";
      h.style.left = Math.max(8, Math.min(vw - hw - 8, r.left)) + "px";
    }
    function check() {
      var el = doc.activeElement;
      if (!keyboard || !el || el === doc.body || ignored(el)) { if (hud) hud.hidden = true; return; }
      if (!baseline.get(el)) return;
      var res = checkFocus(el);
      place(res);
      if (onResult) onResult(res);
    }
    function later() { clearTimeout(timer); timer = setTimeout(check, 80); }
    function onKey(e) { if (e.key === "Tab" || e.key === "Enter" || e.key === " " || e.key.indexOf("Arrow") === 0) keyboard = true; }
    function onPointer() { keyboard = false; if (hud) hud.hidden = true; }
    doc.addEventListener("keydown", onKey, true);
    doc.addEventListener("pointerdown", onPointer, true);
    doc.addEventListener("focusin", later, true);
    w.addEventListener("scroll", later, true);
    w.addEventListener("resize", later);
    return function stop() {
      doc.removeEventListener("keydown", onKey, true);
      doc.removeEventListener("pointerdown", onPointer, true);
      doc.removeEventListener("focusin", later, true);
      w.removeEventListener("scroll", later, true);
      w.removeEventListener("resize", later);
      if (hud) hud.remove();
    };
  }

  // ---------- target size ----------

  var TARGETS = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=option]";

  function isInline(el) {
    if (el.tagName !== "A" || cs(el).display !== "inline") return false;
    var blk = el.parentElement;
    while (blk && cs(blk).display.indexOf("inline") === 0) blk = blk.parentElement;
    return !!blk && clean(blk.textContent).length - clean(el.textContent).length > 15;
  }

  function distToRect(x, y, r) {
    var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  }

  // Each target gets a status: pass, inline (exception), spacing (passes by spacing) or fail.
  function targets(doc) {
    var seen = new Set(), list = [];
    doc.querySelectorAll(TARGETS).forEach(function (el) {
      if (ignored(el) || el.disabled) return;
      var b = box(el);
      if (seen.has(b) || !visible(b)) return;
      seen.add(b);
      var r = b.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      list.push({ el: el, box: b, r: r, w: r.width, h: r.height });
    });
    list.forEach(function (t) {
      if (t.w >= MIN - 0.05 && t.h >= MIN - 0.05) t.status = "pass";
      else if (isInline(t.el)) t.status = "inline";
      else t.under = true;
    });
    // Spacing exception: a 24px circle centred on the target must not touch
    // another target, or the circle of another undersized target.
    list.forEach(function (t) {
      if (!t.under) return;
      var cx = t.r.left + t.w / 2, cy = t.r.top + t.h / 2;
      t.clash = null;
      list.some(function (o) {
        if (o === t || o.box.contains(t.box) || t.box.contains(o.box)) return false;
        // The circle mustn't touch the other target, nor (if that one is small too) its circle.
        var hitsBox = distToRect(cx, cy, o.r) < MIN / 2 - 0.05;
        var hitsCircle = o.under && Math.hypot(cx - (o.r.left + o.w / 2), cy - (o.r.top + o.h / 2)) < MIN - 0.05;
        if (hitsBox || hitsCircle) { t.clash = o; return true; }
        return false;
      });
      t.status = t.clash ? "fail" : "spacing";
    });
    return list;
  }

  // ---------- stylesheets ----------

  function sheetFacts(doc) {
    var f = { fontPx: [], rootPx: [], fixedHeights: [], pxMedia: [], outlineNone: [], reduceRules: 0, hoverMotion: [], unreadable: 0 };
    function walk(rules, conds) {
      Array.prototype.forEach.call(rules, function (rule) {
        if (rule.cssRules && !rule.selectorText) {
          var c = rule.conditionText || (rule.media && rule.media.mediaText) || "";
          if (/prefers-reduced-motion/.test(c)) f.reduceRules++;
          if (rule.type === 4 && /(min|max)-(width|height)\s*:\s*[\d.]+px/.test(c)) f.pxMedia.push("@media " + c);
          walk(rule.cssRules, conds.concat(c));
          return;
        }
        if (!rule.style || !rule.selectorText) return;
        var sel = rule.selectorText, st = rule.style;
        var fs = st.fontSize || "";
        if (/px/.test(fs) || /\d+px/.test(st.font || "")) {
          if (/^(html|:root|body)$/.test(sel.trim())) f.rootPx.push(sel + " { font-size: " + (fs || st.font) + " }");
          else f.fontPx.push(sel + " { font-size: " + fs + " }");
        }
        var ov = (st.overflow || "") + (st.overflowY || "") + (st.overflowX || "");
        if ((/px/.test(st.height) || /px/.test(st.maxHeight)) && /hidden|clip/.test(ov) && parseFloat(st.height || st.maxHeight) > 2)
          f.fixedHeights.push(sel + " { " + (st.height ? "height: " + st.height : "max-height: " + st.maxHeight) + "; overflow: hidden }");
        if (st.outlineStyle === "none" || st.outlineWidth === "0px" || st.outlineWidth === "0" || st.outline === "none" || st.outline === "0px") {
          var replaced = st.boxShadow || st.borderColor || st.borderBottomColor || st.backgroundColor || st.textDecorationLine || st.textDecoration;
          if (!/:not\(:focus-visible\)/.test(sel)) f.outlineNone.push({ selector: sel, replaced: !!replaced });
        }
        var moves = st.transform || st.translate || st.scale || st.rotate;
        var guarded = conds.some(function (c) { return /prefers-reduced-motion:\s*no-preference/.test(c); });
        if (moves && /:hover|:focus/.test(sel) && !guarded) f.hoverMotion.push(sel);
      });
    }
    Array.prototype.forEach.call(doc.styleSheets, function (sh) {
      var rules;
      try { rules = sh.cssRules; } catch (e) { f.unreadable++; return; }
      if (rules) walk(rules, []);
    });
    return f;
  }

  // ---------- text size ----------

  function fonts(doc) {
    var probe = doc.createElement("div");
    probe.setAttribute("data-ftp-ignore", "");
    probe.style.cssText = "position:absolute;visibility:hidden;font-size:medium";
    doc.body.appendChild(probe);
    var def = parseFloat(cs(probe).fontSize);
    probe.remove();
    var root = parseFloat(cs(doc.documentElement).fontSize);
    return { defaultPx: def, rootPx: root, follows: Math.abs(def - root) < 0.5, clipped: clippedText(doc), sheet: sheetFacts(doc) };
  }

  // Text that doesn't fit its box and is cut off by overflow: hidden.
  function clippedText(doc) {
    var out = [], seen = new Set();
    var walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, null);
    var range = doc.createRange();
    for (var node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.nodeValue.trim()) continue;
      var parent = node.parentElement;
      if (!parent || ignored(parent) || !visible(parent)) continue;
      range.selectNodeContents(node);
      var rects = Array.prototype.slice.call(range.getClientRects());
      if (!rects.length) continue;
      for (var p = parent; p && p !== doc.body; p = p.parentElement) {
        var s = cs(p);
        if (!/(hidden|clip)/.test(s.overflowX + " " + s.overflowY)) continue;
        if (p.clientWidth <= 2 || p.clientHeight <= 2) break; // visually hidden text
        if (moving(p, parent)) break; // marquee-style content is cut off on purpose while it moves
        var pr = p.getBoundingClientRect();
        var cut = rects.some(function (r) {
          return r.width > 0 && (r.bottom > pr.bottom + 1 || r.top < pr.top - 1 || r.right > pr.right + 1 || r.left < pr.left - 1);
        });
        if (cut && !seen.has(p)) { seen.add(p); out.push(p); }
        if (cut) break;
        // Not cut here: an outer box with overflow: hidden might still cut it.
      }
    }
    return out;
  }

  function moving(from, to) {
    for (var n = to; n && n !== from.parentElement; n = n.parentElement) {
      if (n.getAnimations && n.getAnimations().some(function (a) { return a.playState === "running"; })) return true;
    }
    return false;
  }

  // ---------- motion ----------

  function findPause(doc) {
    var re = /\b(pause|stop|zatrzymaj|wstrzymaj)/i;
    return Array.prototype.filter.call(doc.querySelectorAll("button, [role=button], input[type=checkbox], [role=switch], [aria-pressed]"), function (el) {
      return !ignored(el) && visible(box(el)) && re.test(nameOf(el) + " " + clean(box(el).textContent));
    })[0] || null;
  }

  function motion(doc) {
    var w = winOf(doc);
    var reduce = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var anims = doc.getAnimations ? doc.getAnimations() : [];
    var running = [];
    anims.forEach(function (a) {
      if (a.playState !== "running" || !a.effect) return;
      var el = a.effect.target;
      if (!el || ignored(el)) return;
      var t = a.effect.getComputedTiming ? a.effect.getComputedTiming() : {};
      running.push({
        el: el,
        name: a.animationName || (a.transitionProperty ? "transition of " + a.transitionProperty : a.id || "script animation"),
        infinite: t.iterations === Infinity,
        long: t.iterations === Infinity || t.activeDuration > 5000
      });
    });
    return {
      reduce: reduce,
      running: running,
      long: running.filter(function (r) { return r.long; }),
      pause: findPause(doc),
      smooth: cs(doc.documentElement).scrollBehavior === "smooth",
      autoplayVideo: doc.querySelectorAll("video[autoplay]:not([data-ftp-ignore])").length,
      sheet: sheetFacts(doc)
    };
  }

  // Public API (used by the playground and the Playwright tests).
  window.ftpCheck = {
    focusables: focusables, snapshot: snapshot, checkFocus: checkFocus, checkAllStops: checkAllStops,
    liveFocus: liveFocus, targets: targets, fonts: fonts, clippedText: clippedText, motion: motion, sheetFacts: sheetFacts,
    describe: describe, where: where
  };
  if (window.FTP_NO_UI) return;

  // ---------- UI ----------

  var css = [
    "[data-ftp-inspector=panel]{position:fixed;z-index:2147483647;top:0;right:0;bottom:0;width:min(24rem,100vw);overflow:auto;",
    "background:#111317;color:#f2f2f4;font:14px/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;",
    "box-shadow:-4px 0 24px rgba(0,0,0,.35);padding:0 0 2rem;text-align:left}",
    "[data-ftp-inspector=panel][hidden]{display:none}",
    "[data-ftp-inspector=panel] *{box-sizing:border-box;font:inherit;color:inherit;letter-spacing:normal;line-height:1.45}",
    "[data-ftp-inspector=panel] .ftp-bar{position:sticky;top:0;display:flex;gap:.5rem;align-items:center;justify-content:space-between;padding:.75rem 1rem;background:#1c1f26;border-bottom:1px solid #333}",
    "[data-ftp-inspector=panel] .ftp-title{font-weight:700;font-size:15px;margin:0}",
    "[data-ftp-inspector=panel] button{background:#2b3140;border:1px solid #4a5263;border-radius:6px;padding:.3rem .6rem;cursor:pointer;min-height:28px}",
    "[data-ftp-inspector=panel] button:focus-visible,[data-ftp-inspector=panel] input:focus-visible{outline:3px solid #ffb37a;outline-offset:2px}",
    "[data-ftp-inspector=panel] .ftp-tabs{display:flex;flex-wrap:wrap;gap:.25rem;padding:.75rem 1rem 0}",
    "[data-ftp-inspector=panel] .ftp-tabs button[aria-pressed=true]{background:#7fb2f0;color:#0e1116;border-color:#7fb2f0}",
    "[data-ftp-inspector=panel] .ftp-sec{padding:0 1rem}",
    "[data-ftp-inspector=panel] .ftp-label{margin:1rem 0 .4rem;font-weight:700;text-transform:uppercase;font-size:12px;color:#a8b0c0}",
    "[data-ftp-inspector=panel] p{margin:.4rem 0}",
    "[data-ftp-inspector=panel] ul{list-style:none;margin:0;padding:0}",
    "[data-ftp-inspector=panel] li{margin:0;padding:0}",
    "[data-ftp-inspector=panel] .ftp-item{display:block;width:100%;text-align:left;background:none;border:0;border-radius:4px;padding:.3rem .4rem;margin:1px 0}",
    "[data-ftp-inspector=panel] .ftp-item:hover{background:#262a33}",
    "[data-ftp-inspector=panel] .ftp-fail{color:#ffb4ab}",
    "[data-ftp-inspector=panel] .ftp-warn{color:#f5d27a}",
    "[data-ftp-inspector=panel] .ftp-ok{color:#9fe0a8}",
    "[data-ftp-inspector=panel] .ftp-muted{color:#a8b0c0}",
    "[data-ftp-inspector=panel] .ftp-sub{display:block;font-size:12.5px;margin-top:.1rem}",
    "[data-ftp-inspector=panel] code{font:12px/1.5 ui-monospace,Menlo,monospace;background:#1c1f26;padding:0 .25em;border-radius:3px;word-break:break-word}",
    "[data-ftp-inspector=panel] label{display:flex;gap:.5rem;align-items:center;margin:.5rem 0;cursor:pointer}",
    "[data-ftp-inspector=panel] input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#7fb2f0}",
    "[data-ftp-inspector=overlay]{position:absolute;top:0;left:0;z-index:2147483645;pointer-events:none}",
    "[data-ftp-inspector=overlay] div{position:absolute;box-sizing:border-box;font:bold 11px/1 system-ui,sans-serif;color:#fff}",
    "[data-ftp-inspector=overlay] span{position:absolute;left:0;top:-15px;padding:1px 3px;border-radius:3px;white-space:nowrap}",
    ".ftp-flash{outline:4px solid #ff7a00 !important;outline-offset:3px !important}"
  ].join("");

  var style = document.createElement("style");
  style.setAttribute(ATTR, "style");
  style.textContent = css;
  document.head.appendChild(style);

  var panel = document.createElement("div");
  panel.setAttribute(ATTR, "panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", "ftp-title");
  document.body.appendChild(panel);

  var view = "focus", liveStop = null, liveOn = false, overlayOn = false, overlay = null, scanResult = null;

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  function flash(target) {
    target = box(target);
    target.scrollIntoView({ block: "center" });
    target.classList.add("ftp-flash");
    setTimeout(function () { target.classList.remove("ftp-flash"); }, 1600);
  }

  function item(cls, label, sub, target) {
    var li = el("li");
    var b = el("button", { type: "button", class: "ftp-item " + cls }, label);
    if (sub) (Array.isArray(sub) ? sub : [sub]).forEach(function (s) { b.appendChild(el("span", { class: "ftp-sub" }, s)); });
    if (target) b.addEventListener("click", function () { flash(target); });
    li.appendChild(b);
    return li;
  }

  function label(sec, text) { sec.appendChild(el("p", { class: "ftp-label" }, text)); }
  function para(sec, cls, text) { sec.appendChild(el("p", { class: cls }, text)); }

  function checkbox(sec, text, checked, onChange) {
    var l = el("label"), c = el("input", { type: "checkbox" });
    c.checked = checked;
    c.addEventListener("change", function () { onChange(c.checked); });
    l.appendChild(c);
    l.appendChild(document.createTextNode(text));
    sec.appendChild(l);
    return c;
  }

  // ---------- target overlay ----------

  var COLOURS = { fail: "#d93025", spacing: "#c98a00", inline: "#5f6b7a", pass: "#2e7d32" };

  function drawOverlay() {
    if (overlay) overlay.remove();
    overlay = null;
    if (!overlayOn) return;
    overlay = el("div", { "aria-hidden": "true" });
    overlay.setAttribute(ATTR, "overlay");
    var sx = window.scrollX, sy = window.scrollY;
    targets(document).forEach(function (t) {
      var c = COLOURS[t.status];
      var d = el("div");
      d.style.cssText = "left:" + (t.r.left + sx) + "px;top:" + (t.r.top + sy) + "px;width:" + t.w + "px;height:" + t.h + "px;border:2px " +
        (t.status === "pass" ? "dotted " : "solid ") + c + ";" + (t.status === "fail" ? "background:rgba(217,48,37,.22);" : "");
      if (t.status !== "pass") {
        var s = el("span", null, Math.round(t.w) + "×" + Math.round(t.h));
        s.style.background = c;
        d.appendChild(s);
      }
      overlay.appendChild(d);
      if (t.status === "spacing" || t.status === "fail") {
        var ring = el("div");
        ring.style.cssText = "left:" + (t.r.left + sx + t.w / 2 - 12) + "px;top:" + (t.r.top + sy + t.h / 2 - 12) + "px;width:24px;height:24px;border-radius:50%;border:1px dashed " + c + ";";
        overlay.appendChild(ring);
      }
    });
    document.body.appendChild(overlay);
  }
  var raf = 0;
  function redrawSoon() { if (!overlayOn) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(drawOverlay); }
  window.addEventListener("scroll", redrawSoon, { passive: true });
  window.addEventListener("resize", redrawSoon);

  // ---------- panel ----------

  function render() {
    panel.textContent = "";
    var bar = el("div", { class: "ftp-bar" });
    bar.appendChild(el("p", { class: "ftp-title", id: "ftp-title" }, "Focus, targets & preferences"));
    var actions = el("div");
    var again = el("button", { type: "button" }, "Rescan");
    again.addEventListener("click", function () { snapshot(document); scanResult = null; render(); drawOverlay(); });
    var close = el("button", { type: "button", "aria-label": "Close checks panel" }, "✕");
    close.addEventListener("click", hide);
    actions.appendChild(again);
    actions.appendChild(document.createTextNode(" "));
    actions.appendChild(close);
    bar.appendChild(actions);
    panel.appendChild(bar);

    var tabs = el("div", { class: "ftp-tabs", role: "group", "aria-label": "Check" });
    [["focus", "Focus"], ["targets", "Targets"], ["text", "Text size"], ["motion", "Motion"]].forEach(function (t) {
      var b = el("button", { type: "button", "aria-pressed": String(view === t[0]) }, t[1]);
      b.addEventListener("click", function () { view = t[0]; render(); panel.querySelector(".ftp-tabs [aria-pressed=true]").focus(); });
      tabs.appendChild(b);
    });
    panel.appendChild(tabs);

    var sec = el("div", { class: "ftp-sec" });
    ({ focus: renderFocus, targets: renderTargets, text: renderText, motion: renderMotion })[view](sec);
    panel.appendChild(sec);
  }

  function renderFocus(sec) {
    label(sec, "While you press Tab");
    checkbox(sec, "Show a live check next to each focused element", liveOn, function (on) { setLive(on); });
    para(sec, "ftp-muted", "Close this panel or leave it open, then Tab and Shift+Tab through the page. The note follows keyboard focus.");

    label(sec, "Every tab stop at once");
    var run = el("button", { type: "button" }, "Check every tab stop");
    run.addEventListener("click", function () { scanResult = checkAllStops(document); render(); });
    sec.appendChild(run);
    para(sec, "ftp-muted", "Start it with Enter, not a click: browsers only show keyboard focus styles after keyboard use. It focuses each stop forwards and backwards, so it’s close to Tab, but not identical.");

    if (scanResult) {
      var withIssues = scanResult.stops.filter(function (r) { return r.issues.some(function (i) { return i.sev !== "info"; }); });
      para(sec, withIssues.length ? "ftp-fail" : "ftp-ok", withIssues.length
        ? withIssues.length + " of " + scanResult.stops.length + " tab stops have a problem."
        : "✓ All " + scanResult.stops.length + " tab stops look fine.");
      var ul = el("ul");
      scanResult.stops.forEach(function (r, i) {
        var worst = rank(r), cls = worst === 3 ? "ftp-fail" : worst === 2 ? "ftp-warn" : "ftp-ok";
        if (worst < 2 && withIssues.length > 0 && scanResult.stops.length > 25) return;
        ul.appendChild(item(cls, (i + 1) + ". " + describe(r.el), r.issues.map(function (x) { return (x.sc ? x.sc + " · " : "") + x.text; }), r.el));
      });
      sec.appendChild(ul);
    }

    var f = sheetFacts(document);
    label(sec, "CSS that removes the focus outline");
    if (!f.outlineNone.length) para(sec, "ftp-ok", "✓ None found.");
    else {
      var ol = el("ul");
      f.outlineNone.forEach(function (o) {
        ol.appendChild(item(o.replaced ? "ftp-warn" : "ftp-fail", o.selector, o.replaced ? "Removes the outline but sets something else in the same rule. Check it’s visible." : "Removes the outline with nothing in its place."));
      });
      sec.appendChild(ol);
    }
  }

  function renderTargets(sec) {
    label(sec, "Overlay");
    checkbox(sec, "Show target sizes on the page", overlayOn, function (on) { overlayOn = on; drawOverlay(); });
    var list = targets(document);
    var count = { fail: 0, spacing: 0, inline: 0, pass: 0 };
    list.forEach(function (t) { count[t.status]++; });
    para(sec, count.fail ? "ftp-fail" : "ftp-ok", count.fail
      ? count.fail + " target" + (count.fail === 1 ? "" : "s") + " fail 2.5.8."
      : "✓ No target size failures.");
    para(sec, "ftp-muted", count.pass + " at least 24×24 · " + count.spacing + " smaller but well spaced · " + count.inline + " links in a sentence (exception)");

    [["fail", "Too small and too close (fails)"], ["spacing", "Smaller than 24×24, passes by spacing"], ["inline", "Inline links (exception)"]].forEach(function (g) {
      var items = list.filter(function (t) { return t.status === g[0]; });
      if (!items.length) return;
      label(sec, g[1]);
      var ul = el("ul");
      items.forEach(function (t) {
        var sub = Math.round(t.w) + " × " + Math.round(t.h) + " px";
        if (t.clash) sub += " · its 24px circle touches " + describe(t.clash.el);
        ul.appendChild(item(g[0] === "fail" ? "ftp-fail" : g[0] === "spacing" ? "ftp-warn" : "ftp-muted", describe(t.el), sub, t.el));
      });
      sec.appendChild(ul);
    });
    para(sec, "ftp-muted", "Not checked: the equivalent, user agent and essential exceptions. Decide those yourself.");
  }

  function renderText(sec) {
    var f = fonts(document);
    label(sec, "Your browser’s default font size");
    if (Math.abs(f.defaultPx - 16) < 0.5) {
      para(sec, "ftp-warn", "Your default is 16px (the standard), so this check can’t tell whether the page follows it.");
      para(sec, "ftp-muted", "Change it (Chrome: Settings → Appearance → Font size → Very large; Firefox: Settings → Fonts → Size), reload, and open the checks again.");
    } else if (f.follows) {
      para(sec, "ftp-ok", "✓ Your default is " + f.defaultPx + "px and the page’s root font size is " + f.rootPx + "px: it follows your setting.");
    } else {
      para(sec, "ftp-fail", "✗ Your default is " + f.defaultPx + "px, but the page’s root font size is " + f.rootPx + "px: it ignores your setting.");
    }
    if (f.sheet.rootPx.length) {
      label(sec, "Font size in px on html or body");
      f.sheet.rootPx.forEach(function (r) { var p = el("p"); p.appendChild(el("code", null, r)); sec.appendChild(p); });
    }

    label(sec, "Text cut off");
    if (!f.clipped.length) para(sec, "ftp-ok", "✓ No clipped text found at this text size.");
    else {
      var ul = el("ul");
      f.clipped.forEach(function (c) { ul.appendChild(item("ftp-fail", where(c), "Text doesn’t fit and overflow hides the rest: " + clean(c.textContent).slice(0, 60), c)); });
      sec.appendChild(ul);
    }

    if (f.sheet.fontPx.length) {
      label(sec, "Font sizes in px (" + f.sheet.fontPx.length + ")");
      para(sec, "ftp-muted", "These don’t grow with the user’s setting. Use rem.");
      f.sheet.fontPx.slice(0, 8).forEach(function (r) { var p = el("p"); p.appendChild(el("code", null, r)); sec.appendChild(p); });
      if (f.sheet.fontPx.length > 8) para(sec, "ftp-muted", "…and " + (f.sheet.fontPx.length - 8) + " more.");
    }
    if (f.sheet.fixedHeights.length) {
      label(sec, "Fixed heights with overflow: hidden");
      para(sec, "ftp-muted", "These cut text off as soon as it grows. Use min-height.");
      f.sheet.fixedHeights.slice(0, 8).forEach(function (r) { var p = el("p"); p.appendChild(el("code", null, r)); sec.appendChild(p); });
    }
    if (f.sheet.pxMedia.length) {
      label(sec, "Breakpoints in px");
      para(sec, "ftp-muted", "Breakpoints in em follow the user’s font size; px ones don’t.");
      f.sheet.pxMedia.slice(0, 6).forEach(function (r) { var p = el("p"); p.appendChild(el("code", null, r)); sec.appendChild(p); });
    }
    if (f.sheet.unreadable) para(sec, "ftp-muted", f.sheet.unreadable + " stylesheet(s) from other sites couldn’t be read.");
  }

  function renderMotion(sec) {
    var m = motion(document);
    label(sec, "Reduced motion in this browser");
    para(sec, m.reduce ? "ftp-ok" : "ftp-warn", m.reduce
      ? "On: the browser reports prefers-reduced-motion: reduce."
      : "Off. Turn it on (macOS: System Settings → Accessibility → Display → Reduce motion; Windows 11: Settings → Accessibility → Visual effects → Animation effects off; or DevTools → Rendering), then rescan.");

    label(sec, "Moving right now (" + m.running.length + ")");
    if (!m.running.length) para(sec, "ftp-ok", "✓ Nothing is animating.");
    else {
      var ul = el("ul");
      m.running.forEach(function (r) {
        ul.appendChild(item(m.reduce ? "ftp-fail" : (r.long && !m.pause ? "ftp-fail" : "ftp-muted"), where(r.el) + " · " + r.name,
          (r.infinite ? "runs forever" : r.long ? "runs longer than 5 s" : "short") + (m.reduce ? " · still moving with reduced motion on" : ""), r.el));
      });
      sec.appendChild(ul);
    }

    label(sec, "Pause, stop or hide (2.2.2)");
    if (!m.long.length) para(sec, "ftp-ok", "✓ Nothing moves for longer than 5 seconds right now.");
    else if (m.pause) para(sec, "ftp-ok", "✓ Found a control: " + describe(m.pause) + ". Check that it stops everything.");
    else para(sec, "ftp-fail", "✗ " + m.long.length + " animation(s) run longer than 5 s and there’s no pause control. This fails 2.2.2 whatever the user’s setting.");

    label(sec, "Other checks");
    para(sec, m.sheet.reduceRules ? "ftp-ok" : "ftp-fail", m.sheet.reduceRules
      ? "✓ " + m.sheet.reduceRules + " prefers-reduced-motion rule block(s) in the CSS."
      : "✗ No prefers-reduced-motion rules in the CSS.");
    if (m.smooth) para(sec, m.reduce ? "ftp-fail" : "ftp-warn", (m.reduce ? "✗ " : "⚠ ") + "scroll-behavior: smooth is on" + (m.reduce ? " even with reduced motion." : ". Make sure it’s off under reduced motion."));
    if (m.autoplayVideo) para(sec, "ftp-warn", "⚠ " + m.autoplayVideo + " autoplaying video(s).");
    if (m.sheet.hoverMotion.length) {
      para(sec, "ftp-warn", "⚠ Movement on hover or focus that isn’t limited to prefers-reduced-motion: no-preference:");
      m.sheet.hoverMotion.slice(0, 6).forEach(function (s) { var p = el("p"); p.appendChild(el("code", null, s)); sec.appendChild(p); });
    }
  }

  function setLive(on) {
    liveOn = on;
    if (liveStop) { liveStop(); liveStop = null; }
    if (on) liveStop = liveFocus(document);
  }

  function show() { snapshot(document); if (!liveOn) setLive(true); render(); panel.hidden = false; drawOverlay(); }
  function hide() { panel.hidden = true; }

  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  snapshot(document);
  render();
  if (window.FTP_INSPECTOR_HIDDEN) panel.hidden = true;
  else setLive(true);

  window.ftpInspector = {
    show: show,
    hide: hide,
    toggle: function () { if (panel.hidden) show(); else hide(); },
    isOpen: function () { return !panel.hidden; },
    live: setLive
  };
})();
