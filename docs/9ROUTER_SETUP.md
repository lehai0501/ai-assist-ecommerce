# Chay AI qua 9router trong ngay demo

Project goi 9router tu backend Next.js qua OpenAI-compatible API. Trinh duyet khong goi 9router truc tiep.

## 1. Kiem tra 9router

9router can chay tren cung laptop voi Next.js va mo endpoint:

```text
http://127.0.0.1:20128/v1
```

Kiem tra danh sach model:

```powershell
Invoke-RestMethod http://127.0.0.1:20128/v1/models | ConvertTo-Json -Depth 6
```

Neu endpoint yeu cau xac thuc, dat token vao bien moi truong cua may, khong commit vao Git:

```powershell
$env:NINE_ROUTER_API_KEY = "token-cua-9router"
```

Neu muon bien moi truong ton tai sau khi dong terminal, cau hinh bang Windows Environment Variables thay vi ghi token vao repository.

## 2. Cau hinh project

Tao `.env.local` tu `.env.example` va dat:

```env
STORE_BACKEND_MODE=mock
AI_BACKEND_MODE=router
AI_ROUTER_BASE_URL=http://127.0.0.1:20128/v1
AI_ROUTER_API_KEY=
AI_ROUTER_MODEL=cx/gpt-reserve
AI_ROUTER_WIRE_API=responses
AI_ROUTER_TIMEOUT_MS=60000
AI_CHAT_MODEL=cx/gpt-5.6-luna
AI_CHAT_TIMEOUT_MS=8000
AI_CHAT_STYLE=natural
AI_ROUTER_FALLBACK_TO_MOCK=true
ADMIN_COOKIE_SECURE=false
```

`AI_ROUTER_API_KEY` co the de trong neu 9router dung bien moi truong `NINE_ROUTER_API_KEY`; adapter cung chap nhan `AI_ROUTER_API_KEY` neu muon dat ten rieng cho project.

`AI_ROUTER_WIRE_API=responses` khop voi cau hinh Codex/9router trong `config.toml` (`wire_api = "responses"`). Neu mot ban 9router chi expose Chat Completions, dat `AI_ROUTER_WIRE_API=chat_completions`. Co the dung alias `NINE_ROUTER_BASE_URL` va `NINE_ROUTER_MODEL`, nhung nen giu bien `AI_ROUTER_*` trong project de de theo doi.

Chatbot dung model rieng `AI_CHAT_MODEL=cx/gpt-5.6-luna`, `AI_CHAT_TIMEOUT_MS=8000`, `AI_CHAT_STYLE=natural`. Them ba bien nay vao `.env.local`; Content Studio tiep tuc dung `AI_ROUTER_MODEL=cx/gpt-reserve`. Moi cau tra loi chi goi AI toi da mot lan: dien dat tu van khi da ro nhu cau, hoac phan loai neu chua ro. Backend chon goi va khoa cac du kien thuong mai. Qua han hoac loi viet khong hop le thi tra tu van tu catalog; khong bao dam nha cung cap luon sinh xong truoc tran tam giay. `answerStyle: ai` la loi AI hop le, `local` la loi backend. Chay `npm run test:advisor:live` de kiem tra hoi thoai, thoi gian HTTP va ty le AI/du phong. Bien cu `AI_ROUTER_GENERATE_ANSWER` khong con duoc su dung.

Khi mo website bang domain HTTPS qua tunnel, co the dat `ADMIN_COOKIE_SECURE=true`. Khi demo bang `http://127.0.0.1:4173`, giu `false` de cookie dang nhap hoat dong tren local.

Truoc khi mo domain, bat buoc dat ba bien rieng trong `.env.local`: `ADMIN_DEMO_EMAIL`, `ADMIN_DEMO_PASSWORD` va `ADMIN_SESSION_SECRET`. Khong dung credential mac dinh trong tai lieu, khong hien credential tren giao dien va khong commit `.env.local`.

