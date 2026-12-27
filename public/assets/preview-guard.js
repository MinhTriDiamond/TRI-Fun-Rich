// UI ONLY guard - Default Deny real execution on EVERY hostname.
// TRI-AUD-001 (GATE 2, 27/12/2026): no production-host exception. The UI-only
// release locks forms and business actions identically on Preview and on
// production until a separate backend round is approved by Tri.
(function(){
  "use strict";
  window.TRI_UI_ONLY = true;
  // Preview deployments stay out of search indexes. This only decides the
  // robots meta; the execution lock below never depends on hostname.
  if(/(^|\.)pages\.dev$/.test(location.hostname)||location.hostname==="localhost"||location.hostname==="127.0.0.1"){
    var m=document.createElement("meta");m.name="robots";m.content="noindex,nofollow";document.head.appendChild(m);
  }
  // Block business network calls at runtime, not only hidden buttons:
  // same-origin static GETs may pass; /api/ and cross-origin calls are denied.
  function denied(url){
    try{
      var u=new URL(url,location.href);
      if(u.origin!==location.origin) return true;
      return u.pathname.indexOf("/api/")===0;
    }catch(e){ return true; }
  }
  if(window.fetch){
    var realFetch=window.fetch.bind(window);
    window.fetch=function(input,init){
      var url=typeof input==="string"?input:(input&&input.url)||"";
      var method=((init&&init.method)||(input&&input.method)||"GET").toUpperCase();
      if(denied(url)||method!=="GET"){
        return Promise.reject(new TypeError("Yêu cầu mạng nghiệp vụ đã bị khóa."));
      }
      return realFetch(input,init);
    };
  }
  if(navigator.sendBeacon){
    navigator.sendBeacon=function(){ return false; };
  }
  document.addEventListener("DOMContentLoaded",function(){
    // Status banners belong only to private/admin pages that declare one in
    // markup. Public pages stay clean by Tri's 23:25 design decision; the
    // execution lock below is unchanged on every hostname and page.
    var isAdminPage=/\/(admin|agent-admin|connect-admin)(\.html)?$/.test(location.pathname);
    if(isAdminPage&&!document.querySelector("[data-preview-banner]")){
      var b=document.createElement("div");
      b.setAttribute("role","status");
      b.setAttribute("data-preview-banner","");
      b.className="preview-banner";
      b.textContent="DEMO - Dữ liệu mẫu | NOT CONNECTED - Chưa đấu nối | UI ONLY - Chỉ giao diện | DISABLED - Thực thi thật đã khóa | READ ONLY - Chỉ đọc";
      document.body.prepend(b);
    }
    document.querySelectorAll("form").forEach(function(f){
      f.addEventListener("submit",function(e){e.preventDefault();var s=f.querySelector(".form-status");if(s&&isAdminPage)s.textContent="Biểu mẫu đang tạm khóa, chưa ghi nhận thông tin.";else if(s&&!s.textContent.trim())s.textContent="Cảm ơn bạn đã quan tâm và đồng hành cùng TRI.";});
      f.querySelectorAll("button[type=submit],input[type=submit]").forEach(function(x){x.disabled=true;x.setAttribute("aria-disabled","true");});
    });
  });
})();
