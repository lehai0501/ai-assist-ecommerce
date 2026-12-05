const {products, categories, banners} = window.DEMO_DATA;

const KEYS = {
  locale: "shop-premium-demo-locale",
  cart: "shop-premium-demo-cart",
  accounts: "shop-premium-demo-accounts",
  session: "shop-premium-demo-session",
  orders: "shop-premium-demo-orders"
};

const COPY = {
  vi: {
    language: "Ngôn ngữ", home: "Trang chủ", catalog: "Sản phẩm", featured: "Nổi bật", best: "Bán chạy",
    search: "Tìm sản phẩm", searchPlaceholder: "Tìm ChatGPT, Canva, Spotify...", lookup: "Tra cứu đơn",
    support: "Hỗ trợ", account: "Đăng nhập / Đăng ký", profile: "Tài khoản", cart: "Giỏ hàng",
    contentStudio: "AI Content Studio", askAi: "Hỏi AI", demoNotice: "Demo độc lập · Dữ liệu mẫu",
    demoCaption: "Không kết nối kho, thanh toán hoặc giao hàng thật.", chooseProduct: "Chọn sản phẩm",
    intro: "Sản phẩm Premium, giá rõ ràng và quy trình mua hàng dễ hiểu.", introNote: "Mua không cần đăng ký tài khoản.",
    viewAll: "Xem tất cả", buy: "Mua ngay", addCart: "Thêm vào giỏ", details: "Xem chi tiết",
    stock: "Còn {count}", soldOut: "Hết hàng", duration: "Thời hạn", warranty: "Bảo hành",
    category: "Danh mục", price: "Giá", quantity: "Số lượng", remove: "Xóa", subtotal: "Tạm tính",
    checkout: "Thanh toán", continueCheckout: "Tiếp tục thanh toán", emptyCart: "Giỏ hàng đang trống",
    findProducts: "Tìm sản phẩm", orderSummary: "Tóm tắt đơn hàng", contactInfo: "Thông tin nhận hàng",
    email: "Email", phone: "Số điện thoại", optional: "không bắt buộc", createOrder: "Tạo đơn và mở QR",
    paymentMethod: "Phương thức thanh toán", bankQr: "VND / VietQR", usdt: "USDT demo",
    orderCreated: "Đã tạo đơn", paymentTitle: "Thanh toán bằng QR", amount: "Số tiền",
    bank: "Ngân hàng", bankAccount: "Số tài khoản", accountName: "Tên tài khoản", transferNote: "Nội dung chuyển khoản",
    copy: "Sao chép", copied: "Đã sao chép", waitingPayment: "Đang chờ thanh toán", preparing: "Đã thanh toán · đang chuẩn bị",
    delivered: "Đã giao hàng", cancelled: "Đã hủy", manualReview: "Nhân viên đang kiểm tra", refresh: "Làm mới trạng thái",
    simulatePaid: "Mô phỏng đã thanh toán", simulateDelivery: "Mô phỏng giao hàng", cancelOrder: "Hủy đơn",
    deliveryTitle: "Nội dung giao hàng", download: "Tải nội dung", orderCode: "Mã đơn", findOrder: "Mở đơn hàng",
    lookupTitle: "Tra cứu đơn hàng", lookupHint: "Nhập mã đơn và email hoặc số điện thoại đã dùng khi đặt hàng.",
    password: "Mật khẩu", orderPassword: "Mật khẩu xem đơn", register: "Đăng ký", signIn: "Đăng nhập", signOut: "Đăng xuất",
    fullName: "Họ và tên", confirmPassword: "Nhập lại mật khẩu", createAccount: "Tạo tài khoản", welcome: "Xin chào",
    accountIntro: "Tài khoản demo giúp lưu đơn hàng ngay trên trình duyệt này.", overview: "Tổng quan", orders: "Đơn hàng",
    transactions: "Giao dịch", security: "Bảo mật", joined: "Ngày tham gia", customerGroup: "Nhóm khách hàng",
    member: "Thành viên", noOrders: "Chưa có đơn hàng nào.", noTransactions: "Chưa có giao dịch hoàn tất.",
    currentPassword: "Mật khẩu hiện tại", newPassword: "Mật khẩu mới", savePassword: "Đổi mật khẩu",
    related: "Sản phẩm liên quan", productDetails: "Chi tiết sản phẩm", usage: "Hướng dẫn sử dụng",
    policy: "Chính sách bảo hành", faq: "Câu hỏi thường gặp", selectVariant: "Chọn phân loại",
    searchResults: "Kết quả tìm kiếm", noProducts: "Không tìm thấy sản phẩm phù hợp.", all: "Tất cả",
    benefits: "Quy trình mua hàng rõ ràng", fast: "Giao nhanh", safe: "Thanh toán an toàn", clearWarranty: "Bảo hành minh bạch",
    realSupport: "Hỗ trợ trực tiếp", howWorks: "Mua hàng trong ba bước", choose: "Chọn sản phẩm", pay: "Quét QR thanh toán",
    receive: "Theo dõi và nhận hàng", mockBadge: "MÔ PHỎNG", requiredContact: "Vui lòng nhập email hoặc số điện thoại hợp lệ.",
    invalidCredentials: "Email hoặc mật khẩu không đúng.", accountExists: "Email này đã được đăng ký.", passwordMismatch: "Mật khẩu nhập lại chưa khớp.",
    orderNotFound: "Không tìm thấy đơn. Hãy kiểm tra mã đơn và thông tin liên hệ.", accountRequired: "Hãy đăng nhập để xem tài khoản.",
    backCatalog: "Quay lại sản phẩm", accountOrdersHint: "Các đơn tạo khi đăng nhập sẽ xuất hiện tại đây.",
    footer: "Storefront demo cho bài tập lớn AI, giữ nguyên chatbot và Content Studio hiện có."
  },
  en: {
    language: "Language", home: "Home", catalog: "Products", featured: "Featured", best: "Best sellers",
    search: "Search products", searchPlaceholder: "Search ChatGPT, Canva, Spotify...", lookup: "Order lookup", support: "Support",
    account: "Sign in / Register", profile: "Account", cart: "Cart", contentStudio: "AI Content Studio", askAi: "Ask AI",
    demoNotice: "Independent demo · Sample data", demoCaption: "No live inventory, payments or delivery.", chooseProduct: "Choose a product",
    intro: "Premium products with clear pricing and a simple buying flow.", introNote: "No account required to purchase.", viewAll: "View all",
    buy: "Buy now", addCart: "Add to cart", details: "View details", stock: "{count} left", soldOut: "Out of stock", duration: "Duration",
    warranty: "Warranty", category: "Category", price: "Price", quantity: "Quantity", remove: "Remove", subtotal: "Subtotal",
    checkout: "Checkout", continueCheckout: "Continue to checkout", emptyCart: "Your cart is empty", findProducts: "Find products",
    orderSummary: "Order summary", contactInfo: "Delivery details", email: "Email", phone: "Phone", optional: "optional",
    createOrder: "Create order and open QR", paymentMethod: "Payment method", bankQr: "VND / VietQR", usdt: "USDT demo",
    orderCreated: "Order created", paymentTitle: "QR payment", amount: "Amount", bank: "Bank", bankAccount: "Account number",
    accountName: "Account name", transferNote: "Transfer note", copy: "Copy", copied: "Copied", waitingPayment: "Waiting for payment",
    preparing: "Paid · preparing order", delivered: "Order delivered", cancelled: "Order cancelled", manualReview: "Staff review",
    refresh: "Refresh status", simulatePaid: "Simulate payment", simulateDelivery: "Simulate delivery", cancelOrder: "Cancel order",
    deliveryTitle: "Delivered content", download: "Download", orderCode: "Order code", findOrder: "Open order", lookupTitle: "Find your order",
    lookupHint: "Enter the order code and the email or phone used at checkout.", password: "Password", orderPassword: "Order password",
    register: "Register", signIn: "Sign in", signOut: "Sign out", fullName: "Full name", confirmPassword: "Confirm password",
    createAccount: "Create account", welcome: "Welcome", accountIntro: "This demo account stores orders in this browser only.",
    overview: "Overview", orders: "Orders", transactions: "Transactions", security: "Security", joined: "Joined", customerGroup: "Customer group",
    member: "Member", noOrders: "No orders yet.", noTransactions: "No completed transactions yet.", currentPassword: "Current password",
    newPassword: "New password", savePassword: "Change password", related: "Related products", productDetails: "Product details",
    usage: "Usage guide", policy: "Warranty policy", faq: "Frequently asked questions", selectVariant: "Select option",
    searchResults: "Search results", noProducts: "No matching products found.", all: "All", benefits: "A clear buying flow", fast: "Fast delivery",
    safe: "Secure payment", clearWarranty: "Clear warranty", realSupport: "Direct support", howWorks: "Buy in three steps", choose: "Choose a product",
    pay: "Scan the payment QR", receive: "Track and receive", mockBadge: "SIMULATION", requiredContact: "Enter a valid email or phone number.",
    invalidCredentials: "Incorrect email or password.", accountExists: "This email is already registered.", passwordMismatch: "Passwords do not match.",
    orderNotFound: "Order not found. Check the code and contact details.", accountRequired: "Sign in to view your account.", backCatalog: "Back to products",
    accountOrdersHint: "Orders created while signed in appear here.", footer: "AI coursework storefront demo with the existing chatbot and Content Studio."
  },
  hi: {
    language: "भाषा", home: "होम", catalog: "उत्पाद", featured: "विशेष", best: "लोकप्रिय", search: "उत्पाद खोजें",
    searchPlaceholder: "ChatGPT, Canva, Spotify खोजें...", lookup: "ऑर्डर खोजें", support: "सहायता", account: "लॉग इन / पंजीकरण",
    profile: "खाता", cart: "कार्ट", contentStudio: "AI Content Studio", askAi: "AI से पूछें", demoNotice: "स्वतंत्र डेमो · नमूना डेटा",
    demoCaption: "लाइव स्टॉक, भुगतान या डिलीवरी से जुड़ा नहीं।", chooseProduct: "उत्पाद चुनें", intro: "स्पष्ट मूल्य और आसान खरीद प्रक्रिया।",
    introNote: "खरीदने के लिए खाता आवश्यक नहीं।", viewAll: "सभी देखें", buy: "अभी खरीदें", addCart: "कार्ट में जोड़ें", details: "विवरण देखें",
    stock: "{count} उपलब्ध", soldOut: "स्टॉक खत्म", duration: "अवधि", warranty: "वारंटी", category: "श्रेणी", price: "मूल्य",
    quantity: "मात्रा", remove: "हटाएँ", subtotal: "कुल", checkout: "चेकआउट", continueCheckout: "चेकआउट जारी रखें",
    emptyCart: "कार्ट खाली है", findProducts: "उत्पाद खोजें", orderSummary: "ऑर्डर सारांश", contactInfo: "डिलीवरी जानकारी",
    email: "ईमेल", phone: "फोन", optional: "वैकल्पिक", createOrder: "ऑर्डर बनाएँ और QR खोलें", paymentMethod: "भुगतान विधि",
    bankQr: "VND / VietQR", usdt: "USDT डेमो", orderCreated: "ऑर्डर बन गया", paymentTitle: "QR भुगतान", amount: "राशि", bank: "बैंक",
    bankAccount: "खाता संख्या", accountName: "खाता नाम", transferNote: "ट्रांसफर नोट", copy: "कॉपी", copied: "कॉपी हो गया",
    waitingPayment: "भुगतान की प्रतीक्षा", preparing: "भुगतान मिला · तैयारी जारी", delivered: "ऑर्डर डिलीवर हुआ", cancelled: "ऑर्डर रद्द",
    manualReview: "कर्मचारी जाँच", refresh: "स्थिति रीफ्रेश करें", simulatePaid: "भुगतान का डेमो", simulateDelivery: "डिलीवरी का डेमो",
    cancelOrder: "ऑर्डर रद्द करें", deliveryTitle: "डिलीवरी सामग्री", download: "डाउनलोड", orderCode: "ऑर्डर कोड", findOrder: "ऑर्डर खोलें",
    lookupTitle: "अपना ऑर्डर खोजें", lookupHint: "ऑर्डर कोड और चेकआउट का ईमेल या फोन दर्ज करें।", password: "पासवर्ड",
    orderPassword: "ऑर्डर पासवर्ड", register: "पंजीकरण", signIn: "लॉग इन", signOut: "लॉग आउट", fullName: "पूरा नाम",
    confirmPassword: "पासवर्ड दोहराएँ", createAccount: "खाता बनाएँ", welcome: "नमस्ते", accountIntro: "डेमो खाता केवल इस ब्राउज़र में डेटा रखता है।",
    overview: "सारांश", orders: "ऑर्डर", transactions: "लेन-देन", security: "सुरक्षा", joined: "शामिल हुए", customerGroup: "ग्राहक समूह",
    member: "सदस्य", noOrders: "अभी कोई ऑर्डर नहीं।", noTransactions: "अभी कोई पूरा लेन-देन नहीं।", currentPassword: "वर्तमान पासवर्ड",
    newPassword: "नया पासवर्ड", savePassword: "पासवर्ड बदलें", related: "संबंधित उत्पाद", productDetails: "उत्पाद विवरण", usage: "उपयोग गाइड",
    policy: "वारंटी नीति", faq: "अक्सर पूछे जाने वाले प्रश्न", selectVariant: "विकल्प चुनें", searchResults: "खोज परिणाम",
    noProducts: "कोई मिलता उत्पाद नहीं।", all: "सभी", benefits: "स्पष्ट खरीद प्रक्रिया", fast: "तेज़ डिलीवरी", safe: "सुरक्षित भुगतान",
    clearWarranty: "स्पष्ट वारंटी", realSupport: "सीधी सहायता", howWorks: "तीन चरणों में खरीदें", choose: "उत्पाद चुनें",
    pay: "QR स्कैन करें", receive: "ट्रैक और प्राप्त करें", mockBadge: "डेमो", requiredContact: "सही ईमेल या फोन दर्ज करें।",
    invalidCredentials: "ईमेल या पासवर्ड गलत है।", accountExists: "यह ईमेल पहले से पंजीकृत है।", passwordMismatch: "पासवर्ड मेल नहीं खाते।",
    orderNotFound: "ऑर्डर नहीं मिला। कोड और संपर्क जाँचें।", accountRequired: "खाता देखने के लिए लॉग इन करें।", backCatalog: "उत्पादों पर लौटें",
    accountOrdersHint: "लॉग इन रहते बनाए गए ऑर्डर यहाँ दिखेंगे।", footer: "मौजूदा चैटबॉट और Content Studio वाला AI coursework डेमो।"
  },
  ru: {
    language: "Язык", home: "Главная", catalog: "Товары", featured: "Рекомендуем", best: "Хиты", search: "Поиск товаров",
    searchPlaceholder: "Найдите ChatGPT, Canva, Spotify...", lookup: "Найти заказ", support: "Поддержка", account: "Войти / Регистрация",
    profile: "Аккаунт", cart: "Корзина", contentStudio: "AI Content Studio", askAi: "Спросить AI", demoNotice: "Независимое демо · Пример данных",
    demoCaption: "Без связи с реальным складом, оплатой или выдачей.", chooseProduct: "Выберите продукт", intro: "Понятные цены и простой процесс покупки.",
    introNote: "Покупка без регистрации.", viewAll: "Смотреть все", buy: "Купить", addCart: "В корзину", details: "Подробнее", stock: "Осталось {count}",
    soldOut: "Нет в наличии", duration: "Срок", warranty: "Гарантия", category: "Категория", price: "Цена", quantity: "Количество",
    remove: "Удалить", subtotal: "Итого", checkout: "Оформление", continueCheckout: "Перейти к оформлению", emptyCart: "Корзина пуста",
    findProducts: "Найти товары", orderSummary: "Итог заказа", contactInfo: "Данные для получения", email: "Email", phone: "Телефон",
    optional: "необязательно", createOrder: "Создать заказ и открыть QR", paymentMethod: "Способ оплаты", bankQr: "VND / VietQR",
    usdt: "USDT демо", orderCreated: "Заказ создан", paymentTitle: "Оплата по QR", amount: "Сумма", bank: "Банк",
    bankAccount: "Номер счёта", accountName: "Имя счёта", transferNote: "Назначение платежа", copy: "Копировать", copied: "Скопировано",
    waitingPayment: "Ожидаем оплату", preparing: "Оплачено · заказ готовится", delivered: "Заказ выдан", cancelled: "Заказ отменён",
    manualReview: "Проверка сотрудником", refresh: "Обновить статус", simulatePaid: "Имитировать оплату", simulateDelivery: "Имитировать выдачу",
    cancelOrder: "Отменить заказ", deliveryTitle: "Данные для получения", download: "Скачать", orderCode: "Код заказа", findOrder: "Открыть заказ",
    lookupTitle: "Найдите свой заказ", lookupHint: "Введите код и email или телефон из заказа.", password: "Пароль", orderPassword: "Пароль заказа",
    register: "Регистрация", signIn: "Войти", signOut: "Выйти", fullName: "Имя", confirmPassword: "Повторите пароль",
    createAccount: "Создать аккаунт", welcome: "Здравствуйте", accountIntro: "Демо-аккаунт хранит заказы только в этом браузере.",
    overview: "Обзор", orders: "Заказы", transactions: "Операции", security: "Безопасность", joined: "Дата регистрации",
    customerGroup: "Группа клиента", member: "Участник", noOrders: "Заказов пока нет.", noTransactions: "Завершённых операций пока нет.",
    currentPassword: "Текущий пароль", newPassword: "Новый пароль", savePassword: "Изменить пароль", related: "Похожие товары",
    productDetails: "Описание товара", usage: "Инструкция", policy: "Гарантийная политика", faq: "Частые вопросы",
    selectVariant: "Выберите вариант", searchResults: "Результаты поиска", noProducts: "Подходящих товаров нет.", all: "Все",
    benefits: "Понятный процесс покупки", fast: "Быстрая выдача", safe: "Безопасная оплата", clearWarranty: "Понятная гарантия",
    realSupport: "Прямая поддержка", howWorks: "Покупка в три шага", choose: "Выберите товар", pay: "Отсканируйте QR",
    receive: "Следите и получите", mockBadge: "ИМИТАЦИЯ", requiredContact: "Введите корректный email или телефон.",
    invalidCredentials: "Неверный email или пароль.", accountExists: "Этот email уже зарегистрирован.", passwordMismatch: "Пароли не совпадают.",
    orderNotFound: "Заказ не найден. Проверьте код и контакт.", accountRequired: "Войдите, чтобы открыть аккаунт.", backCatalog: "Вернуться к товарам",
    accountOrdersHint: "Заказы, созданные после входа, появятся здесь.", footer: "Демо-магазин для учебного AI-проекта с чатботом и Content Studio."
  }
};

