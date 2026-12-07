import type {Product} from "./types";

export class ProductInputError extends Error {}

export const productQuestions = {
  name: "Sản phẩm bạn muốn bán có tên đầy đủ là gì?",
  category: "Sản phẩm thuộc danh mục nào?",
  price: "Bạn muốn bán sản phẩm với giá bao nhiêu đồng?",
  stock: "Hiện bạn có bao nhiêu sản phẩm trong kho?",
  availability: "Sản phẩm đang còn hàng, sắp hết hay hết hàng?",
  duration: "Khách được sử dụng gói này trong bao lâu?",
  warranty: "Shop bảo hành trong bao lâu và phạm vi nào? Nếu không bảo hành, hãy ghi rõ Không bảo hành.",
} as const;

export function missingProductQuestions(input: unknown) {
  const value = input && typeof input === "object" ? input as Record<string, unknown> : {};
  return Object.entries(productQuestions).flatMap(([field, question]) => {
    const current = value[field];
    return current === undefined || current === null || (typeof current === "string" && !current.trim()) ? [{field, question}] : [];
  });
}

function textField(value: unknown, label: string, max: number, required = true) {
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) {
    throw new ProductInputError(`${label} ${required ? "không được để trống và " : ""}tối đa ${max} ký tự.`);
  }
  return value.trim();
}

export function parseNewProduct(input: unknown, id: string): Product {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ProductInputError("Nhập thông tin sản phẩm mới.");
  const value = input as Record<string, unknown>;
  if (typeof value.price !== "number" || !Number.isSafeInteger(value.price) || value.price <= 0 || value.price > 1_000_000_000) {
    throw new ProductInputError("Giá bán phải là số nguyên từ 1 đến 1.000.000.000 đồng.");
  }
  if (typeof value.stock !== "number" || !Number.isSafeInteger(value.stock) || value.stock < 0 || value.stock > 1_000_000) {
    throw new ProductInputError("Tồn kho phải là số nguyên từ 0 đến 1.000.000.");
  }
  if (!["available", "low_stock", "out_of_stock"].includes(String(value.availability))) throw new ProductInputError("Chọn tình trạng sản phẩm.");
  if (value.stock === 0 && value.availability !== "out_of_stock") throw new ProductInputError("Tồn kho bằng 0 cần chọn tình trạng Hết hàng.");
  return {
    id,
    name: textField(value.name, "Tên sản phẩm", 160),
    category: textField(value.category, "Danh mục", 80),
    price: value.price,
    currency: "VND",
    stock: value.stock,
    stockKnown: true,
    availability: value.availability as Product["availability"],
    duration: textField(value.duration, "Thời hạn", 120),
    warranty: textField(value.warranty, "Bảo hành", 200),
    description: textField(value.description ?? "", "Mô tả thô", 4000, false),
    policy: textField(value.policy ?? "", "Điều kiện sử dụng", 2000, false),
    warrantyPolicy: textField(value.warrantyPolicy ?? "", "Chính sách bảo hành", 2000, false),
    imageAvailable: false,
    paymentMethods: ["vnd"],
  };
}

export function parseProductDescription(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ProductInputError("Kiểm tra nội dung mô tả trước khi lưu.");
  const value = input as Record<string, unknown>;
  return {
    description: textField(value.description, "Mô tả ngắn", 2000),
    details: textField(value.details, "Mô tả chi tiết", 12000),
  };
}
