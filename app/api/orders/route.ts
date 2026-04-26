import { NextResponse } from "next/server";

import { supabaseServer } from "@/lib/supabase/server";
import type { NextRequest } from "next/server";

export async function GET() {
  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("orders")
    .select("id,items,total_price,status,created_at")
    .eq("status", "pending_payment")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  if (
    !payload ||
    !Array.isArray(payload.items) ||
    typeof payload.total_price !== "number"
  ) {
    return NextResponse.json({ error: "Invalid order payload" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("orders")
    .insert({
      items: payload.items,
      total_price: payload.total_price,
      status: "pending_payment",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id: data.id });
}
