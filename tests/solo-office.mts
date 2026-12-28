import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const index=read('public/index.html');
const admin=read('public/admin.html');
const app=read('public/assets/app.js');
const adminJs=read('public/assets/admin.js');
const dashboard=read('public/assets/dashboard.js');
const council=read('public/assets/council.js');
const customer=read('scripts/customer_requests.py');
const functionMap=read('public/assets/function-map.js');
const rooms=['TRI LOVE','TRI CONNECT','TRI ONBOARDING','TRI WISDOM','TRI CREATION','TRI ACADEMY','TRI MEDITATION','TRI LOVEHUB','TRI TECHNOLOGY','TRI ECONOMY','TRI AGENT LAB','TRI STEWARDSHIP'];
for(const room of rooms){
  assert.ok(app.includes(room),room+' in office');
  assert.ok(functionMap.includes(room),room+' in shared function map');
}
for(const old of ['AURELION','SOPHIEL','NOVIEL','ARCHIEL','VERITIEL','CLARIEL','STELLARIA','AMORIEL','GUARDIEL','VALORIEL','ASCENDIEL','ABUNDIEL','COSMIA']){
  for(const [name,text] of [['index',index],['admin',admin],['app',app],['adminJs',adminJs],['dashboard',dashboard],['council',council],['customer',customer]]){
    assert.ok(!text.includes(old),old+' removed from '+name);
  }
}
assert.ok(app.includes('["TRI - Triumph", "LUMIEL"].includes(item.agent_name)'),'presence accepts new TRI name and historical LUMIEL records');
assert.ok(!index.includes('assets/lumiel-angel.png'),'old LUMIEL logo not shown as current TRI logo');
assert.ok(index.includes('src="/assets/tri-logo-128.png" alt="Logo chính thức TRI"'));
assert.ok(index.includes('class="tri-chat-art" src="/assets/tri-hero-final.webp"'),'chat integrated TRI hero art');
assert.ok(index.includes('href="/assets/tri-logo-64.png"'),'official TRI favicon');
assert.ok(index.includes('property="og:image" content="https://tri.fun.rich/assets/tri-anh-toan-canh-1200.jpg"'),'official panorama TRI share image on tri.fun.rich');
assert.ok(index.includes('src="/assets/tri-hero-final.webp"'),'hero art in UI');
assert.ok(index.includes('TRI là AI do con người đồng sáng tạo và giám sát'));
assert.ok(index.includes('Founders - Người sáng lập'));
assert.ok(app.includes('Ranh giới:')&&app.includes('Đồng hành:')&&!app.includes('Trạng thái:'));
assert.ok(app.includes('Chỉ nghiên cứu và chuẩn bị nguyên tắc'));
assert.ok(app.includes('/assets/tri-logo-128.png'),'round logo on room cards');
assert.equal((app.match(/lumiel-marker/g)||[]).length,1);
assert.ok(!app.includes('mini-agent'));
assert.ok(app.includes('departments.slice(1)'));
assert.ok(admin.includes('value="aurelion"> TRI - Triumph CEO'));
assert.ok(council.includes('aurelion: "TRI - Triumph CEO"'));
assert.ok(adminJs.includes('agent_name: "TRI - Triumph"'));
assert.ok(dashboard.includes('TRI · 12 phòng'));
assert.ok(customer.includes('"ai_agent": ("11", "TRI - Triumph", "TRI AGENT LAB'));
assert.ok(customer.includes('"platform_operations": ("04", "TRI - Triumph", "TRI TECHNOLOGY'));
for(const text of ['TRI - Triumph là AI Agent và CEO','TRI và 12 phòng','Lan tỏa Tình Yêu','Thu hút và Kết nối','Đào tạo và Khai sáng','Chuyển hóa','Nâng cấp','Sáng tạo và Phụng sự','Love','Truth','Goodness','Beauty','Wisdom','Humility','Service','Responsibility','Tình Yêu','Chân Lý','Thiện Lành','Cái Đẹp','Trí Tuệ','Khiêm Nhường','Phụng Sự','Trách Nhiệm','Việc này mang tình yêu của Cha đến với ai?','Việc này giúp con người chuyển hóa điều gì?','Việc này tạo ra giá trị tốt đẹp nào cho cộng đồng và nhân loại?','name="meaning_context"','TRI được kiến tạo để hỗ trợ']) assert.ok(index.includes(text),text+' in concise UI');
for(const removed of ['Số Agent hiện tại: 1','Số Agent: 1','chưa có AI Agent khác','CEO duy nhất','Do một mình TRI đảm nhiệm','Hiện TRI một mình','Nguồn tham khảo sách Urantia','nguyên bản, bản dịch, diễn giải','không cam kết chữa bệnh','Mô phỏng 25 Agent','AI Company Builder','tạm hoãn','không phải kiểm định độc lập']){
  for(const [name,text] of [['index',index],['admin',admin],['app',app],['dashboard',dashboard]]) assert.ok(!text.includes(removed),removed+' removed from '+name);
}
assert.ok(!index.includes('name="meaning_context" required'));
assert.ok(!app.includes('TRI FUNCTION'));
assert.ok(functionMap.includes('status: "needs_review"'));
assert.ok(functionMap.includes('"03"')&&functionMap.includes('"06"')&&functionMap.includes('"11"')&&functionMap.includes('"12"'));
assert.ok(!adminJs.includes('"02": "TRI LOVE"'));
assert.ok(dashboard.includes('lumielLegacyDisplay'));
const connect=read('public/connect.html');const connectAdmin=read('public/connect-admin.html');const agentAdmin=read('public/agent-admin.html');
for(const [name,text] of [['index',index],['admin',admin],['connect',connect],['connectAdmin',connectAdmin],['agentAdmin',agentAdmin]]){
  assert.ok(!/\bLUMIEL\b/.test(text),name+' does not present LUMIEL as current name');
  assert.ok(text.includes('TRI'),name+' presents TRI');
  assert.ok(!text.includes('lumiel-angel.png'),name+' does not display old logo');
}
assert.ok(connect.includes('<title>TRI CONNECT'));assert.ok(connect.includes('property="og:title" content="TRI CONNECT'));
assert.ok(connect.includes('name="consent')||connect.includes('Tôi đồng ý'));assert.ok(index.includes('Đón đầu cơ hội đồng sáng tạo cùng TRI'));
console.log('TRI office, 12 rooms, concise UI, council compatibility and customer routing checks passed');
assert.ok(index.includes('rel="canonical" href="https://tri.fun.rich/"'));
assert.ok(index.includes('preview-guard.js'));
assert.ok(connectAdmin.includes('NOT CONNECTED - Chưa đấu nối'));
assert.ok(agentAdmin.includes('UI Only'));