export function locale() {
  const value = localStorage.getItem(KEYS.locale) || "vi";
  return ["vi", "en", "hi", "ru"].includes(value) ? value : "vi";
}

export function copy() { return COPY[locale()]; }
export function t(key, replacements = {}) {
  return Object.entries(replacements).reduce((value, [name, replacement]) => value.replace(`{${name}}`, String(replacement)), copy()[key] || COPY.vi[key] || key);
}
export function setLocale(value) { localStorage.setItem(KEYS.locale, value); document.documentElement.lang = value; }
export function money(value) {
  const languages = {vi: "vi-VN", en: "en-US", hi: "hi-IN", ru: "ru-RU"};
  return new Intl.NumberFormat(languages[locale()], {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
}
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"})[char]);
}
export function icon(name, size = 20) {
  const paths = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', cart: '<circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M3 4h2l2.4 10.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6"/>',
    user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
    spark: '<path d="m12 3 1.2 4.1L17 9l-3.8 1.9L12 15l-1.2-4.1L7 9l3.8-1.9L12 3Z"/><path d="m19 15 .6 2.1L22 18l-2.4.9L19 21l-.6-2.1L16 18l2.4-.9L19 15Z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', check: '<path d="m5 12 4 4L19 6"/>', home: '<path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z"/>',
    package: '<path d="m21 8-9 5-9-5 9-5 9 5Z"/><path d="m3 8 9 5 9-5v10l-9 5-9-5V8Z"/><path d="M12 13v10"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V6l-8-3Z"/><path d="m8.5 12 2.3 2.3 4.7-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>'
  };
  return `<svg class="ui-icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.spark}</svg>`;
}

