// TRI Admin Control Panel - flexible hybrid routing.
// Private Preview only. Production never renders or calls this API.
// Toggles never grant keys/budget/real-call permission: locked items
// stay disabled until server-side configured + approved facts pass.
(function () {
  "use strict";
  var host = location.hostname.toLowerCase();
  var isPreview =
    /^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host) ||
    host === "localhost" || host === "127.0.0.1";
  if (!isPreview) return;

  document.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("triAdminControl");
    if (!root) return;
    root.hidden = false;
    var state = { control: null, emergency: null, budget: null };

    function esc(v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    function statusOf(item) {
      if (!item.configured) return "Chưa cấu hình - Not configured";
      if (!item.approved) return "Chưa phê duyệt - Not approved";
      return item.enabled ? "Đang bật - On" : "Đang tắt - Off";
    }
    function toggle(kind, key, item) {
      var locked = !item.configured || !item.approved;
      return '<label class="tri-toggle">' +
        '<input type="checkbox" data-kind="' + kind + '" data-key="' + esc(key) + '"' +
        (item.enabled ? " checked" : "") + (locked ? " disabled" : "") + ">" +
        '<span class="tri-toggle-track" aria-hidden="true"></span>' +
        '<span>' + esc(item.labelVi) + " - " + esc(item.labelEn) +
        '<small>' + esc(statusOf(item)) + "</small></span></label>";
    }
    function render(message) {
      if (!state.control) {
        root.innerHTML = "<h3>Bảng điều khiển bộ não TRI - TRI Brain Control</h3>" +
          "<p>" + esc(message || "Đang tải trạng thái...") + "</p>";
        return;
      }
      var c = state.control;
      var html = "<h3>Bảng điều khiển bộ não TRI - TRI Brain Control</h3>" +
        "<p>Phiên bản cấu hình - Config version: <strong>" + c.version + "</strong> · " +
        "Phê duyệt - Approval: " + esc(c.approvalId) + "</p>" +
        "<p>Ngân sách - Budget: " + state.budget.dailyCapUsd + " USD/ngày - day · " +
        state.budget.monthlyCapUsd + " USD/tháng - month · phiên bản - version " +
        state.budget.budgetVersion + "</p>" +
        "<h4>Nhà cung cấp - Providers</h4>" +
        c.providers.map(function (p) { return toggle("provider", p.provider, p); }).join("") +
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
        '<label class="tri-toggle"><input type="checkbox" id="triFallbackEnabled"' +
        (c.fallbackEnabled ? " checked" : "") + ">" +
        '<span class="tri-toggle-track" aria-hidden="true"></span>' +
        "<span>Dự phòng tự động - Automatic fallback<small>Mặc định tắt - Off by default</small></span></label>" +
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
      config.fallbackEnabled =
        document.getElementById("triFallbackEnabled").checked;
      return config;
    }
    function post(body) {
      return fetch("/api/brain/admin-control", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }).then(function (r) { return r.json(); });
    }
    function save() {
      var approvalId = "admin-control-v" + (state.control.version + 1) +
        "-" + Date.now().toString(36);
      post({
        action: "update",
        expectedVersion: state.control.version,
        approvalId: approvalId,
        confirmApproval: true,
        config: collect(),
      }).then(function (result) {
        if (result.ok) {
          state.control = result.control;
          render("Đã lưu phiên bản mới, có audit và rollback.");
        } else {
          render("Bị từ chối: " + (result.reason || "không rõ") +
            " - Rejected, cấu hình cũ giữ nguyên.");
        }
      }).catch(function () { render("Không kết nối được API admin Preview."); });
    }
    function rollback() {
      post({
        action: "rollback",
        expectedVersion: state.control.version,
        approvalId: "admin-rollback-" + Date.now().toString(36),
        confirmApproval: true,
      }).then(function (result) {
        if (result.ok) {
          state.control = result.control;
          render("Đã quay lui cấu hình, phiên bản mới có audit.");
        } else {
          render("Quay lui bị từ chối: " + (result.reason || ""));
        }
      }).catch(function () { render("Không kết nối được API admin Preview."); });
    }
    function emergency(event) {
      post({
        action: "emergency-stop",
        stopped: event.target.checked,
        expectedVersion: state.control.version,
        approvalId: "emergency-" + Date.now().toString(36),
        confirmApproval: true,
      }).then(function (result) {
        state.emergency = result.emergency || state.emergency;
        render(result.ok ? "Emergency Stop đã cập nhật." : "Emergency Stop bị từ chối.");
      }).catch(function () { render("Không kết nối được API admin Preview."); });
    }
    render();
    fetch("/api/brain/admin-control").then(function (r) { return r.json(); })
      .then(function (result) {
        if (!result.ok) {
          render("Chưa cấu hình trên Preview này hoặc chưa xác thực admin. " +
            "Not configured or admin not authenticated.");
          return;
        }
        state.control = result.control;
        state.emergency = result.emergency;
        state.budget = result.budget;
        render();
      })
      .catch(function () {
        render("Không tải được trạng thái admin Preview.");
      });
  });
})();
