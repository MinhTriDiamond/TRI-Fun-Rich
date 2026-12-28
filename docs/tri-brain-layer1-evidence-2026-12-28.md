# TRI Brain Layer 1 - Bang chung kiem thu (28/12/2026)

Tri phe duyet Layer 0 va Layer 1 luc 08:08 ngay 28/12/2026.
Ngan sach 0 USD, Mock Provider, Preview cach ly, production UI ONLY.

## Da xay

- src/brain/gateway.ts: TRI Intelligence Gateway Core.
  Identity, System Instructions 5 lop phien ban
  tri-system-instructions-v1-2026-12-28, SHA-256
  1379d8194bb03021b6fedbdd3b01529b6cf36afdb7765c7cc37a73539e91f2f5.
  Provider Adapter Mock, Policy Engine Default Deny doc lap LLM,
  Cost Governor giu truoc nguyen tu ngan sach 0, Audit Log sieu du
  lieu, Emergency Stop, xac thuc server danh tinh kiem thu tong hop,
  Idempotency, mot mo hinh moi luot, retry tat, dong thoi 1,
  Wonder khoa, headers Cloudflare cf-aig-collect-log-payload false,
  cf-aig-skip-cache true, cf-aig-max-attempts 1.
- functions/api/chat.ts: endpoint chat rieng POST /api/chat,
  streaming SSE Mock ghi ro kiem thu, chi Preview hostname.
  Production tri.fun.rich va tri-fun-rich.pages.dev bi khoa 503
  trong ma, khong phu thuoc bien moi truong.
- Agent Run va MCP giu khoa cung 503. Khong cong cu, Connector,
  gui tin, qua, tai chinh. Khong khoa API that, khong chi tien,
  khong du lieu that.

## Kiem thu P0 BRAIN-AUD-001 den 010

tests/brain-layer01.mts, chay trong npm test toan bo:

- 001 Xac thuc server: an danh, sai vai, het han deu 401, 0 provider call.
- 002 Giu truoc nguyen tu: tran 0 chan uoc tinh tra phi, dong thoi
  vuot tran bi chan, trang thai khong chac chan khong nha giu truoc.
- 003 Mot tang retry: retry tat, cf-aig-max-attempts 1, dong thoi 1.
- 004 Cach ly: production hostname 503, Preview hostname qua.
- 005 Policy doc lap LLM: agent-run, mcp, tool, connector,
  send-message, gift, finance va chen lenh deu 403 truoc provider.
- 006 Nhat ky sieu du lieu: khong noi dung tin nhan, headers rieng tu.
- 007 Emergency Stop: dung luot moi 503, mo lai qua kiem thu.
- 008 Phan vung bo nho: truy cap cheo nguoi dung bi chan.
- 009 Khong chuyen nguon thanh toan chua phep: mo hinh tra phi va
  Wonder bi tu choi o Layer 1, 0 provider call.
- 010 Endpoint cu khoa: Agent Run 503, MCP 503, chat production 503,
  chat Preview SSE 200 ghi ro MOCK.

Ket qua: npm test toan bo dat, build dat, typecheck brain dat.

## Gioi han ghi ro

- Cost Governor Layer 1 nguyen tu trong mot isolate; Durable Objects
  la thiet ke production o lop sau.
- Xac thuc danh tinh kiem thu tong hop chi Preview; xac thuc nguoi
  dung that la Layer 2.
- Chua merge production. Layer 2 TRI Chat can Tri chot nha cung cap,
  khoa qua trang bao mat, ngan sach rieng.
