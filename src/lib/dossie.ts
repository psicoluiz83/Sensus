/**
 * Checklist de conformidade da NR-1 para os fatores de riscos psicossociais.
 * Função pura: recebe o retrato da empresa e devolve cada item com semáforo.
 * As referências são indicativas; conferir a numeração no texto vigente da norma.
 */
export type Situacao = "OK" | "PARCIAL" | "PENDENTE";

export interface ItemChecklist {
  id: string;
  titulo: string;
  base: string;
  situacao: Situacao;
  detalhe: string;
  acao?: { rotulo: string; href: string };
}

export interface RetratoEmpresa {
  ghes: { ativo: boolean; descricao_atividades: string | null; descricao_processos_ambientes: string | null }[];
  avaliacaoConsolidada: boolean;
  inventario: { status: string; revisar_ate: string | null } | null;
  riscosAltos: { id: string; temAcao: boolean }[];
  planos: { status: string; quando_prazo: string; concluido_em: string | null; url_evidencia_storage: string | null; eficacia: string; dimensao_id: string | null }[];
  participacao: { tipo: string; data_registro: string }[];
  canalEscutaAtivo: boolean;
  ultimoPulso: string | null; // data
  hoje?: string;
}

const dias = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 864e5;

export function checklistNR1(r: RetratoEmpresa): ItemChecklist[] {
  const hoje = r.hoje ?? new Date().toISOString().slice(0, 10);
  const ativos = r.ghes.filter((g) => g.ativo);
  const caracterizados = ativos.filter((g) => g.descricao_atividades && g.descricao_processos_ambientes).length;
  const concluidas = r.planos.filter((p) => p.status === "CONCLUIDO");
  const vencidas = r.planos.filter((p) => p.status !== "CONCLUIDO" && p.quando_prazo < hoje);
  const semEvidencia = concluidas.filter((p) => !p.url_evidencia_storage);
  const paraAferir = concluidas.filter((p) => p.dimensao_id && p.concluido_em && dias(p.concluido_em, hoje) >= 60);
  const aferidas = paraAferir.filter((p) => p.eficacia !== "PENDENTE");
  const consulta = r.participacao.filter((p) => ["CONSULTA_PREVIA", "GRUPO_FOCAL", "ENTREVISTA_COLETIVA", "REUNIAO_CIPA"].includes(p.tipo));
  const comunicacao = r.participacao.filter((p) => p.tipo === "COMUNICACAO_RESULTADOS");
  const semAcao = r.riscosAltos.filter((x) => !x.temAcao);

  const itens: ItemChecklist[] = [
    {
      id: "setores", titulo: "Processos, ambientes e atividades caracterizados por setor", base: "NR-1 · inventário de riscos",
      situacao: ativos.length === 0 ? "PENDENTE" : caracterizados === ativos.length ? "OK" : "PARCIAL",
      detalhe: ativos.length === 0 ? "Nenhum setor cadastrado." : `${caracterizados} de ${ativos.length} setores com caracterização completa.`,
      acao: { rotulo: "Setores", href: "/app/empresa/setores" },
    },
    {
      id: "avaliacao", titulo: "Fatores psicossociais identificados e avaliados", base: "NR-1 · identificação de perigos e avaliação de riscos",
      situacao: r.avaliacaoConsolidada ? "OK" : "PENDENTE",
      detalhe: r.avaliacaoConsolidada ? "Avaliação consolidada, com matriz de probabilidade e severidade." : "Nenhuma avaliação completa consolidada pela clínica.",
      acao: { rotulo: "Campanhas", href: "/app/empresa/campanhas" },
    },
    {
      id: "participacao", titulo: "Trabalhadores ouvidos na identificação dos perigos", base: "NR-1 · participação dos trabalhadores",
      situacao: consulta.length > 0 ? "OK" : "PENDENTE",
      detalhe: consulta.length ? `${consulta.length} registro(s) de consulta, grupo focal, entrevista ou CIPA, além do questionário.` : "Só o questionário não basta: registre ao menos uma consulta, grupo focal ou reunião da CIPA.",
      acao: { rotulo: "Participação", href: "/app/empresa/participacao" },
    },
    {
      id: "inventario", titulo: "Inventário validado e assinado pelo responsável técnico", base: "NR-1 · inventário de riscos",
      situacao: r.inventario?.status === "VALIDADO_E_ASSINADO" ? "OK" : r.inventario ? "PARCIAL" : "PENDENTE",
      detalhe: r.inventario?.status === "VALIDADO_E_ASSINADO" ? "Assinado, com hash do PDF e versão travada." : r.inventario ? "Em análise clínica." : "Ainda não emitido.",
    },
    {
      id: "revisao", titulo: "Avaliação dentro do prazo de revisão", base: "NR-1 · revisão periódica (até 2 anos)",
      situacao: !r.inventario?.revisar_ate ? "PENDENTE" : r.inventario.revisar_ate >= hoje ? (dias(hoje, r.inventario.revisar_ate) < 90 ? "PARCIAL" : "OK") : "PENDENTE",
      detalhe: r.inventario?.revisar_ate ? `Revisar até ${new Date(r.inventario.revisar_ate + "T12:00").toLocaleDateString("pt-BR")}.` : "Sem data de revisão definida.",
    },
    {
      id: "plano", titulo: "Todo risco médio, alto ou crítico com ação no plano", base: "NR-1 · plano de ação",
      situacao: r.riscosAltos.length === 0 ? (r.avaliacaoConsolidada ? "OK" : "PENDENTE") : semAcao.length === 0 ? "OK" : "PARCIAL",
      detalhe: r.riscosAltos.length === 0 ? "Sem riscos que exijam ação, ou avaliação ainda pendente." : `${r.riscosAltos.length - semAcao.length} de ${r.riscosAltos.length} riscos com ação definida.`,
      acao: { rotulo: "Plano de ação", href: "/app/empresa/plano" },
    },
    {
      id: "prazos", titulo: "Ações com responsável e prazo em dia", base: "NR-1 · cronograma do plano de ação",
      situacao: r.planos.length === 0 ? "PENDENTE" : vencidas.length === 0 ? "OK" : "PARCIAL",
      detalhe: r.planos.length === 0 ? "Nenhuma ação cadastrada." : vencidas.length ? `${vencidas.length} ação(ões) com prazo vencido.` : "Nenhuma ação vencida.",
      acao: { rotulo: "Plano de ação", href: "/app/empresa/plano" },
    },
    {
      id: "evidencias", titulo: "Evidência de execução das ações concluídas", base: "NR-1 · acompanhamento das medidas",
      situacao: concluidas.length === 0 ? "PENDENTE" : semEvidencia.length === 0 ? "OK" : "PARCIAL",
      detalhe: concluidas.length === 0 ? "Nenhuma ação concluída ainda." : `${concluidas.length - semEvidencia.length} de ${concluidas.length} ações concluídas com evidência anexada.`,
      acao: { rotulo: "Plano de ação", href: "/app/empresa/plano" },
    },
    {
      id: "eficacia", titulo: "Eficácia das medidas aferida", base: "NR-1 · aferição dos resultados das medidas",
      situacao: paraAferir.length === 0 ? (concluidas.length ? "PARCIAL" : "PENDENTE") : aferidas.length === paraAferir.length ? "OK" : "PARCIAL",
      detalhe: paraAferir.length === 0 ? "Afira de 60 a 90 dias depois de concluir cada ação." : `${aferidas.length} de ${paraAferir.length} ações concluídas há mais de 60 dias com eficácia aferida.`,
      acao: { rotulo: "Plano de ação", href: "/app/empresa/plano" },
    },
    {
      id: "comunicacao", titulo: "Resultados comunicados aos trabalhadores", base: "NR-1 · informação aos trabalhadores",
      situacao: comunicacao.length ? "OK" : "PENDENTE",
      detalhe: comunicacao.length ? `Última comunicação em ${new Date(comunicacao[0].data_registro + "T12:00").toLocaleDateString("pt-BR")}.` : "Registre a apresentação dos resultados e das ações aos trabalhadores.",
      acao: { rotulo: "Participação", href: "/app/empresa/participacao" },
    },
    {
      id: "escuta", titulo: "Canal de escuta psicológica sigiloso disponível", base: "Boa prática · acolhimento",
      situacao: r.canalEscutaAtivo ? "OK" : "PENDENTE",
      detalhe: r.canalEscutaAtivo ? "Botão de apoio ativo no questionário, atendido pela clínica parceira." : "Contrato inativo.",
    },
    {
      id: "pulso", titulo: "Monitoramento contínuo (pulso nos últimos 4 meses)", base: "Boa prática · melhoria contínua",
      situacao: r.ultimoPulso && dias(r.ultimoPulso, hoje) <= 120 ? "OK" : "PENDENTE",
      detalhe: r.ultimoPulso ? `Último pulso em ${new Date(r.ultimoPulso + "T12:00").toLocaleDateString("pt-BR")}.` : "Nenhum pulso realizado.",
      acao: { rotulo: "Pulsos", href: "/app/empresa/pulsos" },
    },
  ];
  return itens;
}

export function pontuacao(itens: ItemChecklist[]) {
  const p = itens.reduce((s, i) => s + (i.situacao === "OK" ? 1 : i.situacao === "PARCIAL" ? 0.5 : 0), 0);
  return Math.round((100 * p) / itens.length);
}

export const COR_SITUACAO: Record<Situacao, string> = { OK: "var(--risco-baixo)", PARCIAL: "var(--risco-medio)", PENDENTE: "var(--risco-critico)" };
export const ROTULO_SITUACAO: Record<Situacao, string> = { OK: "Cumprido", PARCIAL: "Parcial", PENDENTE: "Pendente" };
