"use client";

import { use, useEffect, useState } from "react";
import { ConsultaDenuncia, FormDenuncia } from "@/components/modulos/Denuncias";
import { criarClienteNavegador } from "@/lib/supabase/client";
import type { Denuncia } from "@/lib/modulos";

export default function CanalDenuncia({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const [sb] = useState(() => criarClienteNavegador());
  const [empresa, setEmpresa] = useState<string | null | undefined>(undefined);
  const [liberado, setLiberado] = useState(true);
  const [aba, setAba] = useState<"nova" | "acompanhar">("nova");
  useEffect(() => {
    sb.rpc("empresa_publica", { p_codigo: codigo }).then(({ data }) => setEmpresa((data as { empresa: string }[] | null)?.[0]?.empresa ?? null));
    criarClienteNavegador().rpc("modulos_empresa", { p_codigo: codigo }).then(({ data }) => { const m = data as string[] | null; if (m && !m.includes("*") && !m.includes("denuncias")) setLiberado(false); });
  }, [sb, codigo]);

  if (!liberado) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Indisponível</h1><p className="mt-2 text-muted">O canal de denúncias ainda não está ativo nesta empresa. Fale com o RH ou com a CIPA.</p></main>;
  if (empresa === undefined) return <main className="py-24 text-center text-muted">Carregando…</main>;
  if (empresa === null) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Canal indisponível</h1><p className="mt-2 text-muted">Confira o endereço no cartaz ou fale com a CIPA.</p></main>;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div>
        <span className="eyebrow">Canal de denúncias</span>
        <h1 className="mt-3 text-3xl">{empresa}</h1>
        <p className="mt-2 text-muted">Relate situações de assédio moral ou sexual, discriminação e violência no trabalho. Você não precisa se identificar e pode acompanhar a apuração com protocolo e senha.</p>
      </div>
      <div className="flex gap-2" role="tablist">
        {([["nova", "Fazer uma denúncia"], ["acompanhar", "Acompanhar"]] as const).map(([id, r]) => (
          <button key={id} role="tab" aria-selected={aba === id} type="button" onClick={() => setAba(id)} className="rounded-full px-4 py-2 text-sm font-semibold"
            style={{ background: aba === id ? "var(--acc-soft)" : "var(--surface2)", color: aba === id ? "var(--acc-ink)" : "var(--muted)" }}>{r}</button>
        ))}
      </div>
      {aba === "nova" ? (
        <FormDenuncia empresa={empresa} onEnviar={async (d) => {
          const { data, error } = await sb.rpc("registrar_denuncia", { p_codigo: codigo, p_categoria: d.categoria, p_relato: d.relato, p_local: d.local, p_quando: d.quando, p_envolvidos: d.envolvidos, p_testemunhas: d.testemunhas, p_contato: d.contato });
          if (error) throw new Error(error.message);
          return (data as { protocolo: string; senha: string }[])[0];
        }} />
      ) : (
        <ConsultaDenuncia
          onConsultar={async (p, s) => {
            const { data, error } = await sb.rpc("consultar_denuncia", { p_protocolo: p, p_senha: s });
            if (error) throw new Error("Protocolo ou senha incorretos");
            const j = data as { protocolo: string; categoria: Denuncia["categoria"]; status: Denuncia["status"]; recebida_em: string; prazo: string; conclusao: string | null; mensagens: Denuncia["mensagens"] };
            return { id: j.protocolo, protocolo: j.protocolo, categoria: j.categoria, status: j.status, created_at: j.recebida_em, prazo_resposta: j.prazo, conclusao: j.conclusao, mensagens: j.mensagens, relato: "", local_setor: null, quando_ocorreu: null, envolvidos: null, testemunhas: null, contato: null, medidas_adotadas: null };
          }}
          onMensagem={async (p, s, t) => { const { error } = await sb.rpc("mensagem_denunciante", { p_protocolo: p, p_senha: s, p_texto: t }); if (error) throw new Error(error.message); }} />
      )}
    </main>
  );
}
