# Lo trinh hoan thien va trinh bay do an AI Ecommerce

Tai lieu nay la ke hoach tu hien trang den ban demo hoan chinh chay tren laptop cua nhom. Muc tieu la co mot ban local on dinh de trinh bay truc tiep, dong thoi co the dung ten mien rieng de thay co truy cap nhu mot website that trong ngay bao cao.

## 1. Ket qua cuoi cung can dat

Den ngay thuyet trinh, nhom can co mot he thong dap ung du cac luong sau:

1. Khach hang nhap nhu cau bang ngon ngu tu nhien.
2. AI qua 9router trich xuat muc dich, ngan sach, thoi han va yeu cau bo sung.
3. Backend tim san pham trong catalog, loai san pham het hang, vuot ngan sach hoac khong dung thoi han.
4. Backend xep hang san pham theo chinh sach nguoi ban va chi dung loi nhuan khi co du gia von, phi.
5. Chatbot tra loi bang du lieu that trong catalog, co the de xuat goi co ban va goi nang cap.
6. Khach thay gia chenh lech va quyen loi tang them, nhung khong thay gia von, phi hoac loi nhuan noi bo.
7. Admin tao noi dung san pham bang AI, xem cac du kien khoa, duyet hoac tu choi ban nhap.
8. Storefront, gio hang, checkout, thanh toan mo phong, tra cuu don va tai khoan chay duoc end-to-end.
9. Toan bo demo chay duoc o che do AI that qua 9router va van co mock fallback khi mat mang hoac het quota.
10. Website co the mo bang ten mien rieng khi laptop cua nhom dang chay server.

## 2. Kien truc ban demo

```text
Trinh duyet cua khach/admin
          |
          v
Next.js tren laptop cua nhom
  |       |             |
  |       |             +--> Catalog, ton kho, gia ban
  |       +----------------> Logic loc, ranking, upsell
  +------------------------> 9router tai localhost:20128/v1
                                  |
                                  +--> Model/tai khoan con quota
```

Nguyen tac quan trong:

- Khong mo cong `20128` cua 9router truc tiep ra Internet.
- Trinh duyet chi goi cac route `/api/...` cua Next.js.
- API key, router token va thong tin tai khoan chi nam trong `.env.local` tren laptop.
- AI khong duoc tu quyet dinh gia, ton kho, thoi han, bao hanh hoac loi nhuan.
- Backend la nguon quyet dinh cuoi cung cho san pham va du kien thuong mai.

## 3. Hien trang

### Da co

- Storefront Next.js responsive.
- Catalog 15 san pham va anh demo.
- Tim kiem, trang chi tiet, gio hang, checkout, tai khoan va don hang mo phong.
- API chatbot va Content Studio.
- Logic loc theo ngan sach, ton kho va thoi han.
- Logic xep hang theo do phu hop, ton kho va loi nhuan.
- Cau hinh admin cho strategy, minimum stock, upsell va so goi de xuat.
- Du lieu gia von va phi demo nam rieng o backend.
- Test cho truong hop goi dat hon nhung lai thap, het hang, vuot ngan sach va thieu chi phi.
- Che do mock va adapter Core API.
- `npm run check` hien chay thanh cong; lint con mot so warning khong chan build.

### Con thieu hoac chua chot

- Chua co adapter goi truc tiep 9router.
- Chatbot Next.js van phan tich nhu cau chu yeu bang keyword local.
- Chua co Structured Output that tu model qua 9router.
- Catalog legacy trong `data.js` va catalog Next.js trong `public/demo-assets/products.json` van ton tai song song.
- Test Node legacy va ung dung Next.js chua dung hoan toan cung mot nguon du lieu.
- Giao dien Content Studio Next.js chua hoan chinh nut duyet, tu choi va canh bao validation.
- Chua co test end-to-end cho cac route Next.js chinh.
- AI Usage Log van la mau, chua co nhat ky that cua tung thanh vien.
- Slide, bao cao va kich ban trinh bay can cap nhat theo phien ban code cuoi.
- Chua co quy trinh khoi dong laptop, domain, HTTPS va fallback cho ngay demo.