export function productVisual(product, large = false) {
  return `<div class="product-art ${escapeHtml(product.accent)}${large ? " large" : ""}"><span class="art-orb"></span><span class="art-grid"></span><strong>${escapeHtml(product.icon)}</strong><small>${escapeHtml(product.category)}</small></div>`;
}

export function productCard(product, {compact = false} = {}) {
  const soldOut = product.stock <= 0;
  return `<article class="product-card${compact ? " compact" : ""}" data-product="${escapeHtml(product.id)}">
    <a class="product-card-link" href="product.html?id=${encodeURIComponent(product.id)}">
      <div class="product-visual">${productVisual(product)}${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ""}</div>
      <div class="product-card-body"><div class="product-heading"><h3>${escapeHtml(product.name)}</h3><span class="product-arrow">${icon("arrow", 18)}</span></div>
      <p>${escapeHtml(product.description)}</p><div class="product-meta"><span>${escapeHtml(product.duration)}</span><span>${escapeHtml(product.warranty)}</span><span class="stock${product.stock <= 4 ? " low" : ""}">${soldOut ? t("soldOut") : t("stock", {count: product.stock})}</span></div>
      <div class="product-price"><strong>${money(product.price)}</strong><span>${t("details")} ${icon("arrow", 15)}</span></div></div>
    </a><div class="card-actions"><button type="button" class="secondary-button" data-add-cart="${escapeHtml(product.id)}" ${soldOut ? "disabled" : ""}>${icon("cart", 17)}${t("addCart")}</button><a class="primary-button" href="checkout.html?product=${encodeURIComponent(product.id)}" ${soldOut ? 'aria-disabled="true"' : ""}>${t("buy")}</a></div>
  </article>`;
}

