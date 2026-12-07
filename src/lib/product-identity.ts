import type {Product} from "./types";

export function confirmedProductSeat(product: Pick<Product, "name" | "description"> & Pick<Partial<Product>, "policy">): string | null {
  const seats = new Set<string>();
  for (const sentence of `${product.name}\n${product.description}\n${product.policy || ""}`.split(/[\n.;]+/)) {
    if (/\?|không phải|chưa (?:rõ|biết|xác nhận)|có phải/iu.test(sentence)) continue;
    for (const match of sentence.matchAll(/\bseat\s*(?::|là)?\s*(standard|premium)\b|\b(standard|premium)\s+seat\b/giu)) {
      seats.add((match[1] || match[2]).toLowerCase());
    }
  }
  if (seats.size !== 1) return null;
  const seat = [...seats][0];
  return seat[0].toUpperCase() + seat.slice(1);
}
