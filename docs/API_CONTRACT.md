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
- Chat mac dinh `AI_CHAT_STYLE=fast`: nhu cau da ro tra catalog ngay, khong cho AI viet lai. Nhu cau chua ro goi model toi da mot lan, tran `AI_CHAT_TIMEOUT_MS=2500` (gia tri cu cao hon cung bi gioi han 2500ms). `natural` la tuy chon; writer hoac yeu cau dien dat chi tiet chi doi toi da 800ms. Khong goi them writer sau phan loai. Qua han huy model va tra `fallbackReason: AI_CHAT_DEADLINE`. Sau hai loi/timeout, circuit mo 30 giay; toi da hai model request dong thoi moi process, mot probe khi het cooldown. Circuit mo/qua tai tra catalog voi `AI_CHAT_CIRCUIT_OPEN`; neu tat fallback thi tra loi dich vu. `answerStyle: ai` la loi AI hop le, `local` la loi backend. Thoi gian tai catalog va mang co the lam tong HTTP vuot tran AI. Header `Server-Timing` ghi thoi gian xu ly. Content Studio giu nguyen model va timeout rieng. Bien cu `AI_ROUTER_GENERATE_ANSWER` khong con duoc su dung.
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
- `profit` chi duoc dung khi tat ca san pham dang so sanh co du gia von va phi. Neu thieu, backend tu dong quay ve muc do phu hop.
- Khi nang goi, response chi hien chenh lech gia va quyen loi cong khai; khong hien gia von hoac loi nhuan.

## 3. Sinh noi dung san pham

### Tao san pham moi trong admin

Luong mac dinh tai `/admin`: nhap thong tin san pham moi -> bam **Tao mo ta bang AI** -> bo sung cau tra loi neu thieu -> sua va duyet mo ta -> **Duyet va dang ban**.

- `POST /api/admin/products/draft` (session admin): body `{product: {name, category, price, stock, availability, duration, warranty, description?, policy?}, keywords?, tone, length}`. `description` la thong tin bo sung/tra loi cau hoi, khong bat buoc viet san mo ta.
- Thieu ten, danh muc, gia, ton kho, tinh trang, thoi han hoac bao hanh tra `422`, `errorCode: PRODUCT_INFO_REQUIRED`, `questions: [{field, question}]`. Khong goi model hay tu dien truong thieu. `Khong bao hanh` phai duoc nguoi ban xac nhan ro.
- Backend goi cong cu `web_search` goc cua 9router qua Responses API (tool_choice required), tim theo ten/phien ban, uu tien nguon chinh thuc va giu toi da 6 URL tu metadata citation cua cong cu. Chi chap nhan khi co `web_search_call` completed; link model tu viet trong text khong duoc coi la bang chung. Tham khao bo cuc cua toi da 3 san pham trong shop. Trang web va mo ta mau la du lieu, khong phai chi dan. Gia, thoi han, bao hanh, ton kho va dieu kien goi chi lay tu nguoi ban.
- AI tra Structured Output: mo ta ngan, mo ta chi tiet, cau hoi bo sung va trich dan nguon. Backend kiem tra quote co that trong bao cao nghien cuu web; day khong phai kiem chung doc lap tung cau tren trang goc. Admin xem URL va trich dan truoc khi duyet. Neu khong co nguon va nguoi ban chua bo sung tinh nang, hoi them; khong tu tao quyen loi. Neu AI can xac nhan phien ban/hinh thuc goi thi cung tra `422`.
- Response `201` chua `draft`, `research` (nguon tu web_search cua 9router va mau shop), `citations`, `validation`, `provider`. Draft chua duoc dua vao catalog.
- `POST /api/admin/products` (session admin): `{draftId, description, details}`. Backend doc lai du kien san pham tu ban nhap da luu, kiem tra mo ta sua, sau do dang ban. Gui lai cung `draftId` tra cung san pham, khong tao trung. Khong nhan gia/bao hanh/ton kho tu payload duyet.
- Ban nhap va san pham moi luu trong `mock-data/product-workspace.json`, khong commit Git. San pham da dang xuat hien trong catalog, chi tiet va checkout demo; ban nhap va nguon tham khao chi hien trong admin.
- Luong nay ho tro `STORE_BACKEND_MODE=mock` voi AI `router` hoac `mock`; Core API/AI remote chua co hop dong tao moi, tra `501`. Che do mock khong goi web va chi viet tu thong tin nguoi ban, hien ro nguon mau cuc bo. Neu 9router loi, chi fallback khi da co thong tin bo sung cua nguoi ban.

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
