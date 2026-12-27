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
assert.ok(index.includes('class="hero-final-art" src="/assets/tri-hero-final.webp"'),'new full-frame TRI hero art');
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

// TRI UI Design Final regression - Tri approved mockup 27/12/2026.
const triFinalCss=read('public/assets/tri-ui-final.css');
const nav=index.slice(index.indexOf('<nav id="navigation">'),index.indexOf('</nav>'));
for(const item of ['>Văn phòng</a>','>12 phòng</a>','>Dịch vụ</a>','>Đề xuất</a>','>Đối tác</a>','>Khu vực riêng tư</a>']) assert.ok(nav.includes(item),'final nav '+item);
assert.ok(!nav.includes('>Kết nối</a>'),'final nav matches approved mockup without extra item');
for(const text of ['Công ty AI Agent','Kiên Trì','Bền Bỉ','Trí Tuệ','TRI - Triumph được kiến tạo với sứ mệnh đồng hành, sáng tạo và phụng sự con người bằng tình yêu và trí tuệ.','Tham quan văn phòng','Khám phá dịch vụ']) assert.ok(index.includes(text),'final hero '+text);
assert.ok(index.indexOf('hero-final')<index.indexOf('mission-strip')&&index.indexOf('mission-strip')<index.indexOf('identityTitle'),'six missions immediately below hero');
assert.equal((index.match(/class="mission-strip"/g)||[]).length,1,'one six-mission strip');
assert.ok(index.includes('class="hero-final-art" src="/assets/tri-hero-final.webp"'),'full-frame hero art 1920x1088');
assert.ok(!index.includes('tri-ui-design-final-mockup'),'mockup itself never used as hero');
// Hero matches mockup: no large English lines and no DEMO strip inside/above hero
const heroBlock=index.slice(index.indexOf('hero-final'),index.indexOf('mission-strip'));
for(const en of ['Tenacity - Resilience - Intelligence','TRI - Triumph AI Agent and CEO','Believe - Persevere - Triumph','DEMO - Dữ liệu mẫu','NOT CONNECTED']) assert.ok(!heroBlock.includes(en),'hero clean of '+en);
assert.ok(!heroBlock.includes('hero-corner-label')&&!heroBlock.includes('hero-action-note'),'Tri 23:25 public hero has no UI ONLY corner or action warning');
assert.ok(!index.includes('data-preview-slot'),'public homepage has no status banner slot');
assert.ok(previewGuard.includes('isAdminPage'),'preview guard status banner only on admin pages');
const missionBlock=index.slice(index.indexOf('mission-strip'),index.indexOf('identityTitle'));
for(const line of ['Tenacity - Resilience - Intelligence</strong>','TRI - Triumph AI Agent and CEO','Believe - Persevere - Triumph','bilingual-intro']) assert.ok(!missionBlock.includes(line),'Tri 00:08 removed bilingual line '+line);
assert.ok(missionBlock.indexOf('Sáu sứ mệnh hành động')<missionBlock.indexOf('mission-grid'),'six missions heading immediately below hero');
assert.ok(triFinalCss.includes('.tri-final .mission-strip{padding:36px 0 12px')&&triFinalCss.includes('.tri-final .mission-strip .eyebrow{margin:0}')&&!triFinalCss.includes('bilingual-intro'),'balanced spacing, no bilingual intro CSS');
assert.ok(!index.includes('footer-demo'),'public footer has no status warning strip');
assert.ok(triFinalCss.includes('object-fit:contain')&&triFinalCss.includes('object-position:right center'),'desktop hero art contained right, full body never cropped');
assert.ok(!/\.hero-final-art\{[^}]*object-fit:cover/.test(triFinalCss),'hero art never uses cover that cuts feet at 1920x985');
assert.ok(triFinalCss.includes('.hero-final::before{content:"";position:absolute;z-index:0;inset:0;width:auto;height:auto;transform:none;background:url("/assets/tri-hero-final.webp") center 44%/cover no-repeat'),'backdrop layer inset 0 with cover, celestial width/transform reset, scene reaches left edge');
assert.ok(!triFinalCss.includes('175% auto'),'backdrop never uses 175% sizing that left a cream panel and vertical seam');
assert.ok(triFinalCss.includes('mask-image:linear-gradient(90deg,transparent 0%,transparent 36%,rgba(0,0,0,.35) 46%,#000 58%)'),'sharp contain art left edge dissolves into backdrop, no vertical seam');
assert.ok(triFinalCss.includes('.hero-final-shade{position:absolute;z-index:2;inset:0;background:linear-gradient(90deg,rgba(255,253,248,.48) 0%'),'pearl shade is a gradual light layer, never a white block cutting the scene');
assert.ok(triFinalCss.includes('mask-image:none'),'mobile art mask reset so full scene and face stay whole');
assert.ok(triFinalCss.includes('height:46%;object-fit:contain;object-position:center bottom'),'mobile hero scene contained at bottom, copy never covers face');
assert.ok(triFinalCss.includes('font-size:clamp(20px,6vw,28px);white-space:nowrap'),'mobile motto stays one line without overflow');
assert.ok(!index.includes('tri-ui-design-final-mockup'),'mockup image is not used as website');
assert.ok(triFinalCss.includes('@media(max-width:820px)'),'mobile hero rules present');
assert.ok(index.includes('href="#office">Tham quan văn phòng'),'tour button scrolls to office');
assert.ok(index.includes('href="#services">Khám phá dịch vụ'),'service button navigates internally');
for(const text of ['DEMO - Dữ liệu mẫu','NOT CONNECTED - Chưa đấu nối','UI ONLY - Chỉ giao diện','DISABLED - Thực thi thật đã khóa','READ ONLY - Chỉ đọc','Gửi nhiệm vụ - DISABLED']) assert.ok(!index.includes(text)&&!connect.includes(text),'public pages clean of warning '+text);
assert.ok(index.includes('aria-label="Tiếp nhận nhiệm vụ sắp ra mắt"')&&index.includes('>Sắp ra mắt</button>'),'coming-soon submit is honest and disabled');
assert.equal((index.match(/type="submit" disabled/g)||[]).length,3,'all homepage submit buttons disabled in UI-only markup');
for(const metric of ['Total Invited','Total Registered','Total Connections','Total Gifts','Total Gift Value','Active Connections','Learning Participation','Community Growth']) assert.ok(index.includes(metric),'connector metric '+metric);
assert.ok(index.includes('/connect-admin.html#hang-doi'),'connector queue link is real');
for(const page of [index,connect,connectAdmin,admin,agentAdmin]){
  assert.ok(page.includes('tri-ui-final.css?v=20261228-3'),'final CSS cache bust on every page');
  assert.ok(page.includes('href="/assets/tri-logo-64.png"'),'TRI favicon on every page');
  assert.ok(!page.includes('<style>')&&!/\sstyle="/.test(page),'no CSP-blocked inline style');
}
assert.ok(index.includes('property="og:url" content="https://tri.fun.rich/"')&&index.includes('name="twitter:image"'),'homepage share metadata complete');
assert.ok(connect.includes('property="og:url" content="https://tri.fun.rich/connect"')&&connect.includes('name="twitter:image"'),'connect share metadata complete');
assert.ok(admin.includes('name="robots" content="noindex,nofollow"'),'private area noindex');
assert.ok(previewGuard.includes('UI ONLY - Chỉ giao diện'),'admin-only guard banner states UI ONLY');
console.log('TRI UI Design Final regression checks passed');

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
assert.ok(index.includes('Cảm ơn bạn đã quan tâm. TRI sẽ mở khu vực tiếp nhận khi chương trình sẵn sàng.')&&app.includes('Khu vực tiếp nhận sắp ra mắt.'),'honest coming-soon public form copy');
assert.ok(connect.includes('TRI sẽ mở kênh tiếp nhận nguyện vọng khi chương trình sẵn sàng.')&&sampleActions.includes('TRI sẽ mở kênh tiếp nhận nguyện vọng khi chương trình sẵn sàng.'),'honest connect coming-soon copy');
assert.equal((index.match(/<input disabled|<select disabled|<textarea disabled|<button[^>]*disabled/g)||[]).length,25,'homepage form fields and submits remain disabled');
assert.equal((connect.match(/<input disabled|<select disabled|<textarea disabled|<button[^>]*disabled/g)||[]).length,5,'connect form fields and submit remain disabled');
assert.ok(previewGuard.includes('isAdminPage&&!document.querySelector("[data-preview-banner]")'),'status banner remains admin-only');
assert.ok(previewGuard.includes('if(s&&isAdminPage)'),'locked-form warning text remains admin-only');
console.log('Tri 23:25 public warning removal regression checks passed');
// TRI office redesign 28/12/2026 - patterns from large AI agents, TRI identity kept.
for(const text of ['Giao nhiệm vụ cho TRI - Triumph','Bạn muốn TRI cùng kiến tạo điều gì?','Thư viện mẫu một chạm','Nghiên cứu FUN Ecosystem','Hướng dẫn người mới','Bài học Urantia','Dẫn thiền','Nội dung yêu thương','Kế hoạch LoveHUB','Kiểm thử sản phẩm','Kinh tế trao tặng','Hợp tác Agent','Mission Control - Trung tâm điều phối nhiệm vụ','Tiến độ minh bạch, bằng chứng rõ ràng','Khu kết quả','Tài liệu song ngữ','Connector Care','Wisdom Academy','Creation Meditation Studio','Technology Agent Lab','Economy Stewardship Audit']) assert.ok(index.includes(text),'office redesign '+text);
assert.equal((index.match(/class="template-chip"/g)||[]).length,9,'nine one-touch templates');
assert.ok(index.indexOf('id="command"')<index.indexOf('id="office"')&&index.indexOf('id="departments"')<index.indexOf('id="mission-control"'),'CEO command, rooms, then mission control order');
assert.ok(index.includes('<textarea id="taskPrompt" disabled'),'natural task box locked in markup');
assert.ok(app.includes('template-chip')&&app.includes('Mẫu đã chọn'),'template selection is local interactive UI');
assert.ok(app.includes('Giao việc cho phòng'),'room capability cards link to command center');
assert.ok(index.includes('Giao nhiệm vụ cho TRI - Triumph <span class="coming-soon-badge">Sắp ra mắt</span>'),'command center carries subtle coming-soon label');
assert.equal((app.match(/Giao việc cho phòng - Sắp ra mắt/g)||[]).length,2,'both room assign buttons carry coming-soon label');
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
assert.ok(index.includes('TRI - Triumph được kiến tạo với sứ mệnh đồng hành, sáng tạo và phụng sự con người bằng tình yêu và trí tuệ.'),'honest hero mission sentence');
assert.ok(index.includes('href="#services">Khám phá dịch vụ'),'hero service button is internal navigation');
assert.ok(index.includes('Đón đầu cơ hội đồng sáng tạo cùng TRI')&&index.includes('coming-soon-badge'),'coming-soon opportunity form heading');
assert.equal((index.match(/>Sắp ra mắt<\/button>/g)||[]).length,3,'all homepage intake buttons say coming soon');
assert.ok(connect.includes('Chương trình quà đang được chuẩn bị và sắp ra mắt.')&&connect.includes('Cách tham gia khi chương trình mở'),'gift program is explicitly preparing');
assert.ok(connect.includes('Kênh hỗ trợ đăng ký, dừng nhận thông tin và khiếu nại')&&connect.includes('đang được chuẩn bị để mở cùng chương trình'),'support and complaint channel is explicitly preparing');
for(const [name,text] of [['index',index],['connect',connect],['app',app],['sample-actions',sampleActions]]){
  for(const promise of ['đón nhận và thực hiện nhiệm vụ của bạn','Đội ngũ sẽ xem xét và phản hồi','Đã gửi thành công','TRI đã ghi nhận yêu cầu','Nguyện vọng của bạn được TRI trân trọng lắng nghe','Gửi yêu cầu hỗ trợ']) assert.ok(!text.includes(promise),name+' honest copy removes '+promise);
}
console.log('A07 honesty remediation checks passed');