## 4. Thu tu cong viec bat buoc

### Giai doan A - Chot nen tang du lieu

Muc tieu: moi phan cua he thong dung cung mot catalog.

Cong viec:

- Chon `public/demo-assets/products.json` lam catalog chinh cua ban Next.js.
- Chuyen cac metadata tu van can thiet vao schema san pham chinh: use cases, audiences, keywords, features va limitations.
- Chuyen test recommendation sang catalog chinh.
- Danh dau `data.js`, `server.mjs` va giao dien HTML cu la legacy, hoac loai khoi luong chay chinh sau khi da chuyen het test.
- Kiem tra toan bo 15 ID san pham giua catalog, economics, anh va route chi tiet.
- Dam bao moi san pham co gia, thoi han, bao hanh, tinh trang va thong tin ton kho hop le.

Tieu chi hoan thanh:

- Chatbot, Content Studio, storefront va test dung cung mot catalog.
- Khong con truong hop test pass tren catalog cu nhung website tra ket qua khac.
- Tat ca ID trong economics phai ton tai trong catalog.

### Giai doan B - Tich hop 9router

Muc tieu: co AI that o backend nhung van giu mock fallback.

Them che do runtime:

```text
mock   -> logic cuc bo, dung khi offline
router -> goi 9router tai OpenAI-compatible endpoint
core   -> adapter Core API neu sau nay can deploy rieng
```

Bien moi truong de xuat:

```env
AI_BACKEND_MODE=router
AI_ROUTER_BASE_URL=http://127.0.0.1:20128/v1
AI_ROUTER_API_KEY=
AI_ROUTER_MODEL=
AI_ROUTER_TIMEOUT_MS=20000
AI_ROUTER_FALLBACK_TO_MOCK=true
```

Cong viec:

- Tao module server-only de goi 9router.
- Ho tro endpoint ma 9router expose, uu tien OpenAI-compatible `chat/completions` hoac `responses` tuy API thuc te.
- Dat timeout, parse loi va gioi han kich thuoc response.
- Khong log Authorization header, token hoac noi dung nhay cam.
- Co health check noi bo de biet 9router dang chay, model co san sang hay khong.
- Khi 9router khong san sang, cho phep fallback ve mock va hien thi provider trong response admin/debug.
- Khong de browser goi thang 9router.

Tieu chi hoan thanh:

- Tat 9router thi mock van chay.
- Bat 9router thi response hien dung provider `router`.
- API key/token khong xuat hien trong HTML, JavaScript bundle, response hoac log.
- Timeout cua router khong lam trang web treo vo han.

### Giai doan C - AI hieu cau hoi va retrieval catalog

Muc tieu: AI hieu ngon ngu tu nhien, backend van kiem soat ket qua.

Schema intent de xuat:

```json
{
  "purpose": "dung video TikTok",
  "budgetMax": 100000,
  "durationMonths": 1,
  "preferredProducts": [],
  "comparisonRequested": false,
  "needsClarification": false,
  "clarifyingQuestion": ""
}
```

Cong viec:

- Gui cau hoi hien tai va toi da 8 tin nhan gan nhat cho AI.
- Yeu cau AI tra JSON theo schema, khong tra prose trong buoc trich xuat intent.
- Validate JSON bang backend; neu sai schema thi fallback ve parser local.
- Dung intent de loc catalog theo muc dich, ngan sach, thoi han va ton kho.
- Voi 15 san pham, uu tien structured retrieval va metadata, chua can vector database.
- Chi gui cac san pham da loc vao buoc AI dien dat cau tra loi.
- Neu khong co san pham phu hop, tra mang rong va hoi them thay vi chon ngau nhien.
- Ho tro cau hoi noi tiep nhu "duoi 100k thoi" hoac "dung mot nam".

Day la mo hinh RAG nho gon cua du an:

```text
Question -> Intent extraction -> Catalog retrieval -> Ranking -> Grounded answer
```