export function allProducts() { return products; }
export function allCategories() { return categories; }
export function allBanners() { return banners; }
export function findProduct(id) { return products.find((product) => product.id === id) || null; }
export function variantsFor(product) {
  const groups = {
    "capcut-pro-team-1m": [
      {id: "capcut-pro-team-1m", label: "Team · 1 tháng", price: 69000, stock: 27},
      {id: "capcut-individual-1m", label: "Cá nhân · 1 tháng", price: 99000, stock: 12}
    ],
    "capcut-individual-1m": [
      {id: "capcut-pro-team-1m", label: "Team · 1 tháng", price: 69000, stock: 27},
      {id: "capcut-individual-1m", label: "Cá nhân · 1 tháng", price: 99000, stock: 12}
    ],
    "claude-api-100m": [
      {id: "claude-api-100m", label: "100M token", price: 129000, stock: 14},
      {id: "claude-api-200m", label: "200M token", price: 199000, stock: 4}
    ],
    "claude-api-200m": [
      {id: "claude-api-100m", label: "100M token", price: 129000, stock: 14},
      {id: "claude-api-200m", label: "200M token", price: 199000, stock: 4}
    ]
  };
  return groups[product.id] || [];
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new CustomEvent("shop-premium-demo-change")); }

export function getCart() { return read(KEYS.cart, null); }
export function setCart(productId, quantity = 1) { write(KEYS.cart, {productId, quantity: Math.max(1, Math.min(20, Number(quantity) || 1))}); }
export function clearCart() { localStorage.removeItem(KEYS.cart); window.dispatchEvent(new CustomEvent("shop-premium-demo-change")); }
export function cartCount() { return getCart()?.quantity || 0; }

