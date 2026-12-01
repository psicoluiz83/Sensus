/**
 * Planos do Sensus. Os mesmos dados estão na tabela sensus.planos (migração 0005),
 * que é a fonte usada para liberar módulos no sistema real. Valores de referência,
 * por mês, com contrato anual.
 */
export type CodigoPlano = "BASE" | "PROFISSIONAL" | "INTEGRAL";
export type Modulo =
  | "jornada" | "setores" | "campanhas" | "resultados" | "plano" | "participacao" | "escuta" | "ajuda"
  | "pulsos" | "dossie" | "denuncias" | "capacita" | "lider" | "integracoes"
  | "custos" | "retorno" | "selo";

export interface Plano {
  codigo: CodigoPlano;
  nome: string;
  chamada: string;
  preco: number;
  incluidos: number;
  adicional: number;
  limite: number | null;
  destaque?: boolean;
  modulos: Modulo[];
  recursos: { rotulo: string; valor: string }[];
}

const BASE: Modulo[] = ["jornada", "setores", "campanhas", "resultados", "plano", "participacao", "escuta", "ajuda"];
const PRO: Modulo[] = [...BASE, "pulsos", "dossie", "denuncias", "capacita", "lider", "integracoes"];
const INTEGRAL: Modulo[] = [...PRO, "custos", "retorno", "selo"];

export const PLANOS: Plano[] = [
  {
    codigo: "BASE", nome: "Base", chamada: "Para cumprir a NR-1 com segurança técnica.",
    preco: 349, incluidos: 50, adicional: 5.9, limite: 150, modulos: BASE,
    recursos: [
      { rotulo: "Trabalhadores incluídos", valor: "50" },
      { rotulo: "Avaliações completas por ano", valor: "1" },
      { rotulo: "Pulsos de acompanhamento", valor: "—" },
      { rotulo: "Usuários do RH e SESMT", valor: "2" },
      { rotulo: "Painéis de liderança", valor: "—" },
      { rotulo: "Acolhimentos da clínica por mês", valor: "2" },
      { rotulo: "Suporte", valor: "E-mail" },
    ],
  },
  {
    codigo: "PROFISSIONAL", nome: "Profissional", chamada: "Para gerir o risco o ano todo e provar a eficácia.",
    preco: 790, incluidos: 150, adicional: 4.9, limite: 500, destaque: true, modulos: PRO,
    recursos: [
      { rotulo: "Trabalhadores incluídos", valor: "150" },
      { rotulo: "Avaliações completas por ano", valor: "2" },
      { rotulo: "Pulsos de acompanhamento", valor: "4 por ano" },
      { rotulo: "Usuários do RH e SESMT", valor: "5" },
      { rotulo: "Painéis de liderança", valor: "até 15" },
      { rotulo: "Acolhimentos da clínica por mês", valor: "6" },
      { rotulo: "Suporte", valor: "WhatsApp em horário comercial" },
    ],
  },
  {
    codigo: "INTEGRAL", nome: "Integral", chamada: "Para quem quer reduzir afastamentos e mostrar resultado.",
    preco: 1690, incluidos: 400, adicional: 3.9, limite: null, modulos: INTEGRAL,
    recursos: [
      { rotulo: "Trabalhadores incluídos", valor: "400" },
      { rotulo: "Avaliações completas por ano", valor: "ilimitadas" },
      { rotulo: "Pulsos de acompanhamento", valor: "ilimitados" },
      { rotulo: "Usuários do RH e SESMT", valor: "ilimitados" },
      { rotulo: "Painéis de liderança", valor: "ilimitados" },
      { rotulo: "Acolhimentos da clínica por mês", valor: "15" },
      { rotulo: "Suporte", valor: "Gerente de conta dedicado" },
    ],
  },
];

export const planoPorCodigo = new Map(PLANOS.map((p) => [p.codigo, p]));

/** Rótulo e descrição de cada módulo, para a tabela comparativa e os bloqueios. */
export const MODULOS: { id: Modulo; nome: string; descricao: string }[] = [
  { id: "jornada", nome: "Jornada NR-1 guiada", descricao: "O ciclo completo em etapas, com próximo passo e base normativa." },
  { id: "setores", nome: "Setores e GHEs", descricao: "Cadastro com hierarquia, descrição do trabalho e importação de planilha." },
  { id: "campanhas", nome: "Coleta anônima e acessível", descricao: "QR Code, convites, 4 idiomas, leitura em voz alta, VLibras e modo totem." },
  { id: "resultados", nome: "Matriz 5x5 e inventário assinado", descricao: "Análise e assinatura do psicólogo da clínica parceira, com PDF e SHA-256." },
  { id: "plano", nome: "Plano de ação 5W2H", descricao: "Ações sugeridas por fator, responsáveis, prazos e evidências." },
  { id: "participacao", nome: "Participação dos trabalhadores", descricao: "Consulta prévia, CIPA e comunicação dos resultados." },
  { id: "escuta", nome: "Canal de escuta psicológica", descricao: "Pedidos de apoio direto à clínica, sem passar pelo RH." },
  { id: "pulsos", nome: "Pulsos e Ciclo de Eficácia", descricao: "Avaliações curtas que medem se as ações funcionaram." },
  { id: "dossie", nome: "Dossiê do auditor", descricao: "Checklist NR-1 e link temporário para fiscalização ou perícia." },
  { id: "denuncias", nome: "Canal de denúncias", descricao: "Anônimo, com protocolo, apuração e prazos (Lei 14.457/2022)." },
  { id: "capacita", nome: "Sensus Capacita", descricao: "4 cursos com avaliação e certificado verificável." },
  { id: "lider", nome: "Painel da liderança", descricao: "Resultado agregado da equipe e ações práticas por fator." },
  { id: "integracoes", nome: "Integração SST e PGR", descricao: "Exportação em CSV e JSON e texto pronto para o PGR." },
  { id: "custos", nome: "Custo e previdência", descricao: "Afastamentos, custo estimado e efeito no FAP." },
  { id: "retorno", nome: "Retorno ao trabalho", descricao: "Plano conduzido pela clínica após afastamentos." },
  { id: "selo", nome: "Selo Sensus", descricao: "Reconhecimento público com página de verificação." },
];
export const moduloPorId = new Map(MODULOS.map((m) => [m.id, m]));

/** Primeiro plano que inclui o módulo. */
export const planoMinimo = (m: Modulo) => PLANOS.find((p) => p.modulos.includes(m))!;

/** Módulo correspondente a um trecho de rota da área da empresa (ex.: "denuncias"). */
export function moduloDaRota(segmento: string | undefined): Modulo | null {
  if (!segmento) return "jornada";
  return (MODULOS.find((m) => m.id === segmento)?.id as Modulo) ?? null;
}

/** Mensalidade estimada para um número de trabalhadores. */
export function mensalidade(p: Plano, trabalhadores: number) {
  return p.preco + Math.max(0, trabalhadores - p.incluidos) * p.adicional;
}

export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: v % 1 ? 2 : 0 });

/** Para a Jornada: nome do plano que libera a rota, ou null se já liberada. */
export function bloqueioRota(modulos: Modulo[] | null) {
  return (rota: string) => {
    if (!modulos) return null;
    const m = moduloDaRota(rota.replace(/^\//, "").split("/")[0] || undefined);
    return m && !modulos.includes(m) ? planoMinimo(m).nome : null;
  };
}
