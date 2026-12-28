// TRI chat frontend - Layer 2A Integration.
// Enabled ONLY on private Preview hostnames. Production tri.fun.rich
// keeps the input disabled in markup and this script does nothing.
// States reflect real SSE events from POST /api/chat; no fixed mock
// state in the integrated path.
(function () {
  "use strict";
  var host = location.hostname.toLowerCase();
  var isPreview =
    /^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host) ||
    host === "localhost" || host === "127.0.0.1";
  if (!isPreview) return;

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.querySelector(".tri-chat-box");
    var input = document.getElementById("triChatInput");
    var send = form ? form.querySelector(".tri-chat-send") : null;
    var status = document.getElementById("triChatStatus");
    var output = document.getElementById("triChatOutput");
    var stop = document.getElementById("triChatStop");
    if (!form || !input || !send || !status || !output) return;

    input.disabled = false;
    send.disabled = false;
    status.textContent = "Preview riêng tư: sẵn sàng khi đã xác thực.";
    var controller = null;

    function setState(text) { status.textContent = text; }

    if (stop) {
      stop.addEventListener("click", function () {
        if (controller) controller.abort();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var message = input.value.trim();
      if (!message) return;
      controller = new AbortController();
      if (stop) stop.hidden = false;
      output.textContent = "";
      setState("TRI đang xử lý...");
      var idempotencyKey =
        "chat-" + Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2, 12);
      fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "content-type": "application/json",
          "idempotency-key": idempotencyKey,
        },
        body: JSON.stringify({ message: message }),
      }).then(function (response) {
        if (!response.ok || !response.body) {
          return response.text().then(function (text) {
            var reason = "";
            try { reason = JSON.parse(text || "{}").reason || ""; } catch (e) {}
            setState(response.status === 401
              ? "Chưa xác thực: cần đăng nhập Cloudflare Access."
              : reason === "emergency-stop"
                ? "Emergency Stop đang bật: lượt gọi mới đã bị chặn, chưa gọi nhà cung cấp."
                : reason === "integrated-gateway-not-configured"
                  ? "Chưa mở: cổng tích hợp chưa cấu hình trên Preview này."
                  : "Lượt gọi bị chặn an toàn: " + (reason || ("HTTP " + response.status)) + ".");
            if (stop) stop.hidden = true;
          });
        }
        setState("Đã xác thực. TRI đang xử lý...");
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = "";
        function handleBlock(block) {
          var eventName = "message";
          var data = "";
          block.split("\n").forEach(function (line) {
            if (line.indexOf("event:") === 0) eventName = line.slice(6).trim();
            if (line.indexOf("data:") === 0) data += line.slice(5).trim();
          });
          var parsed = {};
          try { parsed = JSON.parse(data || "{}"); } catch (e) { parsed = {}; }
          if (eventName === "delta") {
            setState("TRI đang phản hồi...");
            output.textContent += parsed.text || "";
          } else if (eventName === "done") {
            setState("Hoàn thành.");
          } else if (eventName === "cancelled") {
            setState("Đã dừng.");
          } else if (eventName === "error") {
            var reason = /^[a-z0-9][a-z0-9_-]{0,79}$/.test(parsed.reason || "")
              ? parsed.reason : "provider-error";
            var detail = reason.indexOf("angel-ai-http-401") === 0 ||
                reason.indexOf("angel-ai-http-403") === 0
              ? "ANGEL AI chưa chấp nhận key"
              : reason.indexOf("angel-ai-http-429") === 0
                ? "ANGEL AI đã chạm giới hạn lượt"
                : reason.indexOf("angel-ai-http-402") === 0
                  ? "ANGEL AI cần kiểm tra tín dụng"
                  : /^angel-ai-http-5\d\d/.test(reason)
                    ? "ANGEL AI đang lỗi phía máy chủ"
                    : reason === "angel-ai-empty-response"
                      ? "ANGEL AI trả về phản hồi rỗng"
                      : reason === "angel-ai-request-failed"
                        ? "Không kết nối được ANGEL AI"
                        : reason === "provider-timeout"
                          ? "Lượt gọi quá thời gian chờ"
                          : "Chưa ghi nhận phản hồi hoàn chỉnh";
            setState("Lượt gọi thất bại: " + detail + " (" + reason + ").");
          } else if (eventName === "settlement") {
            status.textContent += " Quyết toán: " + (parsed.settlement || "");
            if (stop) stop.hidden = true;
          }
        }
        function pump() {
          return reader.read().then(function (result) {
            if (result.done) {
              if (buffer.trim()) handleBlock(buffer);
              if (stop) stop.hidden = true;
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
        if (err && err.name === "AbortError") setState("Đã dừng.");
        else setState("Không kết nối được cổng TRI trên Preview.");
        if (stop) stop.hidden = true;
      });
    }, true);
  });
})();
