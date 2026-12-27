// Preview isolation: behavior, not only hidden buttons. Default Deny real execution outside production hosts.
(function(){
  var prod=["tri.fun.rich","lumiel999.pages.dev"];
  if(prod.indexOf(location.hostname)!==-1) return;
  var m=document.createElement("meta");m.name="robots";m.content="noindex,nofollow";document.head.appendChild(m);
  document.addEventListener("DOMContentLoaded",function(){
    if(!document.querySelector("[data-preview-banner]")){
      var b=document.createElement("div");
      b.setAttribute("role","status");
      b.setAttribute("data-preview-banner","");
      b.className="preview-banner";
      b.textContent="DEMO - Dữ liệu mẫu | NOT CONNECTED - Chưa đấu nối | UI ONLY - Chỉ giao diện | DISABLED - Thực thi thật đã khóa | READ ONLY - Chỉ đọc";
      var slot=document.querySelector("[data-preview-slot]");
      if(slot){slot.appendChild(b);}else{document.body.prepend(b);}
    }
    document.querySelectorAll("form").forEach(function(f){
      f.addEventListener("submit",function(e){e.preventDefault();var s=f.querySelector(".form-status");if(s)s.textContent="DEMO - Mô phỏng nội bộ, không gửi dữ liệu thật.";});
      f.querySelectorAll("button[type=submit],input[type=submit]").forEach(function(x){x.disabled=true;x.title="DISABLED - Đã khóa ở Preview";});
    });
  });
})();
