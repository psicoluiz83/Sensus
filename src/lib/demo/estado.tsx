"use client";

import { ROTULO_NIVEL } from "@/components/ui";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { dimensoesMotor, perguntasMotor, MEDIDAS, dimPorId } from "@/lib/instrumento";
import { aplicarAjusteClinico, calcularMatrizRisco, type RespostaBruta, type ResultadoDimensao, type SaidaMotor } from "@/lib/risco";
import { ACOLHIMENTOS_DEMO, GHES_DEMO, PERFIS, gerarRespostasDemo } from "./gerador";
import { modulosIniciais, type ModulosDemo } from "./modulosDemo";
import type { CodigoPlano } from "@/lib/planos";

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
  /** Ciclo de Eficácia (simulado na demonstração) */
  linhaBase?: number;
  resultado?: number;
  eficacia?: "EFICAZ" | "PARCIAL" | "INEFICAZ";
  concluidoEm?: string;
}
export interface RegistroParticipacao {
  id: string;
  tipo: string;
  data: string;
  descricao: string;
  participantes: number;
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
  participacao: RegistroParticipacao[];
  /** Respostas enviadas pelo questionário da demonstração (somadas às sintéticas). */
  respostasExtras: RespostaBruta[];
  /** Denúncias, afastamentos, capacitação, retorno e selo. */
  modulos: ModulosDemo;
  /** Plano simulado na demonstração. */
  planoContratado: CodigoPlano;
  /** Momento (ms) em que os dados de teste são apagados: as 23:59 do dia em que foram criados. */
  expiraEm: number;
}

/**
 * Os dados da versão de teste ficam no localStorage deste navegador e são
 * apagados todos os dias às 23:59 (horário local), quando a demonstração volta
 * ao estado inicial. Nada vai para o servidor.
 */
const CHAVE = "sensus-demo-v2";

/** Próximas 23:59 a partir de agora (hoje, ou amanhã se já passou). */
export function proximaRenovacao(agora = new Date()): number {
  const d = new Date(agora);
  d.setHours(23, 59, 0, 0);
  if (d.getTime() <= agora.getTime()) d.setDate(d.getDate() + 1);
  return d.getTime();
}

const calcular = (respostas: RespostaBruta[]) =>
  calcularMatrizRisco({ dimensoes: dimensoesMotor(), perguntas: perguntasMotor(), respostas, ghes: GHES_DEMO });

const RESPOSTAS_BASE = gerarRespostasDemo();
const SAIDA_BASE = calcular(RESPOSTAS_BASE);

function planoInicial(saida: SaidaMotor): ItemPlano[] {
  const top = saida.resultados
    .filter((r) => r.grupo.escopo !== "EMPRESA" && r.tipo === "FATOR_RISCO")
    .sort((a, b) => b.scoreRisco - a.scoreRisco)
    .slice(0, 3);
  return top.map((r, i) => {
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
      linhaBase: r.mediaScore,
    };
  });
}

function estadoInicial(): EstadoPersistido {
  return {
    ajustes: {},
    revisadas: {},
    pareceres: {},
    parecerGeral: "",
    assinatura: null,
    plano: planoInicial(SAIDA_BASE),
    acolhimentos: ACOLHIMENTOS_DEMO,
    participacao: [
      { id: "pt1", tipo: "CONSULTA_PREVIA", data: "2026-10-20", descricao: "Apresentação da pesquisa à CIPA e às lideranças, com explicação do anonimato.", participantes: 14 },
    ],
    respostasExtras: [],
    modulos: modulosIniciais(),
    planoContratado: "PROFISSIONAL",
    expiraEm: proximaRenovacao(),
  };
}

function ler(): EstadoPersistido | null {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const e = JSON.parse(bruto) as EstadoPersistido;
    if (!e.expiraEm || Date.now() >= e.expiraEm) {
      localStorage.removeItem(CHAVE);
      return null;
    }
    return { ...estadoInicial(), ...e };
  } catch {
    return null;
  }
}

interface Contexto {
  saida: SaidaMotor;
  resultados: ResultadoDimensao[]; // já com ajustes clínicos
  estado: EstadoPersistido;
  respondentesPorGhe: Map<string, number>;
  respostasEnviadas: number;
  salvo: boolean;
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
  adicionarRespostas: (gheId: string, r: { pergunta_id: string; valor: number }[]) => void;
  aferir: (id: string) => void;
  registrarParticipacao: (r: Omit<RegistroParticipacao, "id">) => void;
  mudarModulos: (f: (m: ModulosDemo) => ModulosDemo) => void;
  definirPlano: (p: CodigoPlano) => void;
  reiniciar: () => void;
}

