import { NextResponse } from "next/server";

import { supabaseServer } from "@/lib/supabase/server";
import type { NextRequest } from "next/server";

export async function PATCH(
  _request: NextRequest,
  { params }: { params: { orderId: string } },
) {
  const orderId = Number(params.orderId);
  if (!Number.isFinite(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { error } = await supabase
    .from("orders")
    .update({ status: "completed" })
    .eq("id", orderId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
