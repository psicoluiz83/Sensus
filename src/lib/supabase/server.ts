import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SCHEMA } from "./client";

/** Cliente com a sessão do usuário (respeita RLS). Use em Server Components e Server Actions. */
export async function criarClienteServidor() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    db: { schema: SCHEMA },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // chamado de Server Component: a renovação do cookie fica com o middleware
        }
      },
    },
  });
}

/**
 * Cliente com service role (ignora RLS). Uso restrito ao motor de risco e a rotinas
 * de sistema. Nunca importar em código que rode no navegador.
 */
export function criarClienteServico() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    db: { schema: SCHEMA },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
