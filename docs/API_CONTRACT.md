# API contract cho hai module

Contract nay duoc chot som de frontend, backend va data co the lam song song. Giai doan dau backend co the tra mock JSON dung cau truc nay.

## 1. Chatbot tu van san pham

### Endpoint

```text
POST /api/chat
```

### Request

```json
{
  "question": "Minh can cong cu dung video duoi 100000 dong",
  "productId": null,
  "history": [
    {
      "role": "user",
      "content": "Minh lam noi dung TikTok"
    }
  ]
}
```

`productId` co the la `null` khi chat tu trang chu. Khi chat trong trang chi tiet san pham, frontend gui ID cua san pham hien tai.

Client co the gui `Accept: application/x-ndjson` de nhan tien trinh truc tiep. Moi dong la mot event: `progress` voi `{stage, message}` (context, selection, writing, validation), `heartbeat` moi 15 giay, `result` voi `payload` JSON nhu binh thuong, hoac `error` voi `errorCode`. Loi sau khi stream mo tra event error (HTTP 200), khong co result. Loi input van tra JSON 400. Chi bao cac buoc thuc su chay; greeting/mock khong gia lap buoc AI viet. UI hien thoi gian da cho va luu tien trinh thu gon theo luot, khong hien suy luan noi bo hay phan tram gia. Ngat ket noi huy request AI. Client khong gui Accept tiep tuc nhan JSON.
`question` phai la chuoi khong rong, toi da 300 ky tu. JSON sai, body null va productId khong phai chuoi tra 400. Backend dung toi da 20 tin gan nhat de giu nhu cau khi khach bo sung ngan sach hoac thoi han. Noi dung assistant chi dung de xac dinh goi vua nhac va phuong an da de nghi; gia, chinh sach va ton kho luon doc lai tu catalog.

### Nghiep vu hoi thoai

