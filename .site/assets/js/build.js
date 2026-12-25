(function () {
  "use strict";

  var manifest = [];
  var scenarios = [];
  var els = {};
  var mode = "scenario";

  var eventCodes = {
    windows: [
      [1, "Process Create", "ProcessCreate"], [2, "File Creation Time Changed", "FileCreateTime"],
      [3, "Network Connection", "NetworkConnect"], [5, "Process Terminated", "ProcessTerminate"],
      [6, "Driver Loaded", "DriverLoad"], [7, "Image Loaded", "ImageLoad"],
      [8, "Create Remote Thread", "CreateRemoteThread"], [9, "Raw Access Read", "RawAccessRead"],
      [10, "Process Access", "ProcessAccess"], [11, "File Created", "FileCreate"],
      [12, "Registry Object Created or Deleted", "RegistryEvent"], [13, "Registry Value Set", "RegistryEvent"],
      [14, "Registry Key or Value Renamed", "RegistryEvent"], [15, "File Stream Hash", "FileCreateStreamHash"],
      [17, "Named Pipe Created", "PipeEvent"], [18, "Named Pipe Connected", "PipeEvent"],
      [19, "WMI Filter", "WmiEvent"], [20, "WMI Consumer", "WmiEvent"], [21, "WMI Binding", "WmiEvent"],
      [22, "DNS Query", "DnsQuery"], [23, "File Deleted (archived)", "FileDelete"],
      [24, "Clipboard Change", "ClipboardChange"], [25, "Process Tampering", "ProcessTampering"],
      [26, "File Deleted", "FileDeleteDetected"], [27, "Executable Blocked", "FileBlockExecutable"],
      [28, "File Shredding Blocked", "FileBlockShredding"]
    ],
    linux: [
      [1, "Process Create", "ProcessCreate"], [3, "Network Connection", "NetworkConnect"],
      [5, "Process Terminated", "ProcessTerminate"], [9, "Raw Access Read", "RawAccessRead"],
      [11, "File Created", "FileCreate"], [23, "File Deleted", "FileDelete"]
    ]
  };

  function el(id) { return document.getElementById(id); }
  function escapeHtml(value) {
    return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function entriesBySlug(slugs) {
    var set = new Set(slugs);
    return manifest.filter(function (e) { return set.has(e.slug); });
  }

  function renderScenarioCards() {
    els.scenarioList.innerHTML = scenarios.map(function (scenario) {
      var count = window.Dynamix.filterManifest(manifest, scenario.criteria).length;
      return '<li><button type="button" class="scenario-card" data-scenario-id="' + escapeHtml(scenario.id) + '">' +
        '<span class="scenario-card__name">' + escapeHtml(scenario.name) + '</span>' +
        '<span class="scenario-card__desc">' + escapeHtml(scenario.description) + '</span>' +
        '<span class="scenario-card__count">' + count + (count === 1 ? ' config' : ' configs') + '</span>' +
        '</button></li>';
    }).join("");

    els.scenarioList.querySelectorAll(".scenario-card").forEach(function (button) {
      button.addEventListener("click", function () {
        var scenario = scenarios.filter(function (item) { return item.id === button.getAttribute("data-scenario-id"); })[0];
        if (!scenario) return;
        var matched = window.Dynamix.filterManifest(manifest, scenario.criteria);
        window.Dynamix.selection.setAll(matched.map(function (entry) { return entry.slug; }));
        els.scenarioList.querySelectorAll(".scenario-card").forEach(function (card) {
          card.setAttribute("aria-pressed", String(card === button));
        });
      });
    });
  }

  function setMode(newMode) {
    mode = newMode;
    els.scenarioPane.hidden = mode !== "scenario";
    els.eventsPane.hidden = mode !== "events";
    els.selectionPanel.hidden = mode === "events";
    els.modeScenarioBtn.setAttribute("aria-pressed", String(mode === "scenario"));
    els.modeEventsBtn.setAttribute("aria-pressed", String(mode === "events"));
  }

  function renderSelection() {
    var entries = entriesBySlug(window.Dynamix.selection.get());
    var includeDeprecated = els.includeDeprecated.checked;
    var eligible = entries.filter(entry => includeDeprecated || entry.change_status !== "deprecated");
    if (els.selectionCount) {
      els.selectionCount.textContent = entries.length + (entries.length === 1 ? " config selected" : " configs selected");
    }
    const platforms = new Set(entries.map(entry => entry.os));
    els.mergeOsGroup.hidden = platforms.size < 2;
    if (platforms.size === 1) els.mergeOs.value = entries[0].os;
    els.mergeButton.disabled = eligible.length === 0;
    els.selectionList.innerHTML = entries.map(function (entry) {
      var description = entry.description || "";
      var shortDescription = description.length > 180 ? description.slice(0, 180) + "…" : description;
      return '<li class="selection-row"><span><a class="selection-row__title" href="' + window.Dynamix.assetUrl(entry.detail_url) + '"><strong>' +
        escapeHtml(entry.title) + '</strong></a><small>' + escapeHtml(entry.os) + ' · ' + escapeHtml(entry.technique) + ' ' +
        escapeHtml(entry.technique_name) + '</small>' +
        (entry.change_status === "deprecated" ? '<small class="badge badge--status badge--status-deprecated">Deprecated · excluded by default</small>' : '') +
        '<small class="selection-row__description">' + escapeHtml(shortDescription) +
        '</small></span>' +
        '<button type="button" class="button button--small button--ghost" data-slug="' + escapeHtml(entry.slug) + '">Remove</button></li>';
    }).join("") || '<li class="empty-state">You haven’t selected a scenario yet. <a class="button button--secondary button--small" href="' + window.Dynamix.assetUrl("/explore/") + '">Explore configs</a></li>';
    els.selectionList.querySelectorAll("button[data-slug]").forEach(function (button) {
      button.addEventListener("click", function () {
        window.Dynamix.selection.remove(button.getAttribute("data-slug"));
        renderSelection();
      });
    });
  }

  function handleMerge() {
    var entries = entriesBySlug(window.Dynamix.selection.get());
    if (!els.includeDeprecated.checked) entries = entries.filter(entry => entry.change_status !== "deprecated");
    entries = entries.filter(entry => entry.os === els.mergeOs.value);
    if (!entries.length) {
      els.mergeStatus.textContent = "No selected configs are eligible. Enable “Include deprecated configs” to include deprecated selections.";
      return;
    }
    els.mergeButton.disabled = true;
    els.mergeButton.textContent = "Merging…";
    els.mergeStatus.textContent = "";
    window.Dynamix.merge.fetchAndMerge(entries).then(function (result) {
      els.mergeButton.disabled = false;
      els.mergeButton.textContent = "Download merged config";
      var excluded = window.Dynamix.selection.get().map(function (slug) { return manifest.find(entry => entry.slug === slug); }).filter(entry => entry && entry.os === entries[0].os && entry.change_status === "deprecated").length;
      els.mergeStatus.textContent = "Merged " + entries.length + " " + entries[0].os + " configs into " + result.sectionCount + " event sections." +
        (excluded ? " Skipped " + excluded + " deprecated " + (excluded === 1 ? "config" : "configs") + "." : "");
      window.Dynamix.merge.triggerDownload(result.xml, "sysmon-dynamix-" + entries[0].os + ".xml");
    }).catch(function (err) {
      els.mergeButton.disabled = false;
      els.mergeButton.textContent = "Download merged config";
      els.mergeStatus.textContent = "Something went wrong while merging: " + err.message;
    });
  }

  function renderEventIds() {
    var os = els.eventOs.value;
    var rows = eventCodes[os];
    els.eventList.innerHTML = rows.map(function (row) {
      return '<label class="checkbox-label event-id-row"><input type="checkbox" name="event-id" value="' + row[0] + '" data-tag="' + row[2] + '"> ' +
        '<strong>Event ID ' + row[0] + '</strong><span>' + escapeHtml(row[1]) + '</span><code>' + row[2] + '</code></label>';
    }).join("");
    els.eventList.querySelectorAll('input[name="event-id"]').forEach(function (input) {
      input.addEventListener("change", updateEventSelection);
    });
    els.eventStatus.textContent = "";
    els.eventSelectAll.checked = false;
    els.eventSelectAll.indeterminate = false;
    els.eventNote.textContent = os === "windows"
      ? "Event IDs 4 and 16 are emitted by Sysmon without event filtering and cannot be selected here. Some IDs share a Sysmon filter tag, so selecting one of those shared tags collects all IDs handled by that tag."
      : "The Linux list shows the filterable event types used by the Linux Sysmon configs in this project.";
    updateEventSelection();
  }

  function selectedEventRows() {
    var selected = Array.from(els.eventList.querySelectorAll('input[name="event-id"]:checked'));
    return selected.map(function (input) { return { id: Number(input.value), tag: input.getAttribute("data-tag") }; });
  }

  function updateEventSelection() {
    var selected = selectedEventRows();
    var available = els.eventList.querySelectorAll('input[name="event-id"]');
    els.eventSelectAll.checked = available.length > 0 && selected.length === available.length;
    els.eventSelectAll.indeterminate = selected.length > 0 && selected.length < available.length;
    els.eventCount.textContent = selected.length ? selected.length + (selected.length === 1 ? " Event ID selected." : " Event IDs selected.") : "No Event IDs selected.";
    els.eventDownload.disabled = selected.length === 0;
  }

  function selectAllEventIds() {
    var checked = els.eventSelectAll.checked;
    els.eventList.querySelectorAll('input[name="event-id"]').forEach(function (input) { input.checked = checked; });
    updateEventSelection();
  }

  function eventConfigXml() {
    var selected = selectedEventRows();
    var tags = Array.from(new Set(selected.map(function (row) { return row.tag; })));
    var lines = [
      '<!--'
    ].concat((window.Dynamix.xmlBanner || "MARDUK / SYSMON DYNAMIX").split("\n").map(function (line) { return "  " + line; })).concat([
      '-->',
      '<Sysmon schemaversion="4.90">',
      '  <EventFiltering>'
    ]);
    tags.forEach(function (tag) { lines.push('    <' + tag + ' onmatch="exclude" />'); });
    lines.push('  </EventFiltering>', '</Sysmon>', '');
    return lines.join("\n");
  }

  function downloadEventConfig() {
    var selected = selectedEventRows();
    if (!selected.length) return;
    var ids = selected.map(function (row) { return row.id; }).join(", ");
    window.Dynamix.merge.triggerDownload(eventConfigXml(), "sysmon-dynamix-event-ids-" + els.eventOs.value + ".xml");
    els.eventStatus.textContent = "Created an all-events config for selected Event ID(s): " + ids + ".";
  }

  function init() {
    els = {
      scenarioList: el("scenario-list"), scenarioPane: el("scenario-pane"),
      eventsPane: el("events-pane"), selectionPanel: document.querySelector(".selection-panel"),
      modeScenarioBtn: el("mode-scenario"), modeEventsBtn: el("mode-events"),
      selectionList: el("selection-list"), selectionCount: el("selection-count"), includeDeprecated: el("include-deprecated"),
      mergeOs: el("merge-os"), mergeOsGroup: el("merge-os-group"), mergeButton: el("merge-button"), mergeStatus: el("merge-status"), eventOs: el("event-os"), eventList: el("event-id-list"),
      eventSelectAll: el("event-id-select-all"), eventCount: el("event-id-count"), eventNote: el("event-id-note"), eventDownload: el("event-download"), eventStatus: el("event-status")
    };

    Promise.all([
      window.Dynamix.loadManifest(),
      fetch(window.Dynamix.assetUrl("/assets/scenarios.json")).then(function (response) {
        if (!response.ok) throw new Error("Could not load scenarios (status " + response.status + ")");
        return response.json();
      })
    ]).then(function (results) {
      manifest = results[0];
      scenarios = results[1];
      renderScenarioCards();
      renderSelection();
    }).catch(function (error) {
      els.scenarioList.innerHTML = '<p class="empty-state">Could not load config data. (' + escapeHtml(error.message) + ')</p>';
    });

    els.modeScenarioBtn.addEventListener("click", function () { setMode("scenario"); });
    els.modeEventsBtn.addEventListener("click", function () { setMode("events"); });
    els.mergeButton.addEventListener("click", handleMerge);
    els.includeDeprecated.addEventListener("change", renderSelection);
    els.eventOs.addEventListener("change", renderEventIds);
    els.eventSelectAll.addEventListener("change", selectAllEventIds);
    els.eventDownload.addEventListener("click", downloadEventConfig);
    window.Dynamix.selection.onChange(renderSelection);
    renderEventIds();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
