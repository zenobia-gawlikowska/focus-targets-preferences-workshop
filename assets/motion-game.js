/*
 * Motion Quest (motion.html): six levels, each a little page whose CSS is
 * chosen from a few options per line (or typed by hand).
 *
 * Every change is tested in two hidden iframes:
 *   - "no preference": prefers-reduced-motion: no-preference is true
 *   - "reduce":        prefers-reduced-motion: reduce is true
 * The setting is faked by rewriting the media queries to "all" / "not all",
 * so it works whatever the computer's own setting is. :hover is rewritten to
 * a class so the test can "hover" a card.
 * What is moving is read from document.getAnimations().
 */
(function () {
  "use strict";

  var KEY = "ftp-motion-quest:v1";
  var VIEW_W = 640;
  var $ = function (id) { return document.getElementById(id); };

  var HTML =
    '<div class="banner">Members’ week: save 20% on every ticket</div>' +
    '<header><a class="logo" href="#">Harbour Cinema</a>' +
    '<label class="pause"><input type="checkbox" id="pause"> Pause animations</label></header>' +
    '<section class="hero" aria-label="Featured">' +
    '<div class="slide s1"><div class="slide-bg"></div><p>Silent Film Night, every Thursday</p></div>' +
    '<div class="slide s2"><div class="slide-bg"></div><p>Kids’ Saturday: relaxed screenings</p></div>' +
    '<div class="slide s3"><div class="slide-bg"></div><p>Members’ week: save 20%</p></div></section>' +
    '<div class="ticker"><div class="ticker-track"><span>Now showing: The Lighthouse Keeper</span><span>Paper Moons</span><span>Salt and Iron</span><span>Northern Lights Live</span></div></div>' +
    '<main><div class="cards">' +
    '<article class="card"><h2>Paper Moons</h2><p>An animated journey across a city made of paper.</p></article>' +
    '<article class="card"><h2>Salt and Iron</h2><p>A thriller set in the old shipyard.</p></article>' +
    '</div><p class="loading"><span class="spinner" aria-hidden="true"></span> Loading seats…</p></main>';

  // Everything still. Each level adds motion with its CSS.
  var COMMON =
    "body{margin:0;font:1rem/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:#17131f;background:#fffdf8}\n" +
    ".banner{background:#f2b632;color:#1d1630;font-weight:700;padding:.4em 1em}\n" +
    "header{background:#1d1630;color:#fff;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.5em;padding:.5em 1em}\n" +
    "header a{color:#fff;text-decoration:none;font-weight:800}\n" +
    ".pause{display:inline-flex;gap:.4em;align-items:center;font-size:.9rem;cursor:pointer}.pause input{width:1.1rem;height:1.1rem;margin:0}\n" +
    ".hero{position:relative;height:9rem;overflow:hidden;background:#1d1630}\n" +
    ".slide{position:absolute;inset:0;opacity:0;display:flex;align-items:flex-end}.slide:first-child{opacity:1}\n" +
    ".slide-bg{position:absolute;inset:0}.s1 .slide-bg{background:linear-gradient(160deg,#1d1630,#4b2c5e 60%,#c0583c)}" +
    ".s2 .slide-bg{background:linear-gradient(135deg,#2f6f73,#f0a35e)}.s3 .slide-bg{background:linear-gradient(120deg,#6a1f3d,#d8475f 55%,#f2b632)}\n" +
    ".slide p{position:relative;margin:0 0 .75em .75em;background:rgba(23,19,31,.85);color:#fff;padding:.3em .6em;border-radius:6px}\n" +
    ".ticker{background:#efe7d6;overflow:hidden;font-weight:700;padding:.35em 0}\n" +
    ".ticker-track{display:flex;flex-wrap:wrap;gap:.2em 2em;padding:0 1em}\n" +
    "main{padding:.75em 1em}.cards{display:grid;gap:.75em;grid-template-columns:repeat(auto-fill,minmax(min(12rem,100%),1fr))}\n" +
    ".card{background:#fff;border:2px solid #ddd6c8;border-radius:8px;padding:.6em .8em}.card h2{font-size:1.1rem;margin:0}.card p{margin:.2em 0 0;font-size:.95rem}\n" +
    ".loading{display:flex;align-items:center;gap:.5em;margin:.75em 0 0}\n" +
    ".spinner{width:1.2rem;height:1.2rem;border:3px solid #ccc;border-top-color:#1d1630;border-radius:50%}\n" +
    "@keyframes ticker{to{transform:translateX(-50%)}}\n" +
    "@keyframes slide-fade{0%{opacity:0}4%,33%{opacity:1}37%,100%{opacity:0}}\n" +
    "@keyframes ken-burns{from{transform:scale(1)}to{transform:scale(1.3) translateX(-5%)}}\n" +
    "@keyframes spin{to{transform:rotate(1turn)}}\n" +
    "@keyframes slide-in{from{transform:translateX(-100%)}}\n" +
    "@keyframes fade-in{from{opacity:0}}\n";

  function noPref(css) { return "@media (prefers-reduced-motion: no-preference) {\n" + css.replace(/^/gm, "  ") + "\n}"; }
  function reduce(css) { return "@media (prefers-reduced-motion: reduce) {\n" + css.replace(/^/gm, "  ") + "\n}"; }

  // ---------- lines ----------
  var TICK = ".ticker-track { flex-wrap: nowrap; white-space: nowrap; animation: ticker 20s linear infinite; }";
  var TICKER = { id: "ticker", label: "Ticker", options: [
    ["Scrolls, for everyone", TICK],
    ["Scrolls only with no-preference", noPref(TICK)],
    ["Scrolls for everyone, stopped under reduce", TICK + "\n" + reduce(".ticker-track { animation: none; }")],
    ["No scrolling at all", "/* .ticker-track: no animation */"]
  ] };
  var SLIDE = ".slide { animation: slide-fade 12s infinite; }\n.slide:nth-child(2) { animation-delay: 4s; }\n.slide:nth-child(3) { animation-delay: 8s; }\n.slide-bg { animation: ken-burns 12s ease-in-out infinite alternate; }";
  var SLIDES = { id: "slides", label: "Slideshow", options: [
    ["Plays, for everyone", SLIDE],
    ["Plays only with no-preference", noPref(SLIDE)],
    ["No slideshow (first slide only)", "/* .slide: no animation */"]
  ] };
  var PAUSE = { id: "pause", label: "Pause control", options: [
    ["None", ".pause { display: none; }"],
    ["Pauses the slides only", "body:has(#pause:checked) .slide { animation-play-state: paused; }"],
    ["Pauses everything that moves", "body:has(#pause:checked) :is(.slide, .slide-bg, .ticker-track, .banner) {\n  animation-play-state: paused;\n}"]
  ] };
  var TILT_BIG = ".card { transition: transform 0.6s; }\n.card:hover { transform: scale(1.06) rotate(-2deg); }";
  var TILT = { id: "tilt", label: "Cards on hover", options: [
    ["Big tilt, for everyone", TILT_BIG],
    ["Big tilt, only with no-preference", noPref(TILT_BIG)],
    ["Small lift, only with no-preference", noPref(".card { transition: transform 0.2s; }\n.card:hover { transform: translateY(-3px); }")],
    ["Border colour fade, for everyone", ".card { transition: border-color 0.2s; }\n.card:hover { border-color: #1d1630; }"],
    ["Nothing happens on hover", "/* .card: no hover effect */"]
  ] };
  var SPIN_CSS = ".spinner { animation: spin 0.8s linear infinite; }";
  var SPIN = { id: "spin", label: "Loading spinner", options: [
    ["Spins, for everyone", SPIN_CSS],
    ["Spins only with no-preference", noPref(SPIN_CSS)],
    ["Spins; slower under reduce", SPIN_CSS + "\n" + reduce(".spinner { animation-duration: 2s; }")]
  ] };
  var SCROLL = { id: "scroll", label: "Smooth scrolling", options: [
    ["For everyone", "html { scroll-behavior: smooth; }"],
    ["Only with no-preference", noPref("html { scroll-behavior: smooth; }")],
    ["Off", "/* html: no smooth scrolling */"]
  ] };
  var SLIDEIN = ".banner { animation: slide-in 0.8s ease-out; }";
  var BANNER = { id: "banner", label: "Banner", options: [
    ["Slides in, for everyone", SLIDEIN],
    ["Slides in only with no-preference", noPref(SLIDEIN)],
    ["Slides in; no animation under reduce", SLIDEIN + "\n" + reduce(".banner { animation: none; }")],
    ["Slides in; quick fade under reduce", SLIDEIN + "\n" + reduce(".banner { animation: fade-in 0.4s; }")],
    ["Slides with no-preference, fades under reduce", noPref(SLIDEIN) + "\n" + reduce(".banner { animation: fade-in 0.4s; }")]
  ] };
  var NET = { id: "net", label: "Safety net", options: [
    ["None", "/* no global safety net */"],
    ["Global safety net (switches off everything)", reduce("*, *::before, *::after {\n  animation-duration: 0.01ms !important;\n  animation-iteration-count: 1 !important;\n  transition-duration: 0.01ms !important;\n  scroll-behavior: auto !important;\n}")]
  ] };

  var LEVELS = [
    {
      id: "ticker", title: "The endless ticker",
      story: "A ticker of film titles scrolls past forever. Someone with a vestibular disorder has turned on reduced motion, and it still scrolls. The designer wants to keep it for everyone else.",
      lines: [TICKER], start: { ticker: 0 },
      given: PAUSE.options[2][1],
      aa: ["still", "keep"], aaa: ["clip"], keep: [{ anim: "ticker", sel: ".ticker-track", name: "the ticker" }],
      hint: "Put the motion inside @media (prefers-reduced-motion: no-preference). Stopping it under reduce works too, but check that the titles aren’t cut off once it stands still.",
      bonus: { label: "Motion as an extra: the animation is only written for no-preference", test: function (s) { return s.ticker === 1; } }
    },
    {
      id: "slides", title: "The slideshow",
      story: "The slideshow changes every 4 seconds and slowly zooms. With motion allowed it may stay, but anything that moves for more than 5 seconds needs a way to pause it (2.2.2), for everyone.",
      lines: [SLIDES, PAUSE], start: { slides: 0, pause: 0 },
      aa: ["still", "pause", "keep"], aaa: [], keep: [{ anim: "slide-fade", sel: ".slide", name: "the slideshow" }],
      hint: "Two fixes: the slideshow only with no-preference, and a pause control that stops every moving part, including the slow zoom.",
      bonus: { label: "Slideshow only with no-preference, and a pause that stops everything", test: function (s) { return s.slides === 1 && s.pause === 2; } }
    },
    {
      id: "hover", title: "Tilt on hover",
      story: "Hover a film card and it grows and tilts. Motion that people cause themselves, by hovering, scrolling or clicking, should also switch off under reduce (2.3.3). Hover the cards in the preview to try it.",
      lines: [TILT], start: { tilt: 0 },
      aa: ["hover", "keep"], aaa: ["gentle"], keep: [{ hover: true, name: "a hover effect on the cards" }],
      hint: "Keep some hover effect, but no movement under reduce. A colour change isn’t movement. And even for people who like motion, a small lift is kinder than a big tilt.",
      bonus: { label: "A small lift, only for people who haven’t asked for less", test: function (s) { return s.tilt === 2; } }
    },
    {
      id: "spinner", title: "Spinning and scrolling",
      story: "The page scrolls smoothly to every link target, and a spinner shows that seats are loading. One of them is decoration, one of them is information.",
      lines: [SCROLL, SPIN], start: { scroll: 0, spin: 1 },
      aa: ["smooth", "spinner", "keep"], aaa: ["calm"], keep: [{ smooth: true, name: "smooth scrolling" }],
      hint: "Smooth scrolling is decoration: only with no-preference. The spinner tells people something is happening, so it should keep going under reduce, maybe slower.",
      bonus: { label: "Smooth scrolling only with no-preference, and a calmer spinner under reduce", test: function (s) { return s.scroll === 1 && s.spin === 2; } }
    },
    {
      id: "banner", title: "Fly-in banner",
      story: "The offer banner flies in from the left when the page loads. Under reduce it shouldn’t fly, but it’s fine for it to appear gently.",
      lines: [BANNER], start: { banner: 0 },
      aa: ["still", "keep"], aaa: ["fade"], keep: [{ anim: "slide-in", sel: ".banner", name: "the banner sliding in" }],
      hint: "“Reduce” doesn’t have to mean “none”. A quick fade isn’t movement.",
      bonus: { label: "Slide with no-preference, fade under reduce, no rule fighting another", test: function (s) { return s.banner === 4; } }
    },
    {
      id: "boss", title: "Everything at once",
      story: "The whole page, with every kind of motion. Make it calm for people who ask, keep it lively for everyone else, and don’t break the spinner. Tempted by the global safety net? Try it and watch the spinner.",
      lines: [NET, TICKER, SLIDES, PAUSE, TILT, SPIN, SCROLL, BANNER],
      start: { net: 0, ticker: 0, slides: 0, pause: 0, tilt: 0, spin: 1, scroll: 0, banner: 0 },
      aa: ["still", "pause", "keep", "spinner", "hover", "smooth"], aaa: ["clip", "gentle", "fade"],
      keep: [{ anim: "ticker", sel: ".ticker-track", name: "the ticker" }, { anim: "slide-fade", sel: ".slide", name: "the slideshow" },
        { anim: "slide-in", sel: ".banner", name: "the banner sliding in" }, { hover: true, name: "a hover effect" }, { smooth: true, name: "smooth scrolling" }],
      hint: "Go line by line: decoration only with no-preference, a pause that stops everything, the spinner kept. The safety net also stops the spinner and the fade.",
      bonus: { label: "No safety net, and every motion written only for no-preference", test: function (s) { return s.net === 0 && s.ticker === 1 && s.slides === 1 && s.tilt === 2 && s.scroll === 1 && (s.banner === 4 || s.banner === 1); } }
    }
  ];

  var BADGES = [
    { id: "A", name: "~", title: "Still waters", desc: "Stop the ticker for people who asked for less motion (level 1)." },
    { id: "AA", name: "AA", title: "Calm and conformant", desc: "Pass every level at AA." },
    { id: "AAA", name: "AAA", title: "Gold standard", desc: "Pass every level at AAA." },
    { id: "boss", name: "★", title: "Motion master", desc: "Beat the last level at AAA with the bonus star." }
  ];
  var POINTS = { AA: 100, AAA: 100, bonus: 50 };

  // ---------- progress ----------
  function loadProgress() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function saveProgress() {
    try { localStorage.setItem(KEY, JSON.stringify(progress)); }
    catch (e) { $("fq-storage").hidden = false; }
  }
  var progress = loadProgress();
  var current = 0, state = {}, simPref = "no-preference";

  function unlocked(i) { return i === 0 || (progress[LEVELS[i - 1].id] || {}).AA || (progress[LEVELS[i].id] || {}).AA; }
  function score() {
    if (typeof progress._score === "number") return progress._score;
    return LEVELS.reduce(function (t, l) { var p = progress[l.id] || {}; return t + (p.AA ? POINTS.AA : 0) + (p.AAA ? POINTS.AAA : 0) + (p.bonus ? POINTS.bonus : 0); }, 0);
  }
  function badgeEarned(id) {
    var all = function (k) { return LEVELS.every(function (l) { return (progress[l.id] || {})[k]; }); };
    if (id === "A") return !!(progress.ticker || {}).AA;
    if (id === "AA") return all("AA");
    if (id === "AAA") return all("AAA");
    if (id === "boss") return !!((progress.boss || {}).AAA && (progress.boss || {}).bonus);
    return false;
  }

  // ---------- building and measuring ----------
  function levelCss(L, s) {
    if (typeof s.custom === "string") return s.custom;
    return L.lines.map(function (line) { return line.options[s[line.id]][1]; }).join("\n");
  }

  function fake(css, pref, forTest) {
    var on = pref === "reduce";
    var out = css
      .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g, on ? "not all" : "all")
      .replace(/\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/g, on ? "all" : "not all")
      .replace(/\(\s*prefers-reduced-motion\s*\)/g, on ? "all" : "not all");
    return forTest ? out.replace(/:hover\b/g, ".hov") : out;
  }

  function srcdoc(L, css, pref, forTest) {
    return "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'>" +
      "<style>" + COMMON + fake((L.given || "") + "\n" + css, pref, forTest).replace(/<\/style/gi, "") + "</style></head><body>" + HTML + "</body></html>";
  }

  function load(frame, html) {
    return new Promise(function (resolve) {
      frame.onload = function () { resolve(frame.contentDocument); };
      frame.srcdoc = html;
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var MOVE = /^(transform|translate|scale|rotate|left|top|right|bottom|margin|inset)/;
  function fadeOnly(a) {
    try {
      var kf = a.effect.getKeyframes();
      return kf.every(function (k) { return Object.keys(k).every(function (p) { return /^(offset|easing|composite|computedOffset|opacity)$/.test(p); }); });
    } catch (e) { return false; }
  }
  function info(a) {
    var t = a.effect.getComputedTiming ? a.effect.getComputedTiming() : {};
    var el = a.effect.target;
    return {
      el: el, name: a.animationName || "", transition: a.transitionProperty || "",
      long: t.iterations === Infinity || t.activeDuration > 5000,
      duration: t.duration, fade: fadeOnly(a), essential: !!(el && el.closest && el.closest(".spinner")),
      paused: a.playState === "paused", running: a.playState === "running"
    };
  }

  function gentle(tr) {
    // Read where the hover transition is going, from its keyframes.
    try {
      var kf = tr.effect.getKeyframes(), to = kf[kf.length - 1].transform;
      if (!to || to === "none") return true;
      var m = new DOMMatrixReadOnly(to);
      var scale = Math.hypot(m.a, m.b), rot = Math.abs(Math.atan2(m.b, m.a));
      return Math.abs(scale - 1) < 0.02 && rot < 0.01 && Math.abs(m.e) <= 6 && Math.abs(m.f) <= 6;
    } catch (e) { return true; }
  }

  function measure(doc, pref) {
    var win = doc.defaultView, r = { pref: pref };
    var all = doc.getAnimations ? doc.getAnimations().map(info) : [];
    r.autos = all.filter(function (a) { return a.running && !a.transition; });
    r.smooth = win.getComputedStyle(doc.documentElement).scrollBehavior === "smooth";
    r.clipped = window.ftpCheck ? window.ftpCheck.clippedText(doc) : [];
    var pauseLabel = doc.querySelector(".pause");
    r.pauseVisible = !!pauseLabel && pauseLabel.getClientRects().length > 0 && win.getComputedStyle(pauseLabel).display !== "none";
    // "Hover" the first card.
    var card = doc.querySelector(".card");
    card.classList.add("hov");
    return wait(80).then(function () {
      var trs = card.getAnimations().filter(function (a) { return a.transitionProperty; });
      r.hoverAny = trs.length > 0;
      r.hoverMoves = trs.some(function (a) { return MOVE.test(a.transitionProperty); });
      r.hoverGentle = trs.filter(function (a) { return MOVE.test(a.transitionProperty); }).every(gentle);
      if (pref !== "no-preference") return r;
      // Press pause and see what keeps moving.
      var longs = r.autos.filter(function (a) { return a.long && !a.essential; });
      r.longs = longs;
      if (!longs.length || !r.pauseVisible) { r.pauseStops = !longs.length; return r; }
      doc.getElementById("pause").checked = true;
      return wait(60).then(function () {
        var still = doc.getAnimations().map(info).filter(function (a) { return a.running && !a.transition && a.long && !a.essential; });
        r.pauseStops = still.length === 0;
        r.afterPause = still;
        return r;
      });
    });
  }

  var testFrames = ["no-preference", "reduce"].map(function () {
    var f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    f.title = "Test page";
    f.setAttribute("sandbox", "allow-same-origin");
    f.style.cssText = "position:absolute;left:-10000px;top:0;border:0;width:" + VIEW_W + "px;height:500px";
    document.body.appendChild(f);
    return f;
  });

  var run = 0;
  function testAll(L, css) {
    var mine = ++run;
    return Promise.all(["no-preference", "reduce"].map(function (pref, i) {
      return load(testFrames[i], srcdoc(L, css, pref, true)).then(function (doc) { return wait(150).then(function () { return measure(doc, pref); }); });
    })).then(function (res) { return mine === run ? { no: res[0], re: res[1] } : null; });
  }

  // ---------- goals ----------
  function who(a) {
    var el = a.el, c = el && el.classList;
    if (!c) return "something";
    if (c.contains("ticker-track")) return "the ticker";
    if (c.contains("slide")) return "the slideshow";
    if (c.contains("slide-bg")) return "the slow zoom";
    if (c.contains("banner")) return "the banner";
    if (c.contains("spinner")) return "the spinner";
    if (c.contains("card")) return "a card";
    return el.tagName.toLowerCase();
  }
  function uniq(list) { return list.filter(function (x, i) { return list.indexOf(x) === i; }); }

  function goal(id, L, t) {
    var re = t.re, no = t.no;
    switch (id) {
      case "still": {
        var moving = re.autos.filter(function (a) { return !a.essential && !a.fade; });
        return { label: "Nothing moves on its own with reduced motion on", ok: !moving.length,
          note: moving.length ? "still moving: " + uniq(moving.map(who)).join(", ") : "" };
      }
      case "pause": {
        var longs = no.longs || [];
        if (!longs.length) return { label: "Anything that moves longer than 5 seconds can be paused (2.2.2)", ok: true, note: "nothing moves that long here" };
        if (!no.pauseVisible) return { label: "Anything that moves longer than 5 seconds can be paused (2.2.2)", ok: false, note: uniq(longs.map(who)).join(", ") + " keep moving and there is no pause control" };
        return { label: "Anything that moves longer than 5 seconds can be paused (2.2.2)", ok: no.pauseStops,
          note: no.pauseStops ? "" : "after pressing pause, still moving: " + uniq((no.afterPause || []).map(who)).join(", ") };
      }
      case "keep": {
        var missing = L.keep.filter(function (k) {
          if (k.hover) return !no.hoverAny;
          if (k.smooth) return !no.smooth;
          return !no.autos.some(function (a) { return a.name === k.anim && a.el.matches(k.sel); });
        });
        return { label: "Motion stays for people who haven’t asked for less (the designer insists)", ok: !missing.length,
          note: missing.length ? "gone for everyone: " + missing.map(function (k) { return k.name; }).join(", ") : "" };
      }
      case "spinner": {
        var spins = re.autos.some(function (a) { return a.essential; });
        return { label: "The loading spinner still shows something is happening, with reduced motion on", ok: spins,
          note: spins ? "" : "the spinner stands still, so it looks like nothing is loading" };
      }
      case "hover":
        return { label: "Nothing moves on hover with reduced motion on (2.3.3)", ok: !re.hoverMoves,
          note: re.hoverMoves ? "the card still moves when you hover it" : "" };
      case "smooth":
        return { label: "No smooth scrolling with reduced motion on", ok: !re.smooth, note: re.smooth ? "scroll-behavior is still smooth" : "" };
      case "clip":
        return { label: "Nothing is cut off when the page stands still", ok: !re.clipped.length,
          note: re.clipped.length ? "with reduced motion on, text is cut off in " + uniq(re.clipped.map(function (n) { return n.classList.contains("ticker") ? "the ticker" : n.tagName.toLowerCase(); })).join(", ") : "" };
      case "gentle":
        return { label: "Gentle hover motion even with motion allowed (no big scale or tilt)", ok: no.hoverGentle,
          note: no.hoverGentle ? "" : "the card scales and tilts on hover" };
      case "calm": {
        var sp = re.autos.filter(function (a) { return a.essential; })[0];
        var calm = !!sp && sp.duration >= 1500;
        return { label: "A calmer spinner with reduced motion on (at least 1.5 s per turn)", ok: calm,
          note: calm ? "" : sp ? "one turn takes " + Math.round(sp.duration) + " ms" : "the spinner doesn’t spin" };
      }
      case "fade": {
        var fades = re.autos.some(function (a) { return a.fade && a.el.classList.contains("banner"); });
        return { label: "The banner still appears gently (a fade) with reduced motion on", ok: fades,
          note: fades ? "" : "under reduce the banner just appears" };
      }
    }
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
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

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
        var r = el("input", { type: "radio", name: "mq-" + line.id, value: String(i) });
        r.checked = state[line.id] === i;
        r.addEventListener("change", function () {
          state[line.id] = i; delete state.custom;
          L.lines.forEach(function (l2) { if (!(state[l2.id] >= 0)) state[l2.id] = L.start[l2.id]; });
          $("fq-code-status").textContent = "";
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

  // ---------- the preview ----------
  var preview = $("mq-preview"), wrap = $("mq-frame-wrap");
  function renderPreview() {
    var L = LEVELS[current], css = levelCss(L, state);
    var fit = Math.min(window.fqPreviewMax || 1, wrap.clientWidth / VIEW_W);
    preview.style.width = VIEW_W + "px";
    preview.style.height = wrap.clientHeight / fit + "px";
    preview.style.transform = "scale(" + fit + ")";
    load(preview, srcdoc(L, css, simPref, false)).then(function (doc) {
      return wait(200).then(function () {
        var moving = doc.getAnimations().map(info).filter(function (a) { return a.running && !a.transition; });
        $("mq-moving").textContent = moving.length
          ? "Moving in the preview now: " + uniq(moving.map(who)).join(", ") + "."
          : "Nothing is moving in the preview now.";
      });
    });
  }
  document.querySelectorAll("[name=mq-pref]").forEach(function (r) {
    r.addEventListener("change", function () { simPref = document.querySelector("[name=mq-pref]:checked").value; renderPreview(); });
  });
  function setPref(p) {
    simPref = p;
    document.querySelectorAll("[name=mq-pref]").forEach(function (r) { r.checked = r.value === p; });
    renderPreview();
  }
  $("mq-replay").addEventListener("click", renderPreview);

  // ---------- evaluating ----------
  function evaluate() {
    var L = LEVELS[current], css = levelCss(L, state);
    if (document.activeElement !== $("fq-code")) $("fq-code").value = css;
    renderPreview();
    $("fq-status").textContent = "Testing…";
    testAll(L, css).then(function (t) {
      if (!t) return;
      var aaGoals = L.aa.map(function (id) { return Object.assign({ level: "AA" }, goal(id, L, t)); });
      var aaaGoals = L.aaa.map(function (id) { return Object.assign({ level: "AAA" }, goal(id, L, t)); });
      var aa = aaGoals.every(function (g) { return g.ok; });
      var aaa = aa && aaaGoals.every(function (g) { return g.ok; });
      var bonus = aa && L.bonus.test(state);

      // What moves in each setting, in plain words.
      var grid = $("mq-grid");
      grid.textContent = "";
      [["No preference", t.no], ["Reduced motion on", t.re]].forEach(function (row) {
        var tr = el("tr");
        tr.appendChild(el("th", { scope: "row" }, row[0]));
        var names = uniq(row[1].autos.map(function (a) { return who(a) + (a.fade ? " (fade)" : ""); }));
        tr.appendChild(el("td", null, names.length ? names.join(", ") : "nothing"));
        tr.appendChild(el("td", null, row[1].hoverMoves ? "moves" : row[1].hoverAny ? "changes colour" : "nothing"));
        tr.appendChild(el("td", null, row[1].smooth ? "smooth" : "instant"));
        var td = el("td");
        var show = el("button", { type: "button", class: "fq-small" }, "Show");
        show.setAttribute("aria-label", "Show “" + row[0] + "” in the preview");
        show.addEventListener("click", function () { setPref(row[1].pref); $("mq-preview-h").focus(); });
        td.appendChild(show);
        tr.appendChild(td);
        grid.appendChild(tr);
      });

      var list = $("fq-goals");
      list.textContent = "";
      aaGoals.concat(aaaGoals, [{ level: "★", label: "Bonus: " + L.bonus.label, ok: bonus }]).forEach(function (g) {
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
    $("fq-level-h").textContent = "Level " + (i + 1) + ": " + L.title;
    $("fq-story").textContent = L.story;
    $("fq-hint").textContent = L.hint;
    $("fq-hint-box").open = false;
    $("fq-toast").hidden = true;
    $("fq-code-status").textContent = "";
    buildControls(L);
    renderMap();
    simPref = "no-preference";
    document.querySelectorAll("[name=mq-pref]").forEach(function (r) { r.checked = r.value === simPref; });
    evaluate();
  }

  $("fq-next").addEventListener("click", function () { if (current < LEVELS.length - 1) { open(current + 1); $("fq-level-h").focus(); } });
  $("fq-restart").addEventListener("click", function () { open(current); });
  $("fq-reset").addEventListener("click", function () {
    if (!confirm("Forget all medals and badges and start again?")) return;
    progress = { _score: 0 }; saveProgress(); renderBadges(); open(0);
  });

  // ---------- typing CSS by hand ----------
  function norm(t) { return t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};:,()])\s*/g, "$1").replace(/;}/g, "}").trim(); }
  function readCss(text) {
    var L = LEVELS[current], n = norm(text), unmatched = [];
    state.custom = text;
    L.lines.forEach(function (line) {
      // Longest matching option first, so "for everyone + reduce" beats "for everyone".
      var order = line.options.map(function (o, i) { return i; }).sort(function (a, b) { return norm(line.options[b][1]).length - norm(line.options[a][1]).length; });
      var found = -1;
      order.forEach(function (i) { var c = norm(line.options[i][1]); if (found < 0 && c && n.indexOf(c) >= 0) found = i; });
      if (found < 0) line.options.forEach(function (o, i) { if (found < 0 && !norm(o[1]) && !mentions(n, line)) found = i; });
      document.querySelectorAll("[name=mq-" + line.id + "]").forEach(function (r) { r.checked = +r.value === found && found >= 0; });
      if (found >= 0) state[line.id] = found; else { state[line.id] = -1; unmatched.push(line.label.toLowerCase()); }
    });
    $("fq-code-status").textContent = "Testing your CSS as you typed it." +
      (unmatched.length ? " Your own version of: " + unmatched.join(", ") + " (no option selected)." : "");
    evaluate();
  }
  // Does the typed CSS have a rule for this line's element at all?
  function mentions(n, line) {
    var sels = { ticker: ".ticker-track", slides: ".slide", pause: ".pause", tilt: ".card", spin: ".spinner", scroll: "html", banner: ".banner", net: "*," };
    var s = sels[line.id];
    return s ? n.indexOf(s) >= 0 && /animation|transition|scroll-behavior|display|transform/.test(n) : false;
  }
  var typing;
  $("fq-code").addEventListener("input", function () {
    clearTimeout(typing);
    typing = setTimeout(function () { readCss($("fq-code").value); }, 500);
  });

  // Copy button for the CSS box.
  document.querySelectorAll("[data-copy-value]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText($(b.getAttribute("data-copy-value")).value).then(function () {
        b.textContent = "Copied";
        setTimeout(function () { b.textContent = "Copy"; }, 1500);
      }, function () {});
    });
  });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(renderPreview, 200); });

  renderBadges();
  var start = 0;
  while (start < LEVELS.length - 1 && (progress[LEVELS[start].id] || {}).AA) start++;
  open(start);
})();
