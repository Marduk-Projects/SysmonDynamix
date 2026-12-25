(function () {
  "use strict";
  const byId = id => document.getElementById(id);
  const selection = window.Dynamix.selection;
  let catalog = [], matches = [], timer, searchIndexPromise = null, filterVersion = 0;

  function optionList(select, pairs) {
    select.length = 1;
    for (const [value, label] of pairs) select.add(new Option(label, value));
  }
  function techniques() {
    const tactic = byId("filter-tactic").value;
    const entries = tactic ? catalog.filter(entry => entry.tactic === tactic) : catalog;
    const pairs = new Map(entries.map(entry => [entry.technique, entry.technique + " · " + entry.technique_name]));
    optionList(byId("filter-technique"), [...pairs].sort());
  }
  function populate() {
    const tactics = window.Dynamix.distinctValues(catalog, "tactic");
    optionList(byId("filter-tactic"), tactics.map(value => [value, value.replace(/-/g, " ")]));
    techniques();
    for (const tag of [...new Set(catalog.flatMap(entry => entry.event_types))].sort()) {
      const label = document.createElement("label");
      label.className = "checkbox-label";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "event-type";
      input.value = tag;
      label.append(input, document.createTextNode(tag));
      byId("event-filters").append(label);
    }
  }
  function checked(name) {
    return [...document.querySelectorAll('input[name="' + name + '"]:checked')].map(input => input.value);
  }
  function feedback(message) {
    clearTimeout(timer);
    byId("selection-feedback").textContent = message;
    timer = setTimeout(() => { byId("selection-feedback").textContent = ""; }, 5000);
  }
  function sync() {
    const selected = new Set(selection.get());
    const count = selected.size;
    byId("selection-count").textContent = count + (count === 1 ? " config selected" : " configs selected");
    byId("selection-bar").hidden = count === 0;
    byId("select-all").disabled = !catalog.length || catalog.every(entry => selected.has(entry.slug));
    byId("select-matches").hidden = matches.length === catalog.length;
    byId("select-matches").disabled = !matches.length || matches.every(entry => selected.has(entry.slug));
    for (const button of byId("results").querySelectorAll("button[data-slug]")) {
      const added = selected.has(button.dataset.slug);
      button.setAttribute("aria-pressed", String(added));
      button.textContent = added ? "Added" : "Add to build";
    }
  }
  function element(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  async function filter() {
    const request = ++filterVersion;
    const query = byId("filter-name").value.trim().toLowerCase();
    const contentSearch = byId("search-content").checked;
    matches = window.Dynamix.filterManifest(catalog, {
      name: contentSearch ? "" : query, os: byId("filter-os").value,
      tactic: byId("filter-tactic").value, technique: byId("filter-technique").value,
      tiers: checked("tier"), event_types: checked("event-type")
    });
    if (contentSearch && query) {
      byId("result-count").textContent = "Searching config contents…";
      try {
        searchIndexPromise = searchIndexPromise || fetch(window.Dynamix.assetUrl("/assets/search-index.json")).then(response => {
          if (!response.ok) throw new Error("Could not load the config search index.");
          return response.json();
        });
        const index = await searchIndexPromise;
        if (request !== filterVersion) return;
        matches = matches.filter(entry => entry.title.toLowerCase().includes(query) || (index[entry.slug] || "").includes(query));
      } catch (error) {
        searchIndexPromise = null;
        if (request !== filterVersion) return;
        byId("result-count").textContent = error.message;
        return;
      }
    }
    if (request !== filterVersion) return;
    byId("result-count").textContent = matches.length + (matches.length === 1 ? " config" : " configs");
    byId("select-matches").textContent = "Select matches (" + matches.length + ")";
    const list = element("ul", "result-list");
    for (const entry of matches) {
      const row = element("li", "result-row");
      const main = element("div", "result-row__main");
      const link = element("a", "result-row__title", entry.title);
      link.href = window.Dynamix.assetUrl(entry.detail_url);
      const badges = element("div", "result-row__badges");
      badges.append(element("span", "badge badge--os-" + entry.os, entry.os === "windows" ? "Windows" : "Linux"),
                   element("span", "badge badge--tier-" + entry.tier, entry.tier_label));
      if (entry.change_status && entry.change_status !== "unchanged") {
        badges.append(element("span", "badge badge--status badge--status-" + entry.change_status, entry.change_status.charAt(0).toUpperCase() + entry.change_status.slice(1)));
      }
      main.append(link, element("p", "result-row__technique", entry.technique + " · " + entry.technique_name), badges);
      const button = element("button", "button button--secondary button--small result-row__add");
      button.type = "button";
      button.dataset.slug = entry.slug;
      row.append(main, button);
      list.append(row);
    }
    byId("results").replaceChildren(matches.length ? list : element("p", "empty-state", "No configs match these filters."));
    sync();
  }
  function bulk(entries) {
    selection.setAll([...selection.get(), ...entries.map(entry => entry.slug)]);
    feedback(selection.get().length + " configs selected.");
  }
  document.addEventListener("DOMContentLoaded", async function () {
    byId("filter-name").addEventListener("input", filter);
    byId("search-content").addEventListener("change", filter);
    byId("filters").addEventListener("change", event => {
      if (event.target.id === "filter-tactic") techniques();
      filter();
    });
    byId("select-all").addEventListener("click", () => bulk(catalog));
    byId("select-matches").addEventListener("click", () => bulk(matches));
    byId("clear-selection").addEventListener("click", () => {
      selection.clear();
      feedback("Selection cleared. 0 configs selected.");
      byId("select-all").focus({ preventScroll: true });
    });
    byId("results").addEventListener("click", event => {
      const button = event.target.closest("button[data-slug]");
      if (button) selection.toggle(button.dataset.slug);
    });
    selection.onChange(sync);
    try {
      catalog = await window.Dynamix.loadManifest();
      const rank = { new: 0, changed: 1, unchanged: 2, deprecated: 3 };
      catalog.sort((a, b) => (rank[a.change_status] ?? 2) - (rank[b.change_status] ?? 2) || a.title.localeCompare(b.title));
      populate();
      filter();
    } catch (error) {
      byId("results").textContent = "Could not load the catalog. " + error.message;
    }
  });
})();
