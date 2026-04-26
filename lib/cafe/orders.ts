import type { CartItem, OrderItemPayload } from "@/lib/cafe/types";

export function toCurrency(amount: number) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, it) => sum + it.product.price * it.qty, 0);
}

export function toOrderItemsPayload(items: CartItem[]): OrderItemPayload[] {
  return items.map((it) => ({
    product_id: it.product.id,
    name: it.product.name,
    unit_price: it.product.price,
    qty: it.qty,
    line_total: it.product.price * it.qty,
    customizations: it.customizations,
  }));
}