export function accounts() { return read(KEYS.accounts, []); }
export function sessionAccount() {
  const email = localStorage.getItem(KEYS.session);
  return accounts().find((account) => account.email === email) || null;
}
export function registerAccount({name, email, password}) {
  const normalized = String(email).trim().toLowerCase();
  const list = accounts();
  if (list.some((account) => account.email === normalized)) throw new Error("ACCOUNT_EXISTS");
  const account = {id: crypto.randomUUID(), name: String(name).trim(), email: normalized, password, createdAt: new Date().toISOString()};
  write(KEYS.accounts, [...list, account]); localStorage.setItem(KEYS.session, normalized); return account;
}
export function loginAccount(email, password) {
  const account = accounts().find((item) => item.email === String(email).trim().toLowerCase() && item.password === password);
  if (!account) throw new Error("INVALID_CREDENTIALS");
  localStorage.setItem(KEYS.session, account.email); window.dispatchEvent(new CustomEvent("shop-premium-demo-change")); return account;
}
export function logoutAccount() { localStorage.removeItem(KEYS.session); window.dispatchEvent(new CustomEvent("shop-premium-demo-change")); }
export function changePassword(currentPassword, nextPassword) {
  const active = sessionAccount(); if (!active || active.password !== currentPassword) throw new Error("INVALID_CREDENTIALS");
  write(KEYS.accounts, accounts().map((account) => account.id === active.id ? {...account, password: nextPassword} : account));
}

