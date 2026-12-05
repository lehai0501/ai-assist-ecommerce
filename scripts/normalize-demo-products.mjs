import {readFile, writeFile} from "node:fs/promises";

const catalogPath = new URL("../public/demo-assets/products.json", import.meta.url);
const catalog = JSON.parse(await readFile(catalogPath, "utf8"));

function youtubeDetails(months) {
  return `Thông tin gói
- Thời hạn sử dụng: ${months} tháng.
- Hình thức: tham gia nhóm gia đình YouTube Premium bằng tài khoản Google của khách.
- Thời gian xử lý dự kiến: khoảng 1 giờ hoặc sớm hơn.

Quy trình kích hoạt
- Gửi địa chỉ Gmail cần nâng cấp cho shop.
- Sau khi hệ thống báo hoàn tất, truy cập http://g.co/yourfamily bằng Gmail đã đăng ký.
- Kiểm tra lời mời và chọn tham gia nhóm gia đình.

Quyền lợi YouTube Premium
- Xem video không quảng cáo.
- Tải video để xem ngoại tuyến.
- Phát video và nhạc trong nền.
- Sử dụng YouTube Music Premium.

Lưu ý
- Không nhận tài khoản đã từng sử dụng gói fix 12 tháng hoặc đang gặp lỗi xác minh hộ gia đình.
- Khi nhận đủ email thông báo nhóm cũ ngừng hoạt động và lời mời nhóm mới, hãy rời nhóm cũ trước khi tham gia nhóm mới.
- Hướng dẫn chi tiết: https://docs.google.com/document/d/1Cjf5AsKj5ytHF4ixl_0rTBnY0lxtctJfghHJsAHX-pI/edit?tab=t.0`;
}

