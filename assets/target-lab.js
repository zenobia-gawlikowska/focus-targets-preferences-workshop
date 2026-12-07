/*
 * Target size lab (target-size.html).
 * Draws a row of targets and checks them against 2.5.8: at least 24×24,
 * or a 24px circle centred on each small target touches no other target
 * and no other small target's circle.
 */
(function () {
  "use strict";

  var MIN = 24;
  var M = 3; // drawn 3× bigger so the whole room can see it; all maths in real CSS px
  var $ = function (id) { return document.getElementById(id); };
  var inputs = { w: $("ts-w"), h: $("ts-h"), gap: $("ts-gap"), n: $("ts-n"), big: $("ts-big"), expand: $("ts-expand"), grow: $("ts-grow") };
  var COLOURS = { pass: "#2e7d32", spacing: "#c98a00", fail: "#b3261e" };
  var ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s-5.5-3.4-6.6-6.6C.6 5 2.2 2.5 4.7 2.5c1.4 0 2.4.8 3.3 2 .9-1.2 1.9-2 3.3-2 2.5 0 4.1 2.5 3.3 4.9C13.5 10.6 8 14 8 14z"/></svg>';

  var PRESETS = [
    { name: "Pagination", s: { w: 14, h: 18, gap: 4, n: 5, big: false, expand: false } },
    { name: "Icon toolbar", s: { w: 20, h: 20, gap: 2, n: 4, big: false, expand: false } },
    { name: "Small but spaced", s: { w: 16, h: 16, gap: 12, n: 4, big: false, expand: false } },
    { name: "Wide pills", s: { w: 56, h: 20, gap: 2, n: 3, big: false, expand: false } },
    { name: "Close × next to a button", s: { w: 16, h: 16, gap: 2, n: 1, big: true, expand: false } },
    { name: "Grown hit area", s: { w: 16, h: 16, gap: 8, n: 4, big: false, expand: true, grow: 4 } },
    { name: "Comfortable (44px)", s: { w: 44, h: 44, gap: 8, n: 4, big: false, expand: false } }
  ];

  function read() {
    return { w: +inputs.w.value, h: +inputs.h.value, gap: +inputs.gap.value, n: +inputs.n.value,
      big: inputs.big.checked, expand: inputs.expand.checked, grow: +inputs.grow.value };
  }

  function apply(s) {
    Object.keys(s).forEach(function (k) {
      var i = inputs[k];
      if (i.type === "checkbox") i.checked = s[k]; else i.value = s[k];
    });
  }

  function distToRect(x, y, r) {
    var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  }

  function build(s) {
    var row = $("ts-row");
    row.textContent = "";
    row.style.gap = s.gap * M + "px";
    for (var i = 0; i < s.n; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ts-target" + (s.expand ? " expanded" : "");
      b.style.width = s.w * M + "px";
      b.style.height = s.h * M + "px";
      b.style.setProperty("--grow", s.grow * M + "px");
      b.setAttribute("aria-label", "Small target " + (i + 1));
      b.innerHTML = s.w >= 12 && s.h >= 12 ? ICON : "";
      row.appendChild(b);
    }
    if (s.big) {
      var big = document.createElement("button");
      big.type = "button";
      big.className = "ts-target big";
      big.style.height = 40 * M + "px";
      big.style.fontSize = 0.8 * M + "rem";
      big.style.padding = "0 " + 14 * M + "px";
      big.textContent = "Accept all";
      row.appendChild(big);
    }
  }

  function measure(s) {
    var stage = $("ts-stage").getBoundingClientRect();
    var grow = s.expand ? s.grow : 0;
    return Array.prototype.map.call($("ts-row").children, function (el) {
      var r = el.getBoundingClientRect();
      var isBig = el.classList.contains("big");
      var g = isBig ? 0 : grow * M;
      // The hit area is the box plus whatever ::after adds around it.
      var hit = { left: r.left - g - stage.left, top: r.top - g - stage.top, right: r.right + g - stage.left, bottom: r.bottom + g - stage.top };
      // px: on screen (for drawing). The rest: real CSS px (for judging).
      var px = { hit: hit, cx: (hit.left + hit.right) / 2, cy: (hit.top + hit.bottom) / 2 };
      var u = { left: hit.left / M, top: hit.top / M, right: hit.right / M, bottom: hit.bottom / M };
      return { el: el, big: isBig, px: px, hit: u, w: (u.right - u.left), h: (u.bottom - u.top),
        cx: (u.left + u.right) / 2, cy: (u.top + u.bottom) / 2 };
    });
  }

  function judge(list) {
    list.forEach(function (t) { t.under = t.w < MIN - 0.05 || t.h < MIN - 0.05; });
    list.forEach(function (t) {
      if (!t.under) { t.status = "pass"; return; }
      t.clash = null;
      list.some(function (o) {
        if (o === t) return false;
        var d = o.under ? Math.hypot(t.cx - o.cx, t.cy - o.cy) - MIN / 2 : distToRect(t.cx, t.cy, o.hit);
        if (d < MIN / 2 - 0.05) { t.clash = o; return true; }
        return false;
      });
      t.status = t.clash ? "fail" : "spacing";
    });
    var overlap = list.some(function (a, i) {
      return list.some(function (b, j) {
        return j > i && a.hit.left < b.hit.right && b.hit.left < a.hit.right && a.hit.top < b.hit.bottom && b.hit.top < a.hit.bottom;
      });
    });
    return { list: list, overlap: overlap };
  }

  function draw(res, s) {
    var ov = $("ts-overlay");
    ov.textContent = "";
    res.list.forEach(function (t, i) {
      var c = COLOURS[t.status];
      if (s.expand && !t.big) {
        var hit = document.createElement("div");
        hit.className = "hit";
        hit.style.cssText = "left:" + t.px.hit.left + "px;top:" + t.px.hit.top + "px;width:" + t.w * M + "px;height:" + t.h * M + "px";
        ov.appendChild(hit);
      }
      if (t.under) {
        var circle = document.createElement("div");
        circle.className = "circle";
        circle.style.cssText = "left:" + (t.px.cx - 12 * M) + "px;top:" + (t.px.cy - 12 * M) + "px;width:" + 24 * M + "px;height:" + 24 * M + "px;border-color:" + c;
        ov.appendChild(circle);
      }
      var tag = document.createElement("div");
      tag.className = "tag";
      var below = i % 2 && !t.big;
      tag.style.cssText = "left:" + t.px.cx + "px;top:" + (below ? t.px.hit.bottom + 12 * M + 6 : t.px.hit.top - 12 * M - 22) + "px;background:" + c;
      tag.textContent = Math.round(t.w) + "×" + Math.round(t.h);
      ov.appendChild(tag);
    });
  }

  function li(cls, html) { var e = document.createElement("li"); e.className = cls; e.innerHTML = html; return e; }

  function report(res, s) {
    var out = $("ts-results");
    out.textContent = "";
    var small = res.list.filter(function (t) { return !t.big; });
    var t = small[0];
    if (!t) return;
    var fails = small.filter(function (x) { return x.status === "fail"; }).length;
    var spaced = small.filter(function (x) { return x.status === "spacing"; }).length;
    if (t.status === "pass" && !fails) {
      out.appendChild(li("pass", "<strong>Passes:</strong> " + Math.round(t.w) + " × " + Math.round(t.h) + " px is at least 24 × 24" + (s.expand ? " (counting the grown hit area)" : "") + "."));
    } else if (!fails) {
      out.appendChild(li("pass", "<strong>Passes by spacing:</strong> " + Math.round(t.w) + " × " + Math.round(t.h) + " px is smaller than 24 × 24, but no 24px circle touches a neighbour."));
      out.appendChild(li("info", "Still small. People with tremors will miss it more often than a 44px target."));
    } else {
      var clash = small.filter(function (x) { return x.clash; })[0];
      out.appendChild(li("fail", "<strong>Fails:</strong> " + fails + " of " + small.length + " targets are smaller than 24 × 24 and their circles touch " +
        (clash && clash.clash.big ? "the big button" : "each other") + "."));
      var centre = s.w + s.gap;
      if (s.n > 1 && !s.big) out.appendChild(li("info", "Centres are " + centre + "px apart; small targets need at least 24px between centres. Add " + Math.max(0, 24 - centre) + "px of gap, or make them 24px."));
    }
    if (spaced && fails) out.appendChild(li("warn", spaced + " target(s) at the ends pass by spacing: they have room on one side."));
    if (res.overlap) out.appendChild(li("fail", "<strong>Hit areas overlap:</strong> people can’t tell which one they’ll get. Grow less, or add gap."));

    var css = s.expand
      ? ".icon-button { position: relative; width: " + s.w + "px; height: " + s.h + "px; }\n.icon-button::after {\n  content: \"\";\n  position: absolute;\n  inset: -" + s.grow + "px; /* clickable area " + (s.w + 2 * s.grow) + " × " + (s.h + 2 * s.grow) + " */\n}\n.toolbar { display: flex; gap: " + s.gap + "px; }"
      : ".icon-button {\n  min-width: " + (s.w / 16) + "rem;  /* " + s.w + "px */\n  min-height: " + (s.h / 16) + "rem; /* " + s.h + "px */\n}\n.toolbar { display: flex; gap: " + (s.gap / 16) + "rem; }";
    $("ts-code").textContent = css;
  }

  function render() {
    var s = read();
    ["w", "h", "gap", "grow"].forEach(function (k) { $("ts-" + k + "-out").textContent = s[k] + "px"; });
    $("ts-n-out").textContent = s.n;
    inputs.grow.disabled = !s.expand;
    build(s);
    var res = judge(measure(s));
    draw(res, s);
    report(res, s);
  }

  PRESETS.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = p.name;
    b.addEventListener("click", function () { apply(p.s); render(); });
    $("ts-presets").appendChild(b);
  });

  $("ts-form").addEventListener("input", render);
  $("ts-form").addEventListener("change", render);
  $("ts-form").addEventListener("submit", function (e) { e.preventDefault(); });
  window.addEventListener("resize", render);

  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = document.getElementById(b.getAttribute("data-copy")).textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () {
        b.textContent = "Copied";
        setTimeout(function () { b.textContent = "Copy"; }, 1500);
      }, function () {});
    });
  });

  apply(PRESETS[0].s);
  render();
})();
