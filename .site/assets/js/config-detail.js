(function () {
  "use strict";

  var codeEl = document.querySelector(".xml-view");
  if (!codeEl) return;

  var src = codeEl.getAttribute("data-xml-src");
  var copyButton = document.getElementById("copy-xml");
  var copyStatus = document.getElementById("copy-xml-status");
  var xmlText = "";

  function escapeHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function highlightTag(tag) {
    var match = tag.match(/^(&lt;\/?)([A-Za-z_:][\w:.-]*)/);
    if (!match) return '<span class="xml-punctuation">' + tag + "</span>";
    var result = '<span class="xml-punctuation">' + match[1] + '</span><span class="xml-tag">' + match[2] + "</span>";
    var rest = tag.slice(match[0].length);
    rest = rest.replace(/([A-Za-z_:][\w:.-]*)(\s*=\s*)(&quot;.*?&quot;|&#39;.*?&#39;)/g,
      '<span class="xml-attribute">$1</span><span class="xml-punctuation">$2</span><span class="xml-value">$3</span>');
    result += rest.replace(/(\/?)(&gt;)$/, '<span class="xml-punctuation">$1$2</span>');
    return result;
  }

  function highlightXml(text) {
    return escapeHtml(text).replace(/(&lt;!--[\s\S]*?--&gt;|&lt;\?[\s\S]*?\?&gt;|&lt;\/?[A-Za-z_:][\s\S]*?&gt;)/g,
      function (token) {
        if (token.indexOf("&lt;!--") === 0) return '<span class="xml-comment">' + token + "</span>";
        if (token.indexOf("&lt;?") === 0) return '<span class="xml-declaration">' + token + "</span>";
        return highlightTag(token);
      });
  }

  function copyWithFallback(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (error) { copied = false; }
    document.body.removeChild(textarea);
    return copied;
  }

  fetch(src)
    .then(function (res) {
      if (!res.ok) throw new Error("Request failed: " + res.status);
      return res.text();
    })
    .then(function (text) {
      xmlText = text;
      codeEl.innerHTML = highlightXml(text);
    })
    .catch(function () {
      codeEl.textContent = "Could not load this configuration file.";
      if (copyButton) copyButton.disabled = true;
    });

  if (copyButton) {
    copyButton.addEventListener("click", function () {
      if (!xmlText) return;
      var clipboardWrite = Promise.resolve().then(function () {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard API unavailable");
        return navigator.clipboard.writeText(xmlText);
      });
      clipboardWrite.then(function () {
        copyStatus.textContent = "XML copied to clipboard.";
      }).catch(function () {
        copyStatus.textContent = copyWithFallback(xmlText)
          ? "XML copied to clipboard."
          : "Could not copy XML. Select the XML text and copy it manually.";
      });
    });
  }
})();
