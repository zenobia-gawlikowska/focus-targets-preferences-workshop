/*
 * Focus outline lab (focus.html).
 * Draws an outline with the chosen settings and measures it:
 *   - 2.4.7: is there anything at all?
 *   - 1.4.11: contrast of the outline with the colours next to it
 *   - 2.4.13 (AAA): area of the indicator whose pixels change by 3:1 or more
 * Geometry ignores rounded corners and dashes; it's a teaching model.
 */
(function () {
  "use strict";

  var BGS = [
    { id: "light", name: "Light page", colours: ["#fbfaf7"] },
    { id: "white", name: "White", colours: ["#ffffff"] },
    { id: "grey", name: "Mid grey", colours: ["#767676"] },
    { id: "blue", name: "Blue", colours: ["#1f5fa8"] },
    { id: "dark", name: "Dark header", colours: ["#1d1630"] },
    { id: "photo", name: "Photo", colours: ["#f6d365", "#fda085", "#2b5876", "#4e4376"] }
  ];

  var PRESETS = [
    { name: "Removed", s: { ow: 0, halo: false } },
    { name: "Thin and grey", s: { oc: "#aaaaaa", ow: 1, oo: 0, os: "dotted", halo: false } },
    { name: "Your brand colour", s: { oc: "#1f5fa8", ow: 2, oo: 0, os: "solid", halo: false } },
    { name: "Brand colour, with a gap", s: { oc: "#1f5fa8", ow: 3, oo: 3, os: "solid", halo: false } },
    { name: "Dark, with a gap", s: { oc: "#1d1630", ow: 3, oo: 2, os: "solid", halo: false } },
    { name: "Inset 2px", s: { oc: "#ffffff", ow: 2, oo: -4, os: "solid", halo: false } },
    { name: "Inset 3px", s: { oc: "#ffffff", ow: 3, oo: -5, os: "solid", halo: false } },
    { name: "Two-tone", s: { oc: "#ffffff", ow: 3, oo: 0, os: "solid", halo: true, hc: "#1d1630", hw: 3 } },
    { name: "Shadow only", s: { ow: 0, halo: true, hc: "#1d1630", hw: 4 } }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var form = $("fl-form"), stage = $("fl-stage");
  var inputs = { btn: $("fl-btn"), round: $("fl-round"), oc: $("fl-oc"), ow: $("fl-ow"), oo: $("fl-oo"), os: $("fl-os"),
    halo: $("fl-halo"), hc: $("fl-hc"), hw: $("fl-hw"), clip: $("fl-clip") };
  var bg = "light";

  // ---------- colour maths ----------

  function rgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
  }
  function lum(hex) {
    var v = rgb(hex).map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function ratio(a, b) {
    var la = lum(a), lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  // Worst case against a list of colours (a photo has many).
  function worst(c, list) { return Math.min.apply(null, list.map(function (x) { return ratio(c, x); })); }
  function fmt(r) { return (Math.floor(r * 10) / 10).toFixed(1) + ":1"; }
  function textOn(hex) { return ratio(hex, "#ffffff") >= ratio(hex, "#000000") ? "#ffffff" : "#000000"; }

  // ---------- state ----------

  function read() {
    return {
      bg: bg, btn: inputs.btn.value, round: inputs.round.checked,
      oc: inputs.oc.value, ow: +inputs.ow.value, oo: +inputs.oo.value, os: inputs.os.value,
      halo: inputs.halo.checked, hc: inputs.hc.value, hw: +inputs.hw.value, clip: inputs.clip.checked
    };
  }

  function apply(s) {
    Object.keys(s).forEach(function (k) {
      if (k === "bg") { bg = s.bg; return; }
      var i = inputs[k];
      if (!i) return;
      if (i.type === "checkbox") i.checked = s[k]; else i.value = s[k];
    });
  }

  function haloCss(s) {
    return s.halo ? "0 0 0 " + (Math.max(0, s.oo) + s.ow + s.hw) + "px " + s.hc : "none";
  }

  function paint(el, s, bgDef) {
    el.style.setProperty("--bg", bgDef.colours[0]);
    el.style.setProperty("--btn", s.btn);
    el.style.setProperty("--btn-text", textOn(s.btn));
    el.style.setProperty("--oc", s.oc);
    el.style.setProperty("--ow", s.ow + "px");
    el.style.setProperty("--oo", s.oo + "px");
    el.style.setProperty("--os", s.os);
    el.style.setProperty("--halo", haloCss(s));
    el.classList.toggle("photo", bgDef.id === "photo");
    el.querySelectorAll(".fl-btn").forEach(function (b) { b.classList.toggle("rounded", s.round); });
  }

  // ---------- measuring ----------

  // Area of the rectangle grown (d > 0) or shrunk (d < 0) by d on every side.
  function rect(w, h, d) { return Math.max(0, w + 2 * d) * Math.max(0, h + 2 * d); }
  function band(w, h, a, b) { return b > a ? rect(w, h, b) - rect(w, h, a) : 0; }

  function evaluate(s, bgDef, w, h) {
    var page = bgDef.colours, out = {};
    var has = s.ow > 0, inner = s.oo, outer = s.oo + s.ow;

    // What colour is next to the outline on each side?
    if (has) {
      out.outsideAgainst = s.halo ? [s.hc] : page;
      out.outsideName = s.halo ? "your ring" : "the background";
      if (inner > 0) { out.insideAgainst = s.halo ? [s.hc] : page; out.insideName = s.halo ? "your ring (in the gap)" : "the gap (background)"; }
      else if (outer <= 0) { out.insideAgainst = [s.btn]; out.insideName = "the button"; out.outsideAgainst = [s.btn]; out.outsideName = "the button"; }
      else { out.insideAgainst = [s.btn]; out.insideName = "the button"; }
      out.outsideRatio = worst(s.oc, out.outsideAgainst);
      out.insideRatio = worst(s.oc, out.insideAgainst);
    }

    // 2.4.13: pixels that change by at least 3:1, compared with 4w + 4h.
    var pieces = [];
    function add(a, b, colour) {
      if (b <= a) return;
      // inside the button the old pixels were the button fill, outside the background
      if (a < 0 && b > 0) { add(a, 0, colour); add(0, b, colour); return; }
      var before = b <= 0 ? [s.btn] : page;
      var r = worst(colour, before);
      pieces.push({ area: band(w, h, a, b), ok: r >= 3, seen: r >= 1.3 });
    }
    if (has) add(inner, outer, s.oc);
    if (s.halo) {
      var spread = Math.max(0, s.oo) + s.ow + s.hw;
      if (has) { add(0, Math.max(0, inner), s.hc); add(Math.max(0, outer), spread, s.hc); }
      else add(0, spread, s.hc);
    }
    // Visible at all: some part of it differs from what was there before.
    out.visible = pieces.some(function (p) { return p.seen && p.area > 0; });
    out.area = pieces.reduce(function (t, p) { return t + (p.ok ? p.area : 0); }, 0);
    out.needed = 4 * w + 4 * h;

    // Inset outlines that reach into the label.
    out.overlapsLabel = has && inner < 0 && -inner > 9;
    out.clipped = s.clip && outer > 0 && has;
    out.forcedColoursGone = !has && s.halo;
    return out;
  }

  // ---------- rendering ----------

  function li(cls, html) { var e = document.createElement("li"); e.className = cls; e.innerHTML = html; return e; }

  function render() {
    var s = read(), bgDef = BGS.filter(function (b) { return b.id === s.bg; })[0];
    paint(stage, s, bgDef);
    stage.classList.toggle("clip", s.clip);
    $("fl-btn-out").textContent = s.btn;
    $("fl-oc-out").textContent = s.oc;
    $("fl-ow-out").textContent = s.ow + "px";
    $("fl-oo-out").textContent = s.oo + "px";
    $("fl-hc-out").textContent = s.hc;
    $("fl-hw-out").textContent = s.hw + "px";
    inputs.hc.disabled = inputs.hw.disabled = !s.halo;

    var m = $("fl-measure").getBoundingClientRect();
    var r = evaluate(s, bgDef, m.width, m.height);
    var list = $("fl-results");
    list.textContent = "";

    if (!r.visible) {
      list.appendChild(li("fail", s.ow > 0 || s.halo
        ? "<strong>2.4.7 fails in practice:</strong> the indicator is the same colour as what’s around it, so nothing visible changes."
        : "<strong>2.4.7 fails:</strong> nothing changes when the button gets focus."));
    } else {
      list.appendChild(li("pass", "<strong>2.4.7:</strong> something visible changes on focus."));
    }

    if (s.ow > 0) {
      var best = Math.max(r.outsideRatio, r.insideRatio);
      list.appendChild(li(best >= 3 ? "pass" : "fail",
        "<strong>1.4.11 contrast with what’s next to it:</strong> " +
        fmt(r.outsideRatio) + " against " + r.outsideName + (r.outsideName !== r.insideName ? ", " + fmt(r.insideRatio) + " against " + r.insideName : "") +
        (bgDef.colours.length > 1 ? " (worst part of the photo)" : "") +
        ". " + (best >= 3 ? "At least one side reaches 3:1." : "Needs 3:1.")));
      if (r.outsideRatio < 3 && r.insideRatio >= 3 && r.outsideName === "the background") {
        list.appendChild(li("warn", "The outline only stands out against the button. Against the page it blends in, so the button looks slightly bigger rather than focused."));
      }
    }

    list.appendChild(li(r.area >= r.needed ? "pass" : "fail",
      "<strong>2.4.13 (AAA) size and change:</strong> " + Math.round(r.area) + " px² of the indicator changes by 3:1 or more; " +
      Math.round(r.needed) + " px² needed (4 × " + Math.round(m.width) + " + 4 × " + Math.round(m.height) + ")." +
      (s.oo < 0 && s.ow > 0 && r.area < r.needed && r.area > 0 ? " Inset outlines run along a smaller rectangle: try 1px wider." : "")));

    if (r.overlapsLabel) list.appendChild(li("warn", "<strong>Overlaps the label:</strong> the inset outline reaches further in than the button’s padding. Make the offset smaller."));
    if (r.clipped) list.appendChild(li("fail", "<strong>Clipped:</strong> the outline sits outside the button, and the container’s <code>overflow: hidden</code> cuts it off. Use a negative offset (inset)."));
    if (r.forcedColoursGone) list.appendChild(li("warn", "<strong>Forced colours:</strong> Windows contrast themes remove <code>box-shadow</code>, so this indicator disappears. Add <code>outline: 2px solid transparent</code>."));
    if (s.halo && s.oo > 0 && s.ow > 0) list.appendChild(li("info", "The ring fills the gap too: box-shadow spreads from the button’s edge, under the outline."));

    var css = ".button:focus-visible {\n" +
      "  outline: " + (s.ow > 0 ? s.ow + "px " + s.os + " " + s.oc : (s.halo ? "2px solid transparent" : "none")) + ";\n" +
      (s.ow > 0 ? "  outline-offset: " + s.oo + "px;\n" : "") +
      (s.halo ? "  box-shadow: " + haloCss(s) + ";\n" : "") + "}";
    $("fl-code").textContent = css;

    renderGrid(s);
  }

  function renderGrid(s) {
    var grid = $("fl-grid");
    var m = $("fl-measure").getBoundingClientRect();
    grid.textContent = "";
    BGS.forEach(function (b) {
      var st = document.createElement("div");
      st.className = "fl-stage";
      st.setAttribute("role", "group");
      st.setAttribute("aria-label", b.name);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fl-btn is-focused";
      btn.tabIndex = -1;
      btn.setAttribute("aria-hidden", "true");
      btn.textContent = "Book tickets";
      st.appendChild(btn);
      paint(st, s, b);
      var r = evaluate(s, b, m.width, m.height);
      var ok = r.visible && (s.ow === 0 || Math.max(r.outsideRatio, r.insideRatio) >= 3);
      var note = document.createElement("p");
      note.className = "fl-mini " + (ok ? "pass" : "fail");
      note.textContent = b.name + ": " + (s.ow > 0 ? fmt(Math.max(r.outsideRatio, r.insideRatio)) + (ok ? " ✓" : " ✗") : (s.halo ? "ring only" : "nothing")) +
        (r.area >= r.needed ? " · AAA size ✓" : "");
      st.appendChild(note);
      grid.appendChild(st);
    });
  }

  // ---------- controls ----------

  BGS.forEach(function (b, i) {
    var l = document.createElement("label");
    var r = document.createElement("input");
    r.type = "radio"; r.name = "fl-bg"; r.value = b.id; r.checked = i === 0;
    r.addEventListener("change", function () { bg = b.id; render(); });
    var sw = document.createElement("span");
    sw.className = "swatch";
    sw.style.background = b.colours.length > 1 ? "linear-gradient(115deg," + b.colours.join(",") + ")" : b.colours[0];
    l.appendChild(r); l.appendChild(sw); l.appendChild(document.createTextNode(b.name));
    $("fl-bgs").appendChild(l);
  });

  PRESETS.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = p.name;
    b.addEventListener("click", function () { apply(p.s); render(); });
    $("fl-presets").appendChild(b);
  });

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = document.getElementById(b.getAttribute("data-copy")).textContent;
      var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });

  window.addEventListener("resize", render);
  render();
})();
