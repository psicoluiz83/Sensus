-- =============================================================================
-- Sensus | Dados iniciais
-- Instrumento SENSUS-FPT-v1: Inventário Sensus de Fatores Psicossociais do Trabalho
--
-- Construção: itens ORIGINAIS, redigidos para o Sensus a partir dos 13 fatores
-- exemplificados no Guia de Informações sobre os Fatores de Riscos Psicossociais
-- Relacionados ao Trabalho (MTE, 2025), complementados por categorias da
-- ISO 45003:2021 (exigências emocionais, conciliação trabalho-vida, insegurança)
-- e por um indicador de efeitos à saúde. Não reproduz itens de instrumentos
-- protegidos (COPSOQ, HSE-IT etc.).
--
-- Situação metodológica: instrumento de triagem com validade de conteúdo
-- fundamentada no Guia MTE. Ainda sem estudo psicométrico próprio (análise
-- fatorial, consistência interna). Pela NR-1 e pelas Perguntas e Respostas do
-- MTE (maio/2026), o questionário não basta sozinho: o resultado deve ser
-- analisado tecnicamente e integrado ao inventário de riscos e à AEP (NR-17).
-- =============================================================================
set search_path = sensus, extensions;

insert into instrumentos (codigo, nome, versao, descricao, periodo_referencia, instrucoes, fontes) values
('SENSUS-FPT-v1',
 'Inventário Sensus de Fatores Psicossociais do Trabalho',
 '1.0',
 'Questionário de triagem dos fatores de risco psicossociais relacionados ao trabalho, alinhado ao capítulo 1.5 da NR-1 e ao Guia MTE (2025).',
 'últimos 6 meses',
 'Responda pensando no seu trabalho nos últimos 6 meses. Não há respostas certas ou erradas. Suas respostas são anônimas: ninguém da empresa verá o que você respondeu, e os resultados só aparecem somados, em grupos de pelo menos 5 pessoas.',
 array[
   'NR-1, capítulo 1.5 (Portaria MTE 1.419/2024; vigência pela Portaria MTE 765/2025)',
   'Guia de Informações sobre os Fatores de Riscos Psicossociais Relacionados ao Trabalho (MTE, 2025)',
   'Manual de interpretação e aplicação do GRO da NR-1 e Perguntas e Respostas GRO/PGR (MTE, 2026)',
   'NR-17 (Avaliação Ergonômica Preliminar e AET)',
   'ISO 45003:2021',
   'Lei 14.457/2022 e NR-5 (prevenção do assédio sexual e outras formas de violência)',
   'Convenção 190 da OIT (violência e assédio no mundo do trabalho)'
 ]);

insert into parametros_globais (chave, valor, descricao) values
('matriz_risco', '{
  "faixas_probabilidade_media": [0.8, 1.6, 2.4, 3.2],
  "faixas_prevalencia_pct":     [10, 25, 40, 60],
  "limiar_exposicao_alta":      3.0,
  "faixas_nivel": {"BAIXO": [1, 4], "MEDIO": [5, 9], "ALTO": [10, 14], "CRITICO": [15, 25]},
  "cobertura_minima_itens":     0.5,
  "alerta_dimensao_critica_pct": 5,
  "alerta_indicador_saude_pct":  25,
  "limiar_dispersao":           1.2,
  "adesao_minima_pct":          50
}', 'Critérios da matriz 5x5 usados pelo motor de risco'),
('k_anonimato_minimo', '5', 'Mínimo absoluto de respondentes por grupo exibido');

insert into planos (nome, descricao, preco_mensal, preco_por_colaborador, limite_colaboradores) values
('Essencial',   'Diagnóstico anual, inventário assinado e plano de ação', 0, 0, 100),
('Profissional','Inclui canal de escuta e reavaliações semestrais',       0, 0, 500),
('Corporativo', 'Sob proposta',                                            0, 0, null);

-- -----------------------------------------------------------------------------
-- Dimensões
-- -----------------------------------------------------------------------------
insert into questionarios_dimensoes
  (instrumento, codigo, nome_dimensao, descricao, polaridade, peso_severidade, dimensao_critica, tipo,
   fator_guia_mte, consequencias, fundamentacao, rotulos_escala, periodo_referencia, pergunta_filtro, ordem)
