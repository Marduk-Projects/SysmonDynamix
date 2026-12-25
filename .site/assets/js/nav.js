(function () {
  "use strict";

  var toggle = document.querySelector(".site-nav__toggle");
  var menu = document.getElementById("mobile-nav");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      menu.hidden = isOpen;
    });

    var mql = window.matchMedia("(min-width: 860px)");
    mql.addEventListener("change", function (e) {
      if (e.matches) {
        toggle.setAttribute("aria-expanded", "false");
        menu.hidden = true;
      }
    });
  }

  var topButton = document.getElementById("scroll-to-top");
  var bottomButton = document.getElementById("scroll-to-bottom");
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  if (topButton) topButton.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: motion }); });
  if (bottomButton) bottomButton.addEventListener("click", function () {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: motion });
  });
})();
