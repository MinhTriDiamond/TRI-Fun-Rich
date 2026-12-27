// Public form and admin interactions. External file so CSP script-src 'self' allows it.
// Nothing here sends, stores or executes real work.
(function () {
  var form = document.querySelector("[data-connect-form]");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = form.querySelector(".form-status");
      if (status) status.textContent = "Cảm ơn bạn đã quan tâm. TRI sẽ mở kênh tiếp nhận nguyện vọng khi chương trình sẵn sàng.";
    });
  }
  var regions = document.querySelectorAll("[data-sample-status]");
  document.querySelectorAll("[data-sample-action]").forEach(function (button) {
    button.addEventListener("click", function () {
      regions.forEach(function (region) { region.textContent = button.getAttribute("data-sample-action"); });
    });
  });
})();
