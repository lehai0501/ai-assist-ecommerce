type DeliveryValue = string | {
  raw?: string;
  key?: string;
  value?: string;
  label?: string;
  user?: string;
  password?: string;
  verifyEmail?: string;
};

export function deliveryText(value: DeliveryValue) {
  if (typeof value === "string") return value;
  // Core's raw delivery line is canonical. Keep its delimiters and ordering intact.
  if (typeof value.raw === "string" && value.raw.length > 0) return value.raw;
  const label = String(value.label || value.key || "");
  const content = String(value.value || "");
  if (label || content) return label && content ? `${label}: ${content}` : content || label;
  return [value.user, value.password, value.verifyEmail]
    .filter((part) => typeof part === "string" && part.length > 0)
    .join("|");
}
