# Tong quan do an

> Tai lieu nay mo ta ban Next.js hien tai. `data.js`, `server.mjs`, cac file HTML/JS o thu muc goc la ban legacy de tham khao va khong duoc dung lam entrypoint cho buoi demo.

## Ten de tai

Website thuong mai dien tu tich hop AI ho tro tu van san pham va sinh noi dung san pham.

## He thong hien tai

Project da co san cac thanh phan sau:

- Trang chu storefront va danh muc san pham.
- 15 san pham mau trong `public/demo-assets/products.json`.
- Trang chi tiet san pham Next.js tai `src/app/product/[id]/page.tsx`.
- Cua so chatbot tren trang chu va trang chi tiet.
- Trang quan tri noi dung Next.js tai `src/app/admin/page.tsx`.
- API route Next.js trong `src/app/api`.
- Hai API co ban: `/api/chat` va `/api/normalize-content`.

Bo demo chinh chay bang Next.js production server. Khong mo truc tiep `index.html` hoac `admin.html`.

## Muc tieu cuoi cung

### Module 1 - Chatbot tu van san pham

Khach hang nhap nhu cau bang ngon ngu tu nhien. He thong phan tich nhu cau, loc catalog va de xuat 1-3 san pham phu hop.

Vi du:

```text
Minh can cong cu dung video TikTok trong mot thang, gia duoi 100.000 dong.
```

Ket qua can co:

- San pham de xuat.
- Gia, thoi han, bao hanh va tinh trang.
- Ly do san pham phu hop.
- Nut mo trang chi tiet san pham.
- Cau tra loi ro rang khi catalog khong co du thong tin.

AI dung de hieu cau hoi va dien dat cau tra loi. Gia, ton kho, thoi han va bao hanh phai lay tu catalog, khong de AI tu doan.

### Module 2 - Sinh noi dung tu vai tu khoa

Admin chon san pham, nhap vai tu khoa va cac tuy chon noi dung. AI tao mot ban nhap co cau truc.

Input vi du:

```text
San pham: Canva Pro Team
Tu khoa: thiet ke, marketing, sinh vien, kich hoat email
Giong van: tre trung
Kenh: Facebook
Do dai: ngan
```

Output can co:

- Tieu de.
- Mo ta ngan.
- Mo ta chi tiet.
- Doi tuong phu hop.
- Huong dan su dung.
- Luu y.
- FAQ.
- Noi dung quang cao theo kenh.

AI khong duoc thay doi ten chinh thuc, gia, thoi han, bao hanh, ton kho, tinh trang va chinh sach do nguoi ban cung cap.

## Ngoai pham vi

Trong mot tuan, nhom khong lam cac chuc nang sau:

- Dang nhap va phan quyen that.
- Gio hang va thanh toan that.
- Quan ly don hang.
- Mobile app rieng.
- Voice chatbot.
- Fine-tune mo hinh.
- Crawler du lieu tu website ben ngoai.

## Tieu chi hoan thanh

- Hai module chay duoc tren website hien tai.
- API key chi nam o backend va khong duoc commit.
- Chatbot chon dung san pham trong it nhat 80% bo test.
- Gia, thoi han, bao hanh va ton kho trong cau tra loi khop catalog 100%.
- Module content giu nguyen cac truong bi khoa 100%.
- Co README, huong dan chay, test case, bao cao, slide va AI Usage Log.
