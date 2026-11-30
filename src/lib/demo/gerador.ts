import { DIMENSOES, PERGUNTAS } from "@/lib/instrumento";
import type { Ghe, RespostaBruta } from "@/lib/risco";

/**
 * Empresa fictícia da demonstração. Os dados são sintéticos e determinísticos
 * (mesma semente, mesmo resultado), gerados para exercitar todas as regras do
 * motor: setores isolados, setores pequenos agrupados, resíduo agrupado,
 * dimensão condicional e relatos de assédio.
 */
export const EMPRESA_DEMO = {
  nome: "Comercial Litoral Ltda",
  observacao: "empresa fictícia",
  cnpj: "00.000.000/0001-00",
  cnae: "4711-3/01",
  grauRisco: 2,
  campanha: "Diagnóstico psicossocial 2026",
  periodo: "03/11/2026 a 24/11/2026",
  clinica: "Clínica Parceira Demonstração",
};

interface PerfilGhe {
  ghe: Ghe & { totalColaboradoresAtivos: number };
  respondentes: number;
  /** Exposição média (0 a 4) por código de dimensão; o que não estiver aqui usa a base. */
  exposicao: Record<string, number>;
  /** Probabilidade de o respondente estar em trabalho remoto/isolado. */
  remoto: number;
  /** Probabilidade de relato em ASS e EVT. */
  relatoAssedio: number;
  relatoViolencia: number;
}

const BASE: Record<string, number> = {
  SOB: 1.6, SUB: 0.8, CON: 1.4, PAP: 1.0, SUP: 1.2, REC: 1.6, JUS: 1.4, MUD: 1.7,
  REL: 1.1, COM: 1.2, ISO: 1.5, EMO: 1.2, JOR: 1.4, INS: 1.5, ESG: 1.5, ASS: 0, EVT: 0,
};

export const PERFIS: PerfilGhe[] = [
  { ghe: { id: "ADM", nome: "Administrativo", paiId: null, totalColaboradoresAtivos: 7 }, respondentes: 2,
    exposicao: { SOB: 1.4, MUD: 2.0 }, remoto: 0.1, relatoAssedio: 0.05, relatoViolencia: 0 },
  { ghe: { id: "FIN", nome: "Financeiro", paiId: "ADM", totalColaboradoresAtivos: 10 }, respondentes: 8,
    exposicao: { SOB: 2.3, JOR: 1.9, REC: 1.9 }, remoto: 0.2, relatoAssedio: 0.05, relatoViolencia: 0 },
  { ghe: { id: "GP", nome: "Gestão de Pessoas", paiId: "ADM", totalColaboradoresAtivos: 4 }, respondentes: 3,
    exposicao: { EMO: 1.8 }, remoto: 0.1, relatoAssedio: 0, relatoViolencia: 0 },
  { ghe: { id: "OPE", nome: "Operação", paiId: null, totalColaboradoresAtivos: 3 }, respondentes: 1,
    exposicao: {}, remoto: 0, relatoAssedio: 0, relatoViolencia: 0 },
  { ghe: { id: "PRO", nome: "Produção e estoque", paiId: "OPE", totalColaboradoresAtivos: 52 }, respondentes: 38,
    exposicao: { SOB: 2.9, CON: 2.9, JOR: 2.6, REC: 2.6, SUP: 2.1, ESG: 2.6, COM: 1.8, INS: 2.2 },
    remoto: 0, relatoAssedio: 0.18, relatoViolencia: 0.05 },
  { ghe: { id: "MAN", nome: "Manutenção", paiId: "OPE", totalColaboradoresAtivos: 12 }, respondentes: 9,
    exposicao: { SOB: 2.0, COM: 2.4, PAP: 1.8, EVT: 0 }, remoto: 0.3, relatoAssedio: 0.05, relatoViolencia: 0.15 },
  { ghe: { id: "EXP", nome: "Expedição", paiId: "OPE", totalColaboradoresAtivos: 5 }, respondentes: 4,
    exposicao: { SOB: 2.4, JOR: 2.2 }, remoto: 0, relatoAssedio: 0.1, relatoViolencia: 0 },
  { ghe: { id: "ATE", nome: "Atendimento ao cliente", paiId: null, totalColaboradoresAtivos: 34 }, respondentes: 26,
    exposicao: { EMO: 3.1, SOB: 2.5, CON: 2.4, ESG: 2.8, REL: 1.9, JUS: 2.1 },
    remoto: 0.05, relatoAssedio: 0.35, relatoViolencia: 0.25 },
  { ghe: { id: "LOG", nome: "Logística externa", paiId: null, totalColaboradoresAtivos: 11 }, respondentes: 9,
    exposicao: { JOR: 2.8, ISO: 2.6, COM: 2.2, INS: 2.0 }, remoto: 0.9, relatoAssedio: 0.05, relatoViolencia: 0.4 },
  { ghe: { id: "TEC", nome: "Tecnologia", paiId: null, totalColaboradoresAtivos: 8 }, respondentes: 6,
    exposicao: { ISO: 2.0, MUD: 2.4, SOB: 1.9 }, remoto: 0.85, relatoAssedio: 0, relatoViolencia: 0 },
  { ghe: { id: "DIR", nome: "Diretoria", paiId: null, totalColaboradoresAtivos: 3 }, respondentes: 2,
    exposicao: { SOB: 2.0 }, remoto: 0.3, relatoAssedio: 0, relatoViolencia: 0 },
];

