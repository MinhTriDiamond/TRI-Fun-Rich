(function () {
  "use strict";
  var sideItems = Array.prototype.slice.call(document.querySelectorAll("[data-tri-panel]"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-tri-panel-view]"));
  var openers = Array.prototype.slice.call(document.querySelectorAll("[data-tri-open-panel]"));
  var activePanel = null;
  var lastTrigger = null;
  var chatScrollY = 0;

  function panelFor(key) {
    return panels.filter(function (panel) { return panel.getAttribute("data-tri-panel-view") === key; })[0] || null;
  }
  function setActive(key) {
    sideItems.forEach(function (item) {
      var selected = item.getAttribute("data-tri-panel") === key;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-expanded", selected && key !== "chat" ? "true" : "false");
      if (selected) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }
  function focusables(panel) {
    return sideItems.concat(Array.prototype.slice.call(panel.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
    ))).filter(function (el) { return !el.hidden && el.offsetParent !== null; });
  }
  function openPanel(key, trigger) {
    if (key === "chat") { closePanel(trigger); return; }
    var panel = panelFor(key);
    if (!panel) return;
    if (!activePanel) chatScrollY = window.scrollY || 0;
    panels.forEach(function (item) { item.hidden = item !== panel; });
    activePanel = panel;
    lastTrigger = trigger || sideItems.filter(function (item) { return item.getAttribute("data-tri-panel") === key; })[0] || null;
    document.body.classList.add("tri-panel-open");
    setActive(key);
    panel.scrollTop = 0;
    var close = panel.querySelector(".tri-panel-close");
    if (close) close.focus({ preventScroll: true });
    try { history.replaceState(null, "", "#panel=" + encodeURIComponent(key)); } catch (error) {}
  }
  function closePanel(trigger) {
    if (activePanel) activePanel.hidden = true;
    activePanel = null;
    document.body.classList.remove("tri-panel-open");
    setActive("chat");
    try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (error) {}
    window.scrollTo(0, chatScrollY);
    var target = trigger || lastTrigger;
    if (target && target.getAttribute && target.getAttribute("data-tri-panel") !== "chat") {
      var chat = sideItems.filter(function (item) { return item.getAttribute("data-tri-panel") === "chat"; })[0];
      if (chat) chat.focus({ preventScroll: true });
    } else if (target && target.focus) target.focus({ preventScroll: true });
    lastTrigger = null;
  }

  sideItems.forEach(function (item) {
    item.addEventListener("click", function () { openPanel(item.getAttribute("data-tri-panel"), item); });
  });
  openers.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      openPanel(link.getAttribute("data-tri-open-panel"), link);
    });
  });
  panels.forEach(function (panel) {
    Array.prototype.forEach.call(panel.querySelectorAll("[data-tri-panel-close]"), function (button) {
      button.addEventListener("click", function () { closePanel(button); });
    });
  });
  document.addEventListener("keydown", function (event) {
    if (!activePanel) return;
    if (event.key === "Escape") { event.preventDefault(); closePanel(); return; }
    if (event.key !== "Tab") return;
    var items = focusables(activePanel);
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link || link.hasAttribute("data-tri-open-panel")) return;
    var map = { "#command": "tasks", "#templates": "templates", "#office": "office", "#departments": "rooms", "#services": "services", "#expand": "services", "#partners": "partners", "#connector": "connector", "#mission-control": "workspace" };
    var key = map[link.getAttribute("href")];
    if (key) { event.preventDefault(); openPanel(key, link); }
  });

  var hash = window.location.hash || "";
  var match = hash.match(/^#panel=([a-z-]+)$/);
  var legacy = { "#command": "tasks", "#templates": "templates", "#office": "office", "#departments": "rooms", "#services": "services", "#expand": "services", "#partners": "partners", "#connector": "connector", "#mission-control": "workspace" };
  if (match && panelFor(match[1])) openPanel(match[1], null);
  else if (legacy[hash]) openPanel(legacy[hash], null);
  else setActive("chat");

  window.TRI_PANELS = { open: openPanel, close: closePanel };
})();
