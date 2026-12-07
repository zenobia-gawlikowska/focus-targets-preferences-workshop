// Wires up the demo pages (exercises/broken.html and fixed.html).
// The checks panel starts hidden so the first exercises are done by hand.
window.FTP_INSPECTOR_HIDDEN = true;

document.addEventListener("DOMContentLoaded", function () {
  var button = document.querySelector("[data-toggle-inspector]");
  if (button) {
    button.addEventListener("click", function () {
      window.ftpInspector.toggle();
      button.setAttribute("aria-expanded", String(window.ftpInspector.isOpen()));
    });
  }

  // Every link and form on the demo is fake except the workshop controls.
  document.querySelectorAll("a[href='#'], form").forEach(function (n) {
    n.addEventListener(n.tagName === "FORM" ? "submit" : "click", function (e) { e.preventDefault(); });
  });

  // Day picker: one day pressed at a time.
  var days = document.querySelectorAll(".day");
  days.forEach(function (d) {
    d.addEventListener("click", function () {
      days.forEach(function (o) { o.setAttribute("aria-pressed", String(o === d)); });
    });
  });

  // Favourite buttons toggle.
  document.querySelectorAll(".fav").forEach(function (f) {
    f.addEventListener("click", function () {
      f.setAttribute("aria-pressed", String(f.getAttribute("aria-pressed") !== "true"));
    });
  });

  // Any cookie button closes the banner. Reload to get it back.
  document.querySelectorAll("[data-dismiss-cookie]").forEach(function (b) {
    b.addEventListener("click", function () {
      var banner = b.closest("[data-cookie]");
      var next = document.querySelector(".cin-top a");
      banner.hidden = true;
      if (next) next.focus();
    });
  });
});
