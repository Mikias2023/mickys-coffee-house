"use client";

import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toCurrency } from "@/lib/cafe/orders";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

type OrderRow = {
  id: number;
  items: Json;
  total_price: number | string;
  order_type: string;
  status: string;
  created_at: string;
};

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

function safeArray(value: Json): unknown[] {
  return Array.isArray(value) ? value : [];
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(d);
}

export default function DashboardPage() {
  const [orders, setOrders] = React.useState<OrderRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [marking, setMarking] = React.useState<Record<number, boolean>>({});

  const fetchOrders = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = supabaseBrowser();
      const { data, error } = await supabase
        .from("orders")
        .select("id,items,total_price,order_type,status,created_at")
        .order("status", { ascending: true }) // pending first
        .order("created_at", { ascending: true });

      if (error) throw error;
      const normalized = ((data ?? []) as OrderRow[]).map((o) => ({
        ...o,
        total_price:
          typeof o.total_price === "string" ? Number(o.total_price) : o.total_price,
      }));
      setOrders(normalized);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  React.useEffect(() => {
    const supabase = supabaseBrowser();
    const channel = supabase
      .channel("orders-dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          void fetchOrders();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchOrders]);

  async function updateStatus(orderId: number, newStatus: string) {
    setMarking((prev) => ({ ...prev, [orderId]: true }));
    setError(null);
    try {
      const supabase = supabaseBrowser();
      const { error } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId);
      if (error) throw error;
      // Refetch to update the list
      await fetchOrders();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setMarking((prev) => ({ ...prev, [orderId]: false }));
    }
  }

  return (
    <div className="min-h-full flex-1 bg-white">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-zinc-900 text-white grid place-items-center font-black">
              $
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-zinc-500">Cashier</p>
              <p className="text-xl font-extrabold tracking-tight">Order Management</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-sm px-4 py-2 rounded-2xl">
              Live
            </Badge>
            <Badge variant="outline" className="text-sm px-4 py-2 rounded-2xl">
              {orders.length} orders
            </Badge>
            <Button variant="outline" size="lg" className="rounded-2xl" onClick={fetchOrders}>
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {error ? (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
            <p className="font-semibold">Dashboard error</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {loading ? (
            <div className="text-zinc-600">Loading orders…</div>
          ) : orders.length === 0 ? (
            <Card className="p-6">
              <p className="text-lg font-bold">No active orders</p>
              <p className="mt-1 text-zinc-600">New kiosk orders will appear here instantly.</p>
            </Card>
          ) : (
            orders.map((o) => (
              <Card key={o.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>Order #{o.id}</CardTitle>
                    <p className="mt-1 text-sm text-zinc-600">
                      {formatTime(o.created_at)} • {toCurrency(o.total_price)} • {o.order_type}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-sm px-4 py-2 rounded-2xl capitalize">
                    {o.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <Separator className="mb-4" />
                  <div className="space-y-2">
                    {safeArray(o.items).map((raw, idx) => {
                      const item = raw as Record<string, unknown>;
                      const name = typeof item.name === "string" ? item.name : "Item";
                      const qty = typeof item.qty === "number" ? item.qty : 1;
                      const lineTotal =
                        typeof item.line_total === "number" ? item.line_total : undefined;
                      const customizations = item.customizations as Record<string, unknown> | undefined;
                      return (
                        <div
                          key={`${o.id}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="font-bold truncate">{name}</p>
                            <p className="text-sm text-zinc-600">Qty: {qty}</p>
                            {customizations && (
                              <div className="text-xs text-zinc-500 mt-1">
                                {Object.entries(customizations)
                                  .filter(([, value]) => value === true)
                                  .map(([key]) => key.replace(/([A-Z])/g, ' $1').toLowerCase())
                                  .join(', ')}
                              </div>
                            )}
                          </div>
                          <div className="font-extrabold">
                            {lineTotal != null ? toCurrency(lineTotal) : ""}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.status === "pending" && (
                      <Button
                        size="lg"
                        className="rounded-2xl"
                        onClick={() => void updateStatus(o.id, "preparing")}
                        disabled={Boolean(marking[o.id])}
                      >
                        {marking[o.id] ? "Updating…" : "Start Preparing"}
                      </Button>
                    )}
                    {o.status === "preparing" && (
                      <Button
                        size="lg"
                        className="rounded-2xl"
                        onClick={() => void updateStatus(o.id, "ready")}
                        disabled={Boolean(marking[o.id])}
                      >
                        {marking[o.id] ? "Updating…" : "Mark as Ready"}
                      </Button>
                    )}
                    {o.status === "ready" && (
                      <Button
                        size="lg"
                        className="rounded-2xl"
                        onClick={() => void updateStatus(o.id, "completed")}
                        disabled={Boolean(marking[o.id])}
                      >
                        {marking[o.id] ? "Updating…" : "Complete"}
                      </Button>
                    )}
                    {o.status === "completed" && (
                      <Badge variant="secondary" className="text-sm px-4 py-2 rounded-2xl">
                        Completed
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

