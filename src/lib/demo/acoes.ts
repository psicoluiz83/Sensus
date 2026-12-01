"use client";

import { hoje } from "@/lib/dados";
import type { CategoriaDenuncia, Denuncia, IndicadorDenuncia, StatusDenuncia } from "@/lib/modulos";
import { useDemo } from "./estado";

/** Mesma lógica da função indicadores_denuncias, sobre os dados da demonstração. */
export function indicadoresDemo(lista: Denuncia[]): IndicadorDenuncia[] {
  const m = new Map<string, IndicadorDenuncia>();
  for (const d of lista) {
    const k = `${d.categoria}|${d.status}`;
    const i = m.get(k) ?? { categoria: d.categoria, status: d.status, total: 0, vencidas: 0 };
    i.total++;
    if ((d.status === "RECEBIDA" || d.status === "EM_APURACAO") && d.prazo_resposta < hoje()) i.vencidas++;
    m.set(k, i);
  }
  return [...m.values()];
}

/** Ações de apuração (clínica ou comissão interna) na demonstração. */
export function useAcoesDenunciaDemo() {
  const { mudarModulos } = useDemo();
  return {
    onResponder: async (id: string, texto: string) =>
      mudarModulos((m) => ({ ...m, denuncias: m.denuncias.map((d) => (d.id === id ? { ...d, status: d.status === "RECEBIDA" ? ("EM_APURACAO" as StatusDenuncia) : d.status, mensagens: [...d.mensagens, { autor: "APURACAO" as const, texto: texto.trim(), data: hoje() }] } : d)) })),
    onAtualizar: async (id: string, p: Partial<Denuncia>) => mudarModulos((m) => ({ ...m, denuncias: m.denuncias.map((d) => (d.id === id ? { ...d, ...p } : d)) })),
  };
}

/** Ações do denunciante na demonstração. */
export function useCanalDemo() {
  const { estado, mudarModulos } = useDemo();
  const achar = (p: string, s: string) => estado.modulos.denuncias.find((d) => d.protocolo === p.trim().toUpperCase() && d.senha === s);
  return {
    registrar: async (d: { categoria: CategoriaDenuncia; relato: string; local: string; quando: string; envolvidos: string; testemunhas: string; contato: string }) => {
      const protocolo = `SNS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const senha = crypto.randomUUID().slice(0, 10);
      const prazo = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
      mudarModulos((m) => ({
        ...m,
        denuncias: [{ id: `dn${Date.now()}`, protocolo, senha, categoria: d.categoria, relato: d.relato.trim(), local_setor: d.local || null, quando_ocorreu: d.quando || null, envolvidos: d.envolvidos || null, testemunhas: d.testemunhas || null, contato: d.contato || null, status: "RECEBIDA", prazo_resposta: prazo, conclusao: null, medidas_adotadas: null, created_at: hoje(), mensagens: [] }, ...m.denuncias],
      }));
      return { protocolo, senha };
    },
    consultar: async (p: string, s: string) => {
      const d = achar(p, s);
      if (!d) throw new Error("Protocolo ou senha incorretos");
      return d;
    },
    mensagem: async (p: string, s: string, t: string) => {
      const d = achar(p, s);
      if (!d) throw new Error("Protocolo ou senha incorretos");
      mudarModulos((m) => ({ ...m, denuncias: m.denuncias.map((x) => (x.id === d.id ? { ...x, mensagens: [...x.mensagens, { autor: "DENUNCIANTE" as const, texto: t.trim(), data: hoje() }] } : x)) }));
    },
  };
}