## 3. Khoi dong local

Mo ba terminal:

```powershell
# Terminal 1: 9router
# Khoi dong 9router theo cach cai dat cua may

# Terminal 2: build va server production
npm run build
npm start

# Terminal 3: kiem tra
Invoke-WebRequest http://127.0.0.1:4173/api/store/status | Select-Object -Expand Content
```

Ket qua mong doi cua status:

```json
{
  "aiMode": "router",
  "aiRouterConfigured": true,
  "aiRouterModel": "cx/gpt-reserve"
}
```

Test chatbot:

```powershell
$body = @{question="Can cong cu dung video TikTok duoi 100k trong 1 thang"} | ConvertTo-Json
Invoke-RestMethod http://127.0.0.1:4173/api/chat -Method Post -ContentType "application/json" -Body $body | ConvertTo-Json -Depth 8
```

Can thay `provider: "router"`, `intent.budgetMax: 100000`, `intent.durationMonths: 1` va recommendation co `productId` ton tai trong catalog.

## 4. Mot lenh kiem tra truoc khi thuyet trinh

Sau khi `npm start` dang chay, mo terminal khac va chay:

```powershell
npm run demo:smoke
```

Lenh nay tu dong kiem tra status router, chatbot, admin login va Content Studio. Chi khi hien `demo smoke: PASS` moi nen bat dau trinh bay.

Tren Windows, co the nhap dup file `START_DEMO.cmd` o thu muc goc. File se tu dong kiem tra 9router, build neu chua co, khoi dong `npm start`, mo hai tab storefront/admin va chay cung smoke test.

## 5. Fallback khi 9router loi

Khi 9router het quota, token sai, timeout hoac khong chay:

- `AI_ROUTER_FALLBACK_TO_MOCK=true` cho phep chatbot va Content Studio dung logic local.
- Khach van nhan duoc recommendation grounded tu catalog.
- Admin van tao duoc draft offline.
- Khong dung fallback de che loi trong luc kiem thu; xem `provider` va log server de biet mode nao dang chay.

Neu muon demo hoan toan offline:

```env
AI_BACKEND_MODE=mock
```

## 6. Dung ten mien cho buoi thuyet trinh

Khong expose port 20128. Chi expose Next.js qua tunnel/reverse proxy:

```text
Ten mien HTTPS -> tunnel -> http://127.0.0.1:4173
9router -> chi nghe http://127.0.0.1:20128
```

Cloudflare Tunnel la lua chon de demo de nhat vi khong can mo port modem. Test ten mien tu dien thoai dung 4G/5G truoc ngay trinh bay.

## 7. Xu ly su co nhanh

| Hien tuong | Kiem tra | Cach xu ly |
| --- | --- | --- |
| `aiMode` la `mock` | `.env.local` | Dat `AI_BACKEND_MODE=router`, restart Next.js |
| `aiRouterConfigured=false` | `AI_ROUTER_BASE_URL` | Kiem tra URL co `/v1`, restart Next.js |
| 401 tu router | token | Dat `NINE_ROUTER_API_KEY` hoac `AI_ROUTER_API_KEY` |
| 503 model | `/v1/models` | Chon model dang co trong danh sach |
| Response cham | quota/model | Cho hien thi loading; khong reload trang |
| Router loi | `/api/store/status` | Chuyen sang `AI_BACKEND_MODE=mock` |
| Domain khong vao duoc | tunnel/firewall | Dung localhost va video du phong |

## 8. Bao mat

- Khong commit `.env.local`, API key, token 9router hoac credentials tunnel.
- Khong dung `NEXT_PUBLIC_AI_ROUTER_API_KEY`.
- Khong cho frontend goi `localhost:20128`.
- Khong expose port 20128 ra Internet.
- Khong dua cost, fees, profit vao prompt phia client.
- Backend luon ghi de facts tu catalog truoc khi tra response.
