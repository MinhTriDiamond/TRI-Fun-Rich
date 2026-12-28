// TRI chat frontend - Private Preview conversation experience.
// Production tri.fun.rich keeps controls disabled in markup; this script
// activates only on Preview/localhost. History is browser-local only.
(function () {
  "use strict";
  var host = location.hostname.toLowerCase();
  var isPreview = /^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host) ||
    host === "localhost" || host === "127.0.0.1";
  if (!isPreview) return;

  var STORAGE_KEY = "tri-chat-conversation-v1";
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
    var main = document.querySelector(".tri-chat-main");
    if (!form || !input || !send || !status || !thread) return;

    var messages = loadMessages();
    var controller = null;
    var loading = false;
    var editingId = null;

    input.disabled = false;
    if (newButton) newButton.disabled = false;
    if (deleteButton) deleteButton.disabled = false;
    status.textContent = "Preview riêng tư: sẵn sàng khi đã xác thực. Lịch sử chỉ lưu trên trình duyệt này.";
    render(true);
    updateComposer();

    function uid() {
      return "m-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    }
    function loadMessages() {
      try {
        var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(function (m) {
          return m && (m.role === "user" || m.role === "assistant") &&
            typeof m.text === "string";
        }).slice(-100).map(function (m) {
          return {
            id: String(m.id || uid()), role: m.role, text: m.text.slice(0, 12000),
            ts: Number(m.ts) || Date.now(), status: m.status || "completed",
            settlement: m.settlement || "", error: m.error || "",
          };
        });
      } catch (e) { return []; }
    }
    function saveMessages() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-100))); }
      catch (e) { status.textContent = "Không lưu được lịch sử trên trình duyệt này."; }
    }
    function nearBottom() {
      return thread.scrollHeight - thread.scrollTop - thread.clientHeight < 140;
    }
    function scrollToBottom(smooth) {
      thread.scrollTo({ top: thread.scrollHeight, behavior: smooth ? "smooth" : "auto" });
      if (scrollButton) scrollButton.hidden = true;
    }
    thread.addEventListener("scroll", function () {
      if (scrollButton) scrollButton.hidden = nearBottom();
    });
    if (scrollButton) scrollButton.addEventListener("click", function () { scrollToBottom(true); });

    function appendInline(parent, text) {
      var pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
      var last = 0, match;
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
        var token = match[0];
        if (token.indexOf("**") === 0) {
          var strong = document.createElement("strong");
          strong.textContent = token.slice(2, -2); parent.appendChild(strong);
        } else if (token.charAt(0) === "`") {
          var code = document.createElement("code");
          code.textContent = token.slice(1, -1); parent.appendChild(code);
        } else {
          var split = token.indexOf("](");
          var link = document.createElement("a");
          link.textContent = token.slice(1, split);
          link.href = token.slice(split + 2, -1);
          link.target = "_blank"; link.rel = "noopener noreferrer";
          parent.appendChild(link);
        }
        last = match.index + token.length;
      }
      if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
    }
    function renderMarkdown(container, text) {
      container.textContent = "";
      var lines = String(text || "").split("\n");
      var list = null, listType = "";
      function closeList() { list = null; listType = ""; }
      lines.forEach(function (line) {
        var bullet = line.match(/^\s*[-*]\s+(.+)$/);
        var numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
        if (bullet || numbered) {
          var type = bullet ? "ul" : "ol";
          if (!list || listType !== type) {
            list = document.createElement(type); listType = type; container.appendChild(list);
          }
          var item = document.createElement("li");
          appendInline(item, (bullet || numbered)[1]); list.appendChild(item);
          return;
        }
        closeList();
        if (!line.trim()) return;
        var paragraph = document.createElement("p");
        appendInline(paragraph, line); container.appendChild(paragraph);
      });
      if (!container.childNodes.length) container.textContent = text || "";
    }
    function timeLabel(ts) {
      try { return new Date(ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); }
      catch (e) { return ""; }
    }
    function actionButton(label, action, id) {
      var button = document.createElement("button");
      button.type = "button"; button.textContent = label;
      button.dataset.action = action; button.dataset.id = id;
      button.disabled = loading;
      return button;
    }
    function render(forceBottom) {
      var wasNearBottom = nearBottom();
      thread.textContent = "";
      if (main) main.classList.toggle("has-conversation", messages.length > 0);
      if (!messages.length) {
        var empty = document.createElement("div");
        empty.className = "tri-chat-empty";
        empty.textContent = "Cuộc trò chuyện sẽ hiện tại đây. Tri có thể cuộn lại, sửa câu hỏi, tạo lại câu trả lời và tiếp tục theo ngữ cảnh.";
        thread.appendChild(empty);
      }
      messages.forEach(function (message, index) {
        var row = document.createElement("article");
        row.className = "tri-message tri-message-" + message.role;
        row.dataset.id = message.id;
        var meta = document.createElement("div");
        meta.className = "tri-message-meta";
        meta.textContent = (message.role === "user" ? "Tri" : "TRI - Triumph") +
          " · " + timeLabel(message.ts) +
          (message.settlement ? " · " + message.settlement : "") +
          (message.status === "failed" ? " · Chưa hoàn thành" : "") +
          (message.status === "cancelled" ? " · Đã dừng" : "");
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
          if (message.status === "failed" || message.status === "cancelled") {
            actions.appendChild(actionButton("Thử lại", "retry", message.id));
          }
          row.appendChild(actions);
        }
        thread.appendChild(row);
      });
      saveMessages();
      if (forceBottom || wasNearBottom) scrollToBottom(false);
      else if (scrollButton) scrollButton.hidden = false;
    }
    function updateComposer() {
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
    if (stop) stop.addEventListener("click", function () { if (controller) controller.abort(); });
    if (newButton) newButton.addEventListener("click", function () {
      if (loading) return;
      messages = []; editingId = null; render(true);
      status.textContent = "Đã bắt đầu cuộc trò chuyện mới.";
      input.focus();
    });
    if (deleteButton) deleteButton.addEventListener("click", function () {
      if (loading || !messages.length) return;
      if (!window.confirm("Xóa toàn bộ cuộc trò chuyện lưu trên trình duyệt này?")) return;
      messages = []; editingId = null;
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      render(true); status.textContent = "Đã xóa cuộc trò chuyện trên trình duyệt này.";
    });

    function contextBefore(index) {
      var selected = messages.slice(0, index)
        .filter(function (m) { return m.text.trim() && m.status !== "failed"; })
        .slice(-MAX_CONTEXT_MESSAGES);
      var text = selected.map(function (m) {
        return (m.role === "user" ? "Tri" : "TRI") + ": " + m.text;
      }).join("\n\n");
      return text.length > MAX_CONTEXT_CHARS ? text.slice(-MAX_CONTEXT_CHARS) : text;
    }
    function safeError(reason, httpStatus) {
      if (httpStatus === 401) return "Chưa xác thực: cần đăng nhập Cloudflare Access.";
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
      if (!user || loading) return Promise.resolve();
      var context = contextBefore(userIndex);
      var assistant = {
        id: uid(), role: "assistant", text: "", ts: Date.now(),
        status: "streaming", settlement: "", error: "",
      };
      messages.splice(userIndex + 1, 0, assistant);
      loading = true; controller = new AbortController();
      status.textContent = "TRI đang xử lý...";
      render(true); updateComposer();
      var idempotencyKey = "chat-" + Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2, 12);
      return fetch("/api/chat", {
        method: "POST", signal: controller.signal,
        headers: { "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({ message: user.text, context: context }),
      }).then(function (response) {
        if (!response.ok || !response.body) {
          return response.text().then(function (text) {
            var reason = "";
            try { reason = JSON.parse(text || "{}").reason || ""; } catch (e) {}
            assistant.status = "failed"; assistant.error = safeError(reason, response.status);
            status.textContent = assistant.error;
          });
        }
        status.textContent = "Đã xác thực. TRI đang phản hồi...";
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = "";
        function handleBlock(block) {
          var eventName = "message", data = "";
          block.split("\n").forEach(function (line) {
            if (line.indexOf("event:") === 0) eventName = line.slice(6).trim();
            if (line.indexOf("data:") === 0) data += line.slice(5).trim();
          });
          var parsed = {};
          try { parsed = JSON.parse(data || "{}"); } catch (e) {}
          if (eventName === "delta") {
            assistant.text += parsed.text || ""; render(false);
          } else if (eventName === "done") {
            assistant.status = "completed"; status.textContent = "Hoàn thành.";
          } else if (eventName === "cancelled") {
            assistant.status = "cancelled"; status.textContent = "Đã dừng phản hồi.";
          } else if (eventName === "error") {
            var reason = /^[a-z0-9][a-z0-9_-]{0,79}$/.test(parsed.reason || "") ? parsed.reason : "provider-error";
            assistant.status = "failed"; assistant.error = safeError(reason, 0);
            status.textContent = assistant.error;
          } else if (eventName === "settlement") {
            assistant.settlement = parsed.settlement || "";
            if (assistant.status === "streaming") {
              assistant.status = assistant.text ? "completed" : "failed";
            }
            status.textContent = (assistant.status === "completed" ? "Hoàn thành." : status.textContent) +
              (assistant.settlement ? " Quyết toán: " + assistant.settlement + "." : "");
          }
          render(false);
        }
        function pump() {
          return reader.read().then(function (result) {
            if (result.done) {
              if (buffer.trim()) handleBlock(buffer);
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
          assistant.status = "cancelled"; status.textContent = "Đã dừng phản hồi.";
        } else {
          assistant.status = "failed";
          assistant.error = "Không kết nối được cổng TRI trên Preview.";
          status.textContent = assistant.error;
        }
      }).then(function () {
        loading = false; controller = null;
        render(false); updateComposer(); input.focus();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault(); event.stopPropagation();
      var text = input.value.trim();
      if (!text || loading) return;
      messages.push({ id: uid(), role: "user", text: text, ts: Date.now(), status: "completed", settlement: "", error: "" });
      input.value = ""; updateComposer();
      sendTurn(messages.length - 1);
    }, true);

    thread.addEventListener("click", function (event) {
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
        messages = messages.slice(0, userIndex + 1);
        sendTurn(userIndex);
      } else if (button.dataset.action === "retry") {
        var retryUserIndex = message.role === "user" ? index : index - 1;
        while (retryUserIndex >= 0 && messages[retryUserIndex].role !== "user") retryUserIndex--;
        if (retryUserIndex < 0) return;
        messages = messages.slice(0, retryUserIndex + 1);
        sendTurn(retryUserIndex);
      }
    });
  });
})();
