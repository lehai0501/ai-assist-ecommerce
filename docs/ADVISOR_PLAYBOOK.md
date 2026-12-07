# Nghiep vu tu van chatbot

Backend giu quyet dinh thuong mai; model dien dat dua tren du kien da khoa. Gia, ton kho, thoi han, bao hanh va dieu kien doc tu catalog moi request. Khong suy ra AI manh hon tu gia ban hoac bao hanh dai hon.

## Hieu nhu cau va hoi tiep

- Ghi nho nhu cau, ngan sach tong tra truoc, thoi han su dung, bao hanh toi thieu va thuong hieu khach loai tru. Nhu cau moi xoa cac rang buoc cu.
- Moi luot chi hoi mot diem con thieu. Neu khach chi tra loi nhu cau, xac nhan nhu cau va hoi ngan sach; neu chi tra loi ngan sach, xac nhan so tien va hoi muc dich. Khong hoi lai ca hai, khong goi y mua voi muc dich AI con qua chung chung. "Khong gioi han ngan sach" la cau tra loi hop le, khong ep khai so tien.
- Phan biet hoi chinh sach cua goi hien tai voi tim goi thay the. "Bao hanh sao?" giai thich pham vi; "co bao hanh dai hon k?" tim lai trong catalog.
- Hieu "bh dai hon", "loai nao ho tro tot hon" va "dai hon nua khong" trong ngu canh bao hanh. Ho tro tot hon chi duoc giai thich bang pham vi bao hanh cong bo, khong cam ket toc do ho tro.
- "Goi 105k" la tham chieu san pham, khong tu thay ngan sach. "Cai thu hai" chon theo thu tu cac goi vua nhac. Neu khong ro, hoi lai thay vi chon dai.
- Tach ngan sach moi thang khoi tong tra truoc; khong coi gia quy doi la hinh thuc tra gop.

## Bo ngu canh cho AI

Intent model duoc nap bo few-shot tai `src/lib/advisor-training.ts` voi cac cach noi doi
thuong gap trong tieng Viet: viet tat, loi noi tiep ngan, doi chu de, sua ngan sach,
tu choi nang goi, lo ngai gia, dieu kien tai khoan, so thiet bi, bao hanh, thoi han,
hoan tien, ho tro don da mua va cau hoi tinh nang chua co du lieu. Bo nay chi day model
cach doc ngon ngu; backend van loc san pham, tinh gia, kiem tra ton kho va chen facts.

Moi request router duoc gui kem toi da 12 luot gan nhat cung voi `purpose`, nhom bi loai
tru, ngan sach linh hoat, thoi han, bao hanh toi thieu, priority, objection va cac rang
buoc da xac nhan. Writer nhan toi da 12 luot gan nhat cua ca user va assistant, va
khong duoc tu them fact vao placeholder. Khi them case moi, them ca vi du ngon ngu va
test boundary de dam bao model khong duoc tu y thay doi catalog.

## Tim goi va nang goi

- Loc dung nhu cau, thoi han, dieu kien tai khoan, ton kho va ngan sach truoc khi xep hang. So sanh bao hanh theo gio/ngay/thang, tach voi thoi han su dung.
- "Bao hanh toi thieu 30 ngay" la rang buoc bat buoc, khong dua the mua goi 1 ngay. Khi khach doi ngan sach, van giu rang buoc nay.
- Giua cac goi cung nhom, giu goi co ban de khach so sanh voi nang cap. Khac thuong hieu la lua chon thay the, khong goi la nang cap.
- Neu goi phu hop hon vuot ngan sach, neu ro gia tong, quyen loi, phan vuot ngan sach va chenhlech so voi goi co ban; chua dua vao the de xuat mua.
- "Duoc/ok/dong y" sau de nghi tang ngan sach cu the cap nhat muc chi. Cau hoi ve loi ich, cau cam on hay "de minh suy nghi" khong phai su dong y.
- "Khong/giu muc hien tai" sau de nghi tang: giu ngan sach, dung moi nang lap lai. Van tra loi neu khach chu dong hoi so sanh.
- Khach thu truoc: uu tien muc tra truoc thap. Khach dung lau: neu tong tra truoc va gia quy doi theo thoi han toi thieu. Khach che dat: neu danh doi khi ha goi.
- Dung nhu cau, ngan sach, dieu kien va uu tien da xac nhan truoc. Loi nhuan chi pha hoa khi diem phu hop bang nhau, ke ca strategy profit. Chi dung chi phi hop le va gia thuc thu da ro; thieu chi phi/khuyen mai chua tinh thi bo xep theo loi nhuan. Gia von va loi nhuan chi o backend.

## Hoi thoai nghiem thu mau

| Loi khach | Hanh vi can co |
| --- | --- |
| Can AI hoc tap, tam 150k | Chi de xuat goi phu hop trong 150k |
| Co bao hanh dai hon k | ChatGPT 105k / 1 ngay; neu 160k / 30 ngay vuot 10k, chenhlech goi 55k |
| Cai nao bao hanh dai hon khong | Tiep tuc so sanh bao hanh, khong doc lai Gemini 12 gio |
| Them 55k duoc gi | Giai thich bao hanh, khong tu nang ngan sach, khong hua AI manh hon |
| Duoc (ngay sau de nghi tang len 160k) | Ngan sach 160k, goi bao hanh 30 ngay va goi co ban de so sanh |
| Giu muc hien tai | Giu 150k va dung moi tang |
| Bao hanh it nhat 3 thang | Neu khong co thi noi ro, khong ban goi ngan hon |
| De minh suy nghi da | Dung pitch, khong ep hoi chot |
| Da mua roi nhung khong dang nhap duoc | Chuyen ho tro, huong dan ma don/kenh ho tro; khong yeu cau mat khau/2FA |
| Van loi, lien he o dau | Giu luong ho tro, khong quay ve ban hang |

## Do toc do va chat luong

Chi chao hoi don gian tra truc tiep. Cac luot tu van, so sanh, hoi tinh nang, ho tro va hoi lam ro deu doi AI trong che do natural. Khong tim web tren moi tin nhan: doc mo ta san pham da duyet. Cac loi provider/output khong duoc che bang cau mau.

Danh muc moi da dang duoc nhan dien tu catalog, khong chi danh sach demo co dinh. Plus va Business khong duoc coi la cung goi chi khac bao hanh. Khi khach noi "hai goi do" sau danh sach ba goi, hoi ro cap muon so sanh. Bao hanh lay warrantyPolicy; chi fallback sang policy cho du lieu cu chua tach truong, khong dung huong dan nhan hang lam bao hanh.

`npm run check` kiem tra hoi quy, lint va build. `npm run test:advisor:live` gui nhieu hoi thoai qua HTTP, kiem tra du kien, ngan sach va do ca latency lan ty le loi AI. Dat `ADVISOR_MAX_LATENCY_MS=9000` de bat loi request cham hon muc muc tieu.

Chat mac dinh AI_CHAT_STYLE=natural: khong gioi han thoi gian cho tu dong, reasoning medium. AI nhan ca hai phia hoi thoai gan nhat, ngu canh khach va du kien backend. Nhu cau da ro chi mot writer call; chua hieu thi phan loai truoc, sau do writer. Nhan du bai, kiem tra du kien roi moi tra; khong viet lai hoac fallback am tham. Circuit va gioi han dong thoi van hoat dong; loi tra 503 de thu lai. Fast la che do demo rieng voi deadline 2500ms, khong phai cau hinh chat hien tai.
