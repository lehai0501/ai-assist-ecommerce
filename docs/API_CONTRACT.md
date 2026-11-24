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
`question` toi da 300 ky tu. Backend dung cac luot `user` trong 8 tin gan nhat de giu nhu cau khi khach bo sung ngan sach hoac thoi han.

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
      "reason": "Phu hop de dung video ngan va nam trong ngan sach 100000 dong."
    }
  ],
  "needsClarification": false,
  "clarifyingQuestion": ""
}
```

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

## 2. Sinh noi dung san pham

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

## 3. Response loi chung

```json
{
  "error": "Mo ta loi ro rang de frontend hien thi cho nguoi dung."
}
```

Status code du kien:

- `400`: input thieu hoac sai dinh dang.
- `404`: khong tim thay san pham.
- `503`: AI API chua san sang hoac dang loi.

## 4. Nguyen tac bat buoc

- Frontend khong duoc gui hoac luu API key.
- Backend phai lay gia, thoi han, bao hanh va ton kho tu catalog.
- AI chi duoc dien dat thong tin, khong duoc tao lai cac truong khoa.
- Neu khong co san pham lien quan, `recommendations` phai la mang rong thay vi tra san pham ngau nhien.
