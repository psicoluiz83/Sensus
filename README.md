# Sensus

Sistema de gestão de riscos psicossociais conforme a NR-1 (GRO e PGR): diagnóstico anônimo por questionário, matriz de risco 5x5, Inventário de Riscos validado e assinado por psicólogo da clínica parceira, plano de ação 5W2H com evidências e canal de escuta psicológica. Faz parte do ecossistema Sagitas.

## Identidade visual
Mesma base dos demais sistemas Sagitas: títulos em Manrope, texto em Inter, números em IBM Plex Mono, tema escuro como padrão com botão claro/escuro (chave `sagitas-tema` no `localStorage`). Cor de referência do Sensus: framboesa (`#B0457A` no tema claro, `#D0659A` no escuro). Tokens em `src/app/globals.css`.

## Stack
Next.js 15 (App Router), TypeScript, Tailwind CSS 4, Supabase (PostgreSQL, Auth, RLS e Storage), Recharts e Vitest.

## Estrutura e decisões
Ver `docs/arquitetura.md` (estrutura de pastas, perfis, decisões de sigilo e motor de risco).

## Comandos
| Comando | O que faz |
|---|---|
| `npm run dev` | servidor local |
| `npm run build` | build de produção |
| `npm test` | testes do motor de risco |
| `npm run typecheck` | checagem de tipos |
| `npm run test:rls` | testes de RLS e sigilo (exige `DATABASE_URL` de um banco descartável com o schema aplicado) |

## Banco de dados
Por enquanto, o Supabase compartilhado da Sagitas (projeto `xyqhwcanlmfbsifseqni`, o mesmo de Hórus, Aptus e Pleitus), com tudo isolado no schema `sensus` (tabelas, funções, tipos) e buckets prefixados (`sensus-evidencias`, `sensus-inventarios`). Nada é criado no `public`.
Situação em 30/11/2026: migração e seed aplicados no projeto `notus-laguna` (`xyqhwcanlmfbsifseqni`, sa-east-1), com 21 tabelas, todas com RLS, e `sensus` incluído nos schemas expostos da API (junto de `public` e `graphql_public`).
Pendente: cadastrar `SUPABASE_SERVICE_ROLE_KEY` na Vercel (Sensitive, produção e preview) quando o motor de consolidação for ao ar. A chave fica em Supabase > Project Settings > API Keys.
Novas migrações: aplicar pelo SQL Editor ou pela API de gerenciamento, sempre em transação.
Migração futura para projeto próprio: como o schema é autocontido, basta aplicar os mesmos arquivos no projeto novo, copiar os dados do schema `sensus` e trocar as variáveis na Vercel. Recomendado antes de dados reais em escala, por se tratar de dado sensível de saúde (LGPD, art. 11).

## Instrumento
`SENSUS-FPT-v1` (Inventário Sensus de Fatores Psicossociais do Trabalho): 73 itens originais em 17 dimensões. São os 13 fatores do Guia MTE (2025), 3 complementares da ISO 45003 (exigências emocionais, jornada e conciliação, insegurança) e 1 indicador de saúde (esgotamento), além de 23 medidas preventivas para o plano de ação. Detalhes e fundamentação em `docs/instrumento.md`.

## Publicação
Vercel, projeto `sensus` (time luiz-77be), integração Git com este repositório, domínio `sensus.sagitas.com.br`.

## Variáveis de ambiente
Ver `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` só no servidor; ela é usada pelo motor de consolidação e nunca vai ao navegador.

## Áreas do sistema (etapas 1, 2 e 4 do plano)
| Rota | Quem usa | O que faz |
|---|---|---|
| `/entrar`, `/redefinir` | todos | Login, criação de conta, recuperação de senha e verificação em duas etapas (TOTP) |
| `/app` | conta nova | Solicitação de acesso; a Sagitas aprova e define o perfil |
| `/app/admin` | Super Admin | Acessos, empresas, clínicas e usuários |
| `/app/empresa` | RH / SST | Painel, setores (com importação de planilha), campanhas (QR Code, cartazes, convites por WhatsApp, SMS e e-mail), plano de ação com evidências e Ciclo de Eficácia, pulsos com tendência, participação e Dossiê do Auditor |
| `/app/clinica` | Psicólogo | Fila, consolidação pelo motor, auditoria com ajuste justificado, PDF do inventário com SHA-256 e assinatura, canal de escuta |
| `/app/lider` | Liderança | Resultado agregado da própria equipe e ações práticas por fator |
| `/r/[token]` | trabalhador | Questionário acessível: 4 idiomas, leitura em voz alta, escala com ícones, letra maior, VLibras, modo tablet (`?modo=tablet`) |
| `/dossie/[token]` | auditor | Dossiê somente leitura, com prazo e registro de acesso |
| `/essencial` | ME e EPP | Avaliação preliminar gratuita (até 10 trabalhadores), sem login |
| `/demo` | visitante | Demonstração com dados no navegador, renovada às 23:59 |

O primeiro Super Admin é criado pela tabela `sensus.admins_pre_autorizados`, preenchida direto no banco (nunca no repositório): ao solicitar acesso, o e-mail listado vira Super Admin.

## Menu lateral, Jornada NR-1 e produtos complementares (migração 0004)
Todas as áreas (sistema e demonstração) usam menu lateral, com guia contextual em cada tela (por que importa, como fazer e base normativa). A página inicial do RH é a Jornada NR-1, com 11 etapas, situação calculada e próximo passo.

| Rota | Quem usa | O que faz |
|---|---|---|
| `/app/empresa/denuncias`, `/app/clinica/denuncias` | RH ou clínica (conforme a empresa escolher) | Canal de denúncias da Lei 14.457/2022: protocolo e senha, conversa com o denunciante, apuração e indicadores |
| `/app/empresa/escuta` | RH | Pedidos de apoio por mês, com supressão de contagens 1 e 2 |
| `/app/empresa/retorno`, `/app/clinica/retorno` | RH e clínica | Plano de retorno ao trabalho; observações clínicas só para a clínica |
| `/app/empresa/custos` | RH | Afastamentos agregados (espécie e grupo de CID), custo estimado, RAT × FAP |
| `/app/empresa/capacita` | RH | Sensus Capacita: 4 cursos com avaliação e certificado verificável |
| `/app/empresa/selo` | RH | Selo Sensus com critérios calculados no banco e página pública |
| `/app/empresa/integracoes` | RH | Exportação CSV e JSON e texto para o PGR |
| `/denuncia/[codigo]`, `/apoio/[codigo]`, `/capacita/[codigo]` | trabalhador | Páginas públicas pelo código da empresa |
| `/certificado/[codigo]`, `/selo/[codigo]` | qualquer pessoa | Verificação pública |

Testes da migração 0004: `supabase/tests/produtos.sql`.


