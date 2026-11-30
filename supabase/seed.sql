-- =============================================================================
-- Sensus | Dados iniciais
-- ATENÇÃO: os enunciados abaixo são ILUSTRATIVOS, redigidos para testes.
-- Antes do uso real, substituir pelos itens da versão brasileira validada do
-- instrumento adotado (ex.: COPSOQ III), respeitando a licença e as orientações
-- de uso da rede COPSOQ, e revisar pesos de severidade com o responsável técnico.
-- =============================================================================

insert into parametros_globais (chave, valor, descricao) values
('matriz_risco', '{
  "faixas_probabilidade_media": [0.8, 1.6, 2.4, 3.2],
  "faixas_prevalencia_pct":     [10, 25, 40, 60],
  "limiar_exposicao_alta":      3.0,
  "faixas_nivel": {"BAIXO": [1, 4], "MEDIO": [5, 9], "ALTO": [10, 14], "CRITICO": [15, 25]},
  "cobertura_minima_itens":     0.5,
  "alerta_dimensao_critica_pct": 5
}', 'Critérios da matriz 5x5 usados pelo motor de risco'),
('k_anonimato_minimo', '5', 'Mínimo absoluto de respondentes por grupo exibido');

insert into planos (nome, descricao, preco_mensal, preco_por_colaborador, limite_colaboradores) values
('Essencial',   'Diagnóstico anual, inventário assinado e plano de ação', 0, 0, 100),
('Profissional','Inclui canal de escuta e reavaliações semestrais',       0, 0, 500),
('Corporativo', 'Sob proposta',                                            0, 0, null);

-- Dimensões do instrumento base
insert into questionarios_dimensoes (instrumento, codigo, nome_dimensao, polaridade, peso_severidade, dimensao_critica, ordem) values
('COPSOQ-III-BR', 'EQ',  'Exigências Quantitativas',             'NEGATIVA', 3, false,  1),
('COPSOQ-III-BR', 'RT',  'Ritmo de Trabalho',                    'NEGATIVA', 3, false,  2),
('COPSOQ-III-BR', 'EE',  'Exigências Emocionais',                'NEGATIVA', 3, false,  3),
('COPSOQ-III-BR', 'IT',  'Influência no Trabalho',               'POSITIVA', 2, false,  4),
('COPSOQ-III-BR', 'CP',  'Clareza de Papel',                     'POSITIVA', 2, false,  5),
('COPSOQ-III-BR', 'CFP', 'Conflito de Papel',                    'NEGATIVA', 3, false,  6),
('COPSOQ-III-BR', 'AS',  'Apoio Social de Colegas',              'POSITIVA', 3, false,  7),
('COPSOQ-III-BR', 'QL',  'Qualidade da Liderança',               'POSITIVA', 3, false,  8),
('COPSOQ-III-BR', 'RE',  'Reconhecimento',                       'POSITIVA', 2, false,  9),
('COPSOQ-III-BR', 'IN',  'Insegurança no Trabalho',              'NEGATIVA', 3, false, 10),
('COPSOQ-III-BR', 'CTF', 'Conflito Trabalho-Família',            'NEGATIVA', 3, false, 11),
('COPSOQ-III-BR', 'BO',  'Esgotamento (Burnout)',                'NEGATIVA', 4, false, 12),
('COPSOQ-III-BR', 'ASS', 'Assédio Moral e Sexual',               'NEGATIVA', 5, true,  13),
('COPSOQ-III-BR', 'VIO', 'Violência e Ameaças no Trabalho',      'NEGATIVA', 5, true,  14);

-- Itens ilustrativos (escala 0 = nunca ... 4 = sempre)
insert into perguntas (dimensao_id, ordem, texto_pergunta, invertida)
select d.id, x.ordem, x.texto, x.inv
from questionarios_dimensoes d
join (values
  ('EQ', 1, 'Meu volume de tarefas é maior do que consigo concluir no horário.', false),
  ('EQ', 2, 'Consigo dar conta das minhas tarefas sem precisar estender a jornada.', true),
  ('RT', 1, 'Preciso trabalhar em ritmo muito acelerado.', false),
  ('RT', 2, 'Tenho pausas suficientes ao longo do dia.', true),
  ('EE', 1, 'Meu trabalho me coloca em situações emocionalmente difíceis.', false),
  ('EE', 2, 'Preciso esconder meus sentimentos para fazer meu trabalho.', false),
  ('IT', 1, 'Posso opinar sobre a forma como meu trabalho é organizado.', false),
  ('IT', 2, 'Tenho autonomia para decidir a ordem das minhas tarefas.', false),
  ('CP', 1, 'Sei exatamente o que se espera de mim no trabalho.', false),
  ('CP', 2, 'As metas do meu setor são claras para mim.', false),
  ('CFP',1, 'Recebo pedidos contraditórios de pessoas diferentes.', false),
  ('CFP',2, 'Preciso fazer coisas que considero que deveriam ser feitas de outro modo.', false),
  ('AS', 1, 'Recebo ajuda dos colegas quando preciso.', false),
  ('AS', 2, 'Sinto-me isolado(a) da minha equipe.', true),
  ('QL', 1, 'Minha chefia imediata planeja bem o trabalho da equipe.', false),
  ('QL', 2, 'Minha chefia imediata trata as pessoas com respeito.', false),
  ('RE', 1, 'Meu trabalho é reconhecido pela organização.', false),
  ('RE', 2, 'Sou tratado(a) de forma justa no ambiente de trabalho.', false),
  ('IN', 1, 'Preocupo-me em perder meu emprego.', false),
  ('IN', 2, 'Preocupo-me com mudanças impostas nas minhas condições de trabalho.', false),
  ('CTF',1, 'O trabalho consome energia que eu gostaria de dedicar à vida pessoal.', false),
  ('CTF',2, 'Consigo conciliar bem o trabalho e a vida familiar.', true),
  ('BO', 1, 'Sinto-me esgotado(a) ao final do dia de trabalho.', false),
  ('BO', 2, 'Sinto-me física ou emocionalmente exausto(a).', false),
  ('ASS',1, 'Fui alvo de humilhações, ofensas ou intimidação no trabalho.', false),
  ('ASS',2, 'Recebi investidas ou comentários de natureza sexual indesejados no trabalho.', false),
  ('VIO',1, 'Fui alvo de ameaças ou agressões no trabalho.', false),
  ('VIO',2, 'Presenciei situações de violência no ambiente de trabalho.', false)
) as x(cod, ordem, texto, inv) on x.cod = d.codigo
where d.instrumento = 'COPSOQ-III-BR';
