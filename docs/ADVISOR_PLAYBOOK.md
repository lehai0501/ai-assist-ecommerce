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
buoc da xac nhan. Writer chi nhan toi da 8 luot cua user, bo qua prose catalog cu, va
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
- Chi dung loi nhuan de xep hang khi du chi phi; giu gia von va loi nhuan trong backend.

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

`npm run check` kiem tra hoi quy, lint va build. `npm run test:advisor:live` gui nhieu hoi thoai qua HTTP, kiem tra du kien, ngan sach va do ca latency lan ty le loi AI. Dat `ADVISOR_MAX_LATENCY_MS=9000` de bat loi request cham hon muc muc tieu.

Chat mac dinh `AI_CHAT_STYLE=fast`: nhu cau da ro duoc tra ngay tu catalog. Nhu cau chua ro van goi model `AI_CHAT_MODEL` mot lan, toi da 2500ms. Neu bat `natural` hoac khach yeu cau dien dat chi tiet, writer chi duoc doi toi da 800ms. Sau hai loi/timeout, tam dung goi AI 30 giay; chi cho mot request thu lai khi het han. Moi process co toi da hai request AI chat dong thoi. Qua tai/timeout van tra dap an catalog hoac hoi lam ro, khong tu doan. Khong doi model cho Content Studio. Tran nay khong bao gom do tre mang va viec tai catalog.