values
('SENSUS-FPT-v1','SOB','Sobrecarga de trabalho',
 'Volume, ritmo e prazos acima da capacidade de execução na jornada.',
 'NEGATIVA',3,false,'FATOR_RISCO','Sobrecarga',
 array['Transtornos mentais relacionados ao trabalho','DORT','Fadiga e acidentes'],
 'Severidade 3: exposição continuada associa-se a adoecimento mental e osteomuscular, em geral reversível com intervenção organizacional.',
 default,null,null,1),
('SENSUS-FPT-v1','SUB','Subcarga de trabalho',
 'Tarefas insuficientes, monótonas ou abaixo das competências do trabalhador.',
 'NEGATIVA',2,false,'FATOR_RISCO','Subcarga',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 2: efeito predominantemente sobre motivação e bem-estar, com menor gravidade que a sobrecarga.',
 default,null,null,2),
('SENSUS-FPT-v1','CON','Controle e autonomia',
 'Margem de decisão sobre como, quando e em que ordem realizar o trabalho.',
 'POSITIVA',3,false,'FATOR_RISCO','Baixo controle no trabalho e falta de autonomia',
 array['Transtornos mentais relacionados ao trabalho','DORT'],
 'Severidade 3: baixo controle combinado a alta demanda é um dos preditores mais consistentes de adoecimento (modelo demanda-controle).',
 default,null,null,3),
('SENSUS-FPT-v1','PAP','Clareza de papel',
 'Conhecimento das responsabilidades, expectativas e critérios de avaliação.',
 'POSITIVA',2,false,'FATOR_RISCO','Baixa clareza de papel ou função',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 2: gera tensão e retrabalho; costuma responder bem a medidas administrativas.',
 default,null,null,4),
('SENSUS-FPT-v1','SUP','Suporte no trabalho',
 'Apoio da chefia e dos colegas, recursos, informações e capacitação.',
 'POSITIVA',3,false,'FATOR_RISCO','Falta de suporte ou apoio no trabalho',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 3: a ausência de suporte agrava o efeito dos demais fatores.',
 default,null,null,5),
('SENSUS-FPT-v1','REC','Recompensas e reconhecimento',
 'Equilíbrio entre esforço e retorno: reconhecimento, remuneração e perspectivas.',
 'POSITIVA',3,false,'FATOR_RISCO','Baixas recompensas e reconhecimento',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 3: o desequilíbrio esforço-recompensa associa-se a sofrimento psíquico e doenças cardiovasculares.',
 default,null,null,6),
('SENSUS-FPT-v1','JUS','Justiça organizacional',
 'Imparcialidade das regras, das decisões e do tratamento dado aos trabalhadores.',
 'POSITIVA',3,false,'FATOR_RISCO','Baixa justiça organizacional',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 3: percepção de injustiça associa-se a sofrimento, conflitos e afastamentos.',
 default,null,null,7),
('SENSUS-FPT-v1','MUD','Gestão de mudanças',
 'Comunicação, participação e preparo nas mudanças organizacionais.',
 'POSITIVA',3,false,'FATOR_RISCO','Má gestão de mudanças organizacionais',
 array['Transtornos mentais relacionados ao trabalho','DORT'],
 'Severidade 3: mudanças sem comunicação e preparo elevam insegurança, sobrecarga e conflitos.',
 default,null,null,8),
('SENSUS-FPT-v1','REL','Relacionamentos no trabalho',
 'Conflitos, falta de cooperação e tensão nas relações com colegas e chefias.',
 'NEGATIVA',3,false,'FATOR_RISCO','Maus relacionamentos no local de trabalho',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 3: conflitos persistentes podem evoluir para assédio quando não tratados.',
 default,null,null,9),
('SENSUS-FPT-v1','COM','Comunicação no trabalho',
 'Acesso a informações claras e possibilidade de comunicação durante o trabalho.',
 'POSITIVA',2,false,'FATOR_RISCO','Trabalho em condições de difícil comunicação',
 array['Transtornos mentais relacionados ao trabalho','Acidentes'],
 'Severidade 2, elevável pelo psicólogo quando a falha de comunicação afeta a segurança (ex.: trabalho em campo).',
 default,null,null,10),