Tieu chi hoan thanh:

- AI hieu duoc cac cach noi ngan sach nhu `100k`, `200.000d`, `1,5 trieu`.
- Cau hoi noi tiep giu duoc muc dich cu va cap nhat rang buoc moi.
- Gia, ton kho, thoi han va bao hanh trong response khop catalog 100%.
- Cau hoi ngoai pham vi khong tra san pham ngau nhien.

### Giai doan D - Upsell theo nhu cau nguoi ban

Muc tieu: de xuat nang goi hop ly, khong hy sinh rang buoc cua khach.

Thu tu bat buoc:

1. Loc theo nhu cau.
2. Loai san pham het hang hoac duoi minimum stock.
3. Loai san pham vuot ngan sach.
4. Kiem tra thoi han.
5. Giu mot lua chon co ban.
6. Chi sau do moi xep hang theo fit, stock va profit.

Cong viec:

- Hoan thien economics cho cac san pham muon demo profit ranking.
- Khong bat buoc moi san pham co economics; thieu du lieu phai fallback ve customer fit.
- Tinh loi nhuan noi bo bang `gia thuc thu - cost - fees`.
- Ap dung `maxUpsellPercent` so voi lua chon co ban.
- Tra `priceDifference` va `addedBenefits` cho goi nang cap.
- Khong tra cost, fees, profit hay diem ranking noi bo ra frontend.
- De AI viet ly do dua tren so sanh backend da tinh, khong cho AI tu tao quyen loi.

Bo test bat buoc:

- Goi dat hon nhung loi nhuan thap hon.
- Goi nang cap loi nhuan cao va van trong ngan sach.
- Goi loi nhuan cao nhung het hang.
- Goi loi nhuan cao nhung vuot ngan sach.
- Mot trong cac goi thieu cost hoac fees.
- Admin tat upsell.
- Max upsell la 0%, 20%, 60% va 100%.
- Chi co mot san pham hop le.
- San pham co ton kho khong xac dinh.

Tieu chi hoan thanh:

- Moi recommendation luon thoa rang buoc cua khach truoc khi toi uu cho shop.
- Khi strategy la profit, ket qua chi dung profit neu toan bo tap dang so sanh co du economics.
- Khach luon hieu vi sao goi nang cap dat hon va nhan them gi.

### Giai doan E - Content Studio Structured Output

Muc tieu: admin nhan ban nhap co cau truc, kiem tra du kien va duyet thu cong.

Cong viec:

- Tao JSON Schema cho draft gom title, short description, introduction, target audience, usage, warnings, FAQ va marketing content.
- Neu model qua 9router ho tro `json_schema`, bat strict Structured Output.
- Neu model chi ho tro JSON mode, validate schema tai backend va thu lai toi da mot lan.
- Luon tao `lockedFacts` tu catalog sau khi AI tra ket qua.
- Quet noi dung AI de phat hien ten, gia, thoi han, bao hanh, availability hoac stock bi viet sai.
- Neu validation fail, hien canh bao va vo hieu hoa nut duyet.
- Them nut tao lai, duyet va tu choi tren giao dien `/admin` Next.js.
- Luu trang thai draft toi thieu trong session local; neu con thoi gian co the luu lich su vao backend mock.
- Hien ro model/provider, thoi gian tao va trang thai validation cho admin.

Tieu chi hoan thanh:

- Tat ca draft co JSON hop le.
- Locked facts khop catalog 100%.
- Draft sai du kien khong duoc duyet.
- Admin co the tao lai, duyet va tu choi ma khong can sua code.

### Giai doan F - Kiem thu end-to-end

Muc tieu: chung minh cac route that cua Next.js hoat dong, khong chi test legacy.

Tu dong hoa:

- Unit test parser, retrieval, ranking va validation.
- Integration test 9router bang mock HTTP server, khong phu thuoc quota that khi chay CI.
- Integration test `/api/chat` voi history va product context.
- Integration test `/api/generate-content` khi da login admin.
- Integration test advisor settings.
- Test fallback khi 9router timeout, 401, 429 va 5xx.
- Test khong ro ri token trong response.

