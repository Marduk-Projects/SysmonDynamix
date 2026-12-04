/**
 * Shared filtering logic for the Explore and Build pages.
 *
 * Shared client-side filtering for Explore and Build.
 */
window.Dynamix = window.Dynamix || {};

(function (ns) {
  "use strict";

  function matchesCriteria(entry, criteria) {
    if (!criteria) return true;

    if (criteria.name && !entry.title.toLowerCase().includes(criteria.name)) return false;

    if (criteria.os && entry.os !== criteria.os) return false;

    if (criteria.tiers && criteria.tiers.length > 0) {
      if (criteria.tiers.indexOf(entry.tier) === -1) return false;
    }

    if (criteria.tactic && entry.tactic !== criteria.tactic) return false;

    if (criteria.technique && entry.technique !== criteria.technique) return false;

    if (criteria.event_types && criteria.event_types.length > 0) {
      var hasOverlap = entry.event_types.some(function (t) {
        return criteria.event_types.indexOf(t) !== -1;
      });
      if (!hasOverlap) return false;
    }

    return true;
  }

  function filterManifest(manifest, criteria) {
    return manifest.filter(function (entry) {
      return matchesCriteria(entry, criteria);
    });
  }

  function loadManifest() {
    return fetch(window.Dynamix.assetUrl("/assets/manifest.json")).then(function (res) {
      if (!res.ok) throw new Error("Could not load manifest.json (status " + res.status + ")");
      return res.json();
    });
  }

  function distinctValues(manifest, field) {
    var values = new Set();
    manifest.forEach(function (entry) {
      if (entry[field]) values.add(entry[field]);
    });
    return Array.from(values).sort();
  }

  ns.assetUrl = function (path) {
    var base = document.documentElement.getAttribute("data-baseurl") || "";
    return base + path;
  };
  ns.filterManifest = filterManifest;
  ns.matchesCriteria = matchesCriteria;
  ns.loadManifest = loadManifest;
  ns.distinctValues = distinctValues;
})(window.Dynamix);