- Nho nhu cau qua cac cau ngan nhu `100k`, `mot thang`, `goi do`. Khi doi linh vuc, bo ngan sach/thoi han cu. Rang buoc moi thay the rang buoc cu.
- Phan biet thoi han su dung, thoi gian bao hanh va tuoi tai khoan. Khong hieu 4K/8K cua video la gia tien.
- Hoi ro khi thieu nhu cau, giai tri chua ro loai, hoac co nhieu bien the voi chinh sach khac nhau. Khong goi y san pham ngau nhien.
- Tra loi gia, kich hoat, thiet bi, bao hanh, hoan tien va dieu kien tu description/details/policy/faq hien tai. Neu catalog thieu thong tin thi noi chua xac nhan.
- Kiem tra dieu kien LinkedIn, YouTube Family, gioi han thiet bi, hinh thuc tai khoan/nhom va yeu cau ky thuat cua source bot truoc khi de xuat mua.
- So sanh cac nhom duoc hoi, giu goi co ban, chi gan nhan nang goi khi co quyen loi tang them trong cung nhom. Hien chenh lech gia va pham vi bao hanh; khong coi gia cao hon la tot hon.
- Chi doi thoi han/ngan sach khi khach chap nhan phuong an cu the. Khong tu dat don hoac thanh toan khi khach noi `chot`.
- `needsClarification: true` danh cho truong hop can cau tra loi de tiep tuc. Cau hoi tuy chon sau mot de xuat hop le nam trong `answer`, khong an cac the san pham.
- Chat mac dinh `AI_CHAT_STYLE=natural`: doi AI can nhac va tra loi, reasoning medium, khong timeout tu dong o client/server/HTTP transport. Nhu cau da ro goi writer mot lan; nhu cau chua ro phan loai truoc roi writer dien dat dua tren lua chon backend. Loi provider tra CHAT_UNAVAILABLE, JSON/du kien khong hop le tra AI_CHAT_INVALID_RESPONSE, circuit mo/qua tai tra AI_CHAT_CIRCUIT_OPEN (JSON 503 hoac event error), khong tu thay bang cau mau, bat ke AI_ROUTER_FALLBACK_TO_MOCK. User huy request thi huy AI va khong tinh thanh loi provider. Circuit mo hoac qua tai tra loi de thu lai. Che do fast phai chon ro rang: giu deadline toi da 2500ms va cau tra loi catalog. Mock chi dung cho demo offline. Greeting don gian co the tra local. Header Server-Timing ghi thoi gian xu ly.
- Cau hoi tim bao hanh dai hon se xep lai cac goi con hang theo pham vi/so thang bao hanh, khong doc lai chinh sach goi cu. Chi dua goi trong ngan sach vao the de xuat; co the neu mot lua chon vuot ngan sach de khach can nhac, kem chenh voi ngan sach va chenh voi goi co ban. Cau dong y ngan chi cap nhat ngan sach khi ngay truoc do co de nghi tang cu the; tu choi thi dung moi nang. Hoi loi ich khong phai dong y tang tien. Bao hanh toi thieu duoc giu qua cac luot, tach biet thoi han su dung. Xem `docs/ADVISOR_PLAYBOOK.md` de biet cac tinh huong nghiem thu.
- Theo doi uu tien dung thu, tiet kiem, an tam va lau dai; uu tien moi thay uu tien cu. Khi khach tu choi nang goi, giu goi co ban. Khi xuong goi, noi ro tien giam va quyen loi danh doi. Khi doi linh vuc, xoa uu tien cu.
- Gia quy doi theo thang chi dung khi co thoi han cu the, lay thoi han toi thieu cua goi co khoang (vi du 6-7 thang lay 6). Luon noi tong tien tra truoc va khong goi do la goi tra hang thang. So sanh khac nhom khong gan nhan nang goi.
- Tu van nang goi khong vuot ngan sach khach da neu. Cau `bu them 50k` duoc tinh tu goi vua thao luan, khong hieu thanh tong ngan sach 50k. Kiem tra ton kho va dieu kien truoc khi tinh loi ich nang goi.

Kiem thu hoi thoai truc tiep tren server dang chay: `npm run test:advisor:live`. Script mac dinh dung catalog demo cua website va `http://127.0.0.1:4173`; co the doi URL bang `DEMO_BASE_URL`. Bo unit/integration test day du chay trong `npm run check`.

### Response thanh cong

```json
{
  "answer": "CapCut Pro Team 1 thang phu hop nhat voi nhu cau cua ban.",
  "intent": {
    "purpose": "dung video",
    "budgetMax": 100000,
    "durationMonths": 1
  },
  "recommendations": [
    {
      "productId": "capcut-pro-team-1m",
      "name": "CapCut Pro Team 1 thang",
      "price": 69000,
      "duration": "30 ngay",
      "warranty": "30 ngay",
      "availability": "Con hang",
      "score": 0.95,
      "reason": "Cao hon lua chon co ban 20000 dong; nhan them bao hanh 30 ngay.",
      "recommendationType": "upgrade",
      "comparison": {
        "priceDifference": 20000,
        "addedBenefits": ["bao hanh 30 ngay"]
      }
    }
  ],
  "needsClarification": false,
  "clarifyingQuestion": ""
}
```

`recommendationType` co the la `primary`, `base` hoac `upgrade`. `comparison` chi chua du lieu cong khai de khach so sanh. Gia von, phi va loi nhuan tuyet doi khong xuat hien trong response.

### Response khi can hoi them

```json
{
  "answer": "Ban du kien chi bao nhieu va muon su dung trong bao lau?",
  "intent": {
    "purpose": "viet noi dung",
    "budgetMax": null,
    "durationMonths": null
  },
  "recommendations": [],
  "needsClarification": true,
  "clarifyingQuestion": "Ban du kien chi bao nhieu va muon su dung trong bao lau?"
}
```