Kiem thu thu cong:

- Desktop Chrome/Edge.
- Man hinh mobile.
- Chat tu trang chu va trang chi tiet san pham.
- Dang nhap admin, tao draft, duyet va tu choi.
- Gio hang, checkout, VietQR mo phong, tra cuu don va huy don.
- Doi ngon ngu tren cac trang chinh.
- Mo website bang ten mien tu mot dien thoai dung mang khac.

Moc chat luong:

- `npm run check` exit code 0.
- Khong co loi console nghiem trong.
- Top-3 dung it nhat 80% bo test nghiep vu.
- Du kien catalog dung 100%.
- Trang chinh khong bi tran hoac vo layout tren mobile.

### Giai doan G - Chay laptop nhu VPS

Muc tieu: website truy cap duoc bang ten mien trong ngay thuyet trinh.

Phuong an khuyen nghi: Cloudflare Tunnel.

Ly do:

- Khong can mo port modem.
- Khong can IP tinh.
- Tu dong co HTTPS.
- Giam rui ro expose truc tiep laptop va 9router.

Luong trien khai:

```text
Ten mien -> Cloudflare Tunnel -> http://127.0.0.1:4173 -> Next.js
9router van chi nghe tai 127.0.0.1:20128
```

Cong viec truoc ngay demo:

- Tro DNS ten mien ve Cloudflare neu chua dung Cloudflare.
- Cai `cloudflared` tren laptop.
- Tao tunnel co ten rieng cho do an.
- Map subdomain, vi du `demo.tenmien.vn`, vao `http://127.0.0.1:4173`.
- Kiem tra HTTPS tu dien thoai dung 4G/5G.
- Cau hinh Windows khong sleep khi cam sac.
- Tat auto update/restart trong khung gio trinh bay.
- Cho phep Next.js va cloudflared qua firewall neu can.
- Khong expose port 20128 ra Internet.
- Khong commit file credentials cua tunnel.

Phuong an thay the: port forwarding.

Chi dung khi khong dung duoc tunnel. Can mo port router, cau hinh dynamic DNS neu IP thay doi, reverse proxy va TLS. Phuong an nay nhieu rui ro hon va khong nen la lua chon dau tien cho buoi demo.

Lenh khoi dong du kien:

```powershell
# Terminal 1: khoi dong 9router va kiem tra localhost:20128

# Terminal 2
npm run build
npm start

# Terminal 3
cloudflared tunnel run <ten-tunnel>
```

Luu y: script `start` hien dang chay development server. Truoc khi dong goi can doi thanh production start phu hop, vi du `next start --hostname 127.0.0.1 --port 4173`, con `npm run dev` danh rieng cho phat trien.

### Giai doan H - Tai lieu va thuyet trinh

Muc tieu: moi thanh vien co the giai thich he thong va xu ly khi demo gap su co.

Tai lieu can hoan thanh:

- README cai dat va khoi dong.
- API contract ban cuoi.
- So do kien truc.
- Danh sach test case va ket qua.
- AI Usage Log that cua tung thanh vien.
- Bao cao phan tich nhu cau, thiet ke va ket qua.
- Slide cap nhat theo code cuoi.
- Video demo du phong.

Kich ban trinh bay 8-12 phut:

1. Neu bai toan: khach kho chon goi va nguoi ban ton thoi gian viet noi dung.
2. Gioi thieu kien truc hybrid: AI hieu ngon ngu, backend giu du lieu va quy tac kinh doanh.
3. Demo chatbot voi nhu cau, ngan sach va thoi han.
4. Demo cau hoi noi tiep.
5. Demo upsell va giai thich vi sao khong lo gia von.
6. Demo admin doi strategy va minimum stock.
7. Demo Content Studio tao draft va khoa du kien.
8. Demo mot draft sai bi chan duyet.
9. Trinh bay test, fallback mock va bao mat secret.
10. Ket luan va huong phat trien.

