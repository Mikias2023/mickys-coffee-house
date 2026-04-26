import type { Product } from "@/lib/cafe/types";

type RawProduct = {
  id: number;
  name: unknown;
  category: unknown;
  price: unknown;
  image_url: unknown;
};

function asString(v: unknown) {
  return typeof v === "string" ? v : "";
}

function asNullableString(v: unknown) {
  return typeof v === "string" ? v : null;
}

function asNumber(v: unknown) {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function normalizeProducts(rows: unknown[]): Product[] {
  return rows
    .map((r) => r as RawProduct)
    .map((r) => ({
      id: r.id,
      name: asString(r.name),
      category: asString(r.category) as Product["category"],
      price: asNumber(r.price),
      image_url: asNullableString(r.image_url),
    }))
    .filter((p) => Boolean(p.id) && Boolean(p.name) && Boolean(p.category));
}