export function orders() { return read(KEYS.orders, []); }
export function findOrder(code) { return orders().find((order) => order.publicCode === String(code).trim().toUpperCase()) || null; }
export function saveOrder(order) {
  const list = orders(); const index = list.findIndex((item) => item.publicCode === order.publicCode);
  if (index >= 0) list[index] = order; else list.unshift(order); write(KEYS.orders, list); return order;
}
export function createOrder({product, quantity, email, phone, paymentMethod, orderPassword}) {
  const publicCode = `LH${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const amount = product.price * quantity;
  const order = {
    publicCode, productId: product.id, productName: product.name, quantity, amount, currency: paymentMethod === "usdt" ? "USDT" : "VND",
    status: "pending_payment", contact: {email: email || "", phone: phone || ""}, orderPassword: orderPassword || "", accountEmail: sessionAccount()?.email || "",
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), paymentMethod,
    payment: paymentMethod === "usdt" ? {amount: Number((amount / 25000).toFixed(4)), account: "123456789", network: "BEP20", memo: publicCode}
      : {amount, bank: "MB Bank", account: "0123456789", accountName: "SHOP PREMIUM DEMO", memo: publicCode},
    deliveredAccounts: [], usageGuide: product.usage.join("\n")
  };
  saveOrder(order); clearCart(); return order;
}
export function updateOrder(code, changes) {
  const order = findOrder(code); if (!order) return null;
  return saveOrder({...order, ...changes, updatedAt: new Date().toISOString()});
}
export function accountOrders() {
  const active = sessionAccount(); if (!active) return [];
  return orders().filter((order) => order.accountEmail === active.email || order.contact.email.toLowerCase() === active.email);
}

export function statusLabel(status) {
  return ({pending_payment: t("waitingPayment"), paid: t("preparing"), delivered: t("delivered"), cancelled: t("cancelled"), manual_review: t("manualReview")})[status] || status;
}

export function mountChrome({productId = null} = {}) {
  document.documentElement.lang = locale();
  const active = sessionAccount();
  const chrome = document.querySelector("#siteChrome");
  if (chrome) chrome.innerHTML = `<a class="skip-link" href="#main-content">Skip to content</a>
    <div class="utility-bar"><div class="shell utility-inner"><span><span class="status-dot"></span>${t("demoNotice")}</span><nav><a href="admin.html">${t("contentStudio")}</a><a href="lookup.html">${t("lookup")}</a></nav></div></div>
    <header class="site-header"><div class="shell header-primary"><a class="brand" href="index.html" aria-label="Shop Premium"><span class="brand-mark"><b>LH</b></span><span><strong>Shop Premium</strong><small>${t("demoCaption")}</small></span></a>
    <form class="search-field" action="search.html"><span>${icon("search", 19)}</span><label class="sr-only" for="globalSearch">${t("search")}</label><input id="globalSearch" name="q" type="search" placeholder="${escapeHtml(t("searchPlaceholder"))}" /></form>
    <div class="header-actions"><label class="locale-control">${icon("globe", 17)}<span class="sr-only">${t("language")}</span><select data-locale aria-label="${t("language")}"><option value="vi">VI</option><option value="en">EN</option><option value="hi">HI</option><option value="ru">RU</option></select></label>
    <button class="header-action ai-action" type="button" data-open-chat aria-controls="chatWindow" aria-expanded="false">${icon("spark", 18)}<b>${t("askAi")}</b></button>
    <a class="header-action account-button" href="${active ? "profile.html" : "account.html"}">${icon("user", 18)}<b>${active ? escapeHtml(active.name.split(" ")[0]) : t("account")}</b></a>
    <a class="header-action cart-button" href="cart.html">${icon("cart", 19)}<b>${t("cart")}</b><span data-cart-count>${cartCount()}</span></a>
    <button class="mobile-menu-button" type="button" data-menu-toggle aria-label="Menu">${icon("menu", 22)}</button></div></div>
    <div class="shell nav-row"><nav><a href="index.html">${t("home")}</a><a href="search.html">${t("catalog")}</a><a href="search.html?filter=featured">${t("featured")}</a><a href="search.html?filter=best">${t("best")}</a><a href="lookup.html">${t("lookup")}</a></nav><a class="nav-support" href="#support">${t("support")} ${icon("arrow", 15)}</a></div>
    <aside class="mobile-menu-panel" data-mobile-menu hidden><button class="mobile-menu-close" type="button" data-menu-toggle>${icon("close", 23)}</button><label class="mobile-language">${icon("globe", 19)}<span>${t("language")}</span><select data-mobile-locale aria-label="${t("language")}"><option value="vi">Tiếng Việt</option><option value="en">English</option><option value="hi">हिन्दी</option><option value="ru">Русский</option></select></label><nav><a href="index.html">${icon("home", 18)}${t("home")}</a><a href="search.html">${icon("search", 18)}${t("catalog")}</a><a href="cart.html">${icon("cart", 18)}${t("cart")} (${cartCount()})</a><a href="lookup.html">${icon("package", 18)}${t("lookup")}</a><a href="${active ? "profile.html" : "account.html"}">${icon("user", 18)}${active ? t("profile") : t("account")}</a><a href="admin.html">${icon("spark", 18)}${t("contentStudio")}</a></nav></aside></header>`;
  const footer = document.querySelector("#siteFooter");
  if (footer) footer.innerHTML = `<footer id="support"><div class="shell footer-inner"><div class="footer-brand"><span class="brand-mark"><b>LH</b></span><div><strong>Shop Premium</strong><p>${t("footer")}</p></div></div><div class="footer-links"><a href="search.html">${t("catalog")}</a><a href="lookup.html">${t("lookup")}</a><a href="admin.html">${t("contentStudio")}</a></div></div></footer>`;
  const chat = document.querySelector("#chatRoot");
  if (chat) chat.innerHTML = `<div class="chat-dock" id="chatDock"><button class="chat-fab" type="button" data-open-chat aria-controls="chatWindow" aria-expanded="false">${icon("spark", 19)}<b>${t("askAi")}</b></button><section class="chat-window" id="chatWindow" role="dialog" aria-label="AI assistant" hidden><div class="chat-head"><div><span class="mock-label">MOCK API</span><strong>${t("askAi")}</strong><small id="chatContext">Catalog demo</small></div><button type="button" class="icon-button" data-close-chat aria-label="Close">${icon("close", 20)}</button></div><div class="chat-messages" id="chatMessages" role="log" aria-live="polite"><div class="chat-message assistant">Hãy mô tả mục đích, ngân sách hoặc thời hạn. Trợ lý chỉ dùng dữ liệu trong catalog demo.</div></div><div class="chat-suggestions" id="chatSuggestions"><button type="button">Dựng video dưới 100.000đ</button><button type="button">Gói học tập 12 tháng</button></div><form class="chat-compose" id="chatForm"><label class="sr-only" for="chatInput">Question</label><input id="chatInput" maxlength="300" placeholder="${escapeHtml(t("searchPlaceholder"))}" autocomplete="off" /><button type="submit" aria-label="Send">${icon("arrow", 18)}</button></form></section></div>`;
  document.querySelector("[data-locale]").value = locale();
  document.querySelector("[data-locale]").addEventListener("change", (event) => { setLocale(event.target.value); location.reload(); });
  document.querySelector("[data-mobile-locale]").value = locale();
  document.querySelector("[data-mobile-locale]").addEventListener("change", (event) => { setLocale(event.target.value); location.reload(); });
  document.querySelectorAll("[data-menu-toggle]").forEach((button) => button.addEventListener("click", () => {
    const panel = document.querySelector("[data-mobile-menu]"); panel.hidden = !panel.hidden;
  }));
  window.addEventListener("shop-premium-demo-change", () => document.querySelectorAll("[data-cart-count]").forEach((node) => { node.textContent = cartCount(); }));
  return {productId};
}

export {KEYS};
