window.Dynamix = window.Dynamix || {};

(function (ns) {
  "use strict";

  ns.xmlBanner = "MARDUK  /  SYSMON DYNAMIX\n\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,,,,,,,,,,,,.     ,,,,,,,,,,,,,,,,,,,,,,\n       ,,,,,,,,,,,..,,,,,,,,,.     ,,,,,,,,,,.,,,,,,,,,,,\n       ,,,,,,,,,,,    ..,,,,,.     ,,,,,..    ,,,,,,,,,,,\n       ,,,,,,,,,,,        ..,.    .,..        ,,,,,,,,,,,\n\nDetection attribution and licensing are documented in THIRD_PARTY_NOTICES.md.\nMITRE ATT&CK mapping: \u00a9 2026 The MITRE Corporation. This work is reproduced\nand distributed with the permission of The MITRE Corporation.";

  function mergeXmlStrings(items) {
    const parser = new DOMParser();
    const doc = document.implementation.createDocument(null, "Sysmon");
    const root = doc.documentElement;
    doc.insertBefore(doc.createComment("\n" + ns.xmlBanner + "\n"), root);
    const filtering = root.appendChild(doc.createElement("EventFiltering"));
    const group = filtering.appendChild(doc.createElement("RuleGroup"));
    group.setAttribute("groupRelation", "or");
    const buckets = new Map();
    let version;
    for (const {title, xml} of items) {
      const input = parser.parseFromString(xml, "application/xml");
      const source = input.documentElement;
      const current = source.getAttribute("schemaversion");
      if (source.tagName !== "Sysmon" || !current || input.querySelector("parsererror")) {
        throw new Error(title + ": invalid Sysmon XML.");
      }
      if (version && current !== version) throw new Error(title + ": incompatible schema version.");
      version = current;
      const groups = source.querySelectorAll(":scope > EventFiltering > RuleGroup");
      if (!groups.length) throw new Error(title + ": no rule groups.");
      for (const sourceGroup of groups) {
        if (sourceGroup.getAttribute("groupRelation") !== "or") throw new Error(title + ": cannot combine this rule group safely.");
        for (const event of sourceGroup.children) {
          const mode = event.getAttribute("onmatch");
          if (!["include", "exclude"].includes(mode)) throw new Error(title + ": missing match mode.");
          const key = event.tagName + ":" + mode;
          if (!buckets.has(key)) {
            const section = group.appendChild(doc.createElement(event.tagName));
            section.setAttribute("onmatch", mode);
            buckets.set(key, section);
          }
          for (const rule of event.children) {
            if (rule.tagName !== "Rule" || !["and", "or"].includes(rule.getAttribute("groupRelation"))) {
              throw new Error(title + ": expected a Rule with an explicit relation.");
            }
            buckets.get(key).appendChild(doc.importNode(rule, true));
          }
        }
      }
    }
    if (!buckets.size) throw new Error("No event rules found.");
    root.setAttribute("schemaversion", version);
    function indent(element, depth) {
      if (!element.children.length) return;
      for (const node of Array.from(element.childNodes)) {
        if (node.nodeType === 3 && !node.data.trim()) node.remove();
      }
      for (const child of Array.from(element.children)) {
        element.insertBefore(doc.createTextNode("\n" + "  ".repeat(depth + 1)), child);
        indent(child, depth + 1);
      }
      element.appendChild(doc.createTextNode("\n" + "  ".repeat(depth)));
    }
    indent(root, 0);
    return { xml: new XMLSerializer().serializeToString(doc).replace("--><Sysmon", "-->\n<Sysmon") + "\n", sectionCount: buckets.size };
  }

  async function fetchAndMerge(entries) {
    if (new Set(entries.map(entry => entry.os)).size !== 1) throw new Error("Choose one operating system.");
    const items = [];
    for (let start = 0; start < entries.length; start += 16) {
      const batch = await Promise.all(entries.slice(start, start + 16).map(async entry => {
        const response = await fetch(ns.assetUrl(entry.xml_url));
        if (!response.ok) throw new Error(entry.title + ": download failed.");
        return { title: entry.title, xml: await response.text() };
      }));
      items.push(...batch);
    }
    return mergeXmlStrings(items);
  }

  function triggerDownload(xmlText, filename) {
    var blob = new Blob([xmlText], { type: "application/xml" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename || "sysmon-config.xml";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  ns.merge = {
    fetchAndMerge: fetchAndMerge,
    triggerDownload: triggerDownload
  };
})(window.Dynamix);
