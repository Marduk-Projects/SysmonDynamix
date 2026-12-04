(function () {
  "use strict";

  var toggle = document.querySelector(".site-nav__toggle");
  var menu = document.getElementById("mobile-nav");
  if (!toggle || !menu) return;

  toggle.addEventListener("click", function () {
    var isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    menu.hidden = isOpen;
  });

  // Respect a resize back to desktop width while the mobile menu is open.
  var mql = window.matchMedia("(min-width: 860px)");
  mql.addEventListener("change", function (e) {
    if (e.matches) {
      toggle.setAttribute("aria-expanded", "false");
      menu.hidden = true;
    }
  });
})();
