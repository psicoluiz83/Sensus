import { createBrowserClient } from "@supabase/ssr";

/** Todas as tabelas do Sensus ficam no schema "sensus" (projeto Supabase compartilhado). */
export const SCHEMA = "sensus";

/** Cliente do navegador (chave pública anon). A proteção dos dados depende das políticas RLS. */
export function criarClienteNavegador() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    db: { schema: SCHEMA },
  });
}