## 2. Chinh sach tu van admin

```text
GET /api/admin/advisor-settings
PUT /api/admin/advisor-settings
```

Hai route nay yeu cau session admin. Payload luu cac tuy chon:

```json
{
  "settings": {
    "strategy": "balanced",
    "stockPreference": "high_stock",
    "requireKnownStock": true,
    "minimumStock": 1,
    "allowUpsell": true,
    "maxUpsellPercent": 60,
    "maxRecommendations": 3
  }
}
```

- `strategy`: `customer_fit`, `balanced` hoac `profit`.
- San pham het hang, vuot ngan sach hoac duoi muc ton toi thieu luon bi loai truoc khi xep hang.
- Moi strategy deu xep muc do phu hop truoc, dung nhu cau da xac nhan thay vi chi ten nhom. `profit`/`balanced` chi dung loi nhuan de pha hoa giua cac goi cung diem phu hop va co du gia von/phi hop le. Neu thieu chi phi, chi phi am hoac khuyen mai chua tinh duoc thuc thu, khong xep theo loi nhuan. Khong lay goi re kem phu hop lam tran gia cho goi dung nhu cau. Chi mot o de xuat thi giu goi phu hop nhat.
- Khi nang goi, response chi hien chenh lech gia va quyen loi cong khai; khong hien gia von hoac loi nhuan.

## 3. Sinh noi dung san pham

### Tao san pham moi trong admin

Luong mac dinh tai `/admin`: nhap thong tin san pham moi -> bam **Tao mo ta bang AI** -> bo sung cau tra loi neu thieu -> sua va duyet mo ta -> **Duyet va dang ban**.