('SENSUS-FPT-v1','ISO','Trabalho remoto e isolado',
 'Isolamento social e operacional, acesso a ajuda e limites entre trabalho e descanso.',
 'NEGATIVA',3,false,'FATOR_RISCO','Trabalho remoto e isolado',
 array['Transtornos mentais relacionados ao trabalho'],
 'Severidade 3: isolamento reduz o suporte social e a resposta a emergências.',
 default,null,
 'Você trabalha em teletrabalho ou sozinho(a), longe da equipe, em parte relevante da jornada?',11),
('SENSUS-FPT-v1','EVT','Eventos violentos ou traumáticos',
 'Agressões, assaltos, ameaças e exposição a acidentes graves ou mortes no trabalho.',
 'NEGATIVA',5,true,'FATOR_RISCO','Eventos violentos ou traumáticos',
 array['Transtornos mentais relacionados ao trabalho','Transtorno de estresse pós-traumático','Lesões'],
 'Severidade 5: risco de dano grave e potencialmente irreversível; qualquer relato gera alerta.',
 array['Nunca','Uma vez','Algumas vezes','Mensalmente','Semanalmente ou mais'],'últimos 12 meses',null,12),
('SENSUS-FPT-v1','ASS','Assédio e discriminação',
 'Assédio moral, assédio sexual e discriminação, sofridos ou presenciados.',
 'NEGATIVA',5,true,'FATOR_RISCO','Assédio de qualquer natureza',
 array['Transtornos mentais relacionados ao trabalho','Risco de autolesão','Afastamentos'],
 'Severidade 5: violação de direitos (Lei 14.457/2022, Convenção 190 da OIT); qualquer relato gera alerta e deve ser cruzado com o canal de denúncias.',
 array['Nunca','Uma vez','Algumas vezes','Mensalmente','Semanalmente ou mais'],'últimos 12 meses',null,13),
('SENSUS-FPT-v1','EMO','Exigências emocionais',
 'Contato com sofrimento, hostilidade ou conflito de terceiros e necessidade de controlar emoções.',
 'NEGATIVA',3,false,'FATOR_RISCO',null,
 array['Transtornos mentais relacionados ao trabalho','Esgotamento profissional'],
 'Dimensão complementar (ISO 45003). Severidade 3: típica de atendimento ao público, saúde, assistência social e segurança.',
 default,null,null,14),
('SENSUS-FPT-v1','JOR','Jornada e conciliação trabalho-vida',
 'Horários, turnos, descanso e interferência do trabalho na vida pessoal.',
 'NEGATIVA',3,false,'FATOR_RISCO',null,
 array['Transtornos mentais relacionados ao trabalho','Distúrbios do sono','Fadiga'],
 'Dimensão complementar (ISO 45003). Severidade 3.',
 default,null,null,15),
('SENSUS-FPT-v1','INS','Insegurança no trabalho',
 'Preocupação com perda do emprego ou mudanças indesejadas nas condições de trabalho.',
 'NEGATIVA',3,false,'FATOR_RISCO',null,
 array['Transtornos mentais relacionados ao trabalho'],
 'Dimensão complementar (ISO 45003). Severidade 3.',
 default,null,null,16),
('SENSUS-FPT-v1','ESG','Sinais de esgotamento e sofrimento',
 'Indicador de efeitos à saúde. Não é fator de risco nem diagnóstico: orienta a severidade e a priorização clínica.',
 'NEGATIVA',4,false,'INDICADOR_SAUDE',null,
 array[]::text[],
 'Indicador de efeito. Prevalência elevada sinaliza que os fatores já produzem dano e justifica revisão da severidade pelo psicólogo.',
 default,null,null,17);

