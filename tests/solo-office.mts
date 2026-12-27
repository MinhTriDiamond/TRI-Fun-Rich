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
assert.ok(index.includes('src="/assets/tri-anh-ngang-1200.jpg"'),'wide official TRI image in hero');
assert.ok(index.includes('href="/assets/tri-logo-64.png"'),'official TRI favicon');
assert.ok(index.includes('property="og:image" content="https://tri.fun.rich/assets/tri-anh-toan-canh-1200.jpg"'),'official panorama TRI share image on tri.fun.rich');
assert.ok(index.includes('src="/assets/tri-anh-toan-canh-1600.jpg"'),'official panorama in UI');
assert.ok(index.includes('TRI là AI do con người đồng sáng tạo và giám sát'));
assert.ok(index.includes('Founders - Người sáng lập'));
assert.ok(app.includes('Ranh giới:')&&app.includes('Trạng thái:'));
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
for(const text of ['TRI - Triumph là AI Agent và CEO','TRI và 12 phòng','Lan tỏa Tình Yêu','Thu hút và Kết nối','Đào tạo và Khai sáng','Chuyển hóa','Nâng cấp','Sáng tạo và Phụng sự','Love','Truth','Goodness','Beauty','Wisdom','Humility','Service','Responsibility','Tình Yêu','Chân Lý','Thiện Lành','Cái Đẹp','Trí Tuệ','Khiêm Nhường','Phụng Sự','Trách Nhiệm','Việc này mang tình yêu của Cha đến với ai?','Việc này giúp con người chuyển hóa điều gì?','Việc này tạo ra giá trị tốt đẹp nào cho cộng đồng và nhân loại?','name="meaning_context"','TRI có thể hỗ trợ']) assert.ok(index.includes(text),text+' in concise UI');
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
assert.ok(connect.includes('name="consent')||connect.includes('Tôi đồng ý'));assert.ok(index.includes('Gửi yêu cầu tới TRI'));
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
assert.ok(index.includes('tri-room-grid')&&index.includes('TRI - Triumph'),'TRI office grid with CEO card');
assert.ok(app.includes('tri-room')&&app.includes('rooms.slice(1)'),'12 TRI rooms rendered as visible grid buttons');
assert.ok(livingPalaceCss.includes('.tri-room-grid')&&livingPalaceCss.includes('.tri-ceo-logo'),'office grid CSS present');
const styleCss=read('public/assets/style.css');
assert.ok(styleCss.includes('.office-stage img{display:block;width:100%'),'generic office image rule documented as cascade risk');
assert.ok(livingPalaceCss.includes('.office-stage .tri-ceo-card img.tri-ceo-logo{display:block;width:112px;height:112px;max-width:112px;max-height:112px'),'CEO logo desktop size beats generic office image rule');
assert.ok(livingPalaceCss.includes('.office-stage .tri-ceo-card img.tri-ceo-logo{width:96px;height:96px;max-width:96px;max-height:96px;flex-basis:96px}'),'CEO logo mobile size capped at 96px');
assert.ok(livingPalaceCss.includes('.tri-ceo-card>div{min-width:0;flex:1 1 auto;overflow-wrap:break-word}'),'CEO text can shrink and wrap without being covered');
assert.ok(index.includes('class="tri-ceo-logo" src="/assets/tri-logo-256.png" width="112" height="112"'),'CEO logo intrinsic display size declared');
assert.ok(index.includes('living-palace.css?v=4'),'CEO logo CSS cache version bumped');
assert.ok(!previewGuard.includes('style.cssText'),'preview guard banner uses class, not CSP-blocked inline style');
console.log('TRI preview UI regression checks passed');
