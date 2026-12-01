/**
 * Jornada NR-1: o ciclo de gestão dos riscos psicossociais em etapas, com a
 * situação de cada uma calculada a partir dos dados da empresa. Usada na
 * página inicial do RH (sistema real e demonstração).
 */
export type SituacaoEtapa = "CONCLUIDA" | "ANDAMENTO" | "PENDENTE";

export interface DadosJornada {
  setores: number;
  setoresDescritos: number;
  consultaPrevia: boolean;
  campanha: "NENHUMA" | "RASCUNHO" | "COLETA" | "ANALISE" | "ASSINADA";
  adesaoPct: number | null;
  acoes: number;
  acoesConcluidas: number;
  riscosSemAcao: number;
  denunciasVencidas: number;
  capacitacoes: number;
  pulsos: number;
  eficaciaAferida: number;
  comunicacaoResultados: boolean;
  revisarAte: string | null;
  selo: boolean;
}

export interface Etapa {
  id: string;
  fase: "Planejar" | "Avaliar" | "Agir" | "Acompanhar";
  titulo: string;
  resumo: string;
  porque: string;
  norma: string;
  rota: string; // relativa à base da área da empresa
  acao: string;
  situacao: SituacaoEtapa;
  detalhe: string;
}

export function montarJornada(d: DadosJornada): Etapa[] {
  const s = (concluida: boolean, andamento: boolean): SituacaoEtapa => (concluida ? "CONCLUIDA" : andamento ? "ANDAMENTO" : "PENDENTE");
  const camp = ["NENHUMA", "RASCUNHO", "COLETA", "ANALISE", "ASSINADA"].indexOf(d.campanha);
  return [
    {
      id: "setores", fase: "Planejar", titulo: "Caracterizar setores e atividades",
      resumo: "Cadastre os setores (GHEs), quantas pessoas trabalham em cada um e descreva atividades, processos e ambientes.",
      porque: "O inventário de riscos precisa caracterizar processos e ambientes de trabalho. Sem isso, a avaliação fica sem contexto e o auditor não consegue relacionar o risco ao trabalho real.",
      norma: "NR-1, 1.5.7.3.2, alínea a", rota: "/setores", acao: "Cadastrar setores",
      situacao: s(d.setores > 0 && d.setoresDescritos === d.setores, d.setores > 0),
      detalhe: d.setores ? `${d.setoresDescritos} de ${d.setores} setores com descrição completa` : "Nenhum setor cadastrado",
    },
    {
      id: "consulta", fase: "Planejar", titulo: "Consultar e informar os trabalhadores",
      resumo: "Apresente a pesquisa à CIPA, às lideranças e às equipes antes da coleta, explicando o anonimato. Registre a reunião.",
      porque: "A NR-1 exige que os trabalhadores sejam consultados sobre a percepção de riscos e informados sobre o processo. A consulta prévia também aumenta a adesão e a confiança no sigilo.",
      norma: "NR-1, 1.5.3.3", rota: "/participacao", acao: "Registrar consulta",
      situacao: s(d.consultaPrevia, false), detalhe: d.consultaPrevia ? "Consulta prévia registrada" : "Nenhum registro de consulta prévia",
    },
    {
      id: "campanha", fase: "Avaliar", titulo: "Abrir a avaliação e coletar respostas",
      resumo: "Crie a campanha, imprima os cartazes com QR Code ou envie convites. Acompanhe a adesão por setor, sem saber quem respondeu.",
      porque: "A identificação dos perigos psicossociais depende da percepção de quem faz o trabalho. Uma adesão de 50% ou mais dá resultado mais confiável e reduz o agrupamento de setores pequenos.",
      norma: "NR-1, 1.5.4.3 e Guia MTE de Fatores Psicossociais (2025)", rota: "/campanhas", acao: "Gerenciar campanha",
      situacao: s(camp >= 3, camp >= 1),
      detalhe: camp === 0 ? "Nenhuma campanha criada" : camp === 1 ? "Campanha em rascunho" : camp === 2 ? `Coleta em andamento${d.adesaoPct !== null ? `, adesão de ${d.adesaoPct}%` : ""}` : `Coleta encerrada${d.adesaoPct !== null ? ` com ${d.adesaoPct}% de adesão` : ""}`,
    },
    {
      id: "analise", fase: "Avaliar", titulo: "Análise técnica e inventário assinado",
      resumo: "O psicólogo da clínica parceira revisa a classificação, ajusta com justificativa quando necessário e assina o Inventário de Riscos.",
      porque: "O inventário é o documento que integra o PGR. A validação por profissional habilitado dá segurança técnica à classificação e defesa em fiscalização ou perícia.",
      norma: "NR-1, 1.5.4.4 e 1.5.7.3", rota: "/resultados", acao: "Ver resultados",
      situacao: s(camp >= 4, camp === 3), detalhe: camp >= 4 ? `Inventário assinado${d.revisarAte ? `, revisão até ${d.revisarAte}` : ""}` : camp === 3 ? "Em análise pela clínica" : "Aguardando o fim da coleta",
    },
    {
      id: "plano", fase: "Agir", titulo: "Plano de ação com responsáveis e prazos",
      resumo: "Para cada risco médio, alto ou crítico, defina o que fazer, quem, quando e como medir. Priorize medidas na organização do trabalho.",
      porque: "A NR-1 exige plano de ação com cronograma, formas de acompanhamento e aferição. Medidas coletivas e organizacionais vêm antes das individuais.",
      norma: "NR-1, 1.5.5.2 (plano de ação) e 1.5.5.1 (medidas de prevenção)", rota: "/plano", acao: "Abrir plano de ação",
      situacao: s(d.acoes > 0 && d.riscosSemAcao === 0, d.acoes > 0),
      detalhe: d.acoes ? `${d.acoes} ações, ${d.acoesConcluidas} concluídas${d.riscosSemAcao ? `; ${d.riscosSemAcao} riscos ainda sem ação` : ""}` : "Nenhuma ação cadastrada",
    },
    {
      id: "canais", fase: "Agir", titulo: "Canais de denúncia e de escuta",
      resumo: "Divulgue o canal de denúncias (assédio e violência) e o canal de escuta psicológica. Responda as denúncias dentro do prazo.",
      porque: "A Lei 14.457/2022 obriga empresas com CIPA a manter canal de denúncias com sigilo e procedimento de apuração. O canal de escuta acolhe casos individuais sem expor ninguém ao RH.",
      norma: "Lei 14.457/2022, art. 23, incisos I e II", rota: "/denuncias", acao: "Gerenciar canais",
      situacao: s(d.denunciasVencidas === 0, false), detalhe: d.denunciasVencidas ? `${d.denunciasVencidas} denúncias com prazo vencido` : "Canais ativos e em dia",
    },
    {
      id: "capacita", fase: "Agir", titulo: "Capacitar lideranças e equipes",
      resumo: "Ofereça os cursos do Sensus Capacita (assédio, liderança, NR-1) com avaliação e certificado verificável.",
      porque: "A Lei 14.457/2022 exige ações de capacitação sobre assédio e violência ao menos a cada 12 meses. Lideranças preparadas são a medida preventiva mais efetiva em vários fatores.",
      norma: "Lei 14.457/2022, art. 23, inciso IV", rota: "/capacita", acao: "Abrir Capacita",
      situacao: s(d.capacitacoes >= 5, d.capacitacoes > 0), detalhe: `${d.capacitacoes} certificados emitidos nos últimos 12 meses`,
    },
    {
      id: "eficacia", fase: "Acompanhar", titulo: "Medir a eficácia das ações",
      resumo: "Depois de concluir uma ação, rode um pulso curto com o setor e compare com a linha de base. Ações ineficazes voltam para revisão.",
      porque: "A NR-1 pede acompanhamento do desempenho das medidas. Mostrar que o risco caiu é a melhor prova de gestão efetiva, e não apenas de papel.",
      norma: "NR-1, 1.5.5.3", rota: "/pulsos", acao: "Abrir pulsos",
      situacao: s(d.eficaciaAferida > 0, d.pulsos > 0), detalhe: d.eficaciaAferida ? `${d.eficaciaAferida} ações com eficácia aferida` : d.pulsos ? `${d.pulsos} pulsos realizados` : "Nenhum pulso ainda",
    },
    {
      id: "comunicacao", fase: "Acompanhar", titulo: "Devolver os resultados aos trabalhadores",
      resumo: "Apresente o resultado agregado e o plano de ação em reunião, mural ou comunicado. Registre como evidência.",
      porque: "Os trabalhadores devem ser informados sobre os riscos e as medidas. Quem vê o resultado da pesquisa participa mais da próxima.",
      norma: "NR-1, 1.5.3.3 e 1.4.1 alínea c", rota: "/participacao", acao: "Registrar comunicação",
      situacao: s(d.comunicacaoResultados, false), detalhe: d.comunicacaoResultados ? "Comunicação registrada" : "Nenhum registro ainda",
    },
    {
      id: "documentacao", fase: "Acompanhar", titulo: "Dossiê, PGR e revisão",
      resumo: "Mantenha o dossiê pronto para fiscalização, integre o inventário ao PGR e revise a avaliação no máximo a cada dois anos ou após mudanças.",
      porque: "O PGR deve ser revisado a cada dois anos e sempre que houver mudanças relevantes. Os documentos ficam guardados por 20 anos.",
      norma: "NR-1, 1.5.4.4.6 e 1.5.7.3.3.1", rota: "/dossie", acao: "Abrir dossiê",
      situacao: s(camp >= 4 && d.comunicacaoResultados && d.acoes > 0, camp >= 4), detalhe: d.revisarAte ? `Próxima revisão até ${d.revisarAte}` : "Sem inventário vigente",
    },
    {
      id: "selo", fase: "Acompanhar", titulo: "Selo Sensus (opcional)",
      resumo: "Com o ciclo completo, emita o Selo Sensus com página pública de verificação para mostrar a clientes, candidatos e licitações.",
      porque: "Reconhecimento público de que a empresa gerencia riscos psicossociais com método, sigilo e validação técnica.",
      norma: "Programa de reconhecimento Sagitas", rota: "/selo", acao: "Ver critérios",
      situacao: s(d.selo, false), detalhe: d.selo ? "Selo vigente" : "Ainda não emitido",
    },
  ];
}

export function progresso(etapas: Etapa[]) {
  const obrig = etapas.filter((e) => e.id !== "selo");
  const pontos = obrig.reduce((s, e) => s + (e.situacao === "CONCLUIDA" ? 1 : e.situacao === "ANDAMENTO" ? 0.5 : 0), 0);
  return { pct: Math.round((100 * pontos) / obrig.length), proxima: obrig.find((e) => e.situacao !== "CONCLUIDA") ?? null };
}