-- -----------------------------------------------------------------------------
-- Itens (0 a 4). invertida = redigido no sentido oposto ao do construto.
-- -----------------------------------------------------------------------------
insert into perguntas (dimensao_id, codigo, ordem, texto_pergunta, invertida)
select d.id, x.cod || '.' || x.ordem, x.ordem, x.texto, x.inv
from questionarios_dimensoes d
join (values
  ('SOB',1,'O volume de trabalho que recebo é maior do que consigo realizar na jornada normal.',false),
  ('SOB',2,'Preciso trabalhar em ritmo acelerado para dar conta das tarefas.',false),
  ('SOB',3,'Faço horas extras, levo trabalho para casa ou deixo de fazer pausas para cumprir prazos.',false),
  ('SOB',4,'Os prazos que recebo são realistas para o que é pedido.',true),
  ('SOB',5,'Ao fim da jornada, fica trabalho importante sem fazer por falta de tempo.',false),

  ('SUB',1,'Passo boa parte da jornada sem ter o que fazer.',false),
  ('SUB',2,'Minhas tarefas são repetitivas e pouco aproveitam o que sei fazer.',false),
  ('SUB',3,'Sinto que minhas habilidades e minha formação são subaproveitadas.',false),
  ('SUB',4,'Tenho tarefas que me desafiam e me fazem aprender.',true),

  ('CON',1,'Posso decidir a ordem em que faço minhas tarefas.',false),
  ('CON',2,'Tenho influência sobre a forma como meu trabalho é feito.',false),
  ('CON',3,'Posso fazer uma pausa curta quando sinto necessidade.',false),
  ('CON',4,'Sou consultado(a) antes de decisões que afetam o meu trabalho.',false),
  ('CON',5,'Meu ritmo é imposto por máquinas, sistemas ou metas, sem margem para ajuste.',true),

  ('PAP',1,'Sei exatamente quais são as minhas responsabilidades.',false),
  ('PAP',2,'Sei o que se espera de mim e como meu desempenho é avaliado.',false),
  ('PAP',3,'Recebo orientações contraditórias de pessoas diferentes.',true),
  ('PAP',4,'Preciso assumir tarefas fora da minha função sem orientação clara.',true),

  ('SUP',1,'Quando preciso, recebo ajuda da minha chefia imediata.',false),
  ('SUP',2,'Quando preciso, recebo ajuda dos colegas.',false),
  ('SUP',3,'Tenho os recursos, ferramentas e informações necessários para fazer bem o meu trabalho.',false),
  ('SUP',4,'Recebo treinamento adequado para as tarefas que executo.',false),
  ('SUP',5,'Posso falar com a chefia sobre dificuldades no trabalho sem receio.',false),

  ('REC',1,'Meu trabalho é reconhecido e valorizado pela chefia.',false),
  ('REC',2,'Considero minha remuneração compatível com o trabalho que realizo.',false),
  ('REC',3,'Recebo retorno sobre o que faço bem, e não apenas sobre os erros.',false),
  ('REC',4,'Tenho perspectivas de crescimento ou desenvolvimento nesta organização.',false),

  ('JUS',1,'As decisões que afetam os trabalhadores são tomadas de forma justa.',false),
  ('JUS',2,'As regras valem igualmente para todos, sem favorecimentos.',false),
  ('JUS',3,'Reclamações e conflitos são tratados com imparcialidade.',false),
  ('JUS',4,'Recebo explicações claras sobre as decisões que me afetam.',false),

  ('MUD',1,'Sou informado(a) com antecedência sobre mudanças que afetam o meu trabalho.',false),
  ('MUD',2,'Os trabalhadores participam do planejamento das mudanças.',false),
  ('MUD',3,'Recebo tempo e treinamento para me adaptar a novos sistemas, processos ou metas.',false),
  ('MUD',4,'Mudanças importantes acontecem de repente e sem explicação.',true),

  ('REL',1,'Há conflitos ou desentendimentos frequentes na minha equipe.',false),
  ('REL',2,'Existe competição prejudicial ou falta de cooperação entre colegas.',false),
  ('REL',3,'Minha relação com a chefia imediata é tensa ou difícil.',false),
  ('REL',4,'Há respeito mútuo entre as pessoas do meu setor.',true),

  ('COM',1,'Recebo as informações de que preciso no tempo certo.',false),
  ('COM',2,'Consigo falar com colegas e chefia quando preciso, mesmo em turnos, plantões ou locais diferentes.',false),
  ('COM',3,'As informações importantes chegam de forma clara, sem versões contraditórias.',false),
  ('COM',4,'Ruído, distância, idioma ou falta de equipamentos dificultam a comunicação no meu trabalho.',true),

  ('ISO',1,'Sinto-me isolado(a) da equipe por trabalhar a distância ou sozinho(a).',false),
  ('ISO',2,'Em caso de problema ou emergência, sei que consigo ajuda rapidamente.',true),
  ('ISO',3,'Os limites entre horário de trabalho e de descanso ficam indefinidos.',false),
  ('ISO',4,'Sou procurado(a) por assuntos de trabalho fora do meu horário.',false),

  ('EVT',1,'Sofri agressão física ou ameaça de agressão no trabalho, de qualquer pessoa.',false),
  ('EVT',2,'Fui vítima de assalto, roubo ou outro ato violento durante o trabalho.',false),
  ('EVT',3,'Presenciei acidente grave, morte, violência ou outra situação traumática no trabalho.',false),
  ('EVT',4,'Fiquei exposto(a) a situações com risco de morte no exercício da função.',false),

  ('ASS',1,'Fui humilhado(a), ridicularizado(a) ou exposto(a) a constrangimento no trabalho.',false),
  ('ASS',2,'Fui alvo de gritos, ofensas, ameaças de demissão ou intimidação.',false),
  ('ASS',3,'Fui isolado(a), ignorado(a) ou tive tarefas retiradas sem justificativa, de forma repetida.',false),
  ('ASS',4,'Recebi comentários, contatos, convites ou propostas de natureza sexual que não desejava.',false),
  ('ASS',5,'Sofri discriminação por gênero, raça, idade, orientação sexual, religião, deficiência, nacionalidade ou outra condição.',false),
  ('ASS',6,'Presenciei colegas sendo alvo de humilhação, assédio ou discriminação.',false),

  ('EMO',1,'Meu trabalho me coloca em contato com sofrimento, conflitos ou agressividade de outras pessoas.',false),
  ('EMO',2,'Preciso esconder ou controlar minhas emoções para fazer o meu trabalho.',false),
  ('EMO',3,'Atendo pessoas insatisfeitas, exigentes ou hostis.',false),
  ('EMO',4,'Lido com situações que me deixam emocionalmente abalado(a).',false),

  ('JOR',1,'O trabalho consome energia que eu gostaria de dedicar à família e à vida pessoal.',false),
  ('JOR',2,'Meus horários dificultam compromissos familiares e sociais.',false),
  ('JOR',3,'Consigo descansar o suficiente entre uma jornada e outra.',true),
  ('JOR',4,'Turnos, plantões ou escalas prejudicam o meu sono.',false),

  ('INS',1,'Preocupo-me com a possibilidade de perder o emprego.',false),
  ('INS',2,'Preocupo-me com mudanças indesejadas de função, setor, horário ou salário.',false),
  ('INS',3,'Sinto que o meu vínculo de trabalho é instável.',false),

  ('ESG',1,'Sinto-me esgotado(a), física ou emocionalmente, ao final da jornada.',false),
  ('ESG',2,'Tenho dificuldade para dormir por causa de preocupações com o trabalho.',false),
  ('ESG',3,'Sinto-me irritado(a), ansioso(a) ou desanimado(a) por causa do trabalho.',false),
  ('ESG',4,'Penso em deixar o emprego por causa do desgaste que ele me causa.',false),
  ('ESG',5,'Tenho dores no corpo (costas, pescoço, braços, cabeça) que relaciono ao trabalho.',false)
) as x(cod, ordem, texto, inv) on x.cod = d.codigo
where d.instrumento = 'SENSUS-FPT-v1';

