"use client";

import * as React from "react";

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

// Configurable auto-dismiss duration for ready orders (in milliseconds)
const READY_ORDER_DISMISS_DURATION = 30000; // 30 seconds

function safeArray(value: Json): unknown[] {
  return Array.isArray(value) ? value : [];
}

export default function DisplayPage() {
  const [orders, setOrders] = React.useState<OrderRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const dismissTimersRef = React.useRef<Record<number, NodeJS.Timeout>>({});

  const fetchOrders = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = supabaseBrowser();
      const { data, error } = await supabase
        .from("orders")
        .select("id,items,total_price,order_type,status,created_at")
        .in("status", ["preparing", "ready"])
        .order("created_at", { ascending: true });

      if (error) throw error;
      const normalized = ((data ?? []) as OrderRow[]).map((o) => ({
        ...o,
        total_price:
          typeof o.total_price === "string" ? Number(o.total_price) : o.total_price,
      }));
      setOrders(normalized);
    } catch (e) {
      console.error("Failed to fetch orders:", e);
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
      .channel("display-orders")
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

  // Handle auto-dismiss for ready orders
  React.useEffect(() => {
    // Clear timers for orders no longer ready
    Object.keys(dismissTimersRef.current).forEach((idStr) => {
      const id = Number(idStr);
      if (!orders.some((o) => o.id === id && o.status === "ready")) {
        clearTimeout(dismissTimersRef.current[id]);
        delete dismissTimersRef.current[id];
      }
    });

    // Set timers for new ready orders
    orders.forEach((order) => {
      if (order.status === "ready" && !dismissTimersRef.current[order.id]) {
        dismissTimersRef.current[order.id] = setTimeout(() => {
          setOrders((prev) => prev.filter((o) => o.id !== order.id));
          delete dismissTimersRef.current[order.id];
        }, READY_ORDER_DISMISS_DURATION);
      }
    });

    return () => {
      // Cleanup all on unmount
      Object.values(dismissTimersRef.current).forEach(clearTimeout);
      dismissTimersRef.current = {};
    };
  }, [orders]);

  const preparingOrders = orders.filter((o) => o.status === "preparing");
  const readyOrders = orders.filter((o) => o.status === "ready");

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-4xl font-bold">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-6xl font-black text-center mb-12 text-yellow-400">
          Cafe Order Display
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Preparing Column */}
          <div className="bg-gray-800 rounded-2xl p-8">
            <h2 className="text-5xl font-bold text-center mb-8 text-blue-400">
              Preparing
            </h2>
            <div className="space-y-6">
              {preparingOrders.length === 0 ? (
                <div className="text-center text-3xl text-gray-500 py-12">
                  No orders preparing
                </div>
              ) : (
                preparingOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-gray-700 rounded-xl p-6 border-4 border-blue-400"
                  >
                    <div className="text-6xl font-black text-center mb-4 text-white">
                      #{order.id.toString().padStart(3, '0')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Ready Column */}
          <div className="bg-gray-800 rounded-2xl p-8">
            <h2 className="text-5xl font-bold text-center mb-8 text-green-400">
              Ready
            </h2>
            <div className="space-y-6">
              {readyOrders.length === 0 ? (
                <div className="text-center text-3xl text-gray-500 py-12">
                  No orders ready
                </div>
              ) : (
                readyOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-green-700 rounded-xl p-6 border-4 border-green-400 animate-pulse"
                  >
                    <div className="text-6xl font-black text-center mb-4 text-white">
                      #{order.id.toString().padStart(3, '0')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}