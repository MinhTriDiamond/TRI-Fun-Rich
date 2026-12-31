// TRI Admin Control Panel - flexible hybrid routing.
// Owner-only Preview and production Admin. Access auth gates the API.
// Toggles never grant keys/budget/real-call permission: locked items
// stay disabled until server-side configured + approved facts pass.
(function () {
  "use strict";
  var host = location.hostname.toLowerCase();
  var isPreview =
    /^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host) ||
    host === "tri.fun.rich" || host === "tri-fun-rich.pages.dev" ||
    host === "localhost" || host === "127.0.0.1";
  if (!isPreview) return;

  document.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("triAdminControl");
    if (!root) return;
    root.hidden = false;
    var state = { control: null, emergency: null, budget: null, layer2b: null, angelAi: null, providerPackage: null, checkpoint: null, providerTestResults: [] };

    function esc(v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    // In-page confirmation: native confirm() can be auto-cancelled by
    // browser automation and some embedded clients, which made the
    // one-tap ANGEL activation silently do nothing.
    function confirmModal(options) {
      return new Promise(function (resolve) {
        var previousFocus = document.activeElement;
        var overlay = document.createElement("div");
        overlay.className = "tri-confirm-overlay";
        overlay.innerHTML =
          '<div class="tri-confirm-dialog" role="dialog" aria-modal="true" ' +
          'aria-labelledby="triConfirmTitle" aria-describedby="triConfirmBody">' +
          '<h3 id="triConfirmTitle">' + esc(options.title) + "</h3>" +
          '<p id="triConfirmBody">' + esc(options.body) + "</p>" +
          '<div class="tri-confirm-actions">' +
          '<button type="button" class="tri-confirm-cancel">' +
          esc(options.cancelLabel || "Hủy - Cancel") + "</button>" +
          '<button type="button" class="tri-confirm-ok">' +
          esc(options.okLabel || "OK") + "</button></div></div>";
        document.body.appendChild(overlay);
        var ok = overlay.querySelector(".tri-confirm-ok");
        var cancel = overlay.querySelector(".tri-confirm-cancel");
        function finish(value) {
          document.removeEventListener("keydown", onKey, true);
          overlay.remove();
          if (previousFocus && previousFocus.focus) previousFocus.focus();
          resolve(value);
        }
        function onKey(event) {
          if (event.key === "Escape") { event.preventDefault(); finish(false); }
          if (event.key === "Tab") {
            var first = cancel, last = ok;
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault(); last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault(); first.focus();
            }
          }
        }
        ok.addEventListener("click", function () { finish(true); });
        cancel.addEventListener("click", function () { finish(false); });
        overlay.addEventListener("click", function (event) {
          if (event.target === overlay) finish(false);
        });
        document.addEventListener("keydown", onKey, true);
        ok.focus();
      });
    }
    function statusOf(item, draftEnabled) {
      if (!item.configured) return "Chưa cấu hình - Not configured";
      if (!item.approved) return "Đã cấu hình, chờ kích hoạt gói - Configured, awaiting package activation";
      if (typeof draftEnabled === "boolean" && draftEnabled !== item.enabled) {
        return draftEnabled ?
          "Bản nháp: bật, chưa lưu - Draft on, not saved" :
          "Bản nháp: tắt, chưa lưu - Draft off, not saved";
      }
      return item.enabled ? "Đã lưu: đang bật - Saved: on" : "Đã lưu: đang tắt - Saved: off";
    }
    function savedItem(kind, key) {
      if (!state.control) return null;
      return kind === "provider" ?
        state.control.providers.find(function (x) { return x.provider === key; }) :
        state.control.models.find(function (x) {
          return x.provider + "/" + x.model === key;
        });
    }
    function refreshDraftState() {
      var dirty = false;
      root.querySelectorAll("input[data-kind]").forEach(function (input) {
        var item = savedItem(input.dataset.kind, input.dataset.key);
        if (!item) return;
        if (input.checked !== item.enabled) dirty = true;
        var label = input.closest(".tri-toggle");
        var status = label && label.querySelector("[data-status]");
        if (status) status.textContent = statusOf(item, input.checked);
      });
      root.querySelectorAll("select[data-role]").forEach(function (select) {
        var item = savedItem("model", select.dataset.role);
        if (item && select.value !== item.role) dirty = true;
      });
      var message = document.getElementById("triControlMessage");
      if (message && dirty) {
        message.textContent =
          "Có thay đổi bản nháp chưa lưu. Bấm Lưu thay đổi có phê duyệt để áp dụng.";
      }
      return dirty;
    }
    function toggle(kind, key, item) {
      var locked = !item.configured || !item.approved;
      return '<label class="tri-toggle">' +
        '<input type="checkbox" data-kind="' + kind + '" data-key="' + esc(key) + '"' +
        (item.enabled ? " checked" : "") + (locked ? " disabled" : "") + ">" +
        '<span class="tri-toggle-track" aria-hidden="true"></span>' +
        '<span>' + esc(item.labelVi) + " - " + esc(item.labelEn) +
        '<small data-status>' + esc(statusOf(item)) + "</small></span></label>";
    }
    function render(message) {
      if (!state.control) {
        root.innerHTML = "<h3>Bảng điều khiển bộ não TRI - TRI Brain Control</h3>" +
          "<p>" + esc(message || "Đang tải trạng thái...") + "</p>";
        return;
      }
      var c = state.control;
      var angelProvider = c.providers.find(function (p) { return p.provider === "angel-ai"; });
      var angelModel = c.models.find(function (m) {
        return m.provider === "angel-ai" && m.model === "angel-ai";
      });
      var angelReady = Boolean(angelProvider && angelModel &&
        angelProvider.configured && angelProvider.approved &&
        angelModel.configured && angelModel.approved);
      var angelActive = Boolean(angelReady && angelProvider.enabled &&
        angelModel.enabled && angelModel.role === "primary");
      var html = "<h3>Bảng điều khiển bộ não TRI - TRI Brain Control</h3>" +
        "<p>Phiên bản cấu hình - Config version: <strong>" + c.version + "</strong> · " +
        "Phê duyệt - Approval: " + esc(c.approvalId) + "</p>" +
        "<section><h4>ANGEL AI</h4><p>" +
        (angelActive ?
          "ANGEL AI đang là nguồn chính của TRI. ANGEL AI is TRI primary source." :
          angelReady ?
            "ANGEL AI đã cấu hình và được phê duyệt nhưng chưa là nguồn chính. Bấm nút dưới đây để bật an toàn, có phê duyệt, audit và rollback." :
            "ANGEL AI chưa nhận được khóa phía máy chủ. Ba nguồn Gemini, OpenAI và Muse vẫn kích hoạt riêng được ở nút ngay dưới đây.") +
        "</p>" +
        (state.angelAi && state.angelAi.quota ?
          "<p>Hạn mức TRI - TRI quota: <strong>" +
          state.angelAi.quota.dailyUsed + "/" + state.angelAi.quota.dailyCap +
          " lượt hôm nay - today · " + state.angelAi.quota.monthlyUsed + "/" +
          state.angelAi.quota.monthlyCap + " lượt tháng này - this month</strong></p>" : "") +
        (state.emergency && state.emergency.stopped ?
          "<p><strong>Dừng khẩn cấp đang bật.</strong> Bật ANGEL AI không tự mở Emergency Stop.</p>" : "") +
        (angelReady && !angelActive ?
          '<button type="button" class="tri-activate-angel">Bật ANGEL AI cho TRI - Activate ANGEL AI</button>' : "") +
        "</section>" +

        (state.providerPackage ? "<section><h4>Gemini · OpenAI · Muse</h4>" +
          (!state.providerPackage.activated ?
            '<p><button type="button" id="triActivateProviderPackage" style="font-size:1.05rem;font-weight:700;padding:0.8rem 1.1rem;border-radius:999px"' +
            (state.providerPackage.ready ? "" : " disabled") +
            '>Kích hoạt ba nguồn - Activate three sources</button></p>' : "") +
          (state.checkpoint && !state.checkpoint.ready ?
            "<p><strong>Checkpoint chưa sẵn sàng:</strong> " +
            esc(state.checkpoint.reason || "audit-checkpoint-unavailable") + "</p>" : "") +
          "<p>" +
          (state.providerPackage.activated ?
            angelActive ? "Đã kích hoạt ba nguồn chuyên biệt. ANGEL AI vẫn là nguồn chính; không fallback tự động, không retry tự động." : "Đã kích hoạt ba nguồn. Muse Ember 1.1 là nguồn chính tạm thời, Gemini và OpenAI là nguồn chuyên biệt; không fallback tự động, không retry tự động." :
            state.providerPackage.ready ?
              "Sẵn sàng kích hoạt một chạm. Mỗi nguồn tối đa 0,50 USD/ngày và 10 USD/tháng trong TRI Brain." :
              "Chưa sẵn sàng: " + esc((state.providerPackage.blockers || []).join(", ") || "kiểm tra gateway token và khai báo phía máy chủ") + ".") +
          "</p>" +
          (state.providerPackage.routes || []).map(function (route) {
            var budget = (state.providerPackage.providerBudgets || {})[route.provider] || {};
            var testLabel = {
              "google-gemini": "Kiểm thử riêng Gemini - Test Gemini only",
              "openai": "Kiểm thử riêng OpenAI - Test OpenAI only",
              "meta-model-api": "Kiểm thử riêng Muse - Test Muse only"
            }[route.provider] || ("Kiểm thử riêng " + route.label);
            return "<p><strong>" + esc(route.label) + "</strong> · " + esc(route.model) +
              "<br>Đã dùng hôm nay: " + Number(budget.dailySpentUsd || 0).toFixed(6) +
              " USD · Tháng này: " + Number(budget.monthlySpentUsd || 0).toFixed(6) +
              " USD · Trần: 0,50 USD/ngày, 10 USD/tháng" +
              (state.providerPackage.activated ?
                '<br><button type="button" class="tri-test-provider" data-provider="' +
                esc(route.provider) + '">' + esc(testLabel) + "</button>" : "") +
              "</p>";
          }).join("") +
          (state.providerPackage.activated ?
            '<button type="button" id="triTestProviderPackage">Kiểm thử ba nguồn, mỗi nguồn một lượt - Test three sources</button>' : "") +
          (state.providerTestResults.length ?
            "<div>" + state.providerTestResults.map(function (result) {
              return "<p><strong>" + esc(result.label) + ":</strong> " + esc(result.text) + "</p>";
            }).join("") + "</div>" : "") +
          "</section>" : "") +
        (state.layer2b ? "<section><h4>Layer 2B - TRI First Conversation</h4>" +
          "<p>" + (state.layer2b.activated ?
            "Đã kích hoạt Muse Spark 1.3 trên Private Preview. Activated." :
            state.layer2b.ready ?
              "Sẵn sàng kích hoạt một chạm: Muse Spark 1.3, ngân sách 0,50 USD/ngày và 10 USD/tháng, System Instructions v4. Ready for one-touch activation." :
              "Chưa sẵn sàng kích hoạt. Kiểm tra khóa phía máy chủ và cấu hình Preview. Not ready.") +
          "</p><p><small>ANGEL AI Knowledge: HOLD - thiết kế read-only, chưa gắn khóa hoặc công cụ. Read-only design hold.</small></p>" +
          (state.layer2b.ready ?
            '<button type="button" id="triActivateLayer2B">Kích hoạt Layer 2B một chạm - Activate Layer 2B</button>' : "") +
          "</section>" : "") +
        "<p>Ngân sách - Budget: " + state.budget.dailyCapUsd + " USD/ngày - day · " +
        state.budget.monthlyCapUsd + " USD/tháng - month · phiên bản - version " +
        state.budget.budgetVersion + "</p>" +
        "<h4>Nhà cung cấp - Providers</h4>" +
        c.providers.map(function (p) {
          return toggle("provider", p.provider, p) +
            (p.provider === "angel-ai" && angelReady && !angelActive ?
              '<button type="button" class="tri-activate-angel tri-activate-angel-inline">' +
              "Bật ANGEL AI làm nguồn chính - Activate as primary</button>" : "");
        }).join("") +
        "<h4>Mô hình và định tuyến - Models and routing</h4>" +
        c.models.map(function (m) {
          var key = m.provider + "/" + m.model;
          var locked = !m.configured || !m.approved;
          return '<div class="tri-model-row">' + toggle("model", key, m) +
            '<label>Vai trò - Role <select data-role="' + esc(key) + '"' +
            (locked ? " disabled" : "") + ">" +
            ["primary", "fallback", "specialist", "off"].map(function (role) {
              return '<option value="' + role + '"' +
                (m.role === role ? " selected" : "") + ">" + role + "</option>";
            }).join("") + "</select></label></div>";
        }).join("") +
        '<label class="tri-toggle"><input type="checkbox" id="triFallbackEnabled" disabled>' +
        '<span class="tri-toggle-track" aria-hidden="true"></span>' +
        "<span>Dự phòng tự động - Automatic fallback<small>Khóa cứng trong pilot - Hard-locked in pilot</small></span></label>" +
        '<label class="tri-toggle"><input type="checkbox" id="triEmergencyStop"' +
        (state.emergency && state.emergency.stopped ? " checked" : "") + ">" +
        '<span class="tri-toggle-track" aria-hidden="true"></span>' +
        "<span>Dừng khẩn cấp - Emergency Stop<small>Chặn lượt gọi mới ngay - Blocks new calls</small></span></label>" +
        '<div class="tri-admin-actions">' +
        '<button type="button" id="triControlSave">Lưu thay đổi có phê duyệt - Save approved change</button>' +
        '<button type="button" id="triControlRollback">Quay lui phiên bản trước - Rollback</button></div>' +
        '<p id="triControlMessage" role="status" aria-live="polite">' +
        esc(message || "") + "</p>" +
        "<p><small>Nút gạt không tự cấp khóa, ngân sách hay quyền gọi thật. " +
        "Toggles never grant keys, budget, or real-call permission.</small></p>";
      root.innerHTML = html;
      var packageButton = document.getElementById("triActivateProviderPackage");
      if (packageButton) packageButton.addEventListener("click", activateProviderPackage);
      var packageTestButton = document.getElementById("triTestProviderPackage");
      if (packageTestButton) packageTestButton.addEventListener("click", testProviderPackage);
      root.querySelectorAll(".tri-test-provider").forEach(function (button) {
        button.addEventListener("click", function () {
          var route = (state.providerPackage.routes || []).find(function (item) {
            return item.provider === button.dataset.provider;
          });
          if (route) testSingleProvider(route);
        });
      });
      var activateButton = document.getElementById("triActivateLayer2B");
      if (activateButton) activateButton.addEventListener("click", activateLayer2B);
      root.querySelectorAll(".tri-activate-angel").forEach(function (button) {
        button.addEventListener("click", function () { activateAngelAi(); });
      });
      root.querySelectorAll("input[data-kind]").forEach(function (input) {
        input.addEventListener("change", function () {
          var isAngel = input.dataset.key === "angel-ai" ||
            input.dataset.key === "angel-ai/angel-ai";
          if (isAngel && input.checked && !angelActive) {
            activateAngelAi(input);
            return;
          }
          refreshDraftState();
        });
      });
      root.querySelectorAll("select[data-role]").forEach(function (select) {
        select.addEventListener("change", refreshDraftState);
      });
      document.getElementById("triControlSave").addEventListener("click", save);
      document.getElementById("triControlRollback").addEventListener("click", rollback);
      document.getElementById("triEmergencyStop").addEventListener("change", emergency);
    }
    function collect() {
      var config = JSON.parse(JSON.stringify(state.control));
      root.querySelectorAll("input[data-kind]").forEach(function (input) {
        if (input.dataset.kind === "provider") {
          var p = config.providers.find(function (x) { return x.provider === input.dataset.key; });
          if (p) p.enabled = input.checked;
        } else {
          var m = config.models.find(function (x) {
            return x.provider + "/" + x.model === input.dataset.key;
          });
          if (m) m.enabled = input.checked;
        }
      });
      root.querySelectorAll("select[data-role]").forEach(function (select) {
        var m = config.models.find(function (x) {
          return x.provider + "/" + x.model === select.dataset.role;
        });
        if (m) m.role = select.value;
      });
      config.fallbackEnabled = false;
      return config;
    }
    function post(body) {
      return fetch("/api/brain/admin-control", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }).then(async function (r) {
        var result = await r.json().catch(function () { return null; });
        if (!result || typeof result !== "object") {
          return { ok: false, reason: "admin-api-http-" + r.status };
        }
        if (!r.ok && result.ok !== false) result.ok = false;
        result.httpStatus = r.status;
        return result;
      });
    }
    function resultReason(result) {
      var blockers = result && Array.isArray(result.blockers) && result.blockers.length ?
        " (" + result.blockers.join(", ") + ")" : "";
      return ((result && result.reason) || "unknown") + blockers +
        (result && result.httpStatus ? " · HTTP " + result.httpStatus : "");
    }
    function createApproval(scope, configVersion, config) {
      var approvalId = scope + "-v" + configVersion + "-" + Date.now().toString(36);
      return post({
        action: "create-approval", approvalId: approvalId, scope: scope,
        configVersion: configVersion, config: config || undefined,
      }).then(function (result) {
        if (!result.ok) throw new Error(result.reason || "approval-rejected");
        return approvalId;
      });
    }

    async function activateProviderPackage() {
      if (!await confirmModal({
        title: "Kích hoạt ba nguồn? - Activate three sources?",
        body: "Gemini 3.5 Flash-Lite, GPT-6 Luna và Muse Ember 1.1 trong môi trường hiện tại. " +
          "Mỗi nguồn tối đa 0,50 USD/ngày và 10 USD/tháng. ANGEL AI là nguồn riêng và không chặn gói này.",
        okLabel: "OK - Kích hoạt",
      })) return;
      post({ action: "activate-provider-package", confirmProviderPackage: true })
        .then(function (result) {
          if (result.ok) {
            state.control = result.control;
            state.budget = result.budget || state.budget;
            state.providerPackage = result.providerPackage;
            render("Ba nguồn đã kích hoạt. Tri bấm kiểm thử riêng Muse để kiểm tra một lượt tối thiểu nhé.");
          } else {
            if (result.control) state.control = result.control;
            if (result.budget) state.budget = result.budget;
            var message = "Kích hoạt ba nguồn chưa thành công: " + resultReason(result);
            render(message);
            load(message);
          }
        }).catch(function () {
          var message = "Kích hoạt ba nguồn chưa thành công: không kết nối được API admin production.";
          render(message);
          load(message);
        });
    }
    function providerTestCost(model, usage) {
      var prices = {
        "gemini-3.5-flash-lite": [0.30, 0.03, 2.50, 0],
        "gpt-6-luna": [0.10, 0.01, 0.50, 0.25],
        "muse-ember-1.1": [0.07, 0.002, 0.35, 0]
      }[model];
      if (!prices || !usage || usage.usageVerification === "unverified" ||
          usage.settlement === "PENDING_RECONCILIATION" ||
          Number(usage.unclassifiedBillableTokens || 0) > 0) return null;
      var input = Number(usage.inputTokens || 0);
      var cached = Number(usage.cachedInputTokens || 0);
      var cacheWrite = Number(usage.cacheWriteTokens || 0);
      var output = Number(usage.outputTokens || 0);
      return ((input - cached - cacheWrite) * prices[0] + cached * prices[1] +
        output * prices[2] + cacheWrite * prices[3]) / 1000000;
    }
    async function testOneProvider(route, historyPartition) {
      var response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: "Trả lời đúng một từ: TRI",
          context: "",
          historyPartition: historyPartition,
          model: route.model,
          maxOutputTokens: 256,
          idempotencyKey: "provider-test-" + route.model + "-" + Date.now().toString(36)
        })
      });
      var text = await response.text();
      var answer = "";
      var usage = null;
      var settlement = "";
      var errorReason = "";
      text.split(/\r?\n/).forEach(function (line) {
        if (!line.startsWith("data:")) return;
        try {
          var data = JSON.parse(line.slice(5).trim());
          if (data.text) answer += data.text;
          if (data.usage) usage = data.usage;
          if (data.settlement) settlement = data.settlement;
          if (data.reason) errorReason = data.reason;
        } catch (e) {}
      });
      if (!response.ok || errorReason || !answer) {
        var reason = errorReason;
        if (!reason) {
          try { reason = JSON.parse(text).reason || ""; } catch (e) {}
        }
        return { label: route.label, text: "Chưa đạt - " + (reason || ("HTTP " + response.status)) };
      }
      var cost = providerTestCost(route.model, usage);
      return {
        label: route.label,
        text: "Đạt - trả lời: " + answer.trim().slice(0, 120) +
          " · input " + (usage ? usage.inputTokens : "-") +
          " token · output " + (usage ? usage.outputTokens : "-") +
          " token · chi phí tính theo giá đã khóa " +
          (cost === null ? "-" : cost.toFixed(6) + " USD") +
          " · settlement " + (settlement || "-") +
          " · request " + (usage ? usage.providerRequestId : "-")
      };
    }
    async function testSingleProvider(route) {
      if (!await confirmModal({
        title: "Kiểm thử riêng " + route.label + "? - Test one source?",
        body: "TRI Brain sẽ gọi riêng " + route.label + " đúng một lượt tối thiểu. " +
          "Không gọi hai nguồn còn lại, không retry, không fallback. " +
          "Trần 0,50 USD/ngày và 10 USD/tháng vẫn áp dụng.",
        okLabel: "OK - Kiểm thử riêng",
      })) return;
      state.providerTestResults = [{ label: route.label, text: "Đang kiểm thử một lượt..." }];
      render();
      try {
        var sessionResponse = await fetch("/api/chat/session", {
          headers: { accept: "application/json" }
        });
        var session = await sessionResponse.json();
        if (!session.ok || !session.historyPartition) throw new Error("session");
        state.providerTestResults = [await testOneProvider(route, session.historyPartition)];
        load();
      } catch (e) {
        state.providerTestResults = [{ label: route.label, text: "Chưa chạy được do phiên đăng nhập hoặc kết nối Preview." }];
        render();
      }
    }
    async function testProviderPackage() {
      if (!await confirmModal({
        title: "Kiểm thử ba nguồn? - Test three sources?",
        body: "TRI Brain sẽ gọi Gemini, OpenAI và Muse, mỗi nguồn đúng một lượt tối thiểu, tuần tự. Không retry, không fallback.",
        okLabel: "OK - Kiểm thử",
      })) return;
      state.providerTestResults = [{ label: "Đang kiểm thử", text: "Chạy tuần tự từng nguồn..." }];
      render();
      try {
        var sessionResponse = await fetch("/api/chat/session", {
          headers: { accept: "application/json" }
        });
        var session = await sessionResponse.json();
        if (!session.ok || !session.historyPartition) throw new Error("session");
        var results = [];
        var routes = state.providerPackage.routes || [];
        for (var i = 0; i < routes.length; i++) {
          results.push(await testOneProvider(routes[i], session.historyPartition));
          state.providerTestResults = results.slice();
          render("Đang kiểm thử tuần tự, không retry và không fallback.");
        }
        state.providerTestResults = results;
        load();
      } catch (e) {
        state.providerTestResults = [{ label: "Kiểm thử", text: "Chưa chạy được do phiên đăng nhập hoặc kết nối Preview." }];
        render();
      }
    }
    async function activateLayer2B() {
      if (!await confirmModal({
        title: "Kích hoạt Layer 2B? - Activate Layer 2B?",
        body: "Muse Spark 1.3, ngân sách 0,50 USD/ngày và 10 USD/tháng, chỉ Private Preview.",
        okLabel: "OK - Kích hoạt",
      })) return;
      post({ action: "activate-layer2b", confirmLayer2B: true })
        .then(function (result) {
          if (result.ok) {
            state.control = result.control;
            state.budget = result.budget;
            state.layer2b = result.layer2b;
            render("Layer 2B đã kích hoạt. Tri gửi lời chào đầu tiên trong khung chat nhé.");
          } else {
            render("Kích hoạt Layer 2B bị từ chối: " + resultReason(result));
            load();
          }
        }).catch(function () {
          render("Không kết nối được API admin Preview.");
        });
    }
    async function activateAngelAi(sourceInput) {
      if (!await confirmModal({
        title: "Bật ANGEL AI cho TRI? - Activate ANGEL AI?",
        body: "ANGEL AI sẽ là nguồn chính của TRI, Simulation sẽ tắt. " +
          "Gemini, OpenAI và Muse đang bật sẽ giữ vai trò nguồn chuyên biệt. " +
          "Hạn mức TRI 50 lượt/ngày và 1.000 lượt/tháng. " +
          "Emergency Stop không tự thay đổi.",
        okLabel: "OK - Bật ANGEL AI",
      })) {
        if (sourceInput) sourceInput.checked = false;
        refreshDraftState();
        return;
      }
      var paidSpecialistProviders = new Set([
        "google-gemini", "openai", "meta-model-api",
      ]);
      var paidSpecialistModels = new Set([
        "google-gemini/gemini-3.5-flash-lite",
        "openai/gpt-6-luna",
        "meta-model-api/muse-ember-1.1",
      ]);
      var keepPaidPackage = Boolean(state.providerPackage &&
        state.providerPackage.activated);
      root.querySelectorAll("input[data-kind]").forEach(function (input) {
        input.checked = input.dataset.key === "angel-ai" ||
          input.dataset.key === "angel-ai/angel-ai" ||
          (keepPaidPackage && !input.disabled &&
            (paidSpecialistProviders.has(input.dataset.key) ||
              paidSpecialistModels.has(input.dataset.key)));
      });
      root.querySelectorAll("select[data-role]").forEach(function (select) {
        select.value = select.dataset.role === "angel-ai/angel-ai"
          ? "primary"
          : keepPaidPackage && !select.disabled &&
              paidSpecialistModels.has(select.dataset.role)
            ? "specialist" : "off";
      });
      refreshDraftState();
      save("ANGEL AI đã bật làm nguồn chính. Tri quay lại trò chuyện và gửi lời chào nhé.");
    }
    function save(successMessage) {
      var config = collect();
      createApproval("admin-control", state.control.version + 1, config)
        .then(function (approvalId) {
          return post({
            action: "update", expectedVersion: state.control.version,
            approvalId: approvalId, config: config,
          });
        }).then(function (result) {
          if (result.ok) {
            state.control = result.control;
            render(successMessage ||
              "Đã lưu phiên bản mới, phê duyệt gắn danh tính, có audit và rollback.");
          } else {
            render("Bị từ chối: " + resultReason(result) +
              " - Rejected, cấu hình cũ giữ nguyên.");
          }
        }).catch(function () { render("Không kết nối được API admin Preview."); });
    }
    function rollback() {
      createApproval("admin-rollback", state.control.version + 1)
        .then(function (approvalId) {
          return post({
            action: "rollback", expectedVersion: state.control.version,
            approvalId: approvalId,
          });
        }).then(function (result) {
          if (result.ok) {
            state.control = result.control;
            render("Đã quay lui cấu hình, phiên bản mới có audit.");
          } else {
            render("Quay lui bị từ chối: " + resultReason(result));
          }
        }).catch(function () { render("Không kết nối được API admin Preview."); });
    }
    function emergency(event) {
      var stopped = event.target.checked;
      var send = function (approvalId) {
        return post({
          action: "emergency-stop", stopped: stopped,
          expectedVersion: state.control.version,
          approvalId: approvalId || "emergency-stop-" + Date.now().toString(36),
          confirmResume: !stopped,
        });
      };
      var work = stopped ? send() : confirmModal({
        title: "Mở lại TRI Brain? - Resume TRI Brain?",
        body: "Emergency Stop sẽ được mở lại theo phê duyệt của Tri.",
        okLabel: "OK - Mở lại",
      }).then(function (confirmed) {
        if (!confirmed) throw new Error("resume-cancelled");
        return createApproval("emergency-resume", state.control.version).then(send);
      });
      work.then(function (result) {
        state.emergency = result.emergency || state.emergency;
        render(result.ok ? "Emergency Stop đã cập nhật." : "Emergency Stop bị từ chối.");
      }).catch(function () { render("Emergency Stop không thay đổi."); load(); });
    }
    function load(preserveMessage) {
      fetch("/api/brain/admin-control", { cache: "no-store" }).then(function (r) { return r.json(); })
        .then(function (result) {
          if (!result.ok) {
            render("Admin chưa tải được (" + (result.reason || "unknown") +
              "). Tri tải lại trang; nếu vẫn còn, gửi Angel Muse mã lỗi này.");
            return;
          }
          state.control = result.control;
          state.emergency = result.emergency;
          state.budget = result.budget;
          state.layer2b = result.layer2b;
          state.angelAi = result.angelAi;
          state.providerPackage = result.providerPackage;
          state.checkpoint = result.checkpoint || null;
          render(preserveMessage || "");
        })
        .catch(function () {
          render("Không tải được trạng thái admin Preview.");
        });
    }
    render();
    load();
  });
})();