-- -----------------------------------------------------------------------------
-- Biblioteca de medidas de prevenção (ponto de partida para o 5W2H)
-- -----------------------------------------------------------------------------
insert into biblioteca_medidas (dimensao_id, hierarquia, titulo, descricao, indicador_eficacia, ordem)
select d.id, x.h::hierarquia_medida, x.titulo, x.descricao, x.ind, x.ordem
from questionarios_dimensoes d
join (values
  ('SOB','ORGANIZACIONAL','Dimensionar equipe e metas pela capacidade real','Revisar quadro, metas e prazos com base em dados de demanda e produtividade do setor, com participação dos trabalhadores.','Horas extras por trabalhador; % de metas revistas; nova medição da dimensão',1),
  ('SOB','ADMINISTRATIVA','Garantir pausas e limitar horas extras','Formalizar pausas, bloquear sobrejornada habitual e monitorar banco de horas.','Média mensal de horas extras; registros de pausa',2),
  ('SUB','ORGANIZACIONAL','Enriquecer e redistribuir tarefas','Rodízio de funções, projetos de melhoria e redistribuição de demanda entre setores.','Nova medição da dimensão; participação em projetos',1),
  ('CON','ORGANIZACIONAL','Ampliar a margem de decisão','Permitir que a equipe defina ordem de tarefas, forma de execução e pausas dentro de limites acordados.','Nova medição da dimensão',1),
  ('CON','ADMINISTRATIVA','Consulta prévia sobre mudanças no posto','Instituir rotina de consulta aos trabalhadores antes de alterar métodos, metas ou ferramentas.','Registros de consulta (registros_participacao)',2),
  ('PAP','ADMINISTRATIVA','Descrever funções e critérios de avaliação','Atualizar descrição de cargos, responsabilidades e critérios de desempenho, e apresentá-los à equipe.','% de cargos com descrição atualizada; nova medição',1),
  ('SUP','ORGANIZACIONAL','Fortalecer o apoio da liderança','Reuniões periódicas individuais e de equipe, com canal aberto para dificuldades.','Frequência de reuniões; nova medição da dimensão',1),
  ('SUP','ADMINISTRATIVA','Capacitar lideranças em gestão de pessoas e saúde mental','Formação de chefias em comunicação, feedback e identificação de sofrimento no trabalho.','% de lideranças capacitadas',2),
  ('REC','ORGANIZACIONAL','Política de reconhecimento e desenvolvimento','Critérios transparentes de reconhecimento, progressão e desenvolvimento profissional.','Nova medição; rotatividade voluntária',1),
  ('JUS','ADMINISTRATIVA','Regras transparentes e instância de recurso','Publicar critérios de decisões (escalas, promoções, avaliações) e criar via para contestação.','Reclamações registradas e resolvidas; nova medição',1),
  ('MUD','ORGANIZACIONAL','Protocolo de gestão de mudanças','Comunicar com antecedência, envolver trabalhadores no planejamento, prever transição e treinamento.','% de mudanças com plano de comunicação; nova medição',1),
  ('REL','ADMINISTRATIVA','Mediação de conflitos','Procedimento de mediação com profissional capacitado e acompanhamento dos casos.','Conflitos mediados; nova medição da dimensão',1),
  ('REL','ORGANIZACIONAL','Pactos de convivência da equipe','Construção coletiva de acordos de convivência e cooperação.','Nova medição da dimensão',2),
  ('COM','ORGANIZACIONAL','Canais e rotinas de comunicação','Definir canais oficiais, passagem de turno estruturada e meios de contato em campo.','Falhas de comunicação registradas; nova medição',1),
  ('ISO','ORGANIZACIONAL','Contato regular e direito à desconexão','Agenda de contato com a equipe, política de horários de contato e protocolo de emergência para trabalho isolado.','Nova medição; incidentes sem resposta',1),
  ('EVT','ELIMINACAO','Reduzir exposição a situações violentas','Rever processos de atendimento, manuseio de valores e trabalho noturno; controle de acesso.','Ocorrências registradas',1),
  ('EVT','ADMINISTRATIVA','Protocolo pós-incidente e apoio psicológico','Acolhimento imediato, encaminhamento e acompanhamento de trabalhadores expostos a eventos traumáticos.','Tempo até o primeiro acolhimento; casos acompanhados',2),
  ('ASS','ADMINISTRATIVA','Política de prevenção ao assédio e canal de denúncias','Política formal, canal com garantia de anonimato e procedimento de apuração (Lei 14.457/2022, NR-5).','Denúncias recebidas e apuradas; prazo médio de apuração',1),
  ('ASS','ADMINISTRATIVA','Capacitação anual sobre assédio e violência','Ações de capacitação e sensibilização para todos os níveis hierárquicos, com a CIPA.','% de trabalhadores capacitados no ano',2),
  ('EMO','ORGANIZACIONAL','Suporte para trabalho emocionalmente exigente','Supervisão técnica, rodízio em atendimentos difíceis e protocolos para situações de agressividade.','Nova medição; afastamentos',1),
  ('JOR','ORGANIZACIONAL','Revisar escalas e turnos','Respeitar intervalos de descanso, limitar trocas de última hora e considerar preferências na escala.','Violações de interjornada; nova medição',1),
  ('INS','ADMINISTRATIVA','Comunicação transparente sobre o futuro da organização','Informar periodicamente a situação e os planos que afetam o emprego, evitando boatos.','Nova medição da dimensão',1),
  ('ESG','INDIVIDUAL','Acolhimento e encaminhamento','Divulgar o canal de escuta psicológica e a rede de cuidado (SUS, CAPS, plano de saúde).','Pedidos de acolhimento; encaminhamentos',1)
) as x(cod, h, titulo, descricao, ind, ordem) on x.cod = d.codigo
where d.instrumento = 'SENSUS-FPT-v1';
