import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { dimPorId } from "@/lib/instrumento";
import type { AvaliacaoLinha, Ghe, Inventario, PlanoAcao, Tenant } from "@/lib/dados";

const NIVEL: Record<string, string> = { BAIXO: "Baixo", MEDIO: "Médio", ALTO: "Alto", CRITICO: "Crítico" };

/** Fontes padrão do PDF usam WinAnsi: troca o que não cabe nela. */
const limpar = (s: string) =>
  s.replace(/[→⇒]/g, "->").replace(/[≥]/g, ">=").replace(/[≤]/g, "<=").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x00-\xFF—–•…€]/g, "?");

interface Entrada {
  tenant: Tenant;
  clinica: string;
  campanha: { titulo: string; data_inicio: string; data_fim: string };
  ghes: Ghe[];
  aval: AvaliacaoLinha[];
  planos: PlanoAcao[];
  inventario: Inventario;
  assinante: { nome: string; crp: string };
  respondentes: number;
}

/**
 * Gera o PDF do Inventário de Riscos Psicossociais e devolve os bytes e o SHA-256.
 * Conteúdo organizado pelo mínimo do inventário da NR-1.
 */
export async function gerarPdfInventario(e: Entrada): Promise<{ bytes: Uint8Array; hash: string }> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Inventário de Riscos Psicossociais - ${e.tenant.razao_social}`);
  doc.setAuthor(`${e.assinante.nome} (CRP ${e.assinante.crp})`);
  doc.setProducer("Sensus · Sagitas");
  doc.setCreationDate(new Date());
  const f = await doc.embedFont(StandardFonts.Helvetica);
  const fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const M = 56.7; // 2 cm
  const L = 595.28 - 2 * M;
  let page: PDFPage = doc.addPage([595.28, 841.89]);
  let y = 841.89 - M;

  const novaPagina = () => {
    page = doc.addPage([595.28, 841.89]);
    y = 841.89 - M;
  };
  const quebra = (txt: string, fonte: PDFFont, tam: number, larg: number) => {
    const linhas: string[] = [];
    for (const par of limpar(txt).split("\n")) {
      let atual = "";
      for (const w of par.split(" ")) {
        const t = atual ? `${atual} ${w}` : w;
        if (fonte.widthOfTextAtSize(t, tam) > larg && atual) {
          linhas.push(atual);
          atual = w;
        } else atual = t;
      }
      linhas.push(atual);
    }
    return linhas;
  };
  const texto = (txt: string, o: { tam?: number; negrito?: boolean; cor?: [number, number, number]; antes?: number } = {}) => {
    const tam = o.tam ?? 10;
    const fonte = o.negrito ? fb : f;
    y -= o.antes ?? 0;
    for (const l of quebra(txt, fonte, tam, L)) {
      if (y < M + tam) novaPagina();
      page.drawText(l, { x: M, y: y - tam, size: tam, font: fonte, color: rgb(...(o.cor ?? [0.1, 0.1, 0.1])) });
      y -= tam * 1.35;
    }
  };
  const tabela = (cab: string[], linhas: string[][], larguras: number[]) => {
    const tam = 8;
    const desenharLinha = (cels: string[], negrito: boolean) => {
      const quebradas = cels.map((c, i) => quebra(c, negrito ? fb : f, tam, larguras[i] * L - 6));
      const h = Math.max(...quebradas.map((q) => q.length)) * tam * 1.3 + 6;
      if (y - h < M) {
        novaPagina();
        if (!negrito) desenharLinha(cab, true);
      }
      let x = M;
      quebradas.forEach((q, i) => {
        const w = larguras[i] * L;
        page.drawRectangle({ x, y: y - h, width: w, height: h, borderColor: rgb(0.7, 0.7, 0.7), borderWidth: 0.5, color: negrito ? rgb(0.92, 0.93, 0.95) : undefined });
        q.forEach((l, k) => page.drawText(l, { x: x + 3, y: y - 4 - tam - k * tam * 1.3, size: tam, font: negrito ? fb : f }));
        x += w;
      });
      y -= h;
    };
    desenharLinha(cab, true);
    linhas.forEach((l) => desenharLinha(l, false));
    y -= 6;
  };

  // Cabeçalho
  texto("PROGRAMA DE GERENCIAMENTO DE RISCOS · NR-1", { tam: 8, cor: [0.45, 0.45, 0.45] });
  texto("Inventário de Riscos Psicossociais", { tam: 16, negrito: true });
  texto(`${e.tenant.razao_social} · CNPJ ${e.tenant.cnpj} · CNAE ${e.tenant.cnae} · Grau de risco ${e.tenant.grau_risco}`);
  texto(`Clínica responsável técnica: ${e.clinica} · Versão ${e.inventario.versao}`, { tam: 9 });

  texto("1. Identificação, metodologia e critérios", { tam: 11, negrito: true, antes: 10 });
  texto(`Avaliação "${e.campanha.titulo}", coleta de ${new Date(e.campanha.data_inicio + "T12:00").toLocaleDateString("pt-BR")} a ${new Date(e.campanha.data_fim + "T12:00").toLocaleDateString("pt-BR")}, com ${e.respondentes} respondentes.`);
  texto(e.inventario.metodologia ?? "Questionário SENSUS-FPT-v1 (73 itens, 17 dimensões, 13 fatores do Guia MTE 2025), anônimo, com análise técnica qualitativa pelo psicólogo responsável.");
  texto(e.inventario.criterios_avaliacao ?? "Probabilidade de 1 a 5 pela maior classe entre a média de exposição do grupo e a parcela de trabalhadores em exposição alta; severidade de 1 a 5 pelo potencial de dano do fator; nível pelo produto P x S (1 a 4 baixo, 5 a 9 médio, 10 a 14 alto, 15 a 25 crítico). Nenhum resultado com menos de 5 respondentes.");

  texto("2. Caracterização dos processos, ambientes e atividades", { tam: 11, negrito: true, antes: 10 });
  tabela(["Setor", "Trab.", "Atividades", "Processos e ambientes", "Medidas existentes"],
    e.ghes.filter((g) => g.ativo).map((g) => [g.nome_setor, String(g.total_colaboradores_ativos), g.descricao_atividades ?? "—", g.descricao_processos_ambientes ?? "—", g.medidas_prevencao_existentes ?? "—"]),
    [0.16, 0.07, 0.27, 0.27, 0.23]);

  const grupos = [...new Map(e.aval.filter((a) => a.escopo !== "EMPRESA").map((a) => [a.rotulo_grupo, a])).values()];
  texto("3. Grupos de trabalhadores avaliados", { tam: 11, negrito: true, antes: 4 });
  tabela(["Grupo", "Setores incluídos", "Respondentes"],
    grupos.map((g) => [g.rotulo_grupo, g.ghes_incluidos.map((id) => e.ghes.find((x) => x.id === id)?.nome_setor ?? "").filter(Boolean).join(", ") || "—", String(g.n_respondentes)]),
    [0.35, 0.5, 0.15]);

  texto("4. Perigos, riscos e classificação", { tam: 11, negrito: true, antes: 4 });
  const riscos = e.aval
    .filter((a) => a.escopo !== "EMPRESA" && dimPorId.get(a.dimensao_id)?.tipo === "FATOR_RISCO")
    .sort((a, b) => b.probabilidade * b.severidade - a.probabilidade * a.severidade);
  tabela(["Grupo", "Fator (perigo)", "Possíveis agravos", "P", "S", "Nível", "Análise técnica"],
    riscos.filter((r) => r.nivel_risco !== "BAIXO").map((r) => {
      const d = dimPorId.get(r.dimensao_id);
      return [r.rotulo_grupo, `${d?.nome}${d?.fator_guia_mte ? ` (Guia MTE: ${d.fator_guia_mte})` : ""}`, d?.consequencias.join("; ") ?? "", String(r.probabilidade), String(r.severidade), NIVEL[r.nivel_risco],
        [r.justificativa_ajuste ? `Ajuste: ${r.justificativa_ajuste}` : "", r.parecer_psicologo ?? ""].filter(Boolean).join(" · ") || "—"];
    }),
    [0.14, 0.2, 0.18, 0.04, 0.04, 0.08, 0.32]);
  texto(`Combinações classificadas como baixas: ${riscos.filter((r) => r.nivel_risco === "BAIXO").length}, mantidas em monitoramento.`, { tam: 8, cor: [0.4, 0.4, 0.4] });

  texto("5. Medidas de prevenção (plano de ação)", { tam: 11, negrito: true, antes: 8 });
  tabela(["O quê", "Por quê", "Quem", "Prazo", "Situação"],
    e.planos.map((p) => [p.o_que_fazer, p.por_que, p.quem_responsavel, new Date(p.quando_prazo + "T12:00").toLocaleDateString("pt-BR"), p.status.replace("_", " ").toLowerCase()]),
    [0.26, 0.32, 0.18, 0.11, 0.13]);
  if (e.planos.length === 0) texto("Plano de ação a ser elaborado pela empresa a partir deste inventário.", { tam: 9 });

  texto("6. Parecer técnico", { tam: 11, negrito: true, antes: 8 });
  texto(e.inventario.parecer_geral ?? "");

  texto("Validação", { tam: 11, negrito: true, antes: 14 });
  texto(`Validado e assinado eletronicamente por ${e.assinante.nome}, psicólogo(a), CRP ${e.assinante.crp}, em ${new Date().toLocaleString("pt-BR")}. A integridade deste arquivo é conferida pelo SHA-256 registrado no Sensus. Revisão em até 2 anos ou antes, nas situações previstas na NR-1. Guarda mínima de 20 anos.`, { tam: 9 });

  const bytes = await doc.save();
  const buf = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  const hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { bytes, hash };
}
