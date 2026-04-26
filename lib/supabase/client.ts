import { createClient } from "@supabase/supabase-js";

import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

let _client: ReturnType<typeof createClient<Database>> | null = null;

export function supabaseBrowser() {
  if (_client) return _client;
  const { url, anonKey } = getPublicEnv();
  _client = createClient<Database>(url, anonKey);
  return _client;
}

