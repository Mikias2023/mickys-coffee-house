"use client";

import Image from "next/image";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CustomizationModal } from "@/components/ui/customization-modal";
import { Separator } from "@/components/ui/separator";
import { normalizeProducts } from "@/lib/cafe/normalize";
import { cartTotal, toCurrency, toOrderItemsPayload } from "@/lib/cafe/orders";
import { CATEGORIES, type CartItem, type Category, type Customizations, type Product } from "@/lib/cafe/types";
import { supabaseBrowser } from "@/lib/supabase/client";

type UiState =
  | { step: "ordering" }
  | { step: "customize"; product: Product }
  | { step: "orderType" }
  | { step: "success"; orderId: number }
  | { step: "error"; message: string };

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    const maybeMessage = (error as { message?: unknown }).message;
    if (typeof maybeMessage === "string") return maybeMessage;
  }
  try {
    return JSON.stringify(error, null, 2);
  } catch {
    return "Unknown error";
  }
}

export default function KioskPage() {
  const [activeCategory, setActiveCategory] = React.useState<Category>("Coffee");
  const [products, setProducts] = React.useState<Product[]>([]);
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [ui, setUi] = React.useState<UiState>({ step: "ordering" });
  const [loadingProducts, setLoadingProducts] = React.useState(true);
  const [placingOrder, setPlacingOrder] = React.useState(false);
  const [loadedCount, setLoadedCount] = React.useState<number | null>(null);
  const [orderType, setOrderType] = React.useState<"dine-in" | "take-out">("dine-in");

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoadingProducts(true);
      const supabase = supabaseBrowser();
      const { data, error } = await supabase
        .from("products")
        .select("id,name,category,price,image_url")
        .order("category", { ascending: true })
        .order("name", { ascending: true });

      if (cancelled) return;
      if (error) {
        setUi({
          step: "error",
          message: `${getErrorMessage(error)} (If this is 'permission denied', check Supabase RLS or run seed.sql)`,
        });
        setLoadingProducts(false);
        setLoadedCount(0);
        return;
      }
      const normalized = normalizeProducts((data ?? []) as unknown[]);
      setProducts(normalized);
      setLoadedCount(normalized.length);
      setLoadingProducts(false);
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = React.useMemo(
    () => products.filter((p) => p.category === activeCategory),
    [products, activeCategory],
  );

  const total = React.useMemo(() => cartTotal(cart), [cart]);

  function addToCart(product: Product) {
    const isBlackCoffee = product.name.toLowerCase().includes("black coffee");
    const isSandwich = product.category === "Sandwiches";

    if (isBlackCoffee || isSandwich) {
      setUi({ step: "customize", product });
    } else {
      setCart((prev) => {
        const idx = prev.findIndex((x) => x.product.id === product.id);
        if (idx === -1) return [...prev, { product, qty: 1 }];
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      });
    }
  }

  function addToCartWithCustomizations(product: Product, customizations?: Customizations) {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.product.id === product.id && 
        JSON.stringify(x.customizations) === JSON.stringify(customizations));
      if (idx === -1) return [...prev, { product, qty: 1, customizations }];
      const next = [...prev];
      next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
      return next;
    });
  }

  function decQty(productId: number, customizations?: Customizations) {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.product.id === productId && 
        JSON.stringify(x.customizations) === JSON.stringify(customizations));
      if (idx === -1) return prev;
      const next = [...prev];
      const item = next[idx];
      if (item.qty <= 1) return next.filter((x) => !(x.product.id === productId && 
        JSON.stringify(x.customizations) === JSON.stringify(customizations)));
      next[idx] = { ...item, qty: item.qty - 1 };
      return next;
    });
  }

  function clearCart() {
    setCart([]);
  }

  async function placeOrder() {
    if (cart.length === 0) return;
    setPlacingOrder(true);
    setUi({ step: "ordering" });
    try {
      const supabase = supabaseBrowser();
      const itemsPayload = toOrderItemsPayload(cart);
      const { data, error } = await supabase
        .from("orders")
        .insert({
          items: itemsPayload,
          total_price: total,
          order_type: orderType,
          status: "pending",
        })
        .select("id")
        .single();

      if (error) throw error;
      clearCart();
      setUi({ step: "success", orderId: data.id });
    } catch (e) {
      const message = getErrorMessage(e);
      setUi({ step: "error", message });
    } finally {
      setPlacingOrder(false);
    }
  }

  if (ui.step === "success") {
    return (
      <div className="min-h-full flex-1 bg-amber-50">
        <div className="mx-auto max-w-5xl px-4 py-10">
          <Card className="p-8 border-amber-200 bg-white">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-sm font-semibold text-amber-700">Order placed</p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-amber-900">
                  Success — Order #{ui.orderId}
                </h1>
                <p className="mt-3 text-lg text-amber-600">
                  Please proceed to the counter.
                </p>
              </div>
              <Badge variant="outline" className="text-base px-4 py-2 rounded-2xl border-amber-300 text-amber-700">
                Pending payment
              </Badge>
            </div>
            <Separator className="my-6" />
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                size="xl"
                className="w-full sm:w-auto bg-amber-800 hover:bg-amber-900 text-white"
                onClick={() => setUi({ step: "ordering" })}
              >
                Start New Order
              </Button>
              <Button
                size="xl"
                variant="outline"
                className="w-full sm:w-auto border-amber-300 text-amber-700 hover:bg-amber-100"
                onClick={() => {
                  setUi({ step: "ordering" });
                  setActiveCategory("Coffee");
                }}
              >
                Back to Menu
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (ui.step === "orderType") {
    return (
      <div className="min-h-full flex-1 bg-amber-50">
        <div className="mx-auto max-w-5xl px-4 py-10">
          <Card className="p-8 border-amber-200 bg-white">
            <div className="text-center">
              <h1 className="text-3xl font-extrabold tracking-tight text-amber-900">Order Type</h1>
              <p className="mt-2 text-lg text-amber-600">
                How would you like to enjoy your order?
              </p>
            </div>
            <Separator className="my-6" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Button
                size="xl"
                variant={orderType === "dine-in" ? "default" : "outline"}
                className={`h-32 rounded-2xl text-lg ${
                  orderType === "dine-in"
                    ? "bg-amber-800 text-white"
                    : "border-amber-300 text-amber-700 hover:bg-amber-100"
                }`}
                onClick={() => setOrderType("dine-in")}
              >
                <div className="text-center">
                  <div className="text-2xl mb-2">🍽️</div>
                  Dine In
                </div>
              </Button>
              <Button
                size="xl"
                variant={orderType === "take-out" ? "default" : "outline"}
                className={`h-32 rounded-2xl text-lg ${
                  orderType === "take-out"
                    ? "bg-amber-800 text-white"
                    : "border-amber-300 text-amber-700 hover:bg-amber-100"
                }`}
                onClick={() => setOrderType("take-out")}
              >
                <div className="text-center">
                  <div className="text-2xl mb-2">🥡</div>
                  Take Out
                </div>
              </Button>
            </div>
            <Separator className="my-6" />
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                size="xl"
                className="w-full sm:w-auto bg-amber-800 hover:bg-amber-900 text-white"
                onClick={placeOrder}
                disabled={placingOrder}
              >
                {placingOrder ? "Placing order…" : "Place Order"}
              </Button>
              <Button
                size="xl"
                variant="outline"
                className="w-full sm:w-auto border-amber-300 text-amber-700 hover:bg-amber-100"
                onClick={() => setUi({ step: "ordering" })}
              >
                Back to Cart
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex-1 bg-amber-50">
      <header className="sticky top-0 z-10 border-b border-amber-200 bg-amber-100">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-amber-800 text-white grid place-items-center font-black">
              ☕
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-amber-700">Micky's Coffee House</p>
              <p className="text-xl font-extrabold tracking-tight text-amber-900">Tap to order</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <Badge variant="secondary" className="text-sm px-4 py-2 rounded-2xl bg-amber-200 text-amber-800">
              Tablet-friendly
            </Badge>
            <Badge variant="outline" className="text-sm px-4 py-2 rounded-2xl border-amber-300 text-amber-700">
              Counter payment
            </Badge>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6">
        <section className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = cat === activeCategory;
              const categoryIcons: Record<Category, string> = {
                Coffee: "☕",
                Sandwiches: "🥪",
                Crackers: "🍪",
                "Soft Drinks": "🥤",
                "Combo Menus": "🍽️",
              };
              return (
                <Button
                  key={cat}
                  size="xl"
                  variant={active ? "default" : "outline"}
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-2xl transition-all duration-200 ${
                    active
                      ? "bg-amber-800 text-white shadow-lg"
                      : "border-amber-300 text-amber-700 hover:bg-amber-100"
                  }`}
                >
                  <span className="mr-2">{categoryIcons[cat]}</span>
                  {cat}
                </Button>
              );
            })}
          </div>

          {ui.step === "error" ? (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
              <p className="font-semibold">Couldn’t load or place order</p>
              <p className="mt-1 text-sm">{ui.message}</p>
            </div>
          ) : null}
          {loadedCount !== null && ui.step !== "success" ? (
            <div className="mt-3 text-sm text-zinc-500">
              Menu items loaded: <span className="font-semibold">{loadedCount}</span>
              {loadedCount === 0 ? (
                <>
                  {" "}
                  • If you expected items, run `supabase/seed.sql` and make sure RLS
                  allows `select` on `products`.
                </>
              ) : null}
            </div>
          ) : null}

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
            {loadingProducts ? (
              <div className="col-span-full text-zinc-600">Loading menu…</div>
            ) : filtered.length === 0 ? (
              <div className="col-span-full text-zinc-600">
                No items in this category yet.
              </div>
            ) : (
              filtered.map((p) => (
                <Card key={p.id} className="overflow-hidden border-amber-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative aspect-[4/3] bg-amber-100">
                      {p.image_url ? (
                        <Image
                          src={p.image_url}
                          alt={p.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 1024px) 50vw, 25vw"
                        />
                      ) : (
                        <div className="absolute inset-0 grid place-items-center text-amber-500 font-semibold">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-extrabold tracking-tight leading-snug text-amber-900">
                            {p.name}
                          </p>
                          <p className="mt-1 text-sm text-amber-600">{toCurrency(p.price)}</p>
                        </div>
                        <Badge className="shrink-0 bg-amber-200 text-amber-800">{p.category}</Badge>
                      </div>
                      <Button
                        size="xl"
                        className="mt-4 w-full rounded-2xl bg-amber-800 hover:bg-amber-900 text-white"
                        onClick={() => addToCart(p)}
                      >
                        Add to Cart
                      </Button>
                    </div>
                  </Card>
              ))
            )}
          </div>
        </section>

        <aside className="lg:sticky lg:top-[88px] h-fit">
          <Card className="p-5 border-amber-200 bg-amber-50">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-amber-700">Your cart</p>
                <p className="text-2xl font-extrabold tracking-tight text-amber-900">Total {toCurrency(total)}</p>
              </div>
              <Button
                variant="ghost"
                size="lg"
                className="rounded-2xl text-amber-700 hover:bg-amber-100"
                onClick={clearCart}
                disabled={cart.length === 0 || placingOrder}
              >
                Clear
              </Button>
            </div>

            <Separator className="my-4" />

            <div className="max-h-[50vh] overflow-auto pr-1 space-y-3">
              {cart.length === 0 ? (
                <div className="rounded-2xl bg-amber-100 p-4 text-amber-700">
                  Your cart is empty. Tap “Add to Cart” to begin.
                </div>
              ) : (
                cart.map((it) => (
                  <div
                    key={`${it.product.id}-${JSON.stringify(it.customizations)}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-bold leading-snug truncate text-amber-900">{it.product.name}</p>
                      <p className="text-sm text-amber-600">
                        {toCurrency(it.product.price)} × {it.qty}
                      </p>
                      {it.customizations && (
                        <div className="text-xs text-amber-500 mt-1">
                          {Object.entries(it.customizations)
                            .filter(([, value]) => value)
                            .map(([key]) => key.replace(/([A-Z])/g, ' $1').toLowerCase())
                            .join(', ')}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50"
                        onClick={() => decQty(it.product.id, it.customizations)}
                        disabled={placingOrder}
                        aria-label={`Decrease ${it.product.name}`}
                      >
                        −
                      </Button>
                      <div className="w-10 text-center font-extrabold text-amber-900">{it.qty}</div>
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50"
                        onClick={() => addToCartWithCustomizations(it.product, it.customizations)}
                        disabled={placingOrder}
                        aria-label={`Increase ${it.product.name}`}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Separator className="my-4" />

            <Button
              size="xl"
              className="w-full rounded-2xl bg-amber-800 hover:bg-amber-900 text-white"
              onClick={() => setUi({ step: "orderType" })}
              disabled={cart.length === 0 || placingOrder}
            >
              Proceed to Checkout
            </Button>
            <p className="mt-3 text-sm text-amber-600">
              Payment is completed at the counter.
            </p>
          </Card>
        </aside>
      </div>

      <CustomizationModal
        product={ui.step === "customize" ? ui.product : {} as Product}
        isOpen={ui.step === "customize"}
        onClose={(customizations) => {
          if (customizations && ui.step === "customize") {
            addToCartWithCustomizations(ui.product, customizations);
          }
          setUi({ step: "ordering" });
        }}
      />
    </div>
  );
}
