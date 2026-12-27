// Sample-only interactions for Preview pages. External file so CSP script-src 'self' allows it.
// Nothing here sends, stores or executes real work.
(function () {
  var form = document.querySelector("[data-sample-form]");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = form.querySelector(".form-status");
      if (status) status.textContent = "Đây là biểu mẫu mẫu của Preview cách ly: không gửi, không lưu, không ghi dữ liệu production.";
    });
  }
  var regions = document.querySelectorAll("[data-sample-status]");
  document.querySelectorAll("[data-sample-action]").forEach(function (button) {
    button.addEventListener("click", function () {
      regions.forEach(function (region) { region.textContent = button.getAttribute("data-sample-action"); });
    });
  });
})();