const Ctx = createContext<Contexto | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<EstadoPersistido>(estadoInicial);
  const [carregado, setCarregado] = useState(false);
  const [salvo, setSalvo] = useState(true);
  const ignorarProximaGravacao = useRef(false);

  // Carrega do navegador e programa a renovação das 23:59
  useEffect(() => {
    const salvoAntes = ler();
    if (salvoAntes) setEstado(salvoAntes);
    setCarregado(true);

    // Outra aba alterou os dados: sincroniza
    const aoMudar = (ev: StorageEvent) => {
      if (ev.key !== CHAVE) return;
      ignorarProximaGravacao.current = true;
      setEstado(ler() ?? estadoInicial());
    };
    window.addEventListener("storage", aoMudar);
    return () => window.removeEventListener("storage", aoMudar);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    const renovar = () => {
      try {
        localStorage.removeItem(CHAVE);
      } catch {
        /* ignora */
      }
      setEstado(estadoInicial());
    };
    // Checa a cada minuto e ao voltar para a aba (timers longos não são confiáveis com a aba em segundo plano)
    const checar = () => {
      if (Date.now() >= estado.expiraEm) renovar();
    };
    const intervalo = window.setInterval(checar, 60_000);
    document.addEventListener("visibilitychange", checar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", checar);
    };
  }, [carregado, estado.expiraEm]);

  // Grava a cada mudança
  useEffect(() => {
    if (!carregado) return;
    if (ignorarProximaGravacao.current) {
      ignorarProximaGravacao.current = false;
      return;
    }
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
      setSalvo(true);
    } catch {
      setSalvo(false); // navegação privada ou armazenamento cheio: segue em memória
    }
  }, [estado, carregado]);

  const saida = useMemo(
    () => (estado.respostasExtras.length ? calcular([...RESPOSTAS_BASE, ...estado.respostasExtras]) : SAIDA_BASE),
    [estado.respostasExtras],
  );

  const respondentesPorGhe = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const r of [...RESPOSTAS_BASE, ...estado.respostasExtras]) {
      if (!m.has(r.gheId)) m.set(r.gheId, new Set());
      m.get(r.gheId)!.add(r.tokenAnonimo);
    }
    return new Map(PERFIS.map((p) => [p.ghe.id, m.get(p.ghe.id)?.size ?? 0]));
  }, [estado.respostasExtras]);

  const respostasEnviadas = useMemo(() => new Set(estado.respostasExtras.map((r) => r.tokenAnonimo)).size, [estado.respostasExtras]);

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
    respondentesPorGhe,
    respostasEnviadas,
    salvo,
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
          acolhimentos: [{ ...a, id: `n${Date.now()}`, status: "NOVA", criado: new Date().toLocaleDateString("pt-BR") }, ...e.acolhimentos],
        }),
        false,
      ),
    atualizarAcolhimento: (id, status) =>
      muda((e) => ({ ...e, acolhimentos: e.acolhimentos.map((x) => (x.id === id ? { ...x, status } : x)) }), false),
    adicionarRespostas: (gheId, lista) =>
      muda((e) => {
        // token anônimo novo, sem relação com quem respondeu (como no sistema real)
        const token = `teste-${crypto.randomUUID()}`;
        const novas = lista.map((r) => ({ tokenAnonimo: token, gheId, perguntaId: r.pergunta_id, valor: r.valor }));
        return { ...e, respostasExtras: [...e.respostasExtras, ...novas] };
      }),
    aferir: (id) =>
      muda((e) => ({
        ...e,
        plano: e.plano.map((p) => {
          if (p.id !== id) return p;
          const base = p.linhaBase ?? 2.2;
          const resultado = Math.max(0, Math.round((base - (0.05 + Math.random() * 0.6)) * 100) / 100);
          const queda = base - resultado;
          return { ...p, resultado, eficacia: queda >= 0.3 ? "EFICAZ" : queda >= 0.1 ? "PARCIAL" : "INEFICAZ" };
        }),
      }), false),
    registrarParticipacao: (r) => muda((e) => ({ ...e, participacao: [{ ...r, id: `pt${Date.now()}` }, ...e.participacao] }), false),
    mudarModulos: (f) => muda((e) => ({ ...e, modulos: f(e.modulos) }), false),
    definirPlano: (p) => muda((e) => ({ ...e, planoContratado: p }), false),
    reiniciar: () => {
      try {
        localStorage.removeItem(CHAVE);
      } catch {
        /* ignora */
      }
      setEstado(estadoInicial());
    },
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDemo fora do DemoProvider");
  return c;
}
