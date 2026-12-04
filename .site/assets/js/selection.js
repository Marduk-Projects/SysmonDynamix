/**
 * Shared "currently selected configs" state, persisted to localStorage so a
 * user can add configs from the Explore page and find them waiting on the
 * Build page. Stores only slugs (not full entry objects) - the manifest is
 * always the source of truth for everything else about an entry.
 */
window.Dynamix = window.Dynamix || {};

(function (ns) {
  "use strict";

  var STORAGE_KEY = "dynamix:selection";
  var listeners = [];

  function readSlugs() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      // Storage can throw in private-browsing modes in some browsers, or
      // contain corrupt data - fail safe to an empty selection rather than
      // breaking the page.
      return [];
    }
  }

  var current = readSlugs();

  function writeSlugs(slugs) {
    current = slugs;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
    } catch (e) {
      // Ignore - selection just won't persist this session.
    }
    listeners.forEach(function (fn) { fn(slugs); });
  }

  function add(slug) {
    var slugs = current.slice();
    if (slugs.indexOf(slug) === -1) {
      slugs.push(slug);
      writeSlugs(slugs);
    }
  }

  function remove(slug) {
    var slugs = current.filter(function (s) { return s !== slug; });
    writeSlugs(slugs);
  }

  function toggle(slug) {
    var slugs = current.slice();
    if (slugs.indexOf(slug) === -1) {
      add(slug);
    } else {
      remove(slug);
    }
  }

  function clear() {
    writeSlugs([]);
  }

  function has(slug) {
    return current.indexOf(slug) !== -1;
  }

  function setAll(slugs) {
    writeSlugs(Array.from(new Set(slugs)));
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  window.addEventListener("storage", function (event) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    current = readSlugs();
    listeners.forEach(function (fn) { fn(current); });
  });

  ns.selection = {
    get: function () { return current.slice(); },
    add: add,
    remove: remove,
    toggle: toggle,
    clear: clear,
    has: has,
    setAll: setAll,
    onChange: onChange
  };
})(window.Dynamix);
