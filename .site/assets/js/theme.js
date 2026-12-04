(function () {
  "use strict";
  const key = "dynamix:theme";
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: light)");
  let preference;
  try { preference = localStorage.getItem(key); } catch {}
  function apply() {
    const light = preference === "light" || (preference !== "dark" && system.matches);
    root.dataset.theme = light ? "light" : "dark";
    const button = document.getElementById("theme-toggle");
    if (button) {
      button.textContent = light ? "Dark theme" : "Light theme";
      button.setAttribute("aria-label", "Switch to " + button.textContent.toLowerCase());
      button.hidden = false;
    }
  }
  apply();
  system.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", function () {
    apply();
    document.getElementById("theme-toggle").addEventListener("click", function () {
      preference = root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem(key, preference); } catch {}
      apply();
    });
  });
})();
