import { createClient } from "@supabase/supabase-js";

import { getServiceEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

let _serverClient: ReturnType<typeof createClient<Database>> | null = null;

export function supabaseServer() {
  if (_serverClient) return _serverClient;
  const { url, serviceRoleKey } = getServiceEnv();
  _serverClient = createClient<Database>(url, serviceRoleKey);
  return _serverClient;
}
