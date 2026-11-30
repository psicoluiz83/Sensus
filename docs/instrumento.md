# Instrumento SENSUS-FPT-v1

Inventário Sensus de Fatores Psicossociais do Trabalho, versão 1.0. Os dados estão em `supabase/seed.sql`.

## Base normativa e técnica

| Fonte | Como foi usada |
|---|---|
| NR-1, capítulo 1.5 (Portaria MTE 1.419/2024) | Fatores psicossociais no GRO; conteúdo mínimo do inventário (1.5.7.3.2); plano de ação com aferição de eficácia; participação dos trabalhadores |
| Portaria MTE 765/2025 | Vigência do capítulo 1.5 com fatores psicossociais a partir de maio de 2026 (com fase inicial orientativa, segundo comunicados do MTE) |
| Guia de Informações sobre os Fatores de Riscos Psicossociais Relacionados ao Trabalho (MTE, 2025) | Os 13 fatores, em rol exemplificativo, são a espinha do instrumento; o quadro de consequências (transtorno mental, DORT) alimenta o campo `consequencias` |
| Perguntas e Respostas GRO/PGR (MTE, maio/2026) | Questionário não é obrigatório nem suficiente sozinho; resultado deve ser analisado tecnicamente e integrado à AEP (NR-17) e ao inventário; não há exigência de profissão específica |
| NR-17 | Integração com a Avaliação Ergonômica Preliminar e a AET |
| ISO 45003:2021 | Três categorias (organização do trabalho, fatores sociais, ambiente e tarefas perigosas); base das dimensões complementares |
| Lei 14.457/2022 e NR-5 | Assédio sexual e outras violências: canal de denúncias com anonimato e capacitação periódica, refletidos nas medidas da dimensão ASS |
| Convenção 190 da OIT | Conceito amplo de violência e assédio |

Ressalva: a rede desta sessão de desenvolvimento não abriu os PDFs oficiais do gov.br, então as referências acima foram conferidas por trechos de busca e publicações secundárias (CBIC, Portal da Indústria, Fundacentro, escritórios de advocacia). Antes do uso comercial, conferir no texto oficial a numeração dos itens da NR-1 e as definições literais do Guia.

## Por que itens originais
O COPSOQ é de uso livre, inclusive comercial, desde que se sigam as diretrizes da rede COPSOQ, sem alterar itens e usando a tradução validada. As versões brasileiras têm estruturas fatoriais divergentes entre estudos. O HSE Indicator Tool tem direitos da Coroa britânica. Para não depender de licença nem de uma tradução específica, o Sensus usa itens próprios, mapeados um a um nos fatores do Guia MTE. Se a clínica parceira preferir o COPSOQ, o modelo de dados aceita outro instrumento: basta cadastrar uma nova linha em `instrumentos`, com suas dimensões e itens.

## Estrutura

| Código | Dimensão | Fator do Guia MTE | Polaridade | Severidade-base | Itens |
|---|---|---|---|---|---|
| SOB | Sobrecarga de trabalho | Sobrecarga | risco | 3 | 5 |
| SUB | Subcarga de trabalho | Subcarga | risco | 2 | 4 |
| CON | Controle e autonomia | Baixo controle / falta de autonomia | proteção | 3 | 5 |
| PAP | Clareza de papel | Baixa clareza de papel | proteção | 2 | 4 |
| SUP | Suporte no trabalho | Falta de suporte | proteção | 3 | 5 |
| REC | Recompensas e reconhecimento | Baixas recompensas e reconhecimento | proteção | 3 | 4 |
| JUS | Justiça organizacional | Baixa justiça organizacional | proteção | 3 | 4 |
| MUD | Gestão de mudanças | Má gestão de mudanças organizacionais | proteção | 3 | 4 |
| REL | Relacionamentos no trabalho | Maus relacionamentos | risco | 3 | 4 |
| COM | Comunicação no trabalho | Difícil comunicação | proteção | 2 | 4 |
| ISO | Trabalho remoto e isolado (condicional) | Trabalho remoto e isolado | risco | 3 | 4 |
| EVT | Eventos violentos ou traumáticos | Eventos violentos ou traumáticos | risco | 5, crítica | 4 |
| ASS | Assédio e discriminação | Assédio de qualquer natureza | risco | 5, crítica | 6 |
| EMO | Exigências emocionais | complementar (ISO 45003) | risco | 3 | 4 |
| JOR | Jornada e conciliação trabalho-vida | complementar (ISO 45003) | risco | 3 | 4 |
| INS | Insegurança no trabalho | complementar (ISO 45003) | risco | 3 | 3 |
| ESG | Sinais de esgotamento e sofrimento | indicador de saúde, fora da matriz | risco | 4 | 5 |

Total: 73 itens, com 13 invertidos para reduzir a aquiescência. O tempo estimado de resposta fica entre 10 e 12 minutos.

## Escalas e período
- Dimensões gerais: últimos 6 meses, de 0 a 4 (Nunca, Raramente, Às vezes, Frequentemente, Sempre).
- EVT e ASS: últimos 12 meses, por ocorrência (Nunca, Uma vez, Algumas vezes, Mensalmente, Semanalmente ou mais). Qualquer relato acima de 5% do grupo gera alerta, mesmo com média baixa.
- ISO é condicional: só responde quem confirma a pergunta-filtro (teletrabalho ou trabalho isolado). O motor trata a dimensão com k e supressão próprios.

## Sem perguntas abertas nem dados demográficos
Texto livre e perfis (idade, sexo, cargo) permitem reidentificar pessoas em grupos pequenos. O Sensus não os coleta no questionário. A escuta qualitativa acontece pelos canais próprios: grupos focais e entrevistas coletivas (registradas em `registros_participacao`) e o canal de acolhimento da clínica.

## Limitações e próximos passos
1. Validade de conteúdo: submeter os itens à avaliação de juízes (psicólogos do trabalho) e calcular o IVC.
2. Estudo piloto: aplicar em uma amostra, verificar compreensão, análise fatorial confirmatória e alfa/ômega por dimensão.
3. Revisar severidades e cortes com o responsável técnico após o piloto.
4. Manter os resultados como triagem: a classificação final cabe à análise técnica do psicólogo, como exige o fluxo do sistema.
