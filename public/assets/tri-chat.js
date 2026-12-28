// TRI chat frontend - Private Preview conversation experience.
// Production tri.fun.rich keeps controls disabled in markup; this script
// activates only on Preview/localhost. History is browser-local only.
(function () {
  "use strict";
  var host = location.hostname.toLowerCase();
  var isPreview = /^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host) ||
    host === "localhost" || host === "127.0.0.1";
  if (!isPreview) return;

  var LEGACY_STORAGE_KEY = "tri-chat-conversation-v1";
  var STORAGE_PREFIX = "tri-chat-conversation-v2-";
  var CONVERSATIONS_PREFIX = "tri-chat-conversations-v3-";
  var HISTORY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  var PREF_PREFIX = "tri-chat-preferences-v2-";
  var storageKey = null;
  var preferenceKey = null;
  var historyPartition = null;
  var bootstrapped = false;
  var MAX_CONTEXT_CHARS = 3500;
  var MAX_CONTEXT_MESSAGES = 12;

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.querySelector(".tri-chat-box");
    var input = document.getElementById("triChatInput");
    var send = form ? form.querySelector(".tri-chat-send") : null;
    var status = document.getElementById("triChatStatus");
    var thread = document.getElementById("triChatThread");
    var stop = document.getElementById("triChatStop");
    var newButton = document.getElementById("triChatNew");
    var deleteButton = document.getElementById("triChatDelete");
    var scrollButton = document.getElementById("triChatScrollBottom");
    var noSave = document.getElementById("triChatNoSave");
    var main = document.querySelector(".tri-chat-main");
    var plusButton = document.getElementById("triChatPlus");
    var chatMenu = document.getElementById("triChatMenu");
    var optionsButton = document.getElementById("triChatOptions");
    var optionsMenu = document.getElementById("triChatOptionsMenu");
    var renameButton = document.getElementById("triChatRename");
    var conversationList = document.getElementById("triConversationList");
    var conversationSearch = document.getElementById("triConversationSearch");
    var chatTitle = document.getElementById("triChatTitle");
    var sidebarToggle = document.getElementById("triSidebarToggle");
    function closeMenu() {
      if (chatMenu) chatMenu.hidden = true;
      if (plusButton) plusButton.setAttribute("aria-expanded", "false");
      if (optionsMenu) optionsMenu.hidden = true;
      if (optionsButton) optionsButton.setAttribute("aria-expanded", "false");
    }
    if (optionsButton && optionsMenu) optionsButton.addEventListener("click", function (event) {
      event.stopPropagation();
      var opening = optionsMenu.hidden;
      closeMenu();
      optionsMenu.hidden = !opening;
      optionsButton.setAttribute("aria-expanded", String(opening));
    });
    if (plusButton && chatMenu) plusButton.addEventListener("click", function (event) {
      event.stopPropagation();
      chatMenu.hidden = !chatMenu.hidden;
      plusButton.setAttribute("aria-expanded", String(!chatMenu.hidden));
    });
    document.addEventListener("click", function (event) {
      if ((chatMenu && !chatMenu.hidden && !chatMenu.contains(event.target)) ||
          (optionsMenu && !optionsMenu.hidden && !optionsMenu.contains(event.target))) closeMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
    if (sidebarToggle) {
      var applySidebar = function (hidden) {
        document.body.classList.toggle("tri-sidebar-hidden", hidden);
        sidebarToggle.setAttribute("aria-expanded", String(!hidden));
        try { localStorage.setItem("tri-sidebar-hidden", hidden ? "1" : "0"); } catch (e) {}
      };
      try { applySidebar(localStorage.getItem("tri-sidebar-hidden") === "1"); } catch (e) {}
      sidebarToggle.addEventListener("click", function () {
        applySidebar(!document.body.classList.contains("tri-sidebar-hidden"));
      });
    }
    if (!form || !input || !send || !status || !thread) return;

    var messages = [];
    var conversations = [];
    var activeConversationId = null;
    var controller = null;
    var loading = false;
    var editingId = null;
    var saveTimer = null;
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    status.textContent = "";
    render(true);
    updateComposer();
    bootstrapSession();

    function uid() {
      return "m-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    }
    function normalizeMessages(parsed) {
      if (!Array.isArray(parsed)) return [];
      var cutoff = Date.now() - HISTORY_TTL_MS;
      return parsed.filter(function (m) {
        return m && (m.role === "user" || m.role === "assistant") &&
          typeof m.text === "string" && Number(m.ts) >= cutoff;
      }).slice(-100).map(function (m) {
        return {
          id: String(m.id || uid()), role: m.role, text: m.text.slice(0, 12000),
          ts: Number(m.ts) || Date.now(),
          status: m.status === "streaming" ? "interrupted" : (m.status || "completed"),
          settlement: m.settlement || "", error: m.error || "", usageLabel: m.usageLabel || "",
        };
      });
    }
    function conversationTitle(msgs) {
      var first = (msgs || []).find(function (m) { return m.role === "user" && m.text.trim(); });
      var title = first ? first.text.trim().replace(/\s+/g, " ") : "Trò chuyện mới";
      return title.length > 48 ? title.slice(0, 48) + "…" : title;
    }
    function normalizeConversation(raw) {
      if (!raw || typeof raw !== "object") return null;
      var msgs = normalizeMessages(raw.messages || []);
      var updatedAt = Number(raw.updatedAt) || (msgs.length ? msgs[msgs.length - 1].ts : Date.now());
      if (updatedAt < Date.now() - HISTORY_TTL_MS && !msgs.length) return null;
      return {
        id: String(raw.id || uid()),
        title: typeof raw.title === "string" && raw.title.trim() ? raw.title.slice(0, 80) : conversationTitle(msgs),
        customTitle: raw.customTitle === true,
        createdAt: Number(raw.createdAt) || updatedAt,
        updatedAt: updatedAt,
        messages: msgs,
      };
    }
    function activeConversation() {
      return conversations.find(function (c) { return c.id === activeConversationId; }) || null;
    }
    function syncActiveConversation() {
      var active = activeConversation();
      if (!active) return;
      active.messages = messages;
      active.updatedAt = messages.length ? Math.max(active.updatedAt, messages[messages.length - 1].ts) : active.updatedAt;
      if (!active.customTitle) active.title = conversationTitle(messages);
    }
    function loadConversations() {
      conversations = []; activeConversationId = null; messages = [];
      if (!bootstrapped || !storageKey) return;
      if (noSave && noSave.checked) {
        var fresh = normalizeConversation({ messages: [] });
        conversations = [fresh]; activeConversationId = fresh.id; messages = fresh.messages;
        return;
      }
      try {
        var parsed = JSON.parse(localStorage.getItem(CONVERSATIONS_PREFIX + historyPartition) || "null");
        if (parsed && Array.isArray(parsed.conversations)) {
          conversations = parsed.conversations.map(normalizeConversation).filter(Boolean)
            .sort(function (a, b) { return b.updatedAt - a.updatedAt; }).slice(0, 50);
          activeConversationId = parsed.activeId;
        }
      } catch (e) {}
      if (!conversations.length) {
        // Migrate existing single-history v2 into first conversation.
        var legacy = [];
        try { legacy = normalizeMessages(JSON.parse(localStorage.getItem(storageKey) || "[]")); } catch (e) {}
        var migrated = normalizeConversation({ messages: legacy });
        conversations = [migrated]; activeConversationId = migrated.id;
      }
      if (!activeConversation()) activeConversationId = conversations[0].id;
      messages = activeConversation().messages;
    }
    function saveMessagesNow() {
      if (!bootstrapped || !storageKey) return;
      syncActiveConversation();
      if (noSave && noSave.checked) {
        try {
          localStorage.removeItem(storageKey);
          localStorage.removeItem(CONVERSATIONS_PREFIX + historyPartition);
        } catch (e) {}
        return;
      }
      try {
        localStorage.setItem(CONVERSATIONS_PREFIX + historyPartition, JSON.stringify({
          version: 3, activeId: activeConversationId,
          conversations: conversations.slice(0, 50),
        }));
      } catch (e) { status.textContent = "Không lưu được lịch sử trên thiết bị này."; }
      renderConversationList();
    }
    function renderConversationList() {
      if (chatTitle) {
        var active = activeConversation();
        chatTitle.textContent = active && active.messages.length ? active.title : "TRI - Triumph";
      }
      if (!conversationList) return;
      conversationList.textContent = "";
      var query = conversationSearch ? conversationSearch.value.trim().toLowerCase() : "";
      conversations.filter(function (c) {
        return !query || c.title.toLowerCase().indexOf(query) >= 0;
      }).forEach(function (c) {
        var item = document.createElement("button");
        item.type = "button"; item.className = "tri-conversation-item" + (c.id === activeConversationId ? " is-active" : "");
        item.setAttribute("role", "listitem");
        item.textContent = c.title;
        item.dataset.conversationId = c.id;
        item.disabled = loading || !bootstrapped;
        item.addEventListener("click", function () {
          if (loading || c.id === activeConversationId) return;
          syncActiveConversation(); saveMessagesNow();
          activeConversationId = c.id; messages = c.messages; editingId = null;
          saveMessagesNow(); render(true); input.focus();
        });
        conversationList.appendChild(item);
      });
    }
    function loadPreference() {
      try {
        var pref = JSON.parse(localStorage.getItem(preferenceKey) || "{}");
        if (noSave) noSave.checked = pref.noSave === true;
      } catch (e) { if (noSave) noSave.checked = false; }
    }
    function savePreference() {
      if (!preferenceKey) return;
      try { localStorage.setItem(preferenceKey, JSON.stringify({ noSave: !!(noSave && noSave.checked), updatedAt: Date.now() })); } catch (e) {}
    }
    function cleanupHistory() {
      try {
        window.TriChatCore.cleanupHistoryStorage(localStorage, STORAGE_PREFIX, HISTORY_TTL_MS, Date.now());
        window.TriChatCore.cleanupHistoryStorage(localStorage, CONVERSATIONS_PREFIX, HISTORY_TTL_MS, Date.now());
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch (e) {}
    }
    function setComposerEnabled(enabled) {
      input.disabled = !enabled;
      if (newButton) newButton.disabled = !enabled;
      if (deleteButton) deleteButton.disabled = !enabled;
      if (noSave) noSave.disabled = !enabled;
      if (renameButton) renameButton.disabled = !enabled;
      if (conversationSearch) conversationSearch.disabled = !enabled;
      updateComposer();
    }
    function bootstrapSession() {
      bootstrapped = false; messages = []; editingId = null;
      storageKey = null; preferenceKey = null; historyPartition = null;
      setComposerEnabled(false); render(true);
      cleanupHistory();
      return fetch("/api/chat/session", { method: "GET", headers: { accept: "application/json" } })
        .then(function (response) {
          var type = response.headers.get("content-type") || "";
          if (!response.ok || type.indexOf("application/json") < 0) throw new Error("session-bootstrap-failed");
          return response.json();
        }).then(function (session) {
          if (!session.ok || !session.authenticated || !/^[a-f0-9]{16,64}$/.test(session.historyPartition || "")) {
            throw new Error("session-bootstrap-invalid");
          }
          historyPartition = session.historyPartition;
          storageKey = STORAGE_PREFIX + historyPartition;
          preferenceKey = PREF_PREFIX + historyPartition;
          loadPreference();
          bootstrapped = true;
          loadConversations();
          setComposerEnabled(true);
          render(true);
          status.classList.remove("is-alert"); status.textContent = "";
        }).catch(function () {
          bootstrapped = false; messages = []; render(true);
          status.classList.add("is-alert");
          status.textContent = "Chưa xác thực được phiên riêng tư. Hãy tải lại trang và đăng nhập Cloudflare Access.";
        });
    }
    function saveMessages() {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(saveMessagesNow, 350);
    }
    function adoptHistoryPartition(partition) {
      if (!partition || partition === historyPartition) return true;
      status.textContent = "Danh tính phiên đã thay đổi. TRI sẽ tải lại đúng phân vùng lịch sử.";
      bootstrapSession();
      return false;
    }
    window.addEventListener("storage", function (event) {
      if (!bootstrapped) return;
      if (event.key === preferenceKey) {
        loadPreference();
        if (noSave && noSave.checked) {
          try {
            localStorage.removeItem(storageKey);
            localStorage.removeItem(CONVERSATIONS_PREFIX + historyPartition);
          } catch (e) {}
          status.textContent = "Chế độ không lưu lịch sử đã đồng bộ từ một tab khác.";
        } else if (!loading) {
          loadConversations(); render(false);
        }
        return;
      }
      if (event.key !== CONVERSATIONS_PREFIX + historyPartition || loading) return;
      if (noSave && noSave.checked) {
        try { localStorage.removeItem(CONVERSATIONS_PREFIX + historyPartition); } catch (e) {}
        return;
      }
      loadConversations(); editingId = null; render(false);
      status.textContent = "Lịch sử đã đồng bộ từ một tab khác trên thiết bị này.";
    });
    if (noSave) noSave.addEventListener("change", function () {
      if (!bootstrapped) return;
      savePreference();
      if (noSave.checked) {
        try {
          localStorage.removeItem(storageKey);
          localStorage.removeItem(CONVERSATIONS_PREFIX + historyPartition);
          localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch (e) {}
        status.textContent = "Đã bật không lưu lịch sử và xóa bản lưu trên thiết bị này.";
      } else { saveMessagesNow(); status.textContent = "Lịch sử sẽ lưu trên thiết bị này tối đa 7 ngày."; }
    });
    function nearBottom() {
      return thread.scrollHeight - thread.scrollTop - thread.clientHeight < 140;
    }
    function scrollToBottom(smooth) {
      thread.scrollTo({ top: thread.scrollHeight, behavior: smooth && !reducedMotion ? "smooth" : "auto" });
      if (scrollButton) scrollButton.hidden = true;
    }
    var scrollTimer = null;
    thread.addEventListener("scroll", function () {
      thread.classList.add("is-scrolling");
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { thread.classList.remove("is-scrolling"); }, 700);
      if (scrollButton) scrollButton.hidden = nearBottom();
    });
    if (scrollButton) scrollButton.addEventListener("click", function () { scrollToBottom(true); });

    function appendInline(parent, text) {
      var pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
      var last = 0, match;
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
        var token = match[0];
        if (token.indexOf("**") === 0) {
          var strong = document.createElement("strong"); strong.textContent = token.slice(2, -2); parent.appendChild(strong);
        } else if ((token.charAt(0) === "*" || token.charAt(0) === "_") && token.length > 2) {
          var em = document.createElement("em"); em.textContent = token.slice(1, -1); parent.appendChild(em);
        } else if (token.charAt(0) === "`") {
          var code = document.createElement("code"); code.textContent = token.slice(1, -1); parent.appendChild(code);
        } else {
          var split = token.indexOf("]("); var href = token.slice(split + 2, -1);
          var safeUrl = window.TriChatCore.validExternalUrl(href);
          if (!safeUrl) { parent.appendChild(document.createTextNode(token.slice(1, split))); }
          else {
            var link = document.createElement("a"); link.href = safeUrl.href; link.target = "_blank"; link.rel = "noopener noreferrer";
            link.textContent = token.slice(1, split) + " (" + safeUrl.hostname + ")";
            parent.appendChild(link);
          }
        }
        last = match.index + token.length;
      }
      if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
    }
    function renderMarkdown(container, text) {
      container.textContent = "";
      var lines = String(text || "").split("\n"); var list = null, listType = "";
      function closeList() { list = null; listType = ""; }
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (/^```/.test(line.trim())) {
          closeList(); var codeLines = []; i++;
          while (i < lines.length && !/^```/.test(lines[i].trim())) { codeLines.push(lines[i]); i++; }
          var wrap = document.createElement("div"); wrap.className = "tri-code-block";
          var pre = document.createElement("pre"); var code = document.createElement("code");
          code.textContent = codeLines.join("\n"); pre.appendChild(code); wrap.appendChild(pre);
          var copy = document.createElement("button"); copy.type = "button"; copy.textContent = "❐"; copy.dataset.tooltip = "Sao chép code"; copy.setAttribute("aria-label", "Sao chép code");
          copy.dataset.copyCode = codeLines.join("\n"); wrap.appendChild(copy); container.appendChild(wrap); continue;
        }
        if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
          closeList(); var tableWrap = document.createElement("div"); tableWrap.className = "tri-table-wrap";
          var table = document.createElement("table"); var rows = [line]; i += 2;
          while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i]); i++; } i--;
          rows.forEach(function (rowText, rowIndex) {
            var tr = document.createElement("tr");
            rowText.trim().replace(/^\||\|$/g, "").split("|").forEach(function (cell) {
              var td = document.createElement(rowIndex === 0 ? "th" : "td"); appendInline(td, cell.trim()); tr.appendChild(td);
            }); table.appendChild(tr);
          }); tableWrap.appendChild(table); container.appendChild(tableWrap); continue;
        }
        var bullet = line.match(/^\s*[-*]\s+(.+)$/); var numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
        if (bullet || numbered) {
          var type = bullet ? "ul" : "ol";
          if (!list || listType !== type) { list = document.createElement(type); listType = type; container.appendChild(list); }
          var item = document.createElement("li"); appendInline(item, (bullet || numbered)[1]); list.appendChild(item); continue;
        }
        closeList(); if (!line.trim()) continue;
        var heading = line.match(/^(#{1,6})\s+(.+)$/); var quote = line.match(/^>\s?(.*)$/);
        var node = document.createElement(heading ? "h" + Math.min(6, heading[1].length + 2) : (quote ? "blockquote" : "p"));
        appendInline(node, heading ? heading[2] : (quote ? quote[1] : line)); container.appendChild(node);
      }
      if (!container.childNodes.length) container.textContent = text || "";
    }
    function timeLabel(ts) {
      try { return new Date(ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); }
      catch (e) { return ""; }
    }
    var ACTION_ICONS = { copy: "❐", edit: "✎", regenerate: "⟳", retry: "↩", "save-edit": "✓", "cancel-edit": "×" };
    function actionButton(label, action, id) {
      var button = document.createElement("button");
      button.type = "button"; button.textContent = ACTION_ICONS[action] || label;
      button.dataset.tooltip = label; button.setAttribute("aria-label", label);
      button.dataset.action = action; button.dataset.id = id;
      button.disabled = loading;
      return button;
    }
    function render(forceBottom) {
      var wasNearBottom = nearBottom();
      thread.textContent = "";
      if (main) main.classList.toggle("has-conversation", messages.length > 0);
      // Empty new chat: greeting only, no explanatory block.
      messages.forEach(function (message, index) {
        var row = document.createElement("article");
        row.className = "tri-message tri-message-" + message.role;
        row.dataset.id = message.id;
        var meta = document.createElement("div");
        meta.className = "tri-message-meta";
        meta.textContent = timeLabel(message.ts);
        meta.title = [message.settlement, message.usageLabel].filter(Boolean).join(" · ");
        row.appendChild(meta);

        if (editingId === message.id) {
          var editor = document.createElement("textarea");
          editor.className = "tri-message-editor"; editor.value = message.text;
          editor.rows = Math.min(8, Math.max(2, message.text.split("\n").length + 1));
          editor.setAttribute("aria-label", "Sửa câu hỏi đã gửi");
          row.appendChild(editor);
          var editActions = document.createElement("div");
          editActions.className = "tri-message-actions";
          editActions.appendChild(actionButton("Lưu và gửi lại", "save-edit", message.id));
          editActions.appendChild(actionButton("Hủy sửa", "cancel-edit", message.id));
          row.appendChild(editActions);
          setTimeout(function () { editor.focus(); editor.setSelectionRange(editor.value.length, editor.value.length); }, 0);
        } else {
          var bubble = document.createElement("div");
          bubble.className = "tri-message-bubble";
          if (message.role === "assistant" && !message.text && loading) {
            bubble.innerHTML = '<span class="tri-typing" aria-label="TRI đang trả lời"><i></i><i></i><i></i></span>';
          } else {
            renderMarkdown(bubble, message.text);
          }
          if (message.error) {
            var error = document.createElement("p");
            error.className = "tri-message-error"; error.textContent = message.error;
            bubble.appendChild(error);
          }
          row.appendChild(bubble);
          var actions = document.createElement("div");
          actions.className = "tri-message-actions";
          actions.appendChild(actionButton("Sao chép", "copy", message.id));
          if (message.role === "user") actions.appendChild(actionButton("Sửa", "edit", message.id));
          if (message.role === "assistant" && index === messages.length - 1) {
            actions.appendChild(actionButton("Tạo lại", "regenerate", message.id));
          }
          if (message.status === "failed" || message.status === "cancelled" || message.status === "interrupted") {
            actions.appendChild(actionButton("Thử lại", "retry", message.id));
          }
          row.appendChild(actions);
        }
        thread.appendChild(row);
      });
      renderConversationList();
      saveMessages();
      if (forceBottom || wasNearBottom) scrollToBottom(false);
      else if (scrollButton) scrollButton.hidden = false;
    }
    function updateAssistantBubble(message) {
      var row = thread.querySelector('[data-id="' + message.id + '"]');
      if (!row) { render(false); return; }
      var wasNearBottom = nearBottom();
      var bubble = row.querySelector(".tri-message-bubble");
      if (bubble) {
        if (!message.text && loading) bubble.innerHTML = '<span class="tri-typing" aria-label="TRI đang chờ phản hồi đầy đủ"><i></i><i></i><i></i></span>';
        else renderMarkdown(bubble, message.text);
        if (message.error) { var error = document.createElement("p"); error.className = "tri-message-error"; error.textContent = message.error; bubble.appendChild(error); }
      }
      var meta = row.querySelector(".tri-message-meta");
      if (meta) {
        meta.textContent = timeLabel(message.ts);
        meta.title = [message.settlement, message.usageLabel].filter(Boolean).join(" · ");
      }
      saveMessages();
      if (wasNearBottom) scrollToBottom(false); else if (scrollButton) scrollButton.hidden = false;
    }
    function updateComposer() {
      if (!bootstrapped) { send.disabled = true; if (stop) stop.hidden = !loading; return; }
      input.style.height = "auto";
      input.style.height = Math.min(160, Math.max(42, input.scrollHeight)) + "px";
      send.disabled = loading || !input.value.trim();
      if (stop) stop.hidden = !loading;
    }
    input.addEventListener("input", updateComposer);
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!send.disabled) form.requestSubmit();
      }
    });
    if (stop) stop.addEventListener("click", function () { status.textContent = "Đang yêu cầu dừng..."; if (controller) controller.abort(); });
    if (conversationSearch) conversationSearch.addEventListener("input", renderConversationList);
    if (newButton) newButton.addEventListener("click", function () { closeMenu();
      if (loading || !bootstrapped) return;
      syncActiveConversation();
      var fresh = normalizeConversation({ messages: [] });
      conversations.unshift(fresh);
      activeConversationId = fresh.id; messages = fresh.messages; editingId = null;
      saveMessagesNow(); render(true); input.focus();
    });
    if (renameButton) renameButton.addEventListener("click", function () { closeMenu();
      var active = activeConversation();
      if (loading || !active) return;
      var title = window.prompt("Tên cuộc trò chuyện", active.title);
      if (title === null) return;
      title = title.trim().slice(0, 80);
      if (!title) return;
      active.title = title; active.customTitle = true;
      saveMessagesNow(); render(false);
    });
    if (deleteButton) deleteButton.addEventListener("click", function () { closeMenu();
      if (loading || !activeConversation()) return;
      if (!window.confirm("Xóa cuộc trò chuyện này trên thiết bị? Việc này không xóa dữ liệu ở nhà cung cấp hoặc nhật ký kiểm toán.")) return;
      conversations = conversations.filter(function (c) { return c.id !== activeConversationId; });
      if (!conversations.length) conversations = [normalizeConversation({ messages: [] })];
      activeConversationId = conversations[0].id;
      messages = conversations[0].messages; editingId = null;
      saveMessagesNow(); render(true);
      status.textContent = "Đã xóa cuộc trò chuyện trên thiết bị này.";
    });

    function contextBefore(index) {
      return window.TriChatCore.buildContext(
        messages.slice(0, index), MAX_CONTEXT_CHARS, MAX_CONTEXT_MESSAGES,
      );
    }
    function safeError(reason, httpStatus) {
      if (httpStatus === 401) return "Chưa xác thực: cần đăng nhập Cloudflare Access.";
      if (reason === "model-not-enabled-or-approved") return "TRI chưa được bật nguồn trả lời trên Preview này. Angel Muse cần kiểm tra cấu hình Admin Control.";
      if (reason === "emergency-stop") return "Emergency Stop đang bật: lượt gọi mới đã bị chặn, chưa gọi nhà cung cấp.";
      if (reason === "integrated-gateway-not-configured") return "Cổng tích hợp chưa cấu hình trên Preview này.";
      if (/angel-ai-http-40[13]/.test(reason)) return "ANGEL AI chưa chấp nhận key (" + reason + ").";
      if (/angel-ai-http-429/.test(reason)) return "ANGEL AI đã chạm giới hạn lượt (" + reason + ").";
      if (/angel-ai-http-5\d\d/.test(reason)) return "ANGEL AI đang lỗi phía máy chủ (" + reason + ").";
      if (reason === "angel-ai-empty-response") return "ANGEL AI trả về phản hồi rỗng (" + reason + ").";
      if (reason === "angel-ai-request-failed") return "Không kết nối được ANGEL AI (" + reason + ").";
      return "Lượt gọi chưa hoàn thành (" + (reason || ("HTTP " + httpStatus)) + ").";
    }

    function sendTurn(userIndex) {
      var user = messages[userIndex];
      if (!bootstrapped || !user || loading) return Promise.resolve();
      var context = contextBefore(userIndex);
      var assistant = {
        id: uid(), role: "assistant", text: "", ts: Date.now(),
        status: "streaming", settlement: "", error: "",
      };
      messages.splice(userIndex + 1, 0, assistant);
      loading = true; controller = new AbortController();
      var activeSse = null;
      status.textContent = "TRI đang chờ phản hồi đầy đủ từ nguồn tri thức...";
      render(true); updateComposer();
      var idempotencyKey = "chat-" + Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2, 12);
      return fetch("/api/chat", {
        method: "POST", signal: controller.signal,
        headers: { "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({ message: user.text, context: context, historyPartition: historyPartition }),
      }).then(function (response) {
        var contentType = response.headers.get("content-type") || "";
        if (response.ok && contentType.indexOf("text/event-stream") < 0) {
          assistant.status = "failed";
          assistant.error = "Phiên đăng nhập có thể đã hết hạn hoặc cổng TRI trả về định dạng không hợp lệ. Hãy tải lại trang và đăng nhập lại.";
          updateAssistantBubble(assistant); return;
        }
        if (!response.ok || !response.body) {
          return response.text().then(function (text) {
            var reason = "";
            try { reason = JSON.parse(text || "{}").reason || ""; } catch (e) {}
            if (reason === "history-partition-mismatch") {
              messages = []; editingId = null;
              status.textContent = "Danh tính phiên đã thay đổi. TRI đang xác thực lại và tải đúng lịch sử.";
              bootstrapSession();
              return;
            }
            assistant.status = "failed"; assistant.error = safeError(reason, response.status);
          });
        }
        status.textContent = "Đã xác thực. TRI đang chờ phản hồi đầy đủ...";
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = "";
        var sse = window.TriChatCore.createSseState(); activeSse = sse;
        function handleBlock(block) {
          var eventName = "message", dataLines = [];
          block.split("\n").forEach(function (line) {
            if (line.indexOf("event:") === 0) eventName = line.slice(6).trim();
            if (line.indexOf("data:") === 0) dataLines.push(line.slice(5).trim());
          });
          var beforeText = sse.text;
          window.TriChatCore.applySseEvent(sse, eventName, dataLines.join("\n"));
          if (eventName === "meta" && sse.historyPartition &&
              !adoptHistoryPartition(sse.historyPartition)) {
            assistant.status = "interrupted";
            assistant.error = "Danh tính phiên đã thay đổi nên lượt gọi bị gián đoạn để bảo vệ lịch sử.";
            if (controller) controller.abort();
          }
          if (eventName === "delta" && !sse.invalid) assistant.text += sse.text.slice(beforeText.length);
          if (eventName === "settlement" && !sse.invalid) {
            assistant.settlement = sse.settlement === "SETTLED" ? "Quyết toán TRI USD: SETTLED" : "Quyết toán TRI USD: PENDING_RECONCILIATION";
            var usage = sse.settlementPayload && sse.settlementPayload.usage;
            if (usage && usage.responseSource === "tri-identity") assistant.usageLabel = "Danh tính TRI, không gọi ANGEL AI";
            else if (usage && usage.usageKind === "estimated") assistant.usageLabel = "Token ước tính, quota ANGEL AI chưa đối soát";
          }
          updateAssistantBubble(assistant);
        }
        function finishStream() {
          var outcome = window.TriChatCore.finishSse(sse);
          assistant.status = outcome.status;
          if (outcome.status === "completed") {
            assistant.settlement = outcome.settlement === "SETTLED" ? "Quyết toán TRI USD: SETTLED" : "Quyết toán TRI USD: PENDING_RECONCILIATION";
            status.textContent = outcome.settlementMissing
              ? "Hoàn thành, nhưng quyết toán chưa được xác nhận. Quyết toán TRI USD: PENDING_RECONCILIATION."
              : "Hoàn thành. " + assistant.settlement + ".";
          } else if (outcome.status === "cancelled") {
            status.textContent = "Đã yêu cầu dừng. Nguồn tri thức có thể đã xử lý và tiêu hao hạn mức.";
          } else if (outcome.status === "failed") {
            assistant.error = safeError(outcome.reason, 0);
          } else {
            assistant.settlement = ""; assistant.usageLabel = "";
            assistant.error = "Kết nối bị gián đoạn hoặc sự kiện kết thúc không hợp lệ (" + outcome.reason + ").";
          }
          updateAssistantBubble(assistant);
        }
        function pump() {
          return reader.read().then(function (result) {
            if (result.done) {
              if (buffer.trim()) handleBlock(buffer);
              finishStream();
              return;
            }
            buffer += decoder.decode(result.value, { stream: true });
            var parts = buffer.split("\n\n");
            buffer = parts.pop() || "";
            parts.forEach(handleBlock);
            return pump();
          });
        }
        return pump();
      }).catch(function (err) {
        if (err && err.name === "AbortError") {
          assistant.status = "cancelled"; status.textContent = "Đã yêu cầu dừng. Nguồn tri thức có thể đã xử lý và tiêu hao hạn mức.";
        } else if (activeSse && activeSse.terminal === "done" && !activeSse.invalid) {
          assistant.status = "completed";
          assistant.settlement = activeSse.settlement === "SETTLED"
            ? "Quyết toán TRI USD: SETTLED"
            : "Quyết toán TRI USD: PENDING_RECONCILIATION";
          status.textContent = activeSse.settlement
            ? "Hoàn thành. " + assistant.settlement + "."
            : "Hoàn thành, nhưng quyết toán chưa được xác nhận. Quyết toán TRI USD: PENDING_RECONCILIATION.";
        } else {
          assistant.status = activeSse ? "interrupted" : "failed";
          assistant.settlement = ""; assistant.usageLabel = "";
          assistant.error = "Không kết nối được cổng TRI trên Preview.";
        }
      }).then(function () {
        loading = false; controller = null;
        updateAssistantBubble(assistant);
        thread.querySelectorAll("button[data-action]").forEach(function (button) { button.disabled = false; });
        updateComposer();
        var active = document.activeElement;
        if ((!active || active === document.body || active === send || active === stop) &&
            (!window.getSelection || !String(window.getSelection()))) input.focus();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault(); event.stopPropagation();
      var text = input.value.trim();
      if (!bootstrapped || !text || loading) return;
      messages.push({ id: uid(), role: "user", text: text, ts: Date.now(), status: "completed", settlement: "", error: "" });
      input.value = ""; updateComposer();
      sendTurn(messages.length - 1);
    }, true);

    thread.addEventListener("click", function (event) {
      var codeButton = event.target.closest("button[data-copy-code]");
      if (codeButton) {
        if (navigator.clipboard) navigator.clipboard.writeText(codeButton.dataset.copyCode || "").then(function () { status.textContent = "Đã sao chép code."; });
        return;
      }
      var button = event.target.closest("button[data-action]");
      if (!button || loading) return;
      var index = messages.findIndex(function (m) { return m.id === button.dataset.id; });
      if (index < 0) return;
      var message = messages[index];
      if (button.dataset.action === "copy") {
        var done = function () { status.textContent = "Đã sao chép nội dung."; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(message.text).then(done).catch(function () {
            status.textContent = "Trình duyệt chưa cho phép sao chép tự động.";
          });
        }
      } else if (button.dataset.action === "edit") {
        editingId = message.id; render(false);
      } else if (button.dataset.action === "cancel-edit") {
        editingId = null; render(false);
      } else if (button.dataset.action === "save-edit") {
        var row = button.closest(".tri-message");
        var editor = row ? row.querySelector(".tri-message-editor") : null;
        var revised = editor ? editor.value.trim() : "";
        if (!revised) return;
        var later = messages.length - index - 1;
        if (!window.confirm("Gửi lại câu hỏi đã sửa là một lượt gọi ANGEL AI mới và có thể tiêu hao hạn mức." + (later > 0 ? " " + later + " tin nhắn phía sau sẽ bị loại khỏi nhánh hiện tại." : "") + " Tri có chắc không?")) return;
        // Revised-turn behavior: keep history before this question, replace
        // this question and remove later turns so context stays coherent.
        message.text = revised; message.ts = Date.now(); message.status = "completed";
        messages = messages.slice(0, index + 1);
        editingId = null;
        status.textContent = "Đã sửa câu hỏi và gửi lại từ điểm này.";
        sendTurn(index);
      } else if (button.dataset.action === "regenerate") {
        var userIndex = index - 1;
        while (userIndex >= 0 && messages[userIndex].role !== "user") userIndex--;
        if (userIndex < 0) return;
        if (!window.confirm("Tạo lại là một lượt gọi ANGEL AI mới và có thể tiêu hao hạn mức. Tri có chắc không?")) return;
        messages = messages.slice(0, userIndex + 1);
        sendTurn(userIndex);
      } else if (button.dataset.action === "retry") {
        var retryUserIndex = message.role === "user" ? index : index - 1;
        while (retryUserIndex >= 0 && messages[retryUserIndex].role !== "user") retryUserIndex--;
        if (retryUserIndex < 0) return;
        var retryLater = messages.length - retryUserIndex - 1;
        if (!window.confirm("Thử lại là một lượt gọi ANGEL AI mới và có thể tiêu hao hạn mức." + (retryLater > 0 ? " " + retryLater + " tin nhắn phía sau sẽ bị loại khỏi nhánh hiện tại." : "") + " Tri có chắc không?")) return;
        messages = messages.slice(0, retryUserIndex + 1);
        sendTurn(retryUserIndex);
      }
    });
  });
})();
