# TRI Brain Layer 0 - Xac minh nen tang (28/12/2026)

Tri phe duyet Layer 0 va Layer 1 luc 08:08 ngay 28/12/2026, ngan sach 0 USD,
Mock Provider. Khong khoa API that, khong chi tien, khong du lieu that.
Production tri.fun.rich giu UI ONLY khong doi.

## Meta Model API - Muse

- Model: muse-ember-1.1, muse-spark-1.3, muse-wonder-1.0 (preview).
- Gia Standard moi trieu token (vao / cached / ra): Ember 1.1
  0,07 / 0,002 / 0,35 USD; Spark 1.3 1,25 / 0,15 / 4,25 USD;
  Wonder 1.0 4,00 / 0,20 / 20,00 USD.
- Model API chi co Standard mode: noi dung khong dung huan luyen mo hinh.
  Contributor mode chi trong Muse Code subscription, TRI khong dung.
- Zero Data Retention: che do rieng cho team du dieu kien, can xac minh
  truoc hoi thoai nguoi dung that.
- Quyen tai khoan Tri dung tung model: CHUA xac nhan, kiem tra khi cap
  khoa qua trang bao mat o Layer 2.
- Nguon: https://dev.meta.ai/docs/pricing-rate-limits

## Cloudflare AI Gateway - Custom Providers

- Custom Providers cho phep nha cung cap chua tich hop san di qua AI
  Gateway: observability, caching, rate limiting. Tao bang API token
  quyen AI Gateway Write, base_url HTTPS, slug duy nhat, tham chieu
  custom-{slug}. Co co beta.
- Phuong an A uu tien kiem chung: TRI qua Cloudflare AI Gateway toi
  Muse API bang Custom Provider (xac thuc, streaming, token usage,
  chi phi, nhat ky sieu du lieu). Chua kiem thu that vi chua khoa.
- Phuong an B du phong: TRI Intelligence Gateway goi Muse truc tiep
  phia may chu voi day du Policy Engine, Cost Governor, Audit Log.
- Headers rieng tu bat buoc: cf-aig-collect-log-payload: false,
  cf-aig-skip-cache: true, cf-aig-max-attempts: 1.
- Nguon: https://developers.cloudflare.com/api/resources/ai_gateway/subresources/custom_providers/methods/create

## Gemini - Google

- Gia paid tier tham chieu moi trieu token (vao / ra): Gemini 3.5
  Flash-Lite 0,30 / 2,50 USD; Gemini 3.8 Flash 0,75 / 3,75 USD den
  31/12/2026, tang 1,50 / 7,50 USD tu 01/01/2027; Gemini 4 Hydrogen
  1,50 / 7,50 USD. Output gom thinking tokens.
- Free tier: noi dung dung cai thien san pham, nguoi duyet co the doc.
  Paid tier: khong dung huan luyen, log gioi han phat hien vi pham.
  TRI chi dung paid tier cho du lieu that, khong free tier.
- Chua khoa, chua chi tien.

## OpenAI

- Gia tham chieu moi trieu token (vao / ra): GPT-6 Luna 0,10 / 0,50 USD;
  GPT-6.1 Terra 1,00 / 5,00 USD; GPT-6.2 Sol 2,00 / 10,00 USD.
- Du lieu API khong dung huan luyen tru khi opt-in. Abuse logs toi da
  30 ngay mac dinh. Zero Data Retention can phe duyet rieng.
- Chua khoa, chua chi tien.

## Thiet ke Preview cach ly

- Nhanh rieng feature/tri-brain-layer01, Preview Cloudflare Pages rieng,
  production tri.fun.rich va tri-fun-rich.pages.dev bi khoa trong ma
  (hostname guard), khong phu thuoc bien moi truong.
- Danh tinh kiem thu tong hop test-*, vai tri-operator / tri-tester,
  chi tren Preview hostname. Xac thuc nguoi dung that la Layer 2.
- Ngan sach 0 USD: chi Mock chi phi 0 qua duoc Cost Governor.
  Moi mo hinh tra phi bi Policy Engine tu choi o Layer 1.
- Agent Run, MCP, cong cu, Connector, gui tin, qua, tai chinh khoa.
- Rollback: dong PR nhap, giu nhanh; production khong doi nen khong
  can rollback production.

## Gioi han ghi ro

- Chua xac minh quyen tai khoan, Custom Provider voi Muse that,
  dieu khoan luu tru tung nha cung cap o muc hop dong.
- Tat ca can xac minh lai truoc Layer 2 TRI Chat va cap khoa.
