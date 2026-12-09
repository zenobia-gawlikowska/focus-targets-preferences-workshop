/*
 * Shared layout for the four Quest pages (focus, font size, motion, target size).
 * Loaded after each game's own script. It only moves and wraps the game's
 * existing elements, so the games keep working exactly as before:
 *
 *   - The level panel gets three clear parts: Problem, Your task (the goals and
 *     the Next button), and Tools.
 *   - Tools: either the options or the CSS editor, never both on screen.
 *   - Badges shrink to one row, with the details behind "How to earn badges".
 *   - Next level (and picking a level) scrolls to the start of the task.
 *   - Links inside the preview don't navigate.
 *   - The preview panel can go full screen.
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, v) { try { localStorage.setItem(key, v); } catch (e) {} }

  var levelH = $("fq-level-h"), story = $("fq-story"), controls = $("fq-controls");
  var cssbox = document.querySelector(".fq-cssbox");
  if (!levelH || !story || !controls) return;
  var panel = levelH.closest(".lab-panel");
  var lab = levelH.closest(".lab");
  lab.classList.add("fq-lab");

  // ---------- Problem / Your task / Tools ----------
  var problemH = el("h4", { class: "fq-part" }, "Problem");
  panel.insertBefore(problemH, story);

  var task = el("div", { class: "fq-task" });
  task.appendChild(el("h4", { class: "fq-part", id: "fq-task-h" }, "Your task"));
  task.appendChild(el("p", { class: "fq-note" }, "Make the AA goals true to pass the level and unlock the next one. AAA and ★ are extra."));
  ["fq-goals", "fq-status", "fq-toast", "fq-next", "fq-end"].forEach(function (id) {
    var n = $(id);
    if (!n) return;
    // Move the button's paragraph, not just the button.
    task.appendChild(id === "fq-next" ? n.parentElement : n);
  });
  var oldGoalsH = $("fq-goals-h");
  if (oldGoalsH) oldGoalsH.remove();
  var goals = $("fq-goals");
  if (goals) goals.setAttribute("aria-labelledby", "fq-task-h");
  story.insertAdjacentElement("afterend", task);

  var toolsH = el("h4", { class: "fq-part", id: "fq-tools-h" }, "Tools");
  task.insertAdjacentElement("afterend", toolsH);

  // The brief (level title, Problem, Your task) goes above both columns, so
  // Tools and Preview sit side by side and you see the effect of each change.
  var brief = el("section", { class: "lab-panel fq-brief", "aria-labelledby": "fq-level-h" });
  var briefGrid = el("div", { class: "fq-brief-grid" });
  var problem = el("div", { class: "fq-problem" });
  brief.appendChild(levelH);
  problem.appendChild(problemH);
  problem.appendChild(story);
  briefGrid.appendChild(problem);
  briefGrid.appendChild(task);
  brief.appendChild(briefGrid);
  lab.parentNode.insertBefore(brief, lab);

  // ---------- Options or CSS: one at a time ----------
  var KEY = "fq-tool-mode";
  var mode = load(KEY) === "css" ? "css" : "options";
  var switcher = el("div", { class: "lab-choices fq-mode", role: "radiogroup", "aria-labelledby": "fq-tools-h" });
  [["options", "Use the options"], ["css", "Write the CSS"]].forEach(function (m) {
    var l = el("label");
    var r = el("input", { type: "radio", name: "fq-mode", value: m[0] });
    r.checked = m[0] === mode;
    r.addEventListener("change", function () { setMode(m[0], true); });
    l.appendChild(r);
    l.appendChild(document.createTextNode(" " + m[1]));
    switcher.appendChild(l);
  });
  toolsH.insertAdjacentElement("afterend", switcher);
  if (cssbox) {
    controls.insertAdjacentElement("afterend", cssbox);
    var cssH = $("fq-css-h");
    if (cssH) cssH.textContent = "Your CSS";
  }
  function setMode(m, user) {
    mode = m;
    panel.classList.toggle("fq-mode-css", m === "css");
    panel.classList.toggle("fq-mode-options", m !== "css");
    // Focus stays on the switch: moving it on change would surprise keyboard users (3.2.2).
    if (user) save(KEY, m);
  }
  setMode(mode, false);
  // The editor is its own mode now, so "Prefer typing?" no longer fits.
  var codeHint = $("fq-code-hint");
  if (codeHint) codeHint.textContent = codeHint.textContent.replace(/^Prefer typing\?\s*/, "");

  // "Jump to the preview" link and hint stay under the tools, where they were.

  // ---------- Badges: one row, details on request ----------
  var badges = $("fq-badges");
  if (badges) {
    badges.classList.add("compact");
    var how = el("details", { class: "fq-badge-how" });
    how.appendChild(el("summary", null, "How to earn the badges"));
    var howList = el("ul");
    how.appendChild(howList);
    badges.insertAdjacentElement("afterend", how);
    var copy = function () {
      howList.textContent = "";
      badges.querySelectorAll(".fq-badge").forEach(function (b) {
        var t = b.querySelector(".fq-badge-text");
        if (!t) return;
        var title = t.querySelector("strong"), desc = t.querySelector("span");
        var li = el("li");
        li.appendChild(el("strong", null, title ? title.textContent : ""));
        li.appendChild(document.createTextNode(desc ? ": " + desc.textContent : ""));
        howList.appendChild(li);
      });
    };
    copy();
    new MutationObserver(copy).observe(badges, { childList: true });
  }

  // ---------- Start each level at the top of the task ----------
  function toTask() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var top = brief.getBoundingClientRect().top;
        // Already near the top of the window? Leave it.
        if (top >= 0 && top < 120) return;
        brief.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
      });
    });
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("#fq-next") || e.target.closest("#fq-map button")) toTask();
  });

  // ---------- Links in the preview are pretend ----------
  document.querySelectorAll(".lab-panel iframe").forEach(function (f) {
    f.addEventListener("load", function () {
      var doc = f.contentDocument;
      if (!doc) return;
      doc.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest("a[href]");
        if (a) e.preventDefault();
      }, true);
      doc.addEventListener("submit", function (e) { e.preventDefault(); }, true);
    });
  });

  // ---------- Full screen preview ----------
  var previewH = document.querySelector(".lab .lab-panel:not(.lab-controls) > h3");
  var previewPanel = previewH && previewH.closest(".lab-panel");
  if (previewPanel && previewPanel !== panel && previewPanel.requestFullscreen) {
    var head = el("div", { class: "fq-preview-head" });
    previewH.parentNode.insertBefore(head, previewH);
    head.appendChild(previewH);
    var fsBtn = el("button", { type: "button", class: "fq-small fq-fs" }, "Full screen");
    head.appendChild(fsBtn);
    fsBtn.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else previewPanel.requestFullscreen().catch(function () {});
    });
    document.addEventListener("fullscreenchange", function () {
      var on = document.fullscreenElement === previewPanel;
      fsBtn.textContent = on ? "Exit full screen (Esc)" : "Full screen";
      previewPanel.classList.toggle("is-full", on);
      // Full screen: let the preview grow past 100% to fill the space.
      window.fqPreviewMax = on ? 2.5 : 1;
      // The games size their preview from its box: let them measure again.
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 50);
      if (!on) fsBtn.focus();
    });
  }
})();
