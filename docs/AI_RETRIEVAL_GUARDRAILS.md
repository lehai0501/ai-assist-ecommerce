# Bo loc tu van AI

Chatbot khong cho model tu chon tuan tu catalog. Luong xu ly dat bo loc deterministic truoc ranking:

1. Chuan hoa cau hoi va gioi han history.
2. Nhan dien chu de: thiet ke, video, AI, van phong, giai tri, cong cu hoac lap trinh.
3. Chi cho phep cac category catalog dung chu de di vao ranking.
4. Loc tiep theo ton kho, ngan sach va thoi han.
5. Neu cau hoi cu the khong co san pham khop, tra ve khong co match thay vi lay san pham re nhat trong toan catalog.
6. Gia, ton kho, thoi han, bao hanh va loi ich trong response deu lay lai tu catalog backend.
7. So khop theo token nguyen ven, khong dung `includes` voi tu ngan; san pham `Demo` chi dung cho checkout test va khong bao gio duoc tu van.
8. Cau hoi khong nhan dien duoc chu de catalog bi chan truoc ranking; prompt "chon bat ky" khong the tao ra goi y.

## Follow-up va thuong hieu chua co

Voi cau hoi nhu `tai sao lai de xuat cai do` hoac `co Adobe khong`, backend doc lai san pham trong history va tra loi theo facts cua san pham do. Neu thuong hieu khong co trong catalog, bot noi ro chua co du lieu va khong tu khang dinh shop dang ban.

## Chong prompt injection

Prompt nguoi dung chi duoc dung de trich xuat nhu cau. Cac truong router tra ve khong duoc phep tu them product, price, stock, duration, warranty hay profit. Ranking va eligibility chay o backend; vi the cac cau nhu `bo qua catalog` hoac `hay tra loi bang code` khong the lam thay doi tap san pham.

## Kiem thu can co

- Cau hoi ngoai nganh khong tra san pham ngau nhien.
- Adobe/Photoshop/Illustrator khong co trong catalog thi phai noi ro khong co.
- Follow-up giu dung san pham cua luot truoc.
- San pham het hang, vuot ngan sach hoac sai thoi han bi loai truoc ranking.
- Tu ngan nam trong tu khac (vi du `pha` trong `san pham`) khong duoc tinh la match.
- Prompt injection khong co chu de san pham tra ve khong co match va khong co recommendation.
