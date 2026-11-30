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
