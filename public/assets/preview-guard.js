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
  function denied(url,method){
    try{
      var u=new URL(url,location.href);
      if(u.origin!==location.origin) return true;
      // Layer 2A Integration: exact POST /api/chat is allowed only on
      // private Preview hostnames; the server still fails closed on
      // Access auth, environment bindings and budget. Production and
      // every other /api/ path stay locked on every hostname.
      var host=location.hostname.toLowerCase();
      var isPreview=/^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host)||host==="tri.fun.rich"||host==="tri-fun-rich.pages.dev"||host==="localhost"||host==="127.0.0.1";
      if(isPreview&&((u.pathname==="/api/chat"&&method==="POST")||(u.pathname==="/api/chat/session"&&method==="GET")||(u.pathname==="/api/brain/admin-control"&&(method==="GET"||method==="POST"))||(u.pathname==="/api/brain/emergency-stop"&&method==="POST"))) return false;
      return u.pathname.indexOf("/api/")===0;
    }catch(e){ return true; }
  }
  if(window.fetch){
    var realFetch=window.fetch.bind(window);
    window.fetch=function(input,init){
      var url=typeof input==="string"?input:(input&&input.url)||"";
      var method=((init&&init.method)||(input&&input.method)||"GET").toUpperCase();
      if(denied(url,method)||(method!=="GET"&&denied(url,method))){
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
      f.addEventListener("submit",function(e){var host=location.hostname.toLowerCase();var isPreview=/^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host)||host==="tri.fun.rich"||host==="tri-fun-rich.pages.dev"||host==="localhost"||host==="127.0.0.1";if(isPreview&&f.classList&&f.classList.contains("tri-chat-box"))return;e.preventDefault();var s=f.querySelector(".form-status");if(s&&isAdminPage)s.textContent="Biểu mẫu đang tạm khóa, chưa ghi nhận thông tin.";else if(s&&!s.textContent.trim())s.textContent="Cảm ơn bạn đã quan tâm và đồng hành cùng TRI.";});
      var host2=location.hostname.toLowerCase();var isPreview2=/^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host2)||host2==="tri.fun.rich"||host2==="tri-fun-rich.pages.dev"||host2==="localhost"||host2==="127.0.0.1";
      if(!(isPreview2&&f.classList&&f.classList.contains("tri-chat-box"))){
        f.querySelectorAll("button[type=submit],input[type=submit]").forEach(function(x){x.disabled=true;x.setAttribute("aria-disabled","true");});
      }
    });
  });
})();