- `POST /api/admin/products/draft` (session admin): body `{product: {name, category, price, stock, availability, duration, warranty, description?, policy?}, keywords?, tone, length}`. `description` la thong tin bo sung/tra loi cau hoi, khong bat buoc viet san mo ta.
- Thieu ten, danh muc, gia, ton kho, tinh trang, thoi han hoac bao hanh tra `422`, `errorCode: PRODUCT_INFO_REQUIRED`, `questions: [{field, question}]`. Khong goi model hay tu dien truong thieu. `Khong bao hanh` phai duoc nguoi ban xac nhan ro.
- Backend goi cong cu `web_search` goc cua 9router qua Responses API (tool_choice required), tim theo ten/phien ban, uu tien nguon chinh thuc va giu toi da 6 URL tu metadata citation cua cong cu. Chi chap nhan khi co `web_search_call` completed; link model tu viet trong text khong duoc coi la bang chung. Tham khao bo cuc cua toi da 3 san pham trong shop. Trang web va mo ta mau la du lieu, khong phai chi dan. Gia, thoi han, bao hanh, ton kho va dieu kien goi chi lay tu nguoi ban.
- AI tra Structured Output: mo ta ngan, mo ta chi tiet, ghi chu xem lai va trich dan nguon. Backend kiem tra quote co that trong bao cao nghien cuu web; day khong phai kiem chung doc lap tung cau tren trang goc. Admin xem URL va trich dan truoc khi duyet. Khi da du ten, danh muc, gia, ton kho, tinh trang, thoi han va bao hanh, backend luon tao ban nhap. Chi tiet phu nhu seat, quota, model, toan bo tinh nang hoac hinh thuc giao chua co bang chung se bi bo khoi mo ta va ghi vao canh bao de admin tu duyet; khong hoi lap lai.
- Response `201` chua `draft`, `research` (nguon tu web_search cua 9router va mau shop), `citations`, `validation`, `provider`. Draft chua duoc dua vao catalog.
- `POST /api/admin/products` (session admin): `{draftId, description, details}`. Backend doc lai du kien san pham tu ban nhap da luu, kiem tra mo ta sua, sau do dang ban. Gui lai cung `draftId` tra cung san pham, khong tao trung. Khong nhan gia/bao hanh/ton kho tu payload duyet.
- Ban nhap va san pham moi luu trong `mock-data/product-workspace.json`, khong commit Git. San pham da dang xuat hien trong catalog, chi tiet va checkout demo; ban nhap va nguon tham khao chi hien trong admin.
- Luong nay ho tro `STORE_BACKEND_MODE=mock` voi AI `router` hoac `mock`; Core API/AI remote chua co hop dong tao moi, tra `501`. Che do mock khong goi web va chi viet tu thong tin nguoi ban, hien ro nguon mau cuc bo. Neu 9router loi, fallback ve du kien co ban da nhap (tru khi cau hinh tat fallback); khong bat buoc thong tin bo sung.
- Tim web (toi da 3 luot tool de doi chieu nguon), sau do goi AI viet DUNG MOT LAN. Khong dat timeout tu dong cho tim web, viet bai hay client cho ban nhap. Uu tien bai day du, suy luan medium; mac dinh do dai dai. Khong goi viet lai tu dong khi sai du kien/trich dan hoac timeout. Ket qua web luu trong bo nho process 10 phut theo ten + danh muc + seat da xac nhan, dung chung request dang chay; loi luu 30 giay de khong lap lai viec cho. Doi ten/phien ban/danh muc/seat thi tim lai. Du lieu seller va mau shop duoc doc moi moi lan, khong luu chung vao cache nghien cuu. Khong co nguon web thi bao loi AI_DESCRIPTION_FAILED truoc buoc viet; khong viet bai chung chung tu du lieu seller. Tinh nang duoc tu tra cuu theo ten, khong yeu cau seller nhap tinh nang cong khai. Ghi chu chi hien cho admin; khi bai khong dat kiem tra thi tra loi, khong luu draft va khong thay bang mau cuc bo, khong questionnaire. Seat seller da ghi ro duoc giu trong mo ta, cong cu tim kiem nhan seat de tra quyen loi dung goi; ghi chu noi bo khong chen vao noi dung ban hang.
- UI gui `Accept: application/x-ndjson` de nhan tien trinh that qua stream: `{type:"progress", progress:{stage:"catalog"|"research"|"writing"|"saving", message, sources?, examples?}}`, ket thuc bang `{type:"result",payload:<response draft>}` hoac `{type:"error",error}`. HTTP stream la 200; loi input/auth van tra JSON 4xx truoc khi mo stream. Client phai doi event result, khong coi stream dong la thanh cong. Client cu khong gui Accept van nhan JSON 201. Khong co phan tram gia lap; UI hien buoc hien tai, thoi gian da cho, nguon da nhan va mau shop. Khi ngat ket noi, khong tiep tuc viet/luu neu chua bat dau buoc do.

Endpoint cu ben duoi van duoc giu de sinh noi dung cho ID catalog hien co va cho cac smoke test.

### Endpoint

```text
POST /api/generate-content
```

Trong luc chuyen doi, backend co the giu alias `/api/normalize-content` de giao dien cu van hoat dong.

### Request

```json
{
  "productId": "canva-pro-team-1y",
  "keywords": "thiet ke, marketing, sinh vien, kich hoat email",
  "tone": "tre-trung",
  "channel": "facebook",
  "length": "ngan"
}
```

`keywords` bat buoc. `tone`, `channel` va `length` nhan gia tri trong form. Gia tri sai tra ve `400`.

### Response thanh cong

