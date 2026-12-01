import type { Afastamento, Capacitacao, Denuncia, ParamCusto, Retorno, Selo } from "@/lib/modulos";

/** Dados fictícios dos módulos complementares na demonstração. */
export interface ModulosDemo {
  operador: "CLINICA" | "EMPRESA";
  denuncias: (Denuncia & { senha: string })[];
  afastamentos: Afastamento[];
  params: ParamCusto;
  capacitacoes: Capacitacao[];
  retornos: Retorno[];
  selo: Selo | null;
}

const dia = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const mes = (n: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 10);
};

export function modulosIniciais(): ModulosDemo {
  const afast: Afastamento[] = [];
  // 12 meses de totais sintéticos, com alta de transtornos mentais no Atendimento
  const F = [3, 2, 4, 3, 5, 4, 6, 5, 4, 6, 7, 5];
  const M = [4, 5, 3, 4, 4, 3, 5, 4, 3, 4, 3, 4];
  const O = [6, 5, 7, 6, 5, 8, 6, 5, 7, 6, 5, 6];
  for (let i = 11; i >= 0; i--) {
    const k = 11 - i;
    afast.push({ id: `af${i}f`, competencia: mes(i), especie: "ATESTADO", grupo_cid: "F", quantidade: F[k], dias: F[k] * 4 });
    afast.push({ id: `af${i}m`, competencia: mes(i), especie: "ATESTADO", grupo_cid: "M", quantidade: M[k], dias: M[k] * 3 });
    afast.push({ id: `af${i}o`, competencia: mes(i), especie: "ATESTADO", grupo_cid: "OUTROS", quantidade: O[k], dias: O[k] * 2 });
  }
  afast.push({ id: "afb31", competencia: mes(5), especie: "B31", grupo_cid: "F", quantidade: 2, dias: 84 });
  afast.push({ id: "afb91", competencia: mes(2), especie: "B91", grupo_cid: "F", quantidade: 1, dias: 62 });
  afast.push({ id: "afb31m", competencia: mes(7), especie: "B31", grupo_cid: "M", quantidade: 1, dias: 35 });

  return {
    operador: "CLINICA",
    denuncias: [
      {
        id: "dn1", protocolo: "SNS-7F3A21C0", senha: "demo-1234", categoria: "ASSEDIO_MORAL",
        relato: "A supervisão do turno da tarde grita com a equipe na frente dos clientes e diz que quem não bater a meta vai para a rua. Acontece quase todo dia desde setembro.",
        local_setor: "Atendimento ao cliente", quando_ocorreu: "desde setembro, quase todos os dias", envolvidos: "supervisão do turno da tarde", testemunhas: "várias pessoas da equipe",
        contato: null, status: "EM_APURACAO", prazo_resposta: dia(9), conclusao: null, medidas_adotadas: null, created_at: dia(-21),
        mensagens: [
          { autor: "APURACAO", texto: "Recebemos seu relato e iniciamos a apuração com sigilo. Se puder, informe se houve mensagens escritas.", data: dia(-20) },
          { autor: "DENUNCIANTE", texto: "Houve mensagens no grupo do setor cobrando de forma agressiva.", data: dia(-18) },
        ],
      },
      {
        id: "dn2", protocolo: "SNS-1C9E44B7", senha: "demo-5678", categoria: "DISCRIMINACAO",
        relato: "Colegas fazem piadas frequentes sobre o sotaque e a origem de um trabalhador haitiano do estoque, e ele foi deixado de fora da escala de horas extras.",
        local_setor: "Estoque", quando_ocorreu: "último mês", envolvidos: "colegas do estoque", testemunhas: null,
        contato: null, status: "RECEBIDA", prazo_resposta: dia(27), conclusao: null, medidas_adotadas: null, created_at: dia(-3), mensagens: [],
      },
      {
        id: "dn3", protocolo: "SNS-9B20D5E1", senha: "demo-0000", categoria: "CONDUTA_LIDERANCA",
        relato: "Mensagens de trabalho enviadas pela coordenação depois das 22h, com cobrança de resposta imediata, inclusive nos fins de semana.",
        local_setor: "Administrativo", quando_ocorreu: "julho e agosto", envolvidos: "coordenação administrativa", testemunhas: null,
        contato: null, status: "CONCLUIDA_PROCEDENTE", prazo_resposta: dia(-40), conclusao: "Procedente. A coordenação foi orientada e a empresa publicou regra de desconexão: mensagens fora do horário não exigem resposta até o próximo expediente.",
        medidas_adotadas: "Política de direito à desconexão; capacitação Liderança que cuida para a coordenação.", created_at: dia(-75),
        mensagens: [{ autor: "APURACAO", texto: "Apuração concluída. Veja a conclusão acima. Obrigado por relatar.", data: dia(-45) }],
      },
    ],
    afastamentos: afast,
    params: { folha_mensal: 520000, rat_aliquota: 2, fap: 1.12, custo_dia_afastamento: 230 },
    capacitacoes: [
      { id: "cp1", curso: "ASSEDIO", nome_participante: "Ana Paula Ramos", setor: "Atendimento", nota: 100, concluido_em: dia(-30), codigo_certificado: "D3M0A1" },
      { id: "cp2", curso: "ASSEDIO", nome_participante: "Carlos Eduardo Lima", setor: "Estoque", nota: 80, concluido_em: dia(-29), codigo_certificado: "D3M0A2" },
      { id: "cp3", curso: "LIDERANCA", nome_participante: "Juliana Martins", setor: "Atendimento", nota: 80, concluido_em: dia(-20), codigo_certificado: "D3M0L1" },
      { id: "cp4", curso: "NR1_PSICOSSOCIAL", nome_participante: "Roberto Alves", setor: "SESMT", nota: 100, concluido_em: dia(-60), codigo_certificado: "D3M0N1" },
    ],
    retornos: [
      { id: "rt1", nome_colaborador: "Trabalhador A (fictício)", setor: "Atendimento ao cliente", data_afastamento: dia(-70), data_retorno: dia(5), adaptacoes: "Jornada de 6 horas nas duas primeiras semanas; sem atendimento telefônico de reclamações no primeiro mês; conversa semanal com a coordenação.", observacoes_clinicas: "Contato prévio feito. Boa disposição para o retorno; ansiedade antecipatória em relação à supervisão.", acompanhamentos: [{ data: dia(-2), resumo: "Contato prévio, combinados alinhados com o trabalhador." }], proximo_contato: dia(12), status: "PLANEJADO" },
      { id: "rt2", nome_colaborador: "Trabalhador B (fictício)", setor: "Estoque", data_afastamento: dia(-120), data_retorno: dia(-35), adaptacoes: "Retorno gradual com restrição de carga; acompanhamento quinzenal.", observacoes_clinicas: "Evolução estável.", acompanhamentos: [{ data: dia(-35), resumo: "Retorno realizado." }, { data: dia(-20), resumo: "Adaptação adequada." }], proximo_contato: dia(-1), status: "EM_ACOMPANHAMENTO" },
    ],
    selo: null,
  };
}

/** Histórico sintético do canal de escuta (somado aos pedidos feitos na demonstração). */
export const ESCUTA_HISTORICO = [4, 6, 3, 5, 7, 2, 5, 8, 6, 9, 7];
