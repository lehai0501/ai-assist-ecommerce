# Phan cong nhom 4 nguoi

Moi thanh vien lam tren branch rieng va khong sua truc tiep `master`.

## Nguoi 1 - Truong nhom: Backend va tich hop

Branch: `feature/backend`

File chinh:

- `server.mjs`
- `README.md`
- `.env.example`

Nhiem vu:

1. Quan ly repository va merge code.
2. Chot request/response cho hai API.
3. Tao response gia de frontend co the lam truoc.
4. Tich hop AI API sau khi giao dien va logic du lieu da on dinh.
5. Dam bao API key chi nam o backend.
6. Kiem tra cac truong khoa sau khi AI tra ket qua.
7. Viet README, huong dan cai dat va huong dan demo.

Ban giao dau tien:

- `/api/chat` tra JSON gia dung contract.
- `/api/generate-content` tra JSON gia dung contract.
- Project chay duoc bang `npm start`.

## Nguoi 2 - Du lieu va logic chon san pham

Branch: `feature/product-data`

File chinh:

- `data.js`
- `recommendation.js` neu can tach logic.

Nhiem vu:

1. Bo sung cho 15 san pham cac truong `useCases`, `audiences`, `keywords`, `features` va `limitations`.
2. Viet logic loc theo ngan sach, thoi han va ton kho.
3. Viet logic xep hang san pham theo nhu cau.
4. Khong tra cac san pham khong co diem lien quan.
5. Tao it nhat 20 cau hoi test va ket qua mong doi.

Ban giao dau tien:

- 15 san pham co metadata tu van.
- Mot ham nhan nhu cau va tra top 1-3 san pham.
- File test case ghi ro cau hoi va san pham dung.

## Nguoi 3 - Giao dien chatbot

Branch: `feature/chatbot-ui`

File chinh:

- `index.html`
- `product.html`
- `app.js`
- `product.js`
- Phan chatbot trong `styles.css`.

Nhiem vu:

1. Hien thi tin nhan cua khach va chatbot.
2. Hien thi trang thai dang xu ly va loi API.
3. Hien thi 1-3 the san pham de xuat.
4. Moi the co ten, gia, thoi han, bao hanh, ly do va nut xem chi tiet.
5. Luu lich su hoi thoai tren frontend.
6. Lam bang JSON gia truoc, khong doi AI API.

Ban giao dau tien:

- Khach nhap cau hoi va thay response gia.
- Product card hien thi dung tren desktop va mobile.
- Nut xem chi tiet mo dung `product.html?id=...`.

## Nguoi 4 - Giao dien Content Generator

Branch: `feature/content-ui`

File chinh:

- `admin.html`
- `admin.js`
- Phan Content Studio trong `styles.css`.

Nhiem vu:

1. Them input tu khoa.
2. Them lua chon giong van, kenh dang va do dai.
3. Hien thi preview tieu de, mo ta, doi tuong, huong dan, luu y va FAQ.
4. Hien thi trang thai kiem tra cac truong khoa.
5. Them nut tao lai, tu choi va duyet.
6. Lam bang JSON gia truoc, khong doi AI API.

Ban giao dau tien:

- Admin nhap tu khoa va xem duoc preview gia.
- Giao dien hien thi gia, thoi han, bao hanh va tinh trang duoc khoa.
- Trang thai loading, loi va thanh cong hoat dong.

## Quy tac chung

1. Khong sua truc tiep `master`.
2. Truoc khi commit phai chay `npm run check`.
3. Chi commit file thuoc phan duoc giao; neu can sua file cua nguoi khac phai bao truong nhom.
4. Khong commit `.env` hoac API key.
5. Moi ngay phai ghi lai cong viec da lam, van de dang gap va prompt AI da su dung.
