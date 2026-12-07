/*
 * Font size lab (font-size.html).
 *
 * Each preview is an iframe running one version of the same little page.
 *   - Browser default font size: simulated with html { font-size: Npx } placed
 *     BEFORE the page's own CSS, the same weak default a real browser gives.
 *     A page that sets html { font-size: 16px } overrides it, just like for real.
 *   - Zoom: the iframe is made 1/zoom as wide (so the page sees a narrower
 *     viewport in CSS px, like real zoom) and scaled up with a transform.
 */
(function () {
  "use strict";

  var HTML = '<header><a class="logo" href="#">Harbour Cinema</a><nav><a href="#">Films</a><a href="#">Events</a><a href="#">Visit us</a></nav><a class="btn" href="#">Sign in</a></header>' +
    '<main><h1>What’s on this week</h1><div class="cards">' +
    '<article class="card"><h2>The Lighthouse Keeper</h2><p>A keeper and his daughter on a remote island. Drama, 1 h 52 min.</p><a class="btn" href="#">Book tickets</a></article>' +
    '<article class="card"><h2>Paper Moons</h2><p>An animated journey across a city made of paper. For all ages.</p><a class="btn" href="#">Book tickets</a></article>' +
    '</div></main>';

  var COMMON = "body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#17131f;background:#fffdf8}" +
    "header{background:#1d1630;color:#fff;align-items:center}header a{color:#fff;text-decoration:none}" +
    ".logo{font-weight:800}nav{display:flex}main{padding:0 1em}h1{margin:.6em 0 .4em}" +
    ".card{background:#fff;border:1px solid #ddd6c8;border-radius:8px}.card h2{margin:0 0 .25em}.card p{margin:0 0 .6em}" +
    ".btn{background:#f2b632;color:#1d1630!important;border-radius:6px;font-weight:700;text-decoration:none}";

  var VERSIONS = [
    {
      id: "px", title: "px everywhere",
      text: "Looks fine at the standard size. Zoom works. The font size setting does nothing.",
      css: [
        "html { font-size: 16px; }",
        "body { font-size: 16px; line-height: 24px; }",
        "header { display: flex; gap: 16px; padding: 0 16px; height: 56px; }",
        "nav { gap: 14px; }",
        ".logo { font-size: 18px; }",
        "nav a { font-size: 15px; }",
        ".btn { display: inline-block; font-size: 14px; padding: 8px 14px; }",
        "h1 { font-size: 26px; line-height: 32px; }",
        ".cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }",
        "@media (max-width: 420px) { .cards { grid-template-columns: 1fr; } }",
        ".card { padding: 12px; }",
        ".card h2 { font-size: 18px; line-height: 24px; }",
        ".card p { font-size: 14px; line-height: 20px; }"
      ]
    },
    {
      id: "boxes", title: "rem text, px boxes",
      text: "The text follows the setting, but the boxes don’t. Bigger text gets cut off.",
      css: [
        "body { font-size: 1rem; line-height: 1.5; }",
        "header { display: flex; gap: 16px; padding: 0 16px; height: 56px; overflow: hidden; white-space: nowrap; }",
        "nav { gap: 14px; }",
        ".logo { font-size: 1.125rem; }",
        "nav a { font-size: 0.9375rem; }",
        ".btn { display: inline-block; font-size: 0.875rem; height: 32px; line-height: 32px; padding: 0 14px; overflow: hidden; white-space: nowrap; }",
        "h1 { font-size: 1.625rem; line-height: 32px; }",
        ".cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }",
        "@media (max-width: 420px) { .cards { grid-template-columns: 1fr; } }",
        ".card { padding: 12px; height: 150px; overflow: hidden; }",
        ".card h2 { font-size: 1.125rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
        ".card p { font-size: 0.875rem; }"
      ]
    },
    {
      id: "vw", title: "vw text",
      text: "Text sized by the window width. Ignores the setting, and doesn’t grow with zoom either.",
      css: [
        "body { font-size: 2.5vw; line-height: 1.5; }",
        "header { display: flex; gap: 2vw; padding: 1.3vw 2.6vw; }",
        "nav { gap: 2vw; }",
        ".logo { font-size: 2.9vw; }",
        "nav a { font-size: 2.3vw; }",
        ".btn { display: inline-block; font-size: 2.2vw; padding: 1.3vw 2vw; }",
        "h1 { font-size: 4.2vw; }",
        ".cards { display: grid; grid-template-columns: 1fr 1fr; gap: 2vw; }",
        ".card { padding: 2vw; }",
        ".card h2 { font-size: 2.9vw; }",
        ".card p { font-size: 2.2vw; }"
      ]
    },
    {
      id: "robust", title: "rem and flexible boxes",
      text: "Text in rem, boxes that grow with it, and a layout that wraps when it runs out of room.",
      css: [
        "body { font-size: 1rem; line-height: 1.5; }",
        "header { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; padding: 0.5rem 1rem; min-height: 3.5rem; }",
        "nav { flex-wrap: wrap; gap: 0.25rem 0.9rem; }",
        ".logo { font-size: 1.125rem; }",
        "nav a { font-size: 0.9375rem; }",
        ".btn { display: inline-block; font-size: 0.875rem; padding: 0.5rem 0.875rem; }",
        "h1 { font-size: 1.625rem; line-height: 1.2; }",
        ".cards { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fill, minmax(min(11rem, 100%), 1fr)); }",
        ".card { padding: 0.75rem; }",
        ".card h2 { font-size: 1.125rem; line-height: 1.3; }",
        ".card p { font-size: 0.875rem; }"
      ]
    }
  ];

  var previews = document.getElementById("fz-previews");
  var form = document.getElementById("fz-form");
  var baseline = {};
  var cards = {};

  function setting() {
    return {
      def: +form.querySelector("[name=fz-def]:checked").value,
      zoom: +form.querySelector("[name=fz-zoom]:checked").value
    };
  }

  function srcdoc(v, def) {
    return "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'>" +
      // The simulated browser default: weaker than anything the page sets.
      "<style>html{font-size:" + def + "px}</style>" +
      "<style>" + COMMON + v.css.join("\n") + "</style></head><body>" + HTML + "</body></html>";
  }

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  VERSIONS.forEach(function (v) {
    var card = el("section", { class: "fz-card", "aria-labelledby": "fz-" + v.id + "-h" });
    card.appendChild(el("h3", { id: "fz-" + v.id + "-h" }, v.title));
    card.appendChild(el("p", null, v.text));
    var wrap = el("div", { class: "fz-frame-wrap" });
    var frame = el("iframe", { title: "Preview: " + v.title, sandbox: "allow-same-origin", tabindex: "-1" });
    wrap.appendChild(frame);
    card.appendChild(wrap);
    var results = el("ul", { class: "verdicts", "aria-live": "polite" });
    card.appendChild(results);
    var details = el("details");
    details.appendChild(el("summary", null, "Show the CSS"));
    var pre = el("pre");
    pre.appendChild(el("code", null, v.css.join("\n")));
    details.appendChild(pre);
    card.appendChild(details);
    previews.appendChild(card);
    cards[v.id] = { v: v, wrap: wrap, frame: frame, results: results };
    frame.addEventListener("load", function () { measure(v.id); });
  });

  function render() {
    var s = setting();
    var browser = { 12: "Small", 16: "Medium", 20: "Large", 24: "Very large", 32: "custom 32px" }[s.def];
    document.getElementById("fz-summary").textContent =
      "Simulating: browser font size " + s.def + "px (" + browser + ") and zoom " + Math.round(s.zoom * 100) + "%. " +
      "You asked for text " + (s.def / 16 * s.zoom).toFixed(2).replace(/\.?0+$/, "") + "× the standard size.";
    Object.keys(cards).forEach(function (id) {
      var c = cards[id];
      var w = c.wrap.clientWidth, h = c.wrap.clientHeight;
      c.frame.style.width = w / s.zoom + "px";
      c.frame.style.height = h / s.zoom + "px";
      c.frame.style.transform = "scale(" + s.zoom + ")";
      c.pending = s;
      c.frame.srcdoc = srcdoc(c.v, s.def);
    });
  }

  function li(cls, html) { var e = document.createElement("li"); e.className = cls; e.innerHTML = html; return e; }

  function measure(id) {
    var c = cards[id], s = c.pending, doc = c.frame.contentDocument;
    if (!doc || !doc.body || !s) return;
    var p = doc.querySelector(".card p");
    var css = parseFloat(doc.defaultView.getComputedStyle(p).fontSize);
    var onScreen = css * s.zoom;
    if (s.def === 16 && s.zoom === 1) baseline[id] = onScreen;
    var base = baseline[id] || onScreen;
    var wanted = base * s.def / 16 * s.zoom;
    var clipped = window.ftpCheck ? window.ftpCheck.clippedText(doc) : [];
    var sideways = doc.documentElement.scrollWidth > doc.documentElement.clientWidth + 1;

    c.results.textContent = "";
    var changed = !(s.def === 16 && s.zoom === 1);
    var grows = onScreen >= wanted * 0.95;
    c.results.appendChild(li(!changed ? "info" : grows ? "pass" : "fail",
      "<strong>Card text on screen:</strong> " + base.toFixed(1).replace(".0", "") + "px → " + onScreen.toFixed(1).replace(".0", "") + "px" +
      (changed ? (grows ? " ✓ grows as asked" : " ✗ wanted about " + Math.round(wanted) + "px") : " (standard size)")));
    if (changed && !grows && s.def !== 16 && s.zoom === 1) c.results.appendChild(li("fail", "Ignores the font size setting."));
    if (changed && !grows && s.zoom > 1 && s.def === 16) c.results.appendChild(li("fail", "Doesn’t grow with zoom: fails 1.4.4 Resize Text."));
    c.results.appendChild(li(clipped.length ? "fail" : "pass", clipped.length
      ? "<strong>Cut off:</strong> " + clipped.length + (clipped.length === 1 ? " piece of text doesn’t" : " pieces of text don’t") + " fit the box (outlined in red)."
      : "<strong>Nothing cut off.</strong>"));
    if (sideways) c.results.appendChild(li("fail", "<strong>Scrolls sideways:</strong> something is wider than the screen."));
    clipped.forEach(function (n) { n.style.outline = "3px solid #d93025"; n.style.outlineOffset = "-3px"; });
  }

  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(render, 200); });
  render();
})();