## 5. Lich trinh de xuat tu D-7 den ngay trinh bay

### D-7: chot catalog va branch

- Dong bo code moi nhat.
- Chot catalog chinh.
- Chuyen metadata va test khoi legacy.
- Chia owner ro rang cho 9router, chatbot, Content Studio va deployment.
- Chay `npm run check` lam baseline.

Ban giao: mot catalog, danh sach issue va nguoi phu trach.

### D-6: adapter 9router

- Them runtime mode `router`.
- Goi thu endpoint 9router.
- Them timeout, error mapping va mock fallback.
- Viet mock integration test cho router.

Ban giao: `/api/chat` va `/api/generate-content` co the di qua 9router.

### D-5: intent, retrieval va chat co can cu

- Hoan thanh intent schema.
- Ho tro history va cau hoi noi tiep.
- Retrieval tu catalog chinh.
- Grounded response dua tren danh sach backend da chon.
- Chay bo cau hoi nghiep vu.

Ban giao: chatbot hieu nhu cau va khong bia du lieu catalog.

### D-4: upsell va Content Studio

- Hoan thien economics cho cac kich ban demo.
- Kiem tra customer fit/balanced/profit.
- Them Structured Output va validation.
- Them duyet, tu choi, tao lai tren admin.

Ban giao: hai module AI chay end-to-end.

### D-3: test va sua loi giao dien

- Them integration test cac route Next.js.
- Test desktop/mobile.
- Test account, cart, checkout va order.
- Sua warning quan trong va loi console.
- Dong bang tinh nang moi sau cuoi ngay.

Ban giao: `npm run check` pass va khong con loi nghiem trong.

### D-2: domain va dien tap lan 1

- Chay production build tren laptop trinh bay.
- Cau hinh Cloudflare Tunnel va ten mien.
- Test bang dien thoai/mang khac.
- Dien tap dung kich ban va bam gio.
- Ghi lai tat ca diem cham, cho doi hoac kho hieu.

Ban giao: website public tam thoi va danh sach sua cuoi.

### D-1: dong goi

- Chi sua loi chan demo, khong them tinh nang.
- Cap nhat README, report, slide va AI Usage Log.
- Quay video demo du phong.
- Clone repo vao thu muc sach va chay theo README.
- Tao commit/tag phien ban nop bai.
- Sao luu `.env.local` va credentials tunnel ngoai repository.

Ban giao: code, tai lieu, slide, video va ban backup offline.

### Ngay trinh bay

- Den som 30-45 phut.
- Cam sac laptop, tat sleep va dong ung dung nang.
- Khoi dong 9router, Next.js va tunnel.
- Test chatbot, admin va domain bang dien thoai.
- Giu san mock fallback va video du phong.
- Khong cap nhat dependency hoac pull code moi ngay trinh bay.

## 6. Phan cong de xuat cho 4 thanh vien

### Thanh vien 1 - Backend va deployment

- Adapter 9router.
- Runtime mode va fallback.
- Bao mat secret.
- Build production, tunnel va domain.
- README van hanh.

### Thanh vien 2 - Retrieval va upsell

- Chot catalog va metadata.
- Intent-to-filter mapping.
- Ranking, economics va test case.
- Bao dam khong ro ri du lieu noi bo.

### Thanh vien 3 - Chatbot va storefront QA

- Chat UI, loading, error va history.
- Product cards va so sanh nang goi.
- Test responsive.
- Kiem tra cart, checkout va order.

### Thanh vien 4 - Content Studio va tai lieu

- Structured Output UI.
- Validation, duyet, tu choi va tao lai.
- AI Usage Log, slide va video demo.
- Tong hop ket qua test.

Moi thay doi giao nhau giua cac phan can co mot nguoi review truoc khi merge.

## 7. Kich ban demo chinh

### Tinh huong 1 - Tu van co rang buoc

Khach hoi:

```text
Minh can cong cu dung video TikTok trong mot thang, ngan sach duoi 100.000 dong.
```