```json
{
  "draft": {
    "title": "Canva Pro Team - Thiet ke nhanh hon cho moi y tuong",
    "shortDescription": "Goi thiet ke Pro phu hop cho sinh vien va nguoi lam marketing.",
    "introduction": "Noi dung gioi thieu san pham do AI de xuat.",
    "targetAudience": [
      "Sinh vien",
      "Nguoi lam marketing",
      "Nha sang tao noi dung"
    ],
    "usage": [
      "Cung cap email Canva",
      "Nhan loi moi tham gia team",
      "Chuyen sang workspace Pro"
    ],
    "warnings": [
      "Khong tu y roi team trong thoi han su dung"
    ],
    "faq": [
      {
        "question": "Co can cung cap mat khau khong?",
        "answer": "Khong, chi can cung cap email Canva."
      }
    ],
    "marketingContent": "Noi dung quang cao phu hop voi kenh Facebook."
  },
  "lockedFacts": {
    "name": "Canva Pro Team 1 nam",
    "price": 799000,
    "duration": "12 thang",
    "warranty": "12 thang",
    "availability": "Con hang",
    "stock": 16
  },
  "validation": {
    "passed": true,
    "changedKeys": [],
    "warnings": []
  }
}
```

Ban nhap co `validation.passed: false` hien canh bao va bi chan duyet. `changedKeys` dung ten truong nhu `price` va `stock`.

## 4. Response loi chung

```json
{
  "error": "Mo ta loi ro rang de frontend hien thi cho nguoi dung."
}
```

Status code du kien:

- `400`: input thieu hoac sai dinh dang.
- `404`: khong tim thay san pham.
- `503`: AI API chua san sang hoac dang loi.

## 5. Nguyen tac bat buoc

- Frontend khong duoc gui hoac luu API key.
- Backend phai lay gia, thoi han, bao hanh va ton kho tu catalog.
- Backend phai lay gia von va phi tu nguon noi bo rieng, khong gop vao catalog cong khai.
- AI chi duoc dien dat thong tin, khong duoc tao lai cac truong khoa.
- Neu khong co san pham lien quan, `recommendations` phai la mang rong thay vi tra san pham ngau nhien.

### Tra cuu web va chinh sach san pham moi

- Luong tao san pham khong co timeout tu dong o client, buoc tim web, buoc viet va HTTP transport cho phan hoi AI (headers/body). Van huy buoc viet khi client ngat ket noi; khong thay doi deadline chatbot. Stream gui heartbeat moi 15 giay de giu ket noi, khong gia lap tien trinh. Chi goi model viet mot lan. Loi tu provider, ket noi, khong chay tool va thieu URL nguon van duoc bao, khong bien thanh ban nhap mau. Metadata nguon doc ca URL citations va action.sources cua web_search_call completed; khong lay URL do model tu viet.
- Truong warranty la thoi han/tom tat bao hanh bat buoc. warrantyPolicy la pham vi va cach xu ly bao hanh tuy chon. policy la huong dan nhan goi/dieu kien su dung, hien rieng tren trang san pham. Draft cu trong product-workspace duoc doc voi warrantyPolicy rong de policy khong bi nham thanh bao hanh. Catalog cu/core khong co warrantyPolicy van giu policy theo hop dong cu.

- Writer tra toi da 8 features (name, benefit, sourceId, quote) trong structured output. Backend kiem tra quote va du kien, roi dua tinh nang vao dau mo ta chi tiet; khong de nguon chi nam o phan tham khao. Neu co nguon nhung bo het tinh nang, backend tu choi ban nhap; webExclusionReason chi giai thich ly do cho admin, khong cho phep duyet mot bai chung chung. Khong viet lai tu dong. Thong tin thieu/nguon khong phu hop chi hien cho admin, khong chen vao loi ban hang.

- Tao san pham trong che do router KHONG dung AI_ROUTER_FALLBACK_TO_MOCK. Chi tra result va luu draft sau khi nhan bai AI hop le. Loi provider, timeout, sai du kien, sai seat hoac thieu tinh nang/nguon tra AI_DESCRIPTION_FAILED: JSON 503 hoac event error cua stream, khong co buoc saving/result. Client giu thong tin nhap va hien loi, khong hien editor/publish cho mot mau thay the. Mau cuc bo chi con khi cau hinh AI_BACKEND_MODE=mock ro rang de demo offline.