const updates = {
  web_44bbf1fd34f29916: {
    name: "Sản phẩm Demo",
    description: "Sản phẩm mẫu dùng để kiểm thử đầy đủ quy trình đặt hàng, thanh toán và giao hàng của website.",
    duration: "1 ngày",
    warranty: "Bảo hành 1 ngày",
    details: `Sản phẩm mẫu dành cho môi trường demo.

- Dùng để kiểm thử giỏ hàng, checkout, VietQR và trạng thái đơn.
- Dữ liệu giao hàng được tạo cục bộ, không liên kết kho thật.
- Không phải sản phẩm thương mại đang bán.`,
    policy: "Bảo hành trong 1 ngày đối với các lỗi phát sinh trong luồng demo.",
    badge: "Sản phẩm demo",
  },
  sale_link18mgemini: {
    name: "Link Google AI Pro Jio 18 tháng",
    description: "Link nâng cấp Google AI Pro thời hạn 18 tháng, không yêu cầu thẻ thanh toán và hỗ trợ nhóm gia đình tối đa 6 thành viên.",
    duration: "18 tháng",
    warranty: "Bảo hành link 12 giờ",
    details: `Thông tin sản phẩm
- Hình thức giao hàng: link nâng cấp Google AI Pro.
- Thời hạn gói: 18 tháng.
- Không yêu cầu thẻ thanh toán khi kích hoạt.
- Có thể sử dụng với tài khoản đủ điều kiện và mời thêm tối đa 5 thành viên vào nhóm gia đình.

Hướng dẫn kích hoạt
- Đăng nhập tài khoản Google cần nâng cấp.
- Mở link được giao và xác nhận tham gia.
- Kiểm tra trạng thái gói sau khi hoàn tất.

Lưu ý
- Shop bảo hành khả năng sử dụng của link trong 12 giờ kể từ lúc giao.
- Vui lòng kích hoạt ngay sau khi nhận link.`,
    policy: "Bảo hành link trong 12 giờ kể từ thời điểm giao. Không bảo hành các lỗi phát sinh do tài khoản không đáp ứng điều kiện của nền tảng.",
  },
  capcutpro1mcanhan: {
    name: "CapCut Pro Individual 1 tháng",
    description: "Tài khoản CapCut Pro cá nhân dùng trong 29-30 ngày, đăng nhập tối đa 2 thiết bị.",
    duration: "29-30 ngày",
    warranty: "Bảo hành trong thời hạn gói",
    details: `Thông tin sản phẩm
- Gói CapCut Pro Individual dành cho cá nhân.
- Thời hạn sử dụng: 29-30 ngày.
- Định dạng giao hàng: email | mật khẩu.
- Đăng nhập tối đa 2 thiết bị.

Lưu ý
- Không bảo hành lỗi giới hạn thiết bị khi đăng nhập vượt quá số lượng cho phép.
- Không chia sẻ tài khoản hoặc đăng nhập trên quá nhiều thiết bị.`,
    policy: "Bảo hành trong toàn bộ thời hạn gói đối với lỗi tài khoản thuộc phạm vi sản phẩm. Không bảo hành lỗi giới hạn thiết bị do sử dụng quá số lượng cho phép.",
  },
  ytb_12m_bhf: {
    name: "YouTube Premium 12 tháng - Family",
    description: "Gói YouTube Premium 12 tháng theo hình thức nhóm gia đình, hỗ trợ xem không quảng cáo và YouTube Music Premium.",
    duration: "12 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: youtubeDetails(12),
    policy: "Bảo hành trong toàn bộ thời hạn gói khi tài khoản tuân thủ điều kiện tham gia nhóm gia đình.",
  },
  canvaprobhf: {
    name: "Canva Pro 1 năm - Team",
    description: "Nâng cấp Canva Pro theo hình thức Team trong 1 năm, kích hoạt trực tiếp bằng email Canva của khách.",
    duration: "12 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: `Quy trình kích hoạt
- Đặt hàng và hoàn tất thanh toán trên hệ thống.
- Gửi địa chỉ email đang đăng nhập Canva cho shop qua kênh hỗ trợ.
- Shop thêm email vào Canva Team Pro, thời gian xử lý dự kiến 1-3 phút.
- Mở tài khoản Canva, chuyển sang không gian nhóm và bắt đầu sử dụng tính năng Pro.

Lưu ý
- Không cần cung cấp mật khẩu Canva.
- Không tự ý rời nhóm trong thời hạn sử dụng.`,
    policy: "Bảo hành trong toàn bộ thời hạn gói nếu tài khoản vẫn ở trong nhóm và sử dụng đúng hướng dẫn.",
  },
  gptapbh1d: {
    name: "ChatGPT Plus 1 tháng - Bảo hành 1 ngày",
    description: "Tài khoản ChatGPT Plus thời hạn 1 tháng, giao dưới dạng Gmail, mật khẩu và mã 2FA; bảo hành đăng nhập 1 ngày.",
    duration: "30 ngày",
    warranty: "Bảo hành 1 ngày",
    details: `Thông tin sản phẩm
- Gói ChatGPT Plus thời hạn 1 tháng.
- Định dạng giao hàng: Gmail | mật khẩu | mã 2FA.
- Trang lấy mã 2FA: https://2fa.live/

Hướng dẫn hỗ trợ
- Hỗ trợ đăng nhập và sử dụng: https://t.me/arjso1612

Lưu ý
- Chỉ đăng nhập và sử dụng theo hướng dẫn.
- Không tự thay đổi email, mật khẩu, 2FA hoặc thông tin bảo mật trong thời gian bảo hành.`,
    policy: "Bảo hành đăng nhập trong 1 ngày. Không bảo hành khi người dùng tự thay đổi thông tin tài khoản hoặc sử dụng sai hướng dẫn.",
  },
  gptapbh30d_ggpay: {
    name: "ChatGPT Plus 1 tháng - Bảo hành 30 ngày",
    description: "Tài khoản ChatGPT Plus thời hạn 30 ngày, bảo hành trong suốt thời gian sử dụng theo điều kiện của shop.",
    duration: "30 ngày",
    warranty: "Bảo hành 30 ngày",
    details: `Thông tin sản phẩm
- Gói ChatGPT Plus thời hạn 30 ngày.
- Tài khoản được giao kèm thông tin đăng nhập và hướng dẫn sử dụng.
- Nếu tài khoản lỗi trong phạm vi bảo hành, shop sẽ đổi tài khoản; trường hợp không có tài khoản thay thế sẽ xử lý hoàn tiền theo chính sách.

Hướng dẫn hỗ trợ
- Hỗ trợ đăng nhập và sử dụng: https://t.me/arjso1612

Lưu ý
- Không tự thay đổi email, mật khẩu hoặc cài đặt 2FA.
- Không bảo hành việc sử dụng Codex, 9Router hoặc các công cụ xoay vòng bên thứ ba.`,
    policy: "Bảo hành trong 30 ngày đối với lỗi tài khoản thuộc phạm vi sản phẩm. Không bảo hành Codex, 9Router, công cụ bên thứ ba hoặc trường hợp tự thay đổi thông tin bảo mật.",
  },
  capcut_6m_bhf: {
    name: "CapCut Pro Individual 6-7 tháng",
    description: "Tài khoản CapCut Pro Individual thời hạn 6-7 tháng, bảo hành trong thời hạn gói và đăng nhập tối đa 2 thiết bị.",
    duration: "6-7 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: `Thông tin sản phẩm
- Gói CapCut Pro Individual thời hạn 6-7 tháng.
- Định dạng giao hàng: email | mật khẩu | ngày hết hạn | link hộp thư.
- Được đổi email của tài khoản trong vòng 2 ngày sau khi mua.
- Đăng nhập tối đa 2 thiết bị.

Lưu ý
- Không bảo hành lỗi giới hạn thiết bị do đăng nhập quá số lượng cho phép.
- Nên đổi email trong thời hạn quy định và lưu lại thông tin sau khi hoàn tất.`,
    policy: "Bảo hành trong toàn bộ thời hạn gói đối với lỗi tài khoản. Không bảo hành lỗi giới hạn thiết bị do đăng nhập quá số lượng cho phép.",
  },
  ytb_3m_bhf: {
    name: "YouTube Premium 3 tháng - Family",
    description: "Gói YouTube Premium 3 tháng theo hình thức nhóm gia đình, hỗ trợ xem không quảng cáo và YouTube Music Premium.",
    duration: "3 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: youtubeDetails(3),
    policy: "Bảo hành trong toàn bộ thời hạn gói khi tài khoản tuân thủ điều kiện tham gia nhóm gia đình.",
  },
  ytb_6m_bhff: {
    name: "YouTube Premium 6 tháng - Family",
    description: "Gói YouTube Premium 6 tháng theo hình thức nhóm gia đình, hỗ trợ xem không quảng cáo và YouTube Music Premium.",
    duration: "6 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: youtubeDetails(6),
    policy: "Bảo hành trong toàn bộ thời hạn gói khi tài khoản tuân thủ điều kiện tham gia nhóm gia đình.",
  },
  slotm365_5ybhf: {
    name: "Microsoft 365 Premium 4,5 năm - Family",
    description: "Gói Microsoft 365 Premium theo nhóm gia đình, hỗ trợ tối đa 5 thiết bị và 1 TB dung lượng OneDrive.",
    duration: "4,5 năm",
    warranty: "Bảo hành trong thời hạn gói",
    details: `Thông tin sản phẩm
- Gói Microsoft 365 Premium theo hình thức Family.
- Thời hạn sử dụng: khoảng 4,5 năm theo thông tin gói.
- Sử dụng các ứng dụng Word, Excel, PowerPoint và dịch vụ Microsoft 365.
- Hỗ trợ đăng nhập tối đa 5 thiết bị cùng lúc.
- Bao gồm 1 TB dung lượng OneDrive.

Quy trình kích hoạt
- Hoàn tất thanh toán và gửi email Microsoft cần nâng cấp cho shop.
- Shop thêm email vào nhóm gia đình.
- Kiểm tra trạng thái gói trong tài khoản Microsoft sau khi nhận lời mời.`,
    policy: "Bảo hành trong toàn bộ thời hạn gói khi tài khoản sử dụng đúng hướng dẫn và vẫn đáp ứng điều kiện của nhóm gia đình.",
  },
  notionbusi6mcc: {
    name: "Notion Business 6 tháng",
    description: "Slot Notion Business thời hạn 6 tháng, kích hoạt bằng cách thêm email của khách vào workspace.",
    duration: "6 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: `Quy trình kích hoạt
- Hoàn tất đơn hàng và gửi email Notion cho shop.
- Kỹ thuật thêm email vào workspace Notion Business.
- Thời gian xử lý dự kiến khoảng 1 phút sau khi nhận đủ thông tin.

Lưu ý
- Kiểm tra đúng email trước khi gửi.
- Không tự ý rời workspace trong thời hạn sử dụng.`,
    policy: "Bảo hành trong toàn bộ thời hạn gói nếu tài khoản vẫn ở trong workspace và sử dụng đúng hướng dẫn.",
  },
  cookienetflix: {
    name: "Netflix Premium 4K 1 tháng",
    description: "Gói Netflix Premium 4K thời hạn 1 tháng, đăng nhập nhanh bằng link và hỗ trợ xem trên TV, điện thoại, máy tính.",
    duration: "1 tháng",
    warranty: "Bảo hành trong thời hạn gói",
    details: `Quyền lợi
- Chất lượng hình ảnh Ultra HD 4K và hỗ trợ âm thanh Dolby Atmos trên nội dung, thiết bị tương thích.
- Xem trên TV, điện thoại và máy tính.
- Nhận link đăng nhập tự động, không cần nhập mật khẩu tài khoản.

Hướng dẫn sử dụng
- Sau khi mua, nhập mã đơn hàng tại https://dichvuchat.com/ để nhận link đăng nhập.
- Nếu link không hoạt động hoặc tài khoản đủ luồng xem, sử dụng chức năng đổi ID theo hướng dẫn trên trang.

Lưu ý
- Đây là hình thức đăng nhập bằng cookie; không thay đổi email, mật khẩu, ngôn ngữ gốc hoặc thông tin tài khoản.
- Không chia sẻ tài khoản, key hoặc link đăng nhập cho người khác.
- Shop bảo đảm khách có thể tiếp tục xem trong thời hạn gói, nhưng tài khoản đăng nhập có thể được thay đổi khi cần.`,
    policy: "Bảo hành khả năng sử dụng trong 1 tháng. Không hoàn tiền khi key bị khóa do chia sẻ hoặc người dùng tự thay đổi thông tin tài khoản.",
  },
  linkedin_car3m: {
    name: "LinkedIn Premium Career 3 tháng - Link ưu đãi",
    description: "Link ưu đãi nâng cấp LinkedIn Premium Career trong 3 tháng, dành cho tài khoản đủ điều kiện và chưa từng dùng Premium.",
    duration: "3 tháng",
    warranty: "Không bảo hành",
    details: `Điều kiện áp dụng
- Tài khoản LinkedIn đã được tạo ít nhất 1 tháng.
- Tài khoản chưa từng nâng cấp LinkedIn Premium trước đó.

Hướng dẫn kích hoạt
- Đăng nhập tài khoản LinkedIn cần nâng cấp.
- Mở link ưu đãi được giao.
- Thêm thẻ thanh toán theo yêu cầu của LinkedIn; lần thanh toán ban đầu là 0 đồng.
- Kiểm tra trạng thái Premium Career sau khi hoàn tất.

Lưu ý
- Sản phẩm được giao dưới dạng link khuyến mãi.
- Vui lòng kiểm tra điều kiện tài khoản trước khi mua.`,
    policy: "Sản phẩm không bảo hành. Shop không chịu trách nhiệm khi tài khoản không đáp ứng điều kiện áp dụng của LinkedIn.",
  },
  tool_sourcebotbandau: {
    name: "Source Bot Telegram bán hàng tự động",
    description: "Mã nguồn bot Telegram hỗ trợ xem sản phẩm, tạo đơn, thanh toán VND, quản lý đơn hàng và giao sản phẩm tự động.",
    duration: "Bàn giao một lần",
    warranty: "",
    details: `Tính năng chính
- Bán hàng tự động 24/7 ngay trên Telegram.
- Hiển thị danh mục và thông tin sản phẩm.
- Tạo đơn, cập nhật trạng thái thanh toán và giao sản phẩm theo logic được cấu hình.
- Quản lý sản phẩm, giá bán, nội dung và số lượng.
- Theo dõi khách hàng, lịch sử đơn và trạng thái thanh toán.
- Có đầy đủ mã nguồn để tùy chỉnh menu, chức năng và API thanh toán.

Phù hợp với
- Người muốn xây dựng shop Telegram tự động.
- Hệ thống bán sản phẩm số, tài khoản, key hoặc license hợp pháp.
- Nhóm cần chủ động phát triển và triển khai hệ thống riêng.

Lưu ý
- Người mua tự cấu hình Bot Token, thông tin thanh toán và máy chủ/VPS.
- Cần kiến thức kỹ thuật để triển khai, vận hành và bảo mật hệ thống.`,
    policy: "Sản phẩm được bàn giao dưới dạng mã nguồn. Việc cấu hình, triển khai máy chủ và vận hành hệ thống do người mua thực hiện theo hướng dẫn.",
  },
};

for (const product of catalog.products) {
  const update = updates[product.id];
  if (!update) throw new Error(`Missing normalized content for ${product.id}`);
  Object.assign(product, update);
}

await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