export const GHES_DEMO: Ghe[] = PERFIS.map((p) => p.ghe);

/** PRNG determinístico (mulberry32). */
function prng(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(r: () => number) {
  // Box-Muller
  const u = Math.max(r(), 1e-9);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const lim = (v: number) => Math.max(0, Math.min(4, Math.round(v)));

/** Converte exposição desejada (0-4) na resposta bruta que a geraria. */
function brutoDeExposicao(exposicao: number, invertida: boolean, positiva: boolean) {
  const construto = positiva ? 4 - exposicao : exposicao;
  return invertida ? 4 - construto : construto;
}

export function gerarRespostasDemo(semente = 2026): RespostaBruta[] {
  const r = prng(semente);
  const saida: RespostaBruta[] = [];
  const porDim = new Map<string, typeof PERGUNTAS>();
  for (const p of PERGUNTAS) porDim.set(p.dimensao_id, [...(porDim.get(p.dimensao_id) ?? []), p]);

  for (const perfil of PERFIS) {
    for (let i = 0; i < perfil.respondentes; i++) {
      const token = `${perfil.ghe.id}-${i}`;
      const tendencia = normal(r) * 0.45; // tendência individual
      const remoto = r() < perfil.remoto;
      const sofreuAssedio = r() < perfil.relatoAssedio;
      const sofreuViolencia = r() < perfil.relatoViolencia;

      for (const d of DIMENSOES) {
        if (d.pergunta_filtro && !remoto) continue;
        const itens = porDim.get(d.id) ?? [];
        let alvo: number;
        if (d.codigo === "ASS") alvo = sofreuAssedio ? 1.2 + r() * 1.6 : 0;
        else if (d.codigo === "EVT") alvo = sofreuViolencia ? 0.8 + r() * 1.5 : 0;
        else alvo = (perfil.exposicao[d.codigo] ?? BASE[d.codigo] ?? 1.2) + tendencia + normal(r) * 0.5;

        for (const p of itens) {
          let e = alvo;
          if (d.codigo === "ASS" || d.codigo === "EVT") {
            // relatos concentram-se em alguns itens
            e = alvo > 0 && r() < 0.55 ? alvo + normal(r) * 0.4 : 0;
          } else {
            e = alvo + normal(r) * 0.55;
          }
          const valor = lim(brutoDeExposicao(Math.max(0, Math.min(4, e)), p.invertida, d.polaridade === "POSITIVA"));
          saida.push({ tokenAnonimo: token, gheId: perfil.ghe.id, perguntaId: p.id, valor });
        }
      }
    }
  }
  return saida;
}

/** Pedidos de acolhimento fictícios (só aparecem para o perfil da clínica). */
export const ACOLHIMENTOS_DEMO = [
  { id: "ac1", nome: "Colaborador(a) A (fictício)", contato: "(48) 90000-0001", motivo: "Tenho tido crises de ansiedade antes de começar o turno.", status: "NOVA", criado: "21/11/2026" },
  { id: "ac2", nome: "Colaborador(a) B (fictício)", contato: "colaborador.b@exemplo.com", motivo: "Queria conversar sobre uma situação com a chefia.", status: "AGENDADA", criado: "18/11/2026" },
  { id: "ac3", nome: "Colaborador(a) C (fictício)", contato: "(48) 90000-0003", motivo: "", status: "ATENDIDA", criado: "10/11/2026" },
];

/** Outras empresas na fila da clínica (apenas ilustrativas). */
export const FILA_DEMO = [
  { id: "demo", nome: `${EMPRESA_DEMO.nome} (fictícia)`, status: "EM_ANALISE_CLINICA", respondentes: 108, prazo: "05/12/2026" },
  { id: "x2", nome: "Transportes Serra Azul (fictícia)", status: "EM_COLETA", respondentes: 41, prazo: "12/12/2026" },
  { id: "x3", nome: "Hospital Beira-Mar (fictício)", status: "VALIDADO_E_ASSINADO", respondentes: 312, prazo: "concluído" },
];
