import { createBrowserClient } from "@supabase/ssr";

/** Cliente do navegador (chave pública anon). A proteção dos dados depende das políticas RLS. */
export function criarClienteNavegador() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
