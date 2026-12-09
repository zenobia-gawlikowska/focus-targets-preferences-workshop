/*
 * Focus Quest (focus.html): eight levels, played with controls only.
 *
 * Outline levels are judged with a simple model of the indicator:
 *   - AA:  something visible changes (2.4.7), the indicator has 3:1 against
 *          what's next to it (1.4.11), and it isn't clipped.
 *   - AAA: the part that changes by 3:1 is at least 4w + 4h px² (2.4.13).
 * "Hidden" levels focus every button for real, inside a scrolling box with a
 * sticky header or banner, and check what's painted on top (2.4.11 / 2.4.12).
 * Geometry ignores rounded corners and dash gaps: it's a teaching model.
 */
(function () {
  "use strict";

  var KEY = "ftp-focus-quest:v1";
  var $ = function (id) { return document.getElementById(id); };

  // ---------- colour maths ----------
  function rgb(hex) { var h = hex.replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function lum(hex) {
    var v = rgb(hex).map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function ratio(a, b) { var la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  function worst(c, list) { return Math.min.apply(null, list.map(function (x) { return ratio(c, x); })); }
  function fmt(r) { return (Math.floor(r * 10) / 10).toFixed(1) + ":1"; }
  function textOn(hex) { return ratio(hex, "#ffffff") >= ratio(hex, "#000000") ? "#ffffff" : "#000000"; }
  function rect(w, h, d) { return Math.max(0, w + 2 * d) * Math.max(0, h + 2 * d); }
  function band(w, h, a, b) { return b > a ? rect(w, h, b) - rect(w, h, a) : 0; }

  var SWATCHES = [["#1d1630", "Navy"], ["#000000", "Black"], ["#ffffff", "White"], ["#f2b632", "Gold"], ["#1f5fa8", "Brand blue"], ["#aaaaaa", "Light grey"]];
  var PHOTO = ["#f6d365", "#fda085", "#2b5876", "#4e4376"];

  // ---------- levels ----------
  var LEVELS = [
    {
      id: "back", title: "Bring it back", kind: "outline",
      story: "Someone wrote *:focus { outline: none } because the outline “looked ugly”. Keyboard users now have no idea where they are.",
      bg: ["#fbfaf7"], bgName: "light page", btn: "#1f5fa8",
      start: { oc: "#1d1630", ow: 0, oo: 0, os: "solid", halo: false, hc: "#ffffff", hw: 3 },
      controls: ["ow", "oc", "os"],
      hint: "Turn the width up. Then pick a colour that stands out against the light page.",
      bonus: { label: "Use 3px or more", test: function (s) { return s.ow >= 3; } }
    },
    {
      id: "gap", title: "Mind the gap", kind: "outline",
      story: "The outline is the same navy as the button and touches it, so focus just looks like a slightly bigger button.",
      bg: ["#fbfaf7"], bgName: "light page", btn: "#1d1630",
      start: { oc: "#1d1630", ow: 2, oo: 0, os: "solid", halo: false, hc: "#ffffff", hw: 3 },
      controls: ["oo", "ow"],
      extra: [{ label: "Leave a gap of at least 2px between button and outline", test: function (s) { return s.oo >= 2; } }],
      hint: "Increase the offset. The gap shows the page background between the button and its outline.",
      bonus: { label: "Gap and width both 3px or more", test: function (s) { return s.oo >= 3 && s.ow >= 3; } }
    },
    {
      id: "dark", title: "Lost in the dark", kind: "outline",
      story: "The same navy outline is used everywhere, including the dark site header. There it simply disappears.",
      bg: ["#1d1630"], bgName: "dark header", btn: "#f2b632",
      start: { oc: "#1d1630", ow: 3, oo: 2, os: "solid", halo: false, hc: "#ffffff", hw: 3 },
      controls: ["oc", "ow", "oo"],
      hint: "With a gap, the outline sits only on the header. Pick a colour with 3:1 against navy.",
      bonus: { label: "7:1 or more against the header", test: function (s) { return ratio(s.oc, "#1d1630") >= 7; } }
    },
    {
      id: "brand", title: "The brand trap", kind: "outline",
      story: "Marketing says the outline must be brand blue. But this white button sits on a brand blue banner, so a blue outline outside it is invisible.",
      bg: ["#1f5fa8"], bgName: "brand blue banner", btn: "#ffffff",
      start: { oc: "#1f5fa8", ow: 2, oo: 2, os: "solid", halo: false, hc: "#ffffff", hw: 3 },
      controls: ["oo", "ow"], lockedColour: true,
      hint: "You can’t change the colour. Can you move the outline somewhere it does contrast? Try a negative offset.",
      bonus: { label: "Inset outline 3px or wider", test: function (s) { return s.oo + s.ow <= 0 && s.ow >= 3; } }
    },
    {
      id: "photo", title: "Over the rainbow", kind: "outline", photo: true,
      story: "This button sits on a photo. Slide along it: the colours behind the button change, and a colour that works in one place vanishes in another.",
      bg: PHOTO, bgName: "photo", btn: "#1d1630",
      start: { oc: "#ffffff", ow: 3, oo: 2, os: "solid", halo: false, hc: "#1d1630", hw: 3, scene: "sunset", pos: 50 },
      controls: ["scene", "pos", "oc", "ow", "oo", "halo"],
      hint: "Find a spot where your outline fails. Then add a second ring (box-shadow) outside the outline: a light and a dark ring together are visible on anything.",
      bonus: { label: "Passes at every position on this photo", test: function (s) { return passesEverywhere(s); } }
    },
    {
      id: "clip", title: "Boxed in", kind: "outline", clip: true,
      story: "This button fills a card with overflow: hidden. Anything drawn outside the button gets cut off.",
      bg: ["#fbfaf7"], bgName: "card", btn: "#1f5fa8",
      start: { oc: "#1d1630", ow: 3, oo: 2, os: "solid", halo: false, hc: "#ffffff", hw: 3 },
      controls: ["oo", "ow", "oc"],
      hint: "Draw the outline inside the button with a negative offset. Then it has to contrast with the button, not the page.",
      bonus: { label: "Inset outline 3px or wider (inset needs more width for 2.4.13)", test: function (s) { return s.oo + s.ow <= 0 && s.ow >= 3; } }
    },
    {
      id: "sticky", title: "Under the header", kind: "hidden", mode: "sticky",
      story: "The site header sticks to the top. Pressing Shift+Tab to go back up, focus scrolls in right underneath it.",
      hint: "Tell the browser to keep focus clear of the header with scroll-padding-top. How tall is the header? Add room for the outline (3px wide, 2px gap) too.",
      controls: ["spt"],
      start: { spt: 0, spb: 0, banner: "fixed" },
      bonus: { label: "Exact: within 4px of the smallest padding that works", test: function (s) { return s.spt >= 60 && s.spt <= 64; } }
    },
    {
      id: "cookie", title: "The cookie monster", kind: "hidden", mode: "banner",
      story: "A cookie banner is stuck to the bottom of the window. Tabbing down, focus ends up behind it.",
      hint: "Either reserve space with scroll-padding-bottom (the banner’s height plus room for the outline), or move the banner into the page so it covers nothing.",
      controls: ["banner", "spb"],
      start: { spt: 8, spb: 0, banner: "fixed" },
      bonus: { label: "Best fix: banner in the page flow", test: function (s) { return s.banner === "flow"; } }
    }
  ];

  var BADGES = [
    { id: "A", name: "✓", title: "Basic", desc: "Get a visible focus indicator back (level 1): keyboard focus you can see at all. Not a WCAG level, just the first step." },
    { id: "AA", name: "AA", title: "Conformant", desc: "Pass every level at AA: 2.4.7 Focus Visible, 1.4.11 contrast, and focus that is never hidden (2.4.11 and more)." },
    { id: "AAA", name: "AAA", title: "Gold standard", desc: "Pass every level at AAA: 2.4.13 Focus Appearance on the outline levels, and a tight fit on the hidden levels." },
    { id: "22", name: "2.2", title: "New in WCAG 2.2", desc: "Master the criteria added in WCAG 2.2: pass both “hidden” levels (2.4.11) and an inset level at AAA (2.4.13)." }
  ];

  var POINTS = { AA: 100, AAA: 100, bonus: 50 };


  // ---------- photo scenes (drawn, so we can read every pixel) ----------
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var SCENES = {
    sunset: { name: "Sunset over the sea", draw: function (c, W, H) {
      var g = c.createLinearGradient(0, 0, 0, H * 0.62);
      g.addColorStop(0, "#1b2a6b"); g.addColorStop(0.55, "#c9546a"); g.addColorStop(0.85, "#f69a4c"); g.addColorStop(1, "#fde38a");
      c.fillStyle = g; c.fillRect(0, 0, W, H * 0.62);
      c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(W * 0.55, H * 0.58, H * 0.16, 0, Math.PI * 2); c.fill();
      var r = rng(3);
      for (var i = 0; i < 18; i++) { c.fillStyle = "rgba(60,30,70," + (0.25 + r() * 0.4) + ")"; c.beginPath(); c.ellipse(r() * W, r() * H * 0.45, 40 + r() * 120, 8 + r() * 14, 0, 0, Math.PI * 2); c.fill(); }
      var sea = c.createLinearGradient(0, H * 0.62, 0, H); sea.addColorStop(0, "#27324f"); sea.addColorStop(1, "#0c1424");
      c.fillStyle = sea; c.fillRect(0, H * 0.62, W, H * 0.38);
      for (var j = 0; j < 260; j++) { var y = H * 0.62 + r() * H * 0.38; c.fillStyle = "rgba(253,214,140," + (0.15 + r() * 0.6) + ")"; c.fillRect(W * 0.55 - 140 + r() * 280, y, 10 + r() * 50, 2); }
    } },
    forest: { name: "Forest", draw: function (c, W, H) {
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#d9eef7"); g.addColorStop(0.5, "#a9cfa0"); g.addColorStop(1, "#3c5a2b");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var r = rng(7), greens = ["#1f3d1c", "#2f5a24", "#4b7d33", "#6f9e45", "#9cc263", "#16301a"];
      for (var i = 0; i < 160; i++) {
        var x = r() * W, base = H * (0.55 + r() * 0.5), th = H * (0.35 + r() * 0.5), tw = th * (0.35 + r() * 0.2);
        c.fillStyle = "#3a2615"; c.fillRect(x - 3, base - th * 0.25, 6, th * 0.3);
        c.fillStyle = greens[Math.floor(r() * greens.length)];
        c.beginPath(); c.moveTo(x, base - th); c.lineTo(x - tw / 2, base - th * 0.2); c.lineTo(x + tw / 2, base - th * 0.2); c.fill();
      }
    } },
    city: { name: "City at night", draw: function (c, W, H) {
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b1026"); g.addColorStop(1, "#3b2a5c");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "#f5f1d6"; c.beginPath(); c.arc(W * 0.3, H * 0.18, H * 0.08, 0, Math.PI * 2); c.fill();
      var r = rng(11), x = 0;
      while (x < W) {
        var bw = 40 + r() * 90, bh = H * (0.3 + r() * 0.6), top = H - bh;
        c.fillStyle = ["#141826", "#1d2236", "#262b40"][Math.floor(r() * 3)]; c.fillRect(x, top, bw, bh);
        for (var wy = top + 8; wy < H - 8; wy += 14) for (var wx = x + 6; wx < x + bw - 8; wx += 12)
          if (r() < 0.45) { c.fillStyle = r() < 0.8 ? "#ffd773" : "#9ad1ff"; c.fillRect(wx, wy, 6, 8); }
        x += bw + 2;
      }
    } },
    stripes: { name: "Bold gradient", draw: function (c, W, H) {
      var g = c.createLinearGradient(0, 0, W, H * 0.4);
      ["#f6d365", "#fda085", "#2b5876", "#4e4376", "#f6d365", "#fda085"].forEach(function (col, i, a) { g.addColorStop(i / (a.length - 1), col); });
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    } }
  };
  var sceneCache = {};
  // The whole scene is 3 stages wide; the slider picks which part is behind the buttons.
  function sceneCanvas(key, w, h) {
    var id = key + ":" + w + "x" + h;
    if (sceneCache[id]) return sceneCache[id];
    var cv = document.createElement("canvas");
    cv.width = w * 3; cv.height = h;
    SCENES[key].draw(cv.getContext("2d"), cv.width, cv.height);
    sceneCache = {}; sceneCache[id] = cv;
    return cv;
  }
  function drawPhoto(target, s, w, h) {
    var src = sceneCanvas(s.scene, w, h);
    target.width = w; target.height = h;
    var x0 = Math.round((s.pos / 100) * (src.width - w));
    target.getContext("2d").drawImage(src, x0, 0, w, h, 0, 0, w, h);
  }
  function hex(r, g, b) { return "#" + [r, g, b].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }
  // Colours of the pixels around a box: the band the outline and ring are drawn on.
  function sampleAround(ctx, box, reach) {
    var x = Math.max(0, Math.floor(box.left - reach)), y = Math.max(0, Math.floor(box.top - reach));
    var w = Math.min(ctx.canvas.width - x, Math.ceil(box.width + reach * 2)), h = Math.min(ctx.canvas.height - y, Math.ceil(box.height + reach * 2));
    if (w <= 0 || h <= 0) return ["#000000"];
    var data = ctx.getImageData(x, y, w, h).data, px = [];
    for (var j = 0; j < h; j += 2) for (var i = 0; i < w; i += 2) {
      var gx = x + i, gy = y + j;
      if (gx > box.left && gx < box.right && gy > box.top && gy < box.bottom) continue; // under the button
      var k = (j * w + i) * 4; px.push([data[k], data[k + 1], data[k + 2]]);
    }
    px.forEach(function (p) { p.l = lum(hex(p[0], p[1], p[2])); });
    px.sort(function (a, b) { return a.l - b.l; });
    // Five representative colours, ignoring the odd stray pixel.
    return [0.03, 0.25, 0.5, 0.75, 0.97].map(function (q) { var p = px[Math.min(px.length - 1, Math.floor(q * px.length))]; return hex(p[0], p[1], p[2]); });
  }
  var PHOTO_NAMES = ["darkest", "dark", "middle", "light", "lightest"];

  var everywhereCache = { key: "", ok: false };
  function passesEverywhere(s) {
    var L = LEVELS[current];
    var key = JSON.stringify([s.scene, s.oc, s.ow, s.oo, s.halo, s.hc, s.hw]);
    if (everywhereCache.key === key) return everywhereCache.ok;
    var cv = $("fq-photo"), box = boxInStage(), reach = Math.max(0, s.oo) + s.ow + (s.halo ? s.hw : 0) + 2;
    var tmp = document.createElement("canvas"), ok = true;
    for (var p = 0; p <= 100 && ok; p += 10) {
      drawPhoto(tmp, { scene: s.scene, pos: p }, cv.width, cv.height);
      var Lp = Object.assign({}, L, { bg: sampleAround(tmp.getContext("2d"), box, reach) });
      var m = $("fq-measure").getBoundingClientRect();
      ok = judgeOutline(Lp, s, m.width, m.height).filter(function (g) { return g.level === "AA" && !g.hidden; }).every(function (g) { return g.ok; });
    }
    everywhereCache = { key: key, ok: ok };
    return ok;
  }
  function boxInStage() {
    var st = $("fq-stage").getBoundingClientRect(), m = $("fq-measure").getBoundingClientRect();
    return { left: m.left - st.left, top: m.top - st.top, right: m.right - st.left, bottom: m.bottom - st.top, width: m.width, height: m.height };
  }

  // ---------- progress ----------
  function loadProgress() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function saveProgress() {
    try { localStorage.setItem(KEY, JSON.stringify(progress)); }
    catch (e) { var w = document.getElementById("fq-storage"); if (w) w.hidden = false; }
  }
  var progress = loadProgress(); // { levelId: { AA: true, AAA: true, bonus: true } }
  var current = 0, state = {};

  function unlocked(i) { return i === 0 || (progress[LEVELS[i - 1].id] || {}).AA || (progress[LEVELS[i].id] || {}).AA; }
  // The score only ever goes up, and is stored with the progress, until the game is reset.
  function score() {
    if (typeof progress._score === "number") return progress._score;
    return LEVELS.reduce(function (t, l) { var p = progress[l.id] || {}; return t + (p.AA ? POINTS.AA : 0) + (p.AAA ? POINTS.AAA : 0) + (p.bonus ? POINTS.bonus : 0); }, 0);
  }
  function badgeEarned(id) {
    var all = function (k) { return LEVELS.every(function (l) { return (progress[l.id] || {})[k]; }); };
    if (id === "A") return !!(progress.back || {}).AA;
    if (id === "AA") return all("AA");
    if (id === "AAA") return all("AAA");
    if (id === "22") return !!((progress.sticky || {}).AA && (progress.cookie || {}).AA && ((progress.clip || {}).AAA || (progress.brand || {}).AAA));
    return false;
  }

  function judgeArea(L, s, w, h, page) {
    var total = 0, inner = s.oo, outer = s.oo + s.ow;
    function add(a, b, colour) {
      if (b <= a) return;
      if (a < 0 && b > 0) { add(a, 0, colour); add(0, b, colour); return; }
      if (L.clip && b > 0) return;
      if (worst(colour, b <= 0 ? [L.btn] : page) >= 3) total += band(w, h, a, b);
    }
    if (s.ow > 0) add(inner, outer, s.oc);
    if (s.halo) {
      var spread = Math.max(0, s.oo) + s.ow + s.hw;
      if (s.ow > 0) { add(0, Math.max(0, inner), s.hc); add(Math.max(0, outer), spread, s.hc); } else add(0, spread, s.hc);
    }
    return total;
  }

  // ---------- outline judging ----------
  function judgeOutline(L, s, w, h) {
    var has = s.ow > 0, inner = s.oo, outer = s.oo + s.ow, page = L.bg;
    var inset = has && outer <= 0;
    var clipped = !!L.clip && ((has && outer > 0) || s.halo);

    // 2.4.13: area that changes by 3:1 or more
    var pieces = [];
    function add(a, b, colour) {
      if (b <= a) return;
      if (a < 0 && b > 0) { add(a, 0, colour); add(0, b, colour); return; }
      if (L.clip && b > 0) return; // cut off: never painted
      var before = b <= 0 ? [L.btn] : page;
      var r = worst(colour, before);
      pieces.push({ area: band(w, h, a, b), ok: r >= 3, seen: r >= 1.3 });
    }
    if (has) add(inner, outer, s.oc);
    if (s.halo) {
      var spread = Math.max(0, s.oo) + s.ow + s.hw;
      if (has) { add(0, Math.max(0, inner), s.hc); add(Math.max(0, outer), spread, s.hc); } else add(0, spread, s.hc);
    }
    var visible = pieces.some(function (p) { return p.seen && p.area > 0; });
    var area = pieces.reduce(function (t, p) { return t + (p.ok ? p.area : 0); }, 0);
    // On a photo, judge each part of it on its own and keep the weakest:
    // where it's light the dark ring counts, where it's dark the light one does.
    if (page.length > 1 && !page.single) {
      area = Math.min.apply(null, page.map(function (c) {
        var one = [c]; one.single = true;
        return judgeArea(L, s, w, h, one);
      }));
    }
    var needed = 4 * w + 4 * h;

    // 1.4.11: does the indicator stand out from what's next to it?
    var contrastOk, contrastText;
    if (!has && !s.halo) { contrastOk = false; contrastText = "No indicator yet."; }
    else if (inset) {
      var r1 = ratio(s.oc, L.btn);
      contrastOk = r1 >= 3; contrastText = "Inset: " + fmt(r1) + " against the button.";
    } else if (s.halo) {
      var between = has ? ratio(s.oc, s.hc) : 0, out = worst(s.hc, page);
      contrastOk = between >= 3 || out >= 3;
      contrastText = (has ? fmt(between) + " between your two rings, " : "") + fmt(out) + " ring against the " + L.bgName + (page.length > 1 ? " (worst part)" : "") + ".";
    } else {
      var r2 = worst(s.oc, page);
      contrastOk = r2 >= 3;
      contrastText = fmt(r2) + " against the " + L.bgName + (page.length > 1 ? " (worst part of the photo)" : "") + ".";
    }

    var goals = [
      { level: "AA", label: "Something visible changes on focus (2.4.7)", ok: visible && !clipped },
      { level: "AA", label: "3:1 against what’s next to it (1.4.11)", ok: contrastOk && !clipped, note: contrastText },
      { level: "AA", label: "Not cut off by the container", ok: !clipped, hidden: !L.clip }
    ];
    (L.extra || []).forEach(function (e) { goals.push({ level: "AA", label: e.label, ok: e.test(s) }); });
    goals.push({ level: "AAA", label: "Big enough: " + Math.round(area) + " of " + Math.round(needed) + " px² changes by 3:1 (2.4.13)", ok: !clipped && area >= needed,
      note: inset && area < needed && area > 0 ? "Inset outlines run along a smaller rectangle. Try 1px wider." : "" });
    if (has && inner < 0 && -inner > 9) goals.push({ level: "AA", label: "Doesn’t cover the button’s label", ok: false, note: "The inset outline reaches further in than the padding." });
    return goals;
  }

  // ---------- hidden judging (real focus in a scroll box) ----------
  function judgeHidden(L, s) {
    var box = $("fq-scroll");
    // On the cookie level the top isn't the exercise: keep the outline clear of the edge.
    box.style.scrollPaddingTop = (L.mode === "banner" ? 8 : s.spt) + "px";
    // The side that isn't the exercise always gets 8px, so the outline clears the box's edge.
    box.style.scrollPaddingBottom = (L.mode === "sticky" ? 8 : Math.max(8, s.spb)) + "px";
    box.classList.toggle("banner-flow", s.banner === "flow");
    var buttons = Array.prototype.slice.call(box.querySelectorAll(".fq-item"));
    var prev = document.activeElement, keepY = window.scrollY;
    var worstState = "visible", where = "", by = "";
    var rank = { visible: 0, partly: 1, hidden: 2 };
    var OUTLINE = 5; // the mini page's focus outline: 3px wide, 2px offset
    var worstRing = "visible", ringWhere = "", ringBy = "";
    function coverage(r, b) {
      var bad = 0, n = 0, coverer = null;
      [0.02, 0.2, 0.5, 0.8, 0.98].forEach(function (fx) {
        [0.02, 0.2, 0.5, 0.8, 0.98].forEach(function (fy) {
          n++;
          var x = r.left + r.width * fx, y = r.top + r.height * fy;
          if (x < b.left || x > b.right || y < b.top || y > b.bottom) { bad++; coverer = coverer || "the edge of the box"; return; }
          var hit = document.elementFromPoint(x, y);
          if (!hit || hit.closest(".fq-item") || hit.closest(".fq-list")) return;
          bad++;
          coverer = hit.closest(".fq-head") ? "the header" : hit.closest(".fq-banner") ? "the cookie banner" : "something";
        });
      });
      return { state: bad === 0 ? "visible" : bad === n ? "hidden" : "partly", by: coverer };
    }
    function check(btn, dir) {
      btn.focus({ preventScroll: false });
      var r = btn.getBoundingClientRect(), b = box.getBoundingClientRect();
      var label = btn.textContent + (dir === "back" ? " (Shift+Tab)" : " (Tab)");
      // The button itself (2.4.11) ...
      var c = coverage({ left: r.left + 2, top: r.top + 2, width: r.width - 4, height: r.height - 4 }, b);
      if (rank[c.state] > rank[worstState]) { worstState = c.state; where = label; by = c.by || "the edge"; }
      // ... and its whole outline (2.4.12, what you actually see).
      var o = coverage({ left: r.left - OUTLINE, top: r.top - OUTLINE, width: r.width + 2 * OUTLINE, height: r.height + 2 * OUTLINE }, b);
      if (rank[o.state] > rank[worstRing]) { worstRing = o.state; ringWhere = label; ringBy = o.by || "the edge"; }
    }
    box.scrollTop = 0;
    buttons.forEach(function (b) { check(b, "fwd"); });
    buttons.slice().reverse().forEach(function (b) { check(b, "back"); });
    box.scrollTop = 0;
    if (prev && prev.focus) prev.focus({ preventScroll: true });
    window.scrollTo(window.scrollX, keepY);

    var needTop = 56 + OUTLINE, needBottom = 64 + OUTLINE;
    var tight = L.mode === "sticky" ? s.spt <= needTop + 20 : (s.banner === "flow" || s.spb <= needBottom + 20);
    return [
      { level: "AA", label: "Focus is never hidden: not the button, not its outline", ok: worstState === "visible" && worstRing === "visible",
        note: worstState === "hidden" ? where + " disappears behind " + by + "."
          : worstState === "partly" ? where + " is partly behind " + by + "."
          : worstRing !== "visible" ? "The outline of " + ringWhere + " is cut off by " + ringBy + ". Leave room for the outline too: its 3px plus the 2px gap." : "" },
      { level: "AAA", label: "Tight fit: no more than 20px of extra padding, so the page doesn’t jump further than it has to", ok: worstRing === "visible" && tight }
    ];
  }

  // "Any colour": a colour picker next to the swatches.
  function customColour(key, radioName) {
    var lab = el("label");
    var pick = el("input", { type: "color", "aria-label": key === "oc" ? "Any outline colour" : "Any ring colour" });
    pick.value = state[key];
    pick.style.cssText = "width:2rem;height:1.5rem;padding:0;border:0;background:none";
    pick.addEventListener("input", function () {
      state[key] = pick.value;
      document.querySelectorAll("[name=" + radioName + "]").forEach(function (r) { r.checked = r.value === pick.value; });
      evaluate();
    });
    lab.appendChild(pick);
    lab.appendChild(document.createTextNode("Any colour"));
    return lab;
  }

  // ---------- contrast checker ----------
  function rate(r) {
    if (r >= 7) return { cls: "pass", stars: "★★★", word: "Excellent" };
    if (r >= 4.5) return { cls: "pass", stars: "★★", word: "Strong" };
    if (r >= 3) return { cls: "pass", stars: "★", word: "Passes (3:1)" };
    if (r >= 2) return { cls: "warn", stars: "", word: "Too faint" };
    return { cls: "fail", stars: "", word: "Invisible" };
  }

  function renderContrast(L) {
    var box = $("fq-contrast-box"), body = $("fq-contrast");
    box.hidden = L.kind !== "outline";
    if (box.hidden) return;
    body.textContent = "";
    var pairs = [];
    var bgName = L.bgName.charAt(0).toUpperCase() + L.bgName.slice(1);
    var bgList = L.bg.length > 1 ? L.bg : [L.bg[0]];
    // Which colours actually touch the outline? Only those rows count.
    var inset = state.ow > 0 && state.oo + state.ow <= 0;   // drawn on the button only
    var touchesButton = state.ow > 0 && state.oo <= 0;      // no gap between them
    var touchesBg = state.ow > 0 && !inset && !state.halo;  // a ring outside would cover the background
    if (state.ow > 0) {
      if (!state.halo) bgList.forEach(function (c, i) {
        pairs.push(["Outline", state.oc, bgList.length > 1 ? "Photo, " + (L.photo ? PHOTO_NAMES[i] : "part " + (i + 1)) : bgName, c, touchesBg,
          inset ? "inset: drawn on the button, not the page" : ""]);
      });
      pairs.push(["Outline", state.oc, "Button", L.btn, touchesButton,
        touchesButton ? "" : "there’s a gap: the outline doesn’t touch the button"]);
    }
    if (state.halo) {
      bgList.forEach(function (c, i) {
        pairs.push(["Ring", state.hc, bgList.length > 1 ? "Photo, " + (L.photo ? PHOTO_NAMES[i] : "part " + (i + 1)) : bgName, c, true, ""]);
      });
      if (state.ow > 0) pairs.push(["Outline", state.oc, "Ring", state.hc, true, ""]);
    }
    if (!pairs.length) {
      var tr0 = el("tr"); var td0 = el("td", { colspan: "4" }, "No outline yet: turn the width up to see its contrast.");
      tr0.appendChild(td0); body.appendChild(tr0); return;
    }
    // Rows that count first; the others greyed out at the end, never red.
    pairs.sort(function (a, b) { return (b[4] ? 1 : 0) - (a[4] ? 1 : 0); });
    pairs.forEach(function (pr) {
      var r = ratio(pr[1], pr[3]), rt = rate(r);
      var tr = el("tr", { class: pr[4] ? rt.cls : "na" });
      var a = el("td"); var sa = el("span", { class: "swatch", "aria-hidden": "true" }); sa.style.background = pr[1];
      a.appendChild(sa); a.appendChild(document.createTextNode(" " + pr[0] + " " + pr[1]));
      var b = el("td"); var sb = el("span", { class: "swatch", "aria-hidden": "true" }); sb.style.background = pr[3];
      b.appendChild(sb); b.appendChild(document.createTextNode(" " + pr[2] + " " + pr[3]));
      tr.appendChild(a); tr.appendChild(b);
      tr.appendChild(el("td", null, fmt(r)));
      tr.appendChild(el("td", null, pr[4] ? rt.word + (rt.stars ? " " + rt.stars : "") : "Doesn’t count here (" + pr[5] + ")"));
      body.appendChild(tr);
    });
    // Which pair actually matters for this setup?
    $("fq-contrast-tip").textContent = inset
      ? "Your outline is inset, so “Outline against Button” is the one that counts."
      : state.halo
        ? "With two rings, each part of the background needs one ring that stands out against it, or the two rings need 3:1 between them."
        : state.ow > 0
          ? "Your outline sits outside the button, so the background rows are the ones that count."
          : "";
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
      b.appendChild(el("span", { class: "fq-name" }, L.title));
      b.appendChild(el("span", { class: "fq-medal" + (medal ? " " + medal : "") }, (medal || (b.disabled ? "🔒" : "–")) + (p.bonus ? " ★" : "")));
      b.setAttribute("aria-label", "Level " + (i + 1) + ": " + L.title + ". " + (b.disabled ? "Locked." : medal ? "Medal: " + medal + (p.bonus ? ", bonus earned." : ".") : "Not done yet."));
      b.addEventListener("click", function () { open(i); $("fq-level-h").focus(); });
      li.appendChild(b);
      map.appendChild(li);
    });
  }

  function controlRow(id, label, input, out) {
    var row = el("div", { class: "lab-row" });
    var l = el("label", { for: id }, label);
    row.appendChild(l); row.appendChild(input); row.appendChild(out || el("span"));
    return row;
  }
  function range(id, min, max, val) {
    var r = el("input", { type: "range", id: id, min: String(min), max: String(max), step: "1" });
    r.value = val;
    return r;
  }

  function buildControls(L) {
    var box = $("fq-controls");
    box.textContent = "";
    var c = L.controls;
    // Photo and its slider move the picture, not the CSS: they live right under the preview.
    var sim = $("fq-photo-controls");
    if (!sim) {
      sim = el("div", { class: "fq-photo-controls", id: "fq-photo-controls", role: "group", "aria-label": "Photo behind the buttons" });
      $("fq-stage").insertAdjacentElement("afterend", sim);
    }
    sim.textContent = "";
    sim.hidden = c.indexOf("scene") < 0 && c.indexOf("pos") < 0;
    function addRange(key, label, min, max, unit, hint, where) {
      var target = where || box;
      var r = range("fq-" + key, min, max, state[key]);
      var o = el("output", { for: "fq-" + key }, state[key] + unit);
      r.addEventListener("input", function () { state[key] = +r.value; o.textContent = state[key] + unit; evaluate(); });
      target.appendChild(controlRow("fq-" + key, label, r, o));
      if (hint) target.appendChild(el("p", { class: "pg-hint" }, hint));
    }
    if (c.indexOf("scene") >= 0) {
      var fsS = el("fieldset");
      fsS.appendChild(el("legend", null, "Photo"));
      var chS = el("div", { class: "lab-choices" });
      Object.keys(SCENES).forEach(function (k) {
        var lab = el("label");
        var r = el("input", { type: "radio", name: "fq-scene", value: k });
        r.checked = state.scene === k;
        r.addEventListener("change", function () { state.scene = k; evaluate(); });
        lab.appendChild(r); lab.appendChild(document.createTextNode(SCENES[k].name));
        chS.appendChild(lab);
      });
      fsS.appendChild(chS);
      sim.appendChild(fsS);
    }
    if (c.indexOf("pos") >= 0) addRange("pos", "Slide the photo", 0, 100, "%", "Move the photo behind the buttons and watch the contrast checker.", sim);
    if (c.indexOf("oc") >= 0) {
      var fs = el("fieldset");
      fs.appendChild(el("legend", null, "Outline colour"));
      var ch = el("div", { class: "lab-choices" });
      SWATCHES.forEach(function (sw) {
        var lab = el("label");
        var r = el("input", { type: "radio", name: "fq-oc", value: sw[0] });
        r.checked = state.oc === sw[0];
        r.addEventListener("change", function () { state.oc = sw[0]; evaluate(); });
        var dot = el("span", { class: "swatch", "aria-hidden": "true" }); dot.style.background = sw[0];
        lab.appendChild(r); lab.appendChild(dot); lab.appendChild(document.createTextNode(sw[1]));
        ch.appendChild(lab);
      });
      ch.appendChild(customColour("oc", "fq-oc"));
      fs.appendChild(ch);
      box.appendChild(fs);
    } else if (L.lockedColour) {
      box.appendChild(el("p", { class: "pg-hint" }, "Outline colour: brand blue (locked by marketing)."));
    }
    if (c.indexOf("ow") >= 0) addRange("ow", "Width", 0, 8, "px");
    if (c.indexOf("oo") >= 0) addRange("oo", "Offset", -10, 10, "px", "Positive: a gap outside the button. Negative: drawn inside it (inset).");
    if (c.indexOf("os") >= 0) {
      var sel = el("select", { id: "fq-os" });
      ["solid", "dashed", "dotted", "double"].forEach(function (v) { var o = el("option", { value: v }, v); if (state.os === v) o.selected = true; sel.appendChild(o); });
      sel.addEventListener("change", function () { state.os = sel.value; evaluate(); });
      box.appendChild(controlRow("fq-os", "Style", sel));
    }
    if (c.indexOf("halo") >= 0) {
      var lab = el("label", { class: "lab-check" });
      var cb = el("input", { type: "checkbox", id: "fq-halo" });
      cb.checked = state.halo;
      lab.appendChild(cb); lab.appendChild(document.createTextNode(" Add a second ring outside the outline"));
      box.appendChild(lab);
      var fs2 = el("fieldset", { class: "fq-ring" });
      fs2.appendChild(el("legend", null, "Ring colour"));
      var ch2 = el("div", { class: "lab-choices" });
      SWATCHES.forEach(function (sw) {
        var l2 = el("label");
        var r = el("input", { type: "radio", name: "fq-hc", value: sw[0] });
        r.checked = state.hc === sw[0];
        r.addEventListener("change", function () { state.hc = sw[0]; evaluate(); });
        var dot = el("span", { class: "swatch", "aria-hidden": "true" }); dot.style.background = sw[0];
        l2.appendChild(r); l2.appendChild(dot); l2.appendChild(document.createTextNode(sw[1]));
        ch2.appendChild(l2);
      });
      ch2.appendChild(customColour("hc", "fq-hc"));
      fs2.appendChild(ch2);
      box.appendChild(fs2);
      addRange("hw", "Ring width", 1, 8, "px");
      var sync = function () { fs2.disabled = !state.halo; $("fq-hw").disabled = !state.halo; };
      cb.addEventListener("change", function () { state.halo = cb.checked; sync(); evaluate(); });
      sync();
    }
    if (c.indexOf("spt") >= 0) addRange("spt", "scroll-padding-top", 0, 120, "px", "The header is 56px tall.");
    if (c.indexOf("banner") >= 0) {
      var fs3 = el("fieldset");
      fs3.appendChild(el("legend", null, "Cookie banner"));
      var ch3 = el("div", { class: "lab-choices" });
      [["fixed", "Stuck to the bottom"], ["flow", "In the page, at the top"]].forEach(function (o) {
        var l3 = el("label");
        var r = el("input", { type: "radio", name: "fq-banner", value: o[0] });
        r.checked = state.banner === o[0];
        r.addEventListener("change", function () { state.banner = o[0]; evaluate(); });
        l3.appendChild(r); l3.appendChild(document.createTextNode(o[1]));
        ch3.appendChild(l3);
      });
      fs3.appendChild(ch3);
      box.appendChild(fs3);
    }
    if (c.indexOf("spb") >= 0) addRange("spb", "scroll-padding-bottom", 0, 120, "px", "The banner is 64px tall.");
  }

  function paintStage(L) {
    var st = $("fq-stage");
    st.hidden = L.kind !== "outline";
    $("fq-scroll-wrap").hidden = L.kind !== "hidden";
    if (L.kind === "hidden") $("fq-scroll-wrap").setAttribute("data-mode", L.mode);
    if (L.kind !== "outline") return;
    var cv = $("fq-photo");
    cv.hidden = !L.photo;
    st.classList.toggle("photo-scene", !!L.photo);
    if (L.photo) {
      var r = st.getBoundingClientRect();
      drawPhoto(cv, state, Math.round(r.width), Math.round(r.height));
      var reach = Math.max(0, state.oo) + state.ow + (state.halo ? state.hw : 0) + 2;
      L.bg = sampleAround(cv.getContext("2d"), boxInStage(), reach);
      L.bgName = "photo around the button";
    }
    st.style.setProperty("--bg", L.bg[0]);
    st.classList.toggle("photo", false);
    st.classList.toggle("clip", !!L.clip);
    st.style.setProperty("--btn", L.btn);
    st.style.setProperty("--btn-text", L.btn === "#ffffff" ? "#1f5fa8" : textOn(L.btn));
    st.style.setProperty("--oc", state.oc);
    st.style.setProperty("--ow", state.ow + "px");
    st.style.setProperty("--oo", state.oo + "px");
    st.style.setProperty("--os", state.os);
    st.style.setProperty("--halo", state.halo ? "0 0 0 " + (Math.max(0, state.oo) + state.ow + state.hw) + "px " + state.hc : "none");
  }

  function cssFor(L) {
    if (L.kind === "hidden") {
      return "html {\n  scroll-padding-top: " + state.spt + "px;\n  scroll-padding-bottom: " + state.spb + "px;\n}" +
        (L.mode === "banner" ? "\n.cookie-banner {\n  position: " + (state.banner === "flow" ? "static; /* in the page flow */" : "fixed;\n  bottom: 0;") + "\n}" : "");
    }
    return ".button:focus-visible {\n  outline: " + (state.ow > 0 ? state.ow + "px " + state.os + " " + state.oc : (state.halo ? "2px solid transparent" : "none")) + ";\n" +
      (state.ow > 0 ? "  outline-offset: " + state.oo + "px;\n" : "") +
      (state.halo ? "  box-shadow: 0 0 0 " + (Math.max(0, state.oo) + state.ow + state.hw) + "px " + state.hc + ";\n" : "") + "}";
  }

  var announced = {};
  function evaluate() {
    var L = LEVELS[current];
    paintStage(L);
    var goals;
    if (L.kind === "outline") {
      var m = $("fq-measure").getBoundingClientRect();
      goals = judgeOutline(L, state, m.width, m.height);
    } else goals = judgeHidden(L, state);

    var aa = goals.filter(function (g) { return g.level === "AA" && !g.hidden; }).every(function (g) { return g.ok; });
    var aaa = aa && goals.filter(function (g) { return g.level === "AAA"; }).every(function (g) { return g.ok; });
    var bonus = aa && L.bonus.test(state);

    var list = $("fq-goals");
    list.textContent = "";
    goals.filter(function (g) { return !g.hidden; }).concat([{ level: "★", label: "Bonus: " + L.bonus.label, ok: bonus }]).forEach(function (g) {
      var li = el("li", { class: g.ok ? "pass" : (g.level === "AA" ? "fail" : "info") });
      li.appendChild(goalMark(g));
      li.appendChild(document.createTextNode(g.label));
      if (g.note) { li.appendChild(el("br")); li.appendChild(el("span", { class: "fq-note" }, g.note)); }
      list.appendChild(li);
    });
    // Don't overwrite what someone is typing.
    if (document.activeElement !== $("fq-code")) $("fq-code").value = cssFor(L);
    renderContrast(L);

    // Record and celebrate new achievements.
    var p = progress[L.id] = progress[L.id] || {};
    var news = [];
    var before = BADGES.filter(function (b) { return badgeEarned(b.id); }).map(function (b) { return b.id; });
    if (typeof progress._score !== "number") progress._score = score();
    if (aa && !p.AA) { p.AA = true; progress._score += POINTS.AA; news.push("AA medal (+" + POINTS.AA + ")"); }
    if (aaa && !p.AAA) { p.AAA = true; progress._score += POINTS.AAA; news.push("AAA medal (+" + POINTS.AAA + ")"); }
    if (bonus && !p.bonus) { p.bonus = true; progress._score += POINTS.bonus; news.push("bonus star (+" + POINTS.bonus + ")"); }
    BADGES.forEach(function (b) { if (badgeEarned(b.id) && before.indexOf(b.id) < 0) news.push("badge: " + b.title); });
    if (news.length) {
      saveProgress();
      var msg = $("fq-toast");
      msg.textContent = "🎉 You earned: " + news.join(", ") + ".";
      msg.hidden = false;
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
    evaluate();
  }


  // ---------- typing CSS by hand ----------
  var colourCtx = document.createElement("canvas").getContext("2d");
  function toHex(c) {
    colourCtx.fillStyle = "#010203";
    colourCtx.fillStyle = c.trim();
    var v = colourCtx.fillStyle;
    if (v === "#010203" && !/^#010203$/i.test(c.trim())) return null; // not a colour
    if (v[0] === "#") return v.toLowerCase();
    var m = v.match(/[\d.]+/g); // rgba(): ignore alpha
    return m ? hex(+m[0], +m[1], +m[2]) : null;
  }
  function px(v) { var m = /^(-?\d+(?:\.\d+)?)(px)?$/.exec(v.trim()); return m ? Math.round(+m[1]) : null; }
  function clampTo(id, v) { var r = $(id); return r ? Math.max(+r.min, Math.min(+r.max, v)) : v; }

  function readCss(text) {
    var L = LEVELS[current], c = L.controls, next = JSON.parse(JSON.stringify(state)), ignored = [], unread = [];
    var css = text.replace(/\/\*[\s\S]*?\*\//g, "");
    function decl(name) { var m = new RegExp("(?:^|[;{\\s])" + name + "\\s*:\\s*([^;}]+)", "i").exec(css); return m ? m[1].trim() : null; }
    function want(key, value, label) {
      if (c.indexOf(key) >= 0) next[key] = value;
      else if (next[key] !== value) ignored.push(label);
    }
    if (L.kind === "outline") {
      var o = decl("outline");
      if (o !== null) {
        // "2px solid transparent" is the forced-colours safety net: no visible outline.
        if (/^(none|0|0px)$/i.test(o) || /transparent/i.test(o)) want("ow", 0, "outline width");
        else o.split(/\s+(?![^(]*\))/).forEach(function (t) {
          var n = px(t);
          if (n !== null) want("ow", clampTo("fq-ow", n), "outline width");
          else if (/^(solid|dashed|dotted|double)$/i.test(t)) want("os", t.toLowerCase(), "outline style");
          else if (/^transparent$/i.test(t)) {}
          else { var h = toHex(t); if (h) want("oc", h, "outline colour"); else unread.push(t); }
        });
      }
      var ow = decl("outline-width"); if (ow !== null && px(ow) !== null) want("ow", clampTo("fq-ow", px(ow)), "outline width");
      var os = decl("outline-style"); if (os !== null) want("os", os.toLowerCase(), "outline style");
      var oc = decl("outline-color"); if (oc !== null) { var h2 = toHex(oc); if (h2) want("oc", h2, "outline colour"); else unread.push(oc); }
      var oo = decl("outline-offset"); if (oo !== null) { if (px(oo) !== null) want("oo", clampTo("fq-oo", px(oo)), "outline offset"); else unread.push(oo); }
      var bs = decl("box-shadow");
      if (bs === null || /^none$/i.test(bs)) { if (state.halo) want("halo", false, "second ring"); }
      else {
        var m = /^0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+(\d+)px\s+(.+)$/i.exec(bs);
        var hc = m && toHex(m[2]);
        if (m && hc) {
          want("halo", true, "second ring");
          want("hc", hc, "ring colour");
          var spread = +m[1] - Math.max(0, next.oo) - next.ow;
          want("hw", clampTo("fq-hw", Math.max(1, spread)), "ring width");
        } else unread.push("box-shadow: " + bs + " (use 0 0 0 <size>px <colour>)");
      }
    } else {
      var t = decl("scroll-padding-top"); if (t !== null && px(t) !== null) want("spt", clampTo("fq-spt", px(t)), "scroll-padding-top");
      var b = decl("scroll-padding-bottom"); if (b !== null && px(b) !== null) want("spb", clampTo("fq-spb", px(b)), "scroll-padding-bottom");
      var pos = decl("position");
      if (pos !== null) want("banner", /^(static|relative)/i.test(pos) ? "flow" : "fixed", "cookie banner position");
    }
    state = next;
    buildControls(L);
    evaluate();
    var msg = "Applied.";
    if (ignored.length) msg += " Not part of this level, so ignored: " + ignored.join(", ") + ".";
    if (L.lockedColour && ignored.indexOf("outline colour") >= 0) msg += " (The colour is locked by marketing.)";
    if (unread.length) msg += " Couldn’t read: " + unread.join(", ") + ".";
    $("fq-code-status").textContent = msg;
  }
  var typing;
  $("fq-code").addEventListener("input", function () {
    clearTimeout(typing);
    typing = setTimeout(function () { readCss($("fq-code").value); }, 400);
  });
  // When you leave the box, show the CSS tidied up again.
  $("fq-code").addEventListener("blur", function () { $("fq-code").value = cssFor(LEVELS[current]); });

  // Quick ways into the mini page for the "hidden" levels.
  function goTo(which) {
    var items = $("fq-scroll").querySelectorAll(".fq-item");
    var box = $("fq-scroll");
    box.scrollTop = which === "first" ? 0 : box.scrollHeight;
    items[which === "first" ? 0 : items.length - 1].focus();
  }
  $("fq-go-first").addEventListener("click", function () { goTo("first"); });
  $("fq-go-last").addEventListener("click", function () { goTo("last"); });

  $("fq-next").addEventListener("click", function () { if (current < LEVELS.length - 1) { open(current + 1); $("fq-level-h").focus(); } });
  $("fq-restart").addEventListener("click", function () { open(current); });
  $("fq-reset").addEventListener("click", function () {
    if (!confirm("Forget all medals and badges and start again?")) return;
    progress = { _score: 0 }; saveProgress(); renderBadges(); open(0);
  });
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText($(b.getAttribute("data-copy")).value).then(function () {
        b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500);
      }, function () {});
    });
  });
  window.addEventListener("resize", function () { evaluate(); });

  renderBadges();
  // Start at the first level that isn't done yet.
  var start = 0;
  while (start < LEVELS.length - 1 && (progress[LEVELS[start].id] || {}).AA) start++;
  open(start);
})();