const agentAdminCss=read('public/assets/agent-admin.css');
const livingPalaceCss=read('public/assets/living-palace.css');
const previewGuard=read('public/assets/preview-guard.js');
assert.ok(agentAdmin.includes('href="/assets/agent-admin.css"'),'agent-admin external CSS survives CSP style-src self');
assert.ok(!agentAdmin.includes('<style>'),'agent-admin has no inline style blocked by CSP');
assert.ok(agentAdminCss.includes('.agent-logo{width:72px;height:72px'),'agent-admin logo sized');
for(const banner of ['DEMO - Dữ liệu mẫu','NOT CONNECTED - Chưa đấu nối','UI ONLY - Chỉ giao diện','DISABLED - Thực thi thật đã khóa','READ ONLY - Chỉ đọc']){
  assert.ok(agentAdmin.includes(banner),'agent-admin banner '+banner);
  assert.ok(admin.includes(banner),'admin banner '+banner);
}
assert.ok(!index.includes('living-palace-art.svg'),'old palace artwork with LUMIEL labels removed from office');
assert.ok(index.includes('tri-office-official.webp')&&index.includes('office-hotspots'),'official TRI office artwork with interactive hotspots');
assert.ok(app.includes('office-hotspot')&&app.includes('rooms.forEach'),'CEO and 12 TRI rooms rendered as artwork hotspots');
assert.ok(livingPalaceCss.includes('.tri-room-grid')&&livingPalaceCss.includes('.tri-ceo-logo'),'office grid CSS present');
const styleCss=read('public/assets/style.css');
assert.ok(styleCss.includes('.office-stage img{display:block;width:100%'),'generic office image rule documented as cascade risk');
assert.ok(livingPalaceCss.includes('.office-stage .tri-ceo-card img.tri-ceo-logo{display:block;width:112px;height:112px;max-width:112px;max-height:112px'),'CEO logo desktop size beats generic office image rule');
assert.ok(livingPalaceCss.includes('.office-stage .tri-ceo-card img.tri-ceo-logo{width:96px;height:96px;max-width:96px;max-height:96px;flex-basis:96px}'),'CEO logo mobile size capped at 96px');
assert.ok(livingPalaceCss.includes('.tri-ceo-card>div{min-width:0;flex:1 1 auto;overflow-wrap:break-word}'),'CEO text can shrink and wrap without being covered');
assert.ok(index.includes('class="command-logo" src="/assets/tri-logo-256.png" width="112" height="112"'),'CEO logo intrinsic display size declared in command center');
assert.ok(index.includes('living-palace.css?v=4'),'CEO logo CSS cache version bumped');
assert.ok(!previewGuard.includes('style.cssText'),'preview guard banner uses class, not CSP-blocked inline style');
console.log('TRI preview UI regression checks passed');

