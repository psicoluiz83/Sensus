"use client";

import { ROTULO_NIVEL } from "@/components/ui";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dimensoesMotor, perguntasMotor, MEDIDAS, dimPorId } from "@/lib/instrumento";
import { aplicarAjusteClinico, calcularMatrizRisco, type ResultadoDimensao, type SaidaMotor } from "@/lib/risco";
import { ACOLHIMENTOS_DEMO, GHES_DEMO, gerarRespostasDemo } from "./gerador";

export type StatusPlano = "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDO";
export interface ItemPlano {
  id: string;
  dimensaoId: string;
  grupo: string;
  oQue: string;
  porQue: string;
  quem: string;
  quando: string;
  como: string;
  status: StatusPlano;
  evidencia?: string;
}
export interface Ajuste {
  probabilidade: number;
  severidade: number;
  justificativa: string;
}
export interface Acolhimento {
  id: string;
  nome: string;
  contato: string;
  motivo: string;
  status: string;
  criado: string;
}
interface Assinatura {
  nome: string;
  crp: string;
  em: string;
  hash: string;
}

interface EstadoPersistido {
  ajustes: Record<string, Ajuste>; // chave: grupo|dimensao
  revisadas: Record<string, boolean>;
  pareceres: Record<string, string>;
  parecerGeral: string;
  assinatura: Assinatura | null;
  plano: ItemPlano[];
  acolhimentos: Acolhimento[];
}

const CHAVE = "sensus-demo-v1";

function planoInicial(saida: SaidaMotor): ItemPlano[] {
  // Três ações de partida, a partir dos maiores riscos do geral da empresa
  const geral = saida.resultados
    .filter((r) => r.grupo.escopo !== "EMPRESA" && r.tipo === "FATOR_RISCO")
    .sort((a, b) => b.scoreRisco - a.scoreRisco)
    .slice(0, 3);
  return geral.map((r, i) => {
    const m = MEDIDAS.find((x) => x.dimensao_id === r.dimensaoId);
    const d = dimPorId.get(r.dimensaoId);
    return {
      id: `p${i}`,
      dimensaoId: r.dimensaoId,
      grupo: r.grupo.rotulo,
      oQue: m?.titulo ?? `Tratar ${d?.nome}`,
      porQue: `${d?.nome} em nível ${ROTULO_NIVEL[r.nivelRisco].toLowerCase()} (${r.probabilidade}x${r.severidade}) em ${r.grupo.rotulo}`,
      quem: ["Gerência de RH", "Coordenação da operação", "SESMT"][i],
      quando: ["2026-12-20", "2027-01-31", "2027-02-28"][i],
      como: m?.descricao ?? "",
      status: (["EM_ANDAMENTO", "PENDENTE", "PENDENTE"] as StatusPlano[])[i],
    };
  });
}

interface Contexto {
  saida: SaidaMotor;
  resultados: ResultadoDimensao[]; // já com ajustes clínicos
  estado: EstadoPersistido;
  chave: (r: ResultadoDimensao) => string;
  ajustar: (k: string, a: Ajuste | null) => void;
  marcarRevisada: (k: string, v: boolean) => void;
  definirParecer: (k: string, t: string) => void;
  definirParecerGeral: (t: string) => void;
  assinar: (nome: string, crp: string) => Promise<void>;
  revogar: () => void;
  salvarPlano: (p: ItemPlano[]) => void;
  novoAcolhimento: (a: Omit<Acolhimento, "id" | "status" | "criado">) => void;
  atualizarAcolhimento: (id: string, status: string) => void;
  reiniciar: () => void;
}

const Ctx = createContext<Contexto | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const saida = useMemo(
    () =>
      calcularMatrizRisco({
        dimensoes: dimensoesMotor(),
        perguntas: perguntasMotor(),
        respostas: gerarRespostasDemo(),
        ghes: GHES_DEMO,
      }),
    [],
  );

  const inicial = useCallback(
    (): EstadoPersistido => ({
      ajustes: {},
      revisadas: {},
      pareceres: {},
      parecerGeral: "",
      assinatura: null,
      plano: planoInicial(saida),
      acolhimentos: ACOLHIMENTOS_DEMO,
    }),
    [saida],
  );

  const [estado, setEstado] = useState<EstadoPersistido>(inicial);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    try {
      const bruto = sessionStorage.getItem(CHAVE);
      if (bruto) setEstado({ ...inicial(), ...JSON.parse(bruto) });
    } catch {
      /* sem armazenamento: segue em memória */
    }
    setCarregado(true);
  }, [inicial]);

  useEffect(() => {
    if (!carregado) return;
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
      /* ignora */
    }
  }, [estado, carregado]);

  const chave = useCallback((r: ResultadoDimensao) => `${r.grupo.chave}|${r.dimensaoId}`, []);

  const resultados = useMemo(
    () =>
      saida.resultados.map((r) => {
        const a = estado.ajustes[chave(r)];
        if (!a) return r;
        try {
          return aplicarAjusteClinico(r, a);
        } catch {
          return r;
        }
      }),
    [saida, estado.ajustes, chave],
  );

  const travado = estado.assinatura !== null;
  const muda = (f: (e: EstadoPersistido) => EstadoPersistido, respeitaTrava = true) =>
    setEstado((e) => (respeitaTrava && e.assinatura ? e : f(e)));

  const valor: Contexto = {
    saida,
    resultados,
    estado,
    chave,
    ajustar: (k, a) =>
      muda((e) => {
        const ajustes = { ...e.ajustes };
        if (a) ajustes[k] = a;
        else delete ajustes[k];
        return { ...e, ajustes };
      }),
    marcarRevisada: (k, v) => muda((e) => ({ ...e, revisadas: { ...e.revisadas, [k]: v } })),
    definirParecer: (k, t) => muda((e) => ({ ...e, pareceres: { ...e.pareceres, [k]: t } })),
    definirParecerGeral: (t) => muda((e) => ({ ...e, parecerGeral: t })),
    assinar: async (nome, crp) => {
      if (travado) return;
      const conteudo = JSON.stringify({ resultados, parecer: estado.parecerGeral, nome, crp });
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(conteudo));
      const hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setEstado((e) => ({ ...e, assinatura: { nome, crp, em: new Date().toLocaleString("pt-BR"), hash } }));
    },
    revogar: () => setEstado((e) => ({ ...e, assinatura: null })),
    salvarPlano: (p) => muda((e) => ({ ...e, plano: p }), false),
    novoAcolhimento: (a) =>
      muda(
        (e) => ({
          ...e,
          acolhimentos: [
            { ...a, id: `n${Date.now()}`, status: "NOVA", criado: new Date().toLocaleDateString("pt-BR") },
            ...e.acolhimentos,
          ],
        }),
        false,
      ),
    atualizarAcolhimento: (id, status) =>
      muda((e) => ({ ...e, acolhimentos: e.acolhimentos.map((x) => (x.id === id ? { ...x, status } : x)) }), false),
    reiniciar: () => setEstado(inicial()),
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDemo fora do DemoProvider");
  return c;
}
