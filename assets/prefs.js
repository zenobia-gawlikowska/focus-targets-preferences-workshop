// "Your settings right now": shows what the browser reports for reduced motion
// and default font size, and updates when either setting changes.
(function () {
  var motionOut = document.querySelector("[data-pref=motion]");
  var fontOut = document.querySelector("[data-pref=font]");
  if (!motionOut && !fontOut) return;

  var rm = matchMedia("(prefers-reduced-motion: reduce)");
  function showMotion() {
    if (motionOut) motionOut.textContent = rm.matches ? "on (reduce)" : "off (no-preference)";
  }

  // font-size: medium is the user's default, whatever the page sets on html.
  var probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;font-size:medium";
  document.body.appendChild(probe);
  function showFont() {
    if (!fontOut) return;
    var px = parseFloat(getComputedStyle(probe).fontSize);
    fontOut.textContent = px + "px" + (Math.abs(px - 16) < 0.5 ? " (the standard)" : " (changed)");
  }

  showMotion();
  showFont();
  rm.addEventListener("change", showMotion);
  // There's no event for a font size change; check now and then.
  setInterval(showFont, 1000);
})();