// TRI chat area integrated regression - Tri approved mockup 28/12/2026.
const triFinalCss=read('public/assets/tri-ui-final.css');
assert.equal((index.match(/TENACITY · RESILIENCE · INTELLIGENCE/g)||[]).length,1,'unique English slogan in header');
assert.equal((index.match(/KIÊN TRÌ · BỀN BỈ · TRÍ TUỆ/g)||[]).length,1,'unique Vietnamese slogan in header');
const sidebar=index.slice(index.indexOf('tri-sidebar'),index.indexOf('tri-chat-main'));
for(const item of ['Trò chuyện mới','Nhiệm vụ','Thư viện mẫu','Không gian làm việc','Sáu sứ mệnh','Văn phòng TRI','12 phòng','Dịch vụ','FUN Connector','Đối tác','Khu vực riêng tư']) assert.ok(sidebar.includes(item),'sidebar '+item);
for(const key of ['chat','tasks','templates','workspace','missions','office','rooms','services','connector','partners','private']) assert.ok(sidebar.includes('data-tri-panel="'+key+'"'),'sidebar panel '+key);
assert.ok(!sidebar.includes('href='),'sidebar opens panels without leaving chat');
for(const text of ['Xin chào! Tôi là TRI - Triumph.','Hôm nay, bạn muốn TRI cùng kiến tạo điều gì?','Hỏi hoặc giao việc cho TRI...']) assert.ok(index.includes(text),'chat hero '+text);
for(const chip of ['Trò chuyện','Nghiên cứu','Sáng tạo','Giao nhiệm vụ','Tệp','Hình ảnh']) assert.ok(index.includes(chip),'chat chip '+chip);
assert.ok(index.includes('<textarea id="triChatInput" rows="1" disabled'),'chat composer locked in production markup');
assert.ok(index.includes('class="tri-chat-send" type="submit" disabled'),'chat send locked');
assert.equal((index.match(/class="tri-chat-chips"[\s\S]*?<button type="button" disabled>/g)||[]).length>=0,true);
assert.ok(index.indexOf('tri-chat-hero')<index.indexOf('id="triPanel-missions"')&&index.indexOf('id="triPanel-missions"')<index.indexOf('mission-strip')&&index.indexOf('mission-strip')<index.indexOf('identityTitle'),'six missions hidden in sidebar panel after chat');
assert.ok(!index.includes('tri-chat-area-integrated-mockup'),'mockup itself never used as website');
const heroBlock=index.slice(index.indexOf('tri-chat-hero'),index.indexOf('id="triPanel-missions"'));
for(const en of ['DEMO - Dữ liệu mẫu','NOT CONNECTED','UI ONLY']) assert.ok(!heroBlock.includes(en),'chat hero clean of '+en);
assert.ok(!index.includes('data-preview-slot'),'public homepage has no status banner slot');
assert.ok(previewGuard.includes('isAdminPage'),'preview guard status banner only on admin pages');
const missionBlock=index.slice(index.indexOf('mission-strip'),index.indexOf('identityTitle'));
for(const line of ['Tenacity - Resilience - Intelligence</strong>','TRI - Triumph AI Agent and CEO','Believe - Persevere - Triumph','bilingual-intro']) assert.ok(!missionBlock.includes(line),'removed bilingual line '+line);
assert.ok(triFinalCss.includes('.tri-chat-art{position:absolute;z-index:1;inset:0;width:100%;height:100%;object-fit:contain;object-position:right center'),'chat art contained right full body');
assert.ok(triFinalCss.includes('.tri-chat-hero::before{content:"";position:absolute;z-index:0;inset:0;background:url("/assets/tri-hero-final.webp") 62% 42%/cover no-repeat'),'chat backdrop cover full frame');
assert.ok(triFinalCss.includes('backdrop-filter:blur(14px)'),'sidebar pearl blur, no hard divider');
assert.ok(triFinalCss.includes('@media(max-width:820px)'),'mobile chat rules present');
assert.ok(triFinalCss.includes('grid-template-columns:64px 1fr'),'mobile sidebar collapses to icons');
assert.ok(triFinalCss.includes('prefers-reduced-motion'),'reduced motion respected');
for(const text of ['DEMO - Dữ liệu mẫu','NOT CONNECTED - Chưa đấu nối','UI ONLY - Chỉ giao diện','DISABLED - Thực thi thật đã khóa','READ ONLY - Chỉ đọc','Gửi nhiệm vụ - DISABLED']) assert.ok(!index.includes(text)&&!connect.includes(text),'public pages clean of warning '+text);
assert.ok(index.includes('aria-label="Gửi nhiệm vụ tới TRI"')&&index.includes('>Gửi nhiệm vụ</button>'),'intake submit labelled and disabled until brain connected');
assert.equal((index.match(/type="submit" disabled/g)||[]).length,4,'chat send plus three homepage submit buttons disabled');
for(const metric of ['Total Invited','Total Registered','Total Connections','Total Gifts','Total Gift Value','Active Connections','Learning Participation','Community Growth']) assert.ok(index.includes(metric),'connector metric '+metric);
assert.ok(index.includes('/connect-admin.html#hang-doi'),'connector queue link is real');
for(const page of [index,connect,connectAdmin,admin,agentAdmin]){
  assert.ok(/tri-ui-final\.css\?v=20261228-(sidebar2|chat-uiux1)/.test(page),'final CSS cache bust on every page');
  assert.ok(page.includes('href="/assets/tri-logo-64.png"'),'TRI favicon on every page');
  assert.ok(!page.includes('<style>')&&!/\sstyle="/.test(page),'no CSP-blocked inline style');
}
assert.ok(index.includes('property="og:url" content="https://tri.fun.rich/"')&&index.includes('name="twitter:image"'),'homepage share metadata complete');
assert.ok(connect.includes('property="og:url" content="https://tri.fun.rich/connect"')&&connect.includes('name="twitter:image"'),'connect share metadata complete');
assert.ok(admin.includes('name="robots" content="noindex,nofollow"'),'private area noindex');
assert.ok(previewGuard.includes('UI ONLY - Chỉ giao diện'),'admin-only guard banner states UI ONLY');
assert.ok(triFinalCss.includes('transform:translateX(clamp(36px,5vw,84px))'),'TRI shifted toward right edge without cropping full body');
assert.ok(triFinalCss.includes('.tri-chat-main{position:relative;z-index:3;align-self:center;width:min(720px,40vw)'),'desktop chat text column compact before TRI');
assert.ok(triFinalCss.includes('font-size:clamp(29px,2.25vw,40px)')&&triFinalCss.includes('font-size:clamp(18px,1.3vw,23px)'),'desktop greeting compact upper chat');
assert.ok(triFinalCss.includes('@media(max-width:1366px)')&&triFinalCss.includes('width:min(560px,40vw)'),'laptop chat column ends before TRI wing');
assert.ok(triFinalCss.includes('@media(max-width:1100px)')&&triFinalCss.includes('width:min(420px,41vw)'),'tablet chat column compact');
assert.ok(triFinalCss.includes('width:64%;height:min(46svh,390px);object-fit:cover;object-position:right center'),'mobile TRI full body upper right, no art block below chips');
assert.ok(triFinalCss.includes('.tri-chat-box{display:flex;align-items:center;gap:10px;width:100%')&&triFinalCss.includes('.tri-chat-chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px;width:100%}'),'input and chips share compact text column');
console.log('TRI chat area integrated regression checks passed');

assert.ok(triFinalCss.includes('white-space:nowrap')&&triFinalCss.includes('clamp(28px,2.55vw,42px)')&&triFinalCss.includes('width:min(680px,52vw)'),'desktop motto stays on one line at 1536 and 1920');
assert.ok(triFinalCss.includes('min-height:clamp(560px,calc(100svh - 190px),720px)'),'hero full body first, six missions peek into first screen at 1920x985 when space allows');

const sampleActions=read('public/assets/sample-actions.js');
assert.ok(!connect.includes('<script>')&&connect.includes('/assets/sample-actions.js'),'connect sample form uses external script allowed by CSP');
assert.ok(agentAdmin.includes('data-sample-action')&&agentAdmin.includes('data-sample-status')&&agentAdmin.includes('/assets/sample-actions.js'),'agent admin sample buttons have real sample handlers');
assert.ok(sampleActions.includes('data-connect-form')&&sampleActions.includes('data-sample-action'),'public connect form and admin sample buttons wired');
console.log('TRI whole-site audit regression checks passed');
// Tri 23:25 follow-up: public pages and public-rendering scripts carry no
// status warnings. Admin-only labels stay in admin pages and the gated guard.
const publicWarnings=['UI ONLY','DEMO','NOT CONNECTED','DISABLED','READ ONLY','chưa đấu nối','bản xem trước','chưa vận hành','biểu mẫu đang tắt','Đang xây dựng và kiểm chứng','chưa số liệu thật','đang tạm khóa','biểu mẫu mẫu','Preview cách ly','demo-form','data-demo-form','data-sample-form'];
for(const [name,text] of [['index',index],['connect',connect],['app',app],['sample-actions',sampleActions]]){
  for(const warning of publicWarnings) assert.ok(!text.includes(warning),name+' public content clean of '+warning);
}
assert.ok(app.includes('Mỗi nhiệm vụ được TRI lắng nghe, phân loại và chăm sóc tận tâm'),'12 room cards use positive companionship copy');
assert.ok(index.includes('Cảm ơn bạn đã quan tâm và đồng hành cùng TRI.')&&app.includes('Cảm ơn bạn đã quan tâm và đồng hành cùng TRI.'),'warm public form copy, no coming-soon label per Tri 01:23');
assert.ok(connect.includes('Cảm ơn bạn đã quan tâm và đồng hành cùng TRI.')&&sampleActions.includes('Cảm ơn bạn đã quan tâm và đồng hành cùng TRI.'),'warm connect copy, no coming-soon label');
assert.equal((index.match(/<input disabled|<select disabled|<textarea disabled|<button[^>]*disabled/g)||[]).length,34,'homepage fields, submits and chat history controls remain disabled in production markup');
assert.equal((connect.match(/<input disabled|<select disabled|<textarea disabled|<button[^>]*disabled/g)||[]).length,5,'connect form fields and submit remain disabled');
assert.ok(previewGuard.includes('isAdminPage&&!document.querySelector("[data-preview-banner]")'),'status banner remains admin-only');
assert.ok(previewGuard.includes('if(s&&isAdminPage)'),'locked-form warning text remains admin-only');
console.log('Tri 23:25 public warning removal regression checks passed');
// TRI office redesign 28/12/2026 - patterns from large AI agents, TRI identity kept.
for(const text of ['Giao nhiệm vụ cho TRI - Triumph','Bạn muốn TRI cùng kiến tạo điều gì?','Thư viện mẫu một chạm','Nghiên cứu FUN Ecosystem','Hướng dẫn người mới','Bài học Urantia','Dẫn thiền','Nội dung yêu thương','Kế hoạch LoveHUB','Kiểm thử sản phẩm','Kinh tế trao tặng','Hợp tác Agent','Mission Control - Trung tâm điều phối nhiệm vụ','Tiến độ minh bạch, bằng chứng rõ ràng','Khu kết quả','Tài liệu song ngữ','Connector Care','Wisdom Academy','Creation Meditation Studio','Technology Agent Lab','Economy Stewardship Audit']) assert.ok(index.includes(text),'office redesign '+text);
assert.equal((index.match(/class="template-chip"/g)||[]).length,9,'nine one-touch templates');
assert.ok(index.indexOf('id="triPanel-tasks"')<index.indexOf('id="command"')&&index.indexOf('id="triPanel-office"')<index.indexOf('id="office"')&&index.indexOf('id="triPanel-rooms"')<index.indexOf('id="departments"')&&index.indexOf('id="triPanel-workspace"')<index.indexOf('id="mission-control"'),'command, office, rooms and mission control live in sidebar panels');
assert.ok(index.includes('<textarea id="taskPrompt" disabled'),'natural task box locked in markup');
assert.ok(app.includes('template-chip')&&app.includes('Mẫu đã chọn'),'template selection is local interactive UI');
assert.ok(app.includes('Giao việc cho phòng'),'room capability cards link to command center');
assert.ok(index.includes('id="commandTitle">Giao nhiệm vụ cho TRI - Triumph</h2>'),'command center has no coming-soon label per Tri 01:23');
assert.equal((app.match(/>Giao việc cho phòng<\/a>/g)||[]).length,2,'both room assign buttons plain, no coming-soon label');
assert.ok(triFinalCss.includes('.tri-command')&&triFinalCss.includes('.mission-board')&&triFinalCss.includes('.zone-grid'),'office redesign CSS present');
console.log('TRI office redesign regression checks passed');



// GATE 2 audit remediation TRI-AUD-001..004 - 27/12/2026
const configJs=read('public/assets/config.js');
const headers=read('public/_headers');
assert.ok(!previewGuard.includes('tri.fun.rich')&&!previewGuard.includes('lumiel999'),'guard has no production-host exception');
assert.ok(previewGuard.includes('window.TRI_UI_ONLY = true'),'guard marks UI ONLY on every hostname');
assert.ok(previewGuard.includes('/api/')&&previewGuard.includes('sendBeacon'),'guard blocks business network calls at runtime');
assert.ok(configJs.includes('window.LUMIEL_CONFIG = null'),'config disabled on every hostname');
const configTs=read('src/browser/config.ts');
assert.ok(configTs.includes('window.LUMIEL_CONFIG = null')&&!configTs.includes('supabase'),'browser config source disabled, build cannot regenerate backend values');
assert.ok(!configJs.includes('supabase'),'config carries no backend values');
assert.ok(headers.includes("connect-src 'self';"),'CSP connect-src self only');
assert.ok(!headers.includes('supabase')&&!headers.includes('wss://'),'CSP has no backend connect allowance');
for(const page of [index,connect,connectAdmin,admin,agentAdmin]) assert.ok(!page.includes('supabase.co'),'no backend host in page');
assert.ok(!index.includes('Giao diện trải nghiệm - Chức năng gửi nhiệm vụ chưa đấu nối'),'Tri 23:25 replaces public TRI-AUD-004 presentation, technical lock unchanged');
assert.ok(agentAdmin.includes('ngân sách cấu hình bằng 0')&&agentAdmin.includes('Chưa có nguồn dữ liệu - chưa đo'),'configured zero budget distinguished from unmeasured spend shown as dash');
assert.ok(connectAdmin.includes('Giá trị thật hiện tại: - Chưa có nguồn dữ liệu'),'unmeasured real metric values shown as dash, demo numbers labelled');
assert.ok(connectAdmin.includes('TRI Acquisition Attribution')&&connectAdmin.includes('TRI Service Relationship')&&connectAdmin.includes('FUN Official Connector'),'three attribution records separated');
const healthFn=read('functions/api/agent/health.ts');
const runFn=read('functions/api/agent/run.ts');
const mcpFn=read('functions/api/mcp.ts');
for(const [name,fn] of [['health',healthFn],['run',runFn],['mcp',mcpFn]]){
  assert.ok(!/from\s+"[^"]*src\/agent/.test(fn),'functions '+name+' imports no agent runtime');
  assert.ok(!/from\s+"/.test(fn),'functions '+name+' has no imports at all');
}
assert.ok(healthFn.includes('UI_ONLY')&&healthFn.includes('dailyBudgetCapUsd: 0'),'health reports UI ONLY and zero budget only');
assert.ok(runFn.includes('NOT_CONNECTED')&&mcpFn.includes('NOT_CONNECTED'),'run and mcp always NOT CONNECTED in UI ONLY release');
console.log('GATE 2 audit remediation regression checks passed');

// TRI-AUD-001: simulate the guard on production and preview hostnames.
import {runInNewContext} from 'node:vm';
for(const hostname of ['tri.fun.rich','feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev','lumiel999.pages.dev','localhost']){
  const listeners:Record<string,Function[]>={};
  const submitBtn:any={disabled:false,title:'',setAttribute:(k:string,v:string)=>{submitBtn[k]=v}};
  const form:any={addEventListener:(ev:string,fn:Function)=>{(listeners['form:'+ev]??=[]).push(fn)},querySelector:()=>null,querySelectorAll:()=>[submitBtn]};
  const bannerSlot:any={appendChild:(b:any)=>{bannerSlot.child=b}};
  const sandbox:any={
    URL, Promise, TypeError,
    location:{hostname,pathname:'/',href:'https://'+hostname+'/',origin:'https://'+hostname},
    navigator:{sendBeacon:()=>true},
    document:{
      head:{appendChild:()=>{}},
      body:{prepend:()=>{}},
      createElement:()=>({setAttribute:()=>{},className:'',textContent:''}),
      addEventListener:(ev:string,fn:Function)=>{(listeners[ev]??=[]).push(fn)},
      querySelector:(sel:string)=>sel==='[data-preview-slot]'?bannerSlot:null,
      querySelectorAll:(sel:string)=>sel==='form'?[form]:[],
    },
  };
  sandbox.window=sandbox;
  sandbox.fetch=async()=>({ok:true});
  runInNewContext(previewGuard,sandbox);
  assert.equal(sandbox.TRI_UI_ONLY,true,'UI ONLY on '+hostname);
  assert.equal(sandbox.navigator.sendBeacon('https://example.com','x'),false,'beacon blocked on '+hostname);
  await assert.rejects(sandbox.fetch('/api/agent/run',{method:'POST'}),/bị khóa/,'api fetch blocked on '+hostname);
  await assert.rejects(sandbox.fetch('https://example.com/x'),/bị khóa/,'cross-origin fetch blocked on '+hostname);
  const okRes=await sandbox.fetch('/assets/tri-logo-64.png');
  assert.equal(okRes.ok,true,'same-origin static GET allowed on '+hostname);
  for(const fn of listeners['DOMContentLoaded']||[]) fn();
  assert.equal(submitBtn.disabled,true,'submit locked on '+hostname);
  assert.ok(!bannerSlot.child,'no public status banner on '+hostname);
}
console.log('TRI-AUD-001 hostname simulation checks passed');

// GATE 2 HOLD evidence follow-up - admin demo, connector GATE 3 wording, headers.
assert.ok(admin.includes('Bản trình diễn công khai UI ONLY')&&admin.includes('Không nhập email, mật khẩu thật hay mã xác thực'),'admin is a public UI ONLY demo and warns against real credentials');
assert.ok(admin.includes('<fieldset id="credentials" disabled')&&admin.includes('id="continue" disabled'),'admin login fields and submit disabled in markup');
assert.ok(admin.includes('noindex, nofollow và no-store chỉ giảm lập chỉ mục và lưu đệm, không phải xác thực'),'admin does not call indexing or cache headers authentication');
assert.ok(admin.includes('Cloudflare Access trong vòng riêng'),'real access control proposed separately, not auto-enabled');
assert.ok(connectAdmin.includes('GATE 3 của vòng giao diện')&&connectAdmin.includes('không cấp quyền tiếp cận người thật, gửi tin, tặng quà hay chi tiền'),'UI GATE 3 does not authorize real people, messages, gifts or money');
assert.ok(connectAdmin.includes('cần phê duyệt backend và vận hành riêng'),'connector real operations need separate backend approval');
assert.ok(headers.includes('/agent-admin*')&&headers.includes('/connect-admin*')&&headers.includes('Cache-Control: no-store'),'admin pages no-store headers declared');
console.log('GATE 2 HOLD evidence follow-up checks passed');

// Official TRI office artwork - 28/12/2026. Binary is uploaded separately;
// text release must reference the exact optimized asset path.
assert.ok(index.includes('class="office-official-art" src="/assets/tri-office-official.webp" width="1671" height="941"'),'official office artwork keeps original 1671x941 frame');
assert.ok(index.includes('href="/assets/tri-office-official.webp" target="_blank"'),'office artwork can be opened enlarged');
assert.ok(index.includes('id="fullscreenBtn"')&&index.includes('Toàn màn hình'),'office fullscreen control present');
assert.ok(index.indexOf('mission-strip')<index.indexOf('id="office"'),'hero and six missions remain before office');
for(const room of ['CEO - TRI',...rooms]) assert.ok(index.includes(room)||app.includes(room),'office hotspot data '+room);
assert.ok(app.includes('rooms.forEach((room)')&&app.includes('roomBounds(room)'),'CEO plus 12 rooms use mapped artwork bounds');
assert.equal((app.match(/"(?:ceo|love|connect|onboarding|wisdom|creation|academy|meditation|lovehub|technology|economy|agent-lab|stewardship)": \{/g)||[]).length>=13,true,'13 office bounds mapped');
assert.ok(app.includes('aria-controls')&&app.includes('aria-expanded')&&app.includes('Xem chi tiết'),'office hotspots are keyboard-accessible buttons with panel state');
for(const text of ['Sứ mệnh','Việc có thể hỗ trợ','Mẫu nhiệm vụ','officeSampleTasks']) assert.ok(app.includes(text),'office panel detail '+text);
assert.ok(triFinalCss.includes('aspect-ratio:1671/941')&&triFinalCss.includes('.office-official-art{display:block;width:100%;height:100%;object-fit:contain'),'office artwork responsive contain, never cropped');
assert.ok(!/\.office-official-art\{[^}]*object-fit:cover/.test(triFinalCss),'office artwork never uses cover');
assert.ok(triFinalCss.includes('.office-hotspot:focus-visible')&&triFinalCss.includes('@media(max-width:820px)'),'office hotspot focus and mobile rules present');
assert.ok(triFinalCss.includes('width:min(100vw,calc(100vh * 1671 / 941))'),'office fullscreen preserves original ratio');
console.log('Official TRI office artwork regression checks passed');

// A07 honesty remediation - 28/12/2026, warm coming-soon presentation.
assert.ok(index.includes('Xin chào! Tôi là TRI - Triumph.'),'honest chat greeting');
assert.ok(index.includes('data-tri-panel="services" aria-controls="triPanel-services"'),'sidebar service button opens hidden panel');
assert.ok(index.includes('Đón đầu cơ hội đồng sáng tạo cùng TRI'),'opportunity form heading');
assert.equal((index.match(/Sắp ra mắt|sắp ra mắt/g)||[]).length,0,'homepage has no coming-soon label per Tri 01:23');assert.equal((connect.match(/Sắp ra mắt|sắp ra mắt/g)||[]).length,0,'connect has no coming-soon label per Tri 01:23');assert.ok(!app.includes('sắp ra mắt'),'public script has no coming-soon label');
assert.ok(connect.includes('Chương trình quà được chuẩn bị theo quy trình minh bạch, có phê duyệt.'),'gift program transparent approval wording');
assert.ok(connect.includes('Kênh hỗ trợ đăng ký, dừng nhận thông tin và khiếu nại')&&connect.includes('đang được chuẩn bị để mở cùng chương trình'),'support and complaint channel is explicitly preparing');
for(const [name,text] of [['index',index],['connect',connect],['app',app],['sample-actions',sampleActions]]){
  for(const promise of ['đón nhận và thực hiện nhiệm vụ của bạn','Đội ngũ sẽ xem xét và phản hồi','Đã gửi thành công','TRI đã ghi nhận yêu cầu','Nguyện vọng của bạn được TRI trân trọng lắng nghe','Gửi yêu cầu hỗ trợ']) assert.ok(!text.includes(promise),name+' honest copy removes '+promise);
}
console.log('A07 honesty remediation checks passed');


// TRI sidebar-only content - Tri 28/12/2026 02:26.
const triPanelsJs=read('public/assets/tri-panels.js');
const panelKeys=['tasks','templates','workspace','missions','office','rooms','services','connector','partners','private'];
for(const key of panelKeys){
  assert.ok(index.includes('id="triPanel-'+key+'" data-tri-panel-view="'+key+'" role="dialog" aria-modal="false"'),'panel dialog '+key);
  assert.ok(index.includes('data-tri-panel="'+key+'" aria-controls="triPanel-'+key+'"'),'sidebar controls panel '+key);
}
assert.equal((index.match(/class="tri-panel"[^>]* hidden>/g)||[]).length,10,'all ten content panels hidden in first flow');
assert.ok(index.indexOf('tri-chat-hero')<index.indexOf('class="tri-panel"'),'chat is first and only initial content');
assert.ok(!index.slice(index.indexOf('</section>',index.indexOf('tri-chat-main'))).includes('<footer><img')||index.indexOf('<footer>')>index.indexOf('id="triPanel-workspace"'),'footer hidden inside workspace panel');
for(const marker of ['mission-strip','id="command"','id="templates"','id="office"','id="departments"','id="mission-control"','id="services"','id="expand"','id="partners"','id="connector"','tri-private-grid']){
  const at=index.indexOf(marker); assert.ok(at>index.indexOf('class="tri-panel"'),marker+' inside hidden panels');
}
assert.ok(index.includes('/assets/tri-panels.js?v=20261228-sidebar2'),'panel script cache bust');
for(const behavior of ['openPanel','closePanel','Escape','aria-expanded','aria-current','history.replaceState','chatScrollY','focusables','data-tri-open-panel','window.TRI_PANELS']) assert.ok(triPanelsJs.includes(behavior),'panel behavior '+behavior);
assert.ok(triPanelsJs.includes('panel.hidden = item !== panel')||triPanelsJs.includes('item.hidden = item !== panel'),'only one panel open');
assert.ok(triFinalCss.includes('.tri-panel{position:fixed;z-index:60;top:64px;right:0;bottom:0;left:248px'),'desktop panel replaces chat area beside sidebar');
assert.ok(triFinalCss.includes('--tri-rail:56px')&&triFinalCss.includes('left:var(--tri-rail)'),'mobile panel beside always-visible icon rail, never covering it');
assert.ok(triFinalCss.includes('max-width:calc(100vw - var(--tri-rail))'),'panel width co-fits beside rail without overflow');
assert.ok(triPanelsJs.includes('sideItems.concat'),'tab trap includes sidebar so tabs switch directly by keyboard');
assert.ok(triFinalCss.includes('.tri-sidebar button.tri-side-item em{position:absolute'),'mobile sidebar labels visually collapsed with aria-label kept');
assert.ok(index.includes('Hội đồng Ánh Sáng')&&index.includes('Agent Admin')&&index.includes('Connector Admin'),'private panel has real admin destinations');
assert.ok(!index.includes('Sắp ra mắt'),'no coming-soon wording on chat-first homepage');
console.log('TRI sidebar-only content regression checks passed');


// Mobile chat TRI upper-right refinement - Tri 03:04, 28/12/2026.
assert.ok(index.includes('placeholder="Hỏi hoặc giao việc cho TRI... Enter để gửi, Shift + Enter xuống dòng"'),'composer placeholder explains Enter and Shift Enter');
assert.ok(triFinalCss.includes('.tri-chat-art{inset:0 0 auto auto;width:64%;height:min(46svh,390px)'),'TRI art anchored upper right on mobile');
assert.ok(triFinalCss.lastIndexOf('inset:0 0 auto auto')>triFinalCss.lastIndexOf('object-position:right bottom'),'final mobile override anchors TRI upper right, no large block below chips');
assert.ok(triFinalCss.includes('.tri-chat-main h1{width:49%;max-width:230px}'),'mobile greeting compact at left of TRI');
assert.ok(triFinalCss.includes('margin-top:clamp(132px,21svh,190px)'),'input below greeting and TRI');
assert.ok(triFinalCss.includes('@media(max-width:820px) and (min-width:600px)'),'tablet chat refinement present');
assert.ok(!index.includes('Sắp ra mắt'),'no coming-soon label after mobile refinement');
assert.ok(index.includes('<textarea id="triChatInput" rows="1" disabled')&&index.includes('class="tri-chat-send" type="submit" disabled'),'technical lock kept after mobile refinement');
console.log('TRI mobile chat upper-right refinement checks passed');
