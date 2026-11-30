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
Supabase, projeto próprio (a criar), região São Paulo (`sa-east-1`). Por tratar dados sensíveis de saúde (LGPD, art. 11), o Sensus não deve compartilhar o projeto `xyqhwcanlmfbsifseqni` usado por Hórus, Aptus e Pleitus.
Ordem de aplicação: `supabase/migrations/*.sql` e depois `supabase/seed.sql`.

## Publicação
Vercel, projeto `sensus` (a criar), domínio previsto `sensus.sagitas.com.br`.

## Variáveis de ambiente
Ver `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` só no servidor; ela é usada pelo motor de consolidação e nunca vai ao navegador.
