/**
 * Sensus Capacita: conteúdo dos cursos (texto próprio, com base na Lei 14.457/2022,
 * na NR-1 e no Guia MTE de Fatores Psicossociais). Cada curso tem módulos curtos e
 * uma avaliação final; aprovação com 70% gera certificado verificável.
 */
export type CursoId = "ASSEDIO" | "LIDERANCA" | "NR1_PSICOSSOCIAL" | "SAUDE_MENTAL";

export interface Questao {
  pergunta: string;
  opcoes: string[];
  correta: number;
  explicacao: string;
}
export interface Modulo {
  titulo: string;
  paragrafos: string[];
  pontos?: string[];
}
export interface Curso {
  id: CursoId;
  titulo: string;
  publico: string;
  cargaHoraria: number;
  resumo: string;
  base: string;
  modulos: Modulo[];
  avaliacao: Questao[];
}

export const CURSOS: Curso[] = [
  {
    id: "ASSEDIO",
    titulo: "Prevenção e enfrentamento do assédio e da violência no trabalho",
    publico: "Todos os trabalhadores, lideranças e membros da CIPA",
    cargaHoraria: 2,
    resumo: "O que é e o que não é assédio, o que a lei exige da empresa e como agir como vítima, testemunha ou liderança.",
    base: "Lei 14.457/2022 (art. 23), NR-5, Código Penal (art. 216-A) e Lei 9.029/1995",
    modulos: [
      {
        titulo: "O que é assédio moral",
        paragrafos: [
          "Assédio moral é a exposição de alguém a situações humilhantes, constrangedoras ou degradantes, de forma repetida e prolongada, que atinge a dignidade e piora as condições de trabalho. Pode vir de uma chefia, de colegas ou até de subordinados.",
          "O que caracteriza o assédio não é um episódio isolado de irritação, mas um padrão: a conduta se repete, tem um alvo e produz sofrimento ou isolamento.",
        ],
        pontos: [
          "Exemplos: humilhar em público, gritar, apelidar de forma depreciativa, isolar da equipe, retirar tarefas para punir ou sobrecarregar de propósito, ameaçar com demissão como forma de pressão.",
          "Não é assédio, por si só: cobrar metas de forma respeitosa, dar feedback sobre o trabalho, discordar de uma decisão ou um conflito pontual que foi resolvido.",
          "Mesmo quando não há repetição, a violência pontual (agressão, ofensa grave, ameaça) deve ser tratada e pode ser denunciada.",
        ],
      },
      {
        titulo: "Assédio sexual e discriminação",
        paragrafos: [
          "No Código Penal, assédio sexual é constranger alguém para obter vantagem ou favor sexual, valendo-se da posição de superior hierárquico (art. 216-A). Na relação de trabalho, o conceito é mais amplo e inclui a intimidação de natureza sexual entre colegas.",
          "Diferente do assédio moral, um único ato pode bastar: um convite insistente condicionado a vantagens, um toque não consentido, comentários sobre o corpo, envio de imagens.",
          "Discriminação é tratar alguém de forma desigual por raça, cor, gênero, orientação sexual, idade, deficiência, religião, origem ou estado civil, inclusive em contratação, promoção e desligamento (Lei 9.029/1995).",
        ],
      },
      {
        titulo: "O que a Lei 14.457/2022 exige da empresa",
        paragrafos: [
          "A lei transformou a CIPA em Comissão Interna de Prevenção de Acidentes e de Assédio e determinou que as empresas obrigadas a ter CIPA adotem medidas de prevenção e combate ao assédio sexual e a outras formas de violência no trabalho.",
        ],
        pontos: [
          "Regras de conduta sobre assédio e violência, com ampla divulgação.",
          "Procedimentos para receber e acompanhar denúncias, apurar os fatos e aplicar sanções, garantindo o anonimato de quem denuncia.",
          "Inclusão do tema nas atividades e práticas da CIPA.",
          "Capacitação, orientação e sensibilização de todos, no mínimo a cada 12 meses.",
        ],
      },
      {
        titulo: "Como agir",
        paragrafos: [
          "Quem sofre: anote datas, locais, o que foi dito ou feito e quem presenciou. Guarde mensagens. Registre no canal de denúncias e guarde o protocolo e a senha para acompanhar. Procure apoio no canal de escuta psicológica.",
          "Quem presencia: ofereça apoio à pessoa, não espalhe o caso e relate pelo canal. O silêncio da equipe é um dos fatores que mantêm o assédio.",
          "Quem lidera: acolha sem julgar, oriente o uso do canal e não investigue por conta própria. Nunca exponha quem relatou e impeça qualquer retaliação. A retaliação contra quem denuncia de boa-fé é falta grave.",
        ],
      },
    ],
    avaliacao: [
      { pergunta: "Qual situação melhor caracteriza assédio moral?", opcoes: ["Uma cobrança de meta feita em reunião, com respeito", "Um colega que discorda de uma ideia em uma ocasião", "Uma chefia que humilha o mesmo trabalhador em público, repetidamente", "Um feedback negativo sobre um relatório"], correta: 2, explicacao: "O assédio moral é marcado por conduta abusiva, repetida e dirigida, que atinge a dignidade." },
      { pergunta: "Sobre o assédio sexual, é correto afirmar:", opcoes: ["Só existe se houver contato físico", "Um único ato pode ser suficiente para caracterizá-lo", "Só pode ser praticado por chefias", "Precisa ser repetido por vários meses"], correta: 1, explicacao: "Diferente do assédio moral, um só ato de constrangimento sexual pode bastar." },
      { pergunta: "Segundo a Lei 14.457/2022, a capacitação sobre assédio e violência deve ocorrer:", opcoes: ["Uma vez, na admissão", "Apenas quando houver denúncia", "No mínimo a cada 12 meses", "A cada cinco anos"], correta: 2, explicacao: "O art. 23 prevê ações de capacitação, orientação e sensibilização no mínimo a cada 12 meses." },
      { pergunta: "Um liderado relata que sofre assédio de um colega. A liderança deve:", opcoes: ["Chamar os dois para uma acareação", "Acolher, orientar o uso do canal de denúncias e proteger contra retaliação", "Esperar para ver se acontece de novo", "Contar à equipe para que todos fiquem atentos"], correta: 1, explicacao: "A liderança acolhe e encaminha ao canal; a apuração cabe a quem conduz o procedimento, com sigilo." },
      { pergunta: "O canal de denúncias exigido pela lei deve garantir:", opcoes: ["A identificação obrigatória de quem denuncia", "O anonimato de quem denuncia e a apuração dos fatos", "Que só a chefia direta receba a denúncia", "Que a denúncia seja feita por escrito em papel"], correta: 1, explicacao: "A lei exige procedimento de recebimento, acompanhamento e apuração, com anonimato garantido." },
    ],
  },
  {
    id: "LIDERANCA",
    titulo: "Liderança que cuida: prevenção de riscos psicossociais na prática",
    publico: "Gestores, supervisores, encarregados e líderes de equipe",
    cargaHoraria: 3,
    resumo: "Como o jeito de liderar aumenta ou reduz os riscos psicossociais, com práticas simples para o dia a dia da equipe.",
    base: "NR-1 (GRO), Guia MTE de Fatores Psicossociais (2025) e ISO 45003",
    modulos: [
      {
        titulo: "A liderança como fator de risco ou de proteção",
        paragrafos: [
          "Vários fatores psicossociais do Guia MTE passam pela liderança: falta de suporte, baixa clareza de papel, má gestão de mudanças, falta de reconhecimento e injustiça organizacional. Por isso, a liderança é ao mesmo tempo uma fonte de risco e a medida preventiva mais rápida.",
          "Liderar com cuidado não é ser permissivo. É combinar exigência clara com apoio, previsibilidade e respeito.",
        ],
      },
      {
        titulo: "Exigência, autonomia e reconhecimento",
        paragrafos: [
          "Dois modelos ajudam a entender o adoecimento no trabalho. No modelo demanda e controle, o risco aumenta quando a exigência é alta e a pessoa tem pouca autonomia para decidir como fazer. No modelo esforço e recompensa, o risco aumenta quando o esforço é alto e o reconhecimento (salário, respeito, perspectiva) é baixo.",
        ],
        pontos: [
          "Distribua a carga olhando a equipe toda e renegocie prazos quando a demanda crescer.",
          "Dê margem de decisão sobre a forma de fazer, a ordem das tarefas e as pausas.",
          "Reconheça de forma específica e próxima do fato: o que foi bem feito e por que importa.",
          "Explique critérios de escala, promoção e distribuição de tarefas. Percepção de injustiça é fator de risco.",
        ],
      },
      {
        titulo: "Sinais de alerta e conversas difíceis",
        paragrafos: [
          "Mudanças de comportamento costumam ser o primeiro sinal: irritabilidade, isolamento, erros fora do padrão, atrasos e faltas, choro, falas de desesperança. O papel da liderança não é diagnosticar, e sim perceber, conversar e encaminhar.",
          "Converse em particular, com tempo, começando pelo que você observou e não por julgamentos. Escute mais do que fale. Apresente o canal de escuta psicológica da empresa e, se houver risco à vida, acione o CVV (188) ou o SAMU (192).",
        ],
      },
      {
        titulo: "Rituais que protegem a equipe",
        paragrafos: ["Pequenas rotinas, mantidas com constância, reduzem vários fatores de risco ao mesmo tempo."],
        pontos: [
          "Conversa individual a cada 15 dias, de 20 minutos, sobre carga, apoio e dificuldades.",
          "Reuniões com pauta, horário de início e de fim, dentro da jornada.",
          "Respeito ao direito de desconexão: nada de mensagens fora do horário que exijam resposta.",
          "Comunicação antecipada de mudanças, com espaço para dúvidas.",
          "Tolerância zero a humilhações e piadas depreciativas, inclusive entre colegas.",
        ],
      },
    ],
    avaliacao: [
      { pergunta: "No modelo demanda e controle, o risco é maior quando:", opcoes: ["A exigência é baixa e a autonomia é alta", "A exigência é alta e a autonomia é baixa", "A exigência e a autonomia são altas", "A equipe é pequena"], correta: 1, explicacao: "Alta demanda com baixo controle é a combinação de maior desgaste." },
      { pergunta: "Diante de um liderado com mudança brusca de comportamento, a liderança deve:", opcoes: ["Diagnosticar o problema e indicar um tratamento", "Ignorar, porque é assunto pessoal", "Conversar em particular, escutar e apresentar o canal de escuta", "Comentar o caso com a equipe"], correta: 2, explicacao: "O papel da liderança é perceber, conversar e encaminhar, sem diagnosticar." },
      { pergunta: "Qual prática reduz o risco de injustiça organizacional?", opcoes: ["Distribuir tarefas sem explicar critérios", "Tornar claros os critérios de escala, promoção e distribuição de tarefas", "Premiar apenas os mais próximos", "Evitar falar sobre promoções"], correta: 1, explicacao: "Critérios claros e aplicados de forma igual reduzem a percepção de injustiça." },
      { pergunta: "O reconhecimento é mais efetivo quando:", opcoes: ["É genérico e anual", "É específico e próximo do fato", "É feito só por e-mail coletivo", "É vinculado apenas a dinheiro"], correta: 1, explicacao: "Reconhecimento específico e oportuno é percebido como sincero e reforça o comportamento." },
      { pergunta: "Se houver risco à vida de alguém da equipe, o que fazer?", opcoes: ["Aguardar a próxima reunião individual", "Acionar o CVV (188) ou o SAMU (192) e não deixar a pessoa sozinha", "Enviar um e-mail ao RH", "Recomendar férias"], correta: 1, explicacao: "Risco à vida exige ação imediata e apoio especializado." },
    ],
  },
  {
    id: "NR1_PSICOSSOCIAL",
    titulo: "NR-1 e riscos psicossociais: o que RH, SESMT e CIPA precisam saber",
    publico: "RH, SESMT, técnicos e engenheiros de segurança, CIPA e gestores",
    cargaHoraria: 2,
    resumo: "O que mudou na NR-1, como avaliar e classificar os fatores psicossociais, montar o inventário e o plano de ação, com sigilo.",
    base: "NR-1 (Portaria MTE 1.419/2024), Guia MTE de Fatores Psicossociais (2025), LGPD",
    modulos: [
      {
        titulo: "O que mudou",
        paragrafos: [
          "A Portaria MTE 1.419/2024 deixou explícito que os fatores de risco psicossociais relacionados ao trabalho fazem parte do Gerenciamento de Riscos Ocupacionais (GRO). Eles precisam ser identificados, avaliados, registrados no inventário do PGR e tratados por plano de ação, como qualquer outro risco.",
          "O foco é a organização do trabalho (metas, jornada, apoio, clareza, justiça, relações, assédio), e não o diagnóstico de pessoas.",
        ],
      },
      {
        titulo: "Perigo, risco e avaliação",
        paragrafos: [
          "Perigo é a condição que pode causar dano, como metas excessivas ou falta de apoio. Risco é a combinação da probabilidade de o dano ocorrer com a sua severidade. O Sensus mede a exposição por questionário anônimo, converte em probabilidade e combina com a severidade de cada fator numa matriz 5x5.",
        ],
        pontos: [
          "Os 13 fatores do Guia MTE incluem sobrecarga, subcarga, baixo controle, baixa clareza de papel, falta de suporte, falta de reconhecimento, injustiça, má gestão de mudanças, relações ruins, comunicação deficiente, trabalho isolado, eventos traumáticos e assédio.",
          "Resultados só por grupo, nunca individuais. Setores com poucas respostas são agrupados.",
        ],
      },
      {
        titulo: "Inventário, plano e revisão",
        paragrafos: ["O inventário registra os perigos, a classificação e os critérios usados. O plano de ação define medidas, responsáveis, prazos e como a eficácia será aferida."],
        pontos: [
          "Priorize medidas na organização do trabalho antes das individuais.",
          "Consulte os trabalhadores e informe os resultados.",
          "Revise a avaliação no máximo a cada dois anos, ou antes, após mudanças relevantes ou incidentes.",
          "Guarde registros e evidências: é o que comprova a gestão em fiscalização ou perícia.",
        ],
      },
      {
        titulo: "Sigilo, ética e LGPD",
        paragrafos: [
          "Dados sobre saúde são sensíveis pela LGPD (art. 11). A pesquisa precisa ser anônima de verdade: sem vínculo entre resposta e pessoa, sem horário exato, com limite mínimo de respostas por grupo.",
          "O resultado nunca deve ser usado para punir equipes ou procurar quem respondeu. Casos individuais vão para o canal de escuta, atendido por psicólogo, fora do alcance do RH.",
        ],
      },
    ],
    avaliacao: [
      { pergunta: "Com a Portaria MTE 1.419/2024, os riscos psicossociais devem:", opcoes: ["Ficar fora do PGR", "Ser identificados, avaliados, registrados no inventário e tratados por plano de ação", "Ser tratados só pelo plano de saúde", "Ser avaliados por diagnóstico individual"], correta: 1, explicacao: "Eles entram no GRO como os demais riscos ocupacionais." },
      { pergunta: "Risco é:", opcoes: ["O mesmo que perigo", "A combinação da probabilidade de dano com a sua severidade", "O número de afastamentos", "A opinião da chefia"], correta: 1, explicacao: "Perigo é a fonte; risco combina probabilidade e severidade." },
      { pergunta: "Qual medida tem prioridade na hierarquia de controle?", opcoes: ["Palestra motivacional", "Ajuste da organização do trabalho, como metas e dimensionamento", "Aplicativo de meditação", "Advertência a quem reclama"], correta: 1, explicacao: "Medidas coletivas e organizacionais vêm antes das individuais." },
      { pergunta: "A avaliação de riscos deve ser revista:", opcoes: ["A cada cinco anos", "No máximo a cada dois anos ou após mudanças relevantes", "Só quando houver fiscalização", "Nunca, depois de assinada"], correta: 1, explicacao: "A NR-1 prevê revisão periódica e sempre que houver mudanças." },
      { pergunta: "Os resultados da pesquisa psicossocial podem ser usados para:", opcoes: ["Identificar quem respondeu negativamente", "Punir setores com resultado ruim", "Orientar medidas coletivas de prevenção", "Avaliar o desempenho individual"], correta: 2, explicacao: "O propósito é prevenir, sempre de forma agregada e sigilosa." },
    ],
  },
  {
    id: "SAUDE_MENTAL",
    titulo: "Saúde mental no trabalho: sinais, autocuidado e onde buscar ajuda",
    publico: "Todos os trabalhadores",
    cargaHoraria: 1,
    resumo: "Diferença entre estresse e esgotamento, sinais para observar em si e nos colegas e caminhos de apoio dentro e fora da empresa.",
    base: "OMS (CID-11, QD85), Guia MTE de Fatores Psicossociais (2025)",
    modulos: [
      {
        titulo: "Estresse e esgotamento",
        paragrafos: [
          "O estresse é uma reação natural a uma exigência. Ele passa a ser um problema quando é intenso e não tem fim. A síndrome de burnout, reconhecida pela OMS como fenômeno ocupacional (CID-11, QD85), resulta de estresse crônico no trabalho que não foi bem gerenciado.",
          "Os três sinais clássicos do burnout são exaustão, distanciamento ou cinismo em relação ao trabalho e queda na sensação de eficácia.",
        ],
      },
      {
        titulo: "Sinais para observar",
        paragrafos: ["Em você ou em colegas, preste atenção quando estes sinais duram semanas:"],
        pontos: [
          "Cansaço que não melhora com descanso, alterações no sono e no apetite.",
          "Irritabilidade, choro fácil, dificuldade de concentração.",
          "Afastamento das pessoas, perda de interesse por coisas de que gostava.",
          "Uso maior de álcool ou outras substâncias para aguentar a rotina.",
        ],
      },
      {
        titulo: "Cuidar de si sem carregar sozinho",
        paragrafos: [
          "Autocuidado ajuda: pausas curtas durante a jornada, sono regular, atividade física, limites para o celular de trabalho fora do horário e conversa com pessoas de confiança.",
          "Mas a causa do adoecimento muitas vezes está na organização do trabalho. Por isso, responder à pesquisa psicossocial com sinceridade é uma forma de cuidar de todos: é ela que mostra onde a empresa precisa mudar.",
        ],
      },
      {
        titulo: "Onde buscar ajuda",
        paragrafos: ["Pedir ajuda é um ato de cuidado, não de fraqueza."],
        pontos: [
          "Canal de escuta da empresa: o pedido vai direto para a clínica parceira e o RH não fica sabendo.",
          "Rede pública: Unidade Básica de Saúde e CAPS do seu município.",
          "CVV, 188, ligação gratuita, 24 horas, ou pelo site cvv.org.br.",
          "Em emergência: SAMU, 192.",
        ],
      },
    ],
    avaliacao: [
      { pergunta: "A síndrome de burnout é descrita pela OMS como:", opcoes: ["Uma doença hereditária", "Um fenômeno ocupacional ligado ao estresse crônico no trabalho", "Uma fraqueza de caráter", "Um tipo de preguiça"], correta: 1, explicacao: "A CID-11 (QD85) descreve o burnout como fenômeno ocupacional." },
      { pergunta: "Qual destes é um sinal de alerta quando dura semanas?", opcoes: ["Ficar cansado depois de um dia puxado", "Cansaço que não melhora com descanso e isolamento das pessoas", "Tirar férias", "Discordar do chefe uma vez"], correta: 1, explicacao: "A persistência e a combinação de sinais indicam necessidade de atenção." },
      { pergunta: "Ao pedir apoio pelo canal de escuta da empresa:", opcoes: ["O RH recebe o seu nome", "O pedido vai direto para a clínica parceira, sem passar pelo RH", "A chefia é avisada", "A resposta da pesquisa é identificada"], correta: 1, explicacao: "O canal de escuta é atendido pela clínica e não tem vínculo com a pesquisa." },
      { pergunta: "O número do CVV é:", opcoes: ["190", "188", "193", "100"], correta: 1, explicacao: "O CVV atende pelo 188, gratuitamente, 24 horas." },
      { pergunta: "Por que responder à pesquisa psicossocial com sinceridade?", opcoes: ["Para a empresa avaliar o seu desempenho", "Porque o resultado mostra onde a organização do trabalho precisa mudar", "Para escolher quem será promovido", "Não há motivo"], correta: 1, explicacao: "A pesquisa é anônima e orienta medidas coletivas." },
    ],
  },
];

export const cursoPorId = new Map(CURSOS.map((c) => [c.id, c]));