Can thay:

- Intent dung video.
- Budget 100.000d.
- Duration 1 thang.
- Chi san pham con hang va dung ngan sach.
- Co ly do va nut xem chi tiet.

### Tinh huong 2 - Cau hoi noi tiep

Khach hoi tiep:

```text
Neu tang them mot chut thi co goi nao bao hanh tot hon khong?
```

Can thay:

- Giu nhu cau dung video.
- Neu co upsell hop le, hien chenh lech gia va quyen loi them.
- Khong hien cost/profit.

### Tinh huong 3 - Chinh sach nguoi ban

- Admin chuyen strategy tu customer fit sang profit.
- Giai thich profit chi duoc dung khi du economics.
- Demo mot goi dat hon nhung khong duoc uu tien neu loi nhuan thap.

### Tinh huong 4 - Content Studio

- Chon san pham.
- Nhap keyword, tone, channel va length.
- Tao draft qua 9router.
- Cho thay locked facts.
- Duyet draft hop le.
- Demo draft sai gia/stock bi chan duyet.

## 8. Ke hoach fallback

### 9router het quota hoac loi

- Tu dong fallback mock neu duoc cau hinh.
- Hien thong bao gon, khong de trang treo.
- Demo logic retrieval va upsell van chay local.

### Mat Internet

- Mo bang `http://127.0.0.1:4173`.
- Chuyen `AI_BACKEND_MODE=mock`.
- Dung du lieu va anh local.

### Domain hoac tunnel loi

- Dung localhost tren may chieu.
- Dung dien thoai quay video du phong neu can chung minh domain.

### Laptop gap su co

- Co ban zip/repo va `.env.local` ma hoa tren USB hoac cloud rieng.
- Co mot may thanh vien khac clone va chay thu truoc D-1.
- Co video demo day du luong chinh.

## 9. Definition of Done

Chi coi du an da hoan thanh khi tat ca muc sau dat:

- [ ] Mot catalog chinh cho ung dung va test.
- [ ] 9router adapter chay duoc tu backend.
- [ ] Mock fallback chay duoc khi router loi.
- [ ] Intent JSON duoc validate.
- [ ] Retrieval khong tra san pham ngau nhien.
- [ ] Gia, ton kho, thoi han va bao hanh dung 100%.
- [ ] Upsell luon ton trong ngan sach, ton kho va policy admin.
- [ ] Cost, fees va profit khong xuat hien o frontend.
- [ ] Content Studio co Structured Output va locked facts.
- [ ] Draft validation fail bi chan duyet.
- [ ] Admin co nut tao lai, duyet va tu choi.
- [ ] `npm run check` exit code 0.
- [ ] Desktop va mobile da test thu cong.
- [ ] Domain HTTPS truy cap duoc tu mang ngoai.
- [ ] 9router khong bi expose cong khai.
- [ ] README du de chay tren may sach.
- [ ] AI Usage Log da dien day du.
- [ ] Bao cao va slide khop voi phien ban code cuoi.
- [ ] Co video va mock fallback du phong.
- [ ] Da tao commit/tag phien ban nop bai.

## 10. Viec can lam ngay tiep theo

Thu tu de nhom bat dau ngay sau buoi hop:

1. Chot va commit toan bo ban Next.js hien tai thanh mot moc an toan.
2. Thong nhat catalog chinh va chuyen test khoi legacy.
3. Xac nhan endpoint, model name va cach auth cua 9router.
4. Viet adapter `router` va integration test bang mock server.
5. Tich hop intent extraction vao chatbot.
6. Hoan thien validation/approval cua Content Studio.
7. Chay lai bo test upsell tren catalog that.
8. Cau hinh Cloudflare Tunnel tren laptop dung de thuyet trinh.

Khong nen lam domain truoc khi luong local va `npm run check` da on dinh. Ten mien chi la lop trinh bay ben ngoai; chat, retrieval, upsell va Content Studio moi la phan can duoc chot truoc.
