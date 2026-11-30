# Sensus: arquitetura

Plataforma SaaS B2B2B de gestão de riscos psicossociais (NR-1, capítulo 1.5, GRO e PGR), no modelo software mais clínica parceira. Este documento registra a estrutura de pastas, as decisões de desenho e o que já está implementado.

## 1. Estrutura de pastas

Legenda: ✅ implementado nesta etapa, ◻ planejado.

```
sensus/
├── docs/
│   └── arquitetura.md                     ✅ este documento
├── public/
│   └── fonts/                             ✅ Manrope, Inter, IBM Plex Mono (as mesmas do site Sagitas)
├── supabase/
│   ├── migrations/
│   │   └── 20261130000001_schema_inicial.sql  ✅ tabelas, índices, gatilhos, RPCs, RLS e storage
│   ├── seed.sql                           ✅ parâmetros da matriz, planos, dimensões e itens ilustrativos
│   └── tests/
│       └── rls_sigilo.sql                 ✅ 12 testes de isolamento, sigilo e workflow
├── src/
│   ├── app/
│   │   ├── layout.tsx                     ✅ tema escuro padrão, script anti-piscada
│   │   ├── page.tsx                       ✅ página inicial
│   │   ├── globals.css                    ✅ tokens Sagitas + cor framboesa do Sensus
│   │   ├── (auth)/entrar/                 ◻ login (Supabase Auth, MFA para gestão)
│   │   ├── admin/                         ◻ SUPER_ADMIN
│   │   │   ├── clinicas/                  ◻ cadastro de clínicas parceiras
│   │   │   ├── empresas/                  ◻ tenants, plano, vínculo com clínica
│   │   │   ├── planos/                    ◻ planos e faturamento
│   │   │   └── instrumentos/              ◻ dimensões, pesos e itens
│   │   ├── clinica/                       ◻ PSICOLOGO (backoffice clínico)
│   │   │   ├── fila/                      ◻ empresas aguardando revisão
│   │   │   ├── campanhas/[id]/auditoria/  ◻ ajuste de P e S com justificativa e parecer
│   │   │   ├── campanhas/[id]/inventario/ ◻ prévia do PDF e assinatura
│   │   │   └── acolhimento/               ◻ canal de escuta (exclusivo da clínica)
│   │   ├── empresa/                       ◻ GESTOR_RH
│   │   │   ├── painel/                    ◻ adesão, matriz 5x5, radar por dimensão
│   │   │   ├── ghes/                      ◻ setores e hierarquia
│   │   │   ├── campanhas/                 ◻ criação, convites e QR Code
│   │   │   ├── plano-acao/                ◻ Kanban 5W2H com evidências
│   │   │   └── documentos/                ◻ inventários assinados
│   │   ├── r/[token]/                     ◻ colaborador: termo LGPD, questionário progressivo
│   │   ├── apoio/[codigo]/                ◻ colaborador: pedido de escuta psicológica
│   │   └── api/
│   │       ├── campanhas/[id]/consolidar/ ◻ roda o motor (service role) e grava a consolidação
│   │       └── inventarios/[id]/pdf/      ◻ gera o PDF do inventário
│   ├── components/
│   │   ├── BotaoTema.tsx                  ✅ alternância claro/escuro (chave sagitas-tema)
│   │   ├── ui/                            ◻ shadcn/ui
│   │   ├── graficos/                      ◻ MatrizRisco5x5, RadarDimensoes (Recharts)
│   │   ├── kanban/                        ◻ quadro do plano de ação
│   │   └── colaborador/                   ◻ BotaoApoioFixo, ModalAcolhimento, Likert
│   ├── lib/
│   │   ├── risco/                         ✅ motor de cálculo (puro, sem dependências)
│   │   │   ├── tipos.ts
│   │   │   ├── criterios.ts               ✅ matriz 5x5 e faixas
│   │   │   ├── anonimato.ts               ✅ k-anonimato hierárquico + supressão complementar
│   │   │   ├── motor.ts                   ✅ inversão, escores, P x S, alertas, ajuste clínico
│   │   │   └── motor.test.ts              ✅ 18 testes (Vitest)
│   │   ├── supabase/                      ✅ clientes navegador, servidor e serviço
│   │   ├── pdf/                           ◻ Inventário de Riscos Psicossociais
│   │   └── tokens/                        ◻ geração de token de convite e QR Code
│   └── middleware.ts                      ◻ sessão e roteamento por papel
├── next.config.ts                         ✅ CSP e cabeçalhos de segurança
├── package.json, tsconfig.json, vitest.config.ts, postcss.config.mjs
└── .env.example
```

## 2. Perfis e fronteiras de acesso

| Perfil | Lê | Escreve | Nunca acessa |
|---|---|---|---|
| SUPER_ADMIN | empresas, clínicas, planos, instrumentos, avaliações, inventários | cadastros globais, papéis | respostas brutas, acolhimento |
| PSICOLOGO | empresas da sua clínica, respostas brutas, avaliações, inventários, acolhimento | ajuste de P e S, parecer, assinatura, acolhimento | empresas de outras clínicas |
| GESTOR_RH | sua empresa, avaliações consolidadas (n ≥ k), adesão agregada, inventário assinado | GHEs, campanhas, convites, plano de ação, evidências | respostas brutas, quem respondeu, acolhimento, inventário não assinado |
| Colaborador | o próprio questionário | respostas (via RPC) e pedido de apoio | qualquer dado de outra pessoa |

O colaborador não tem conta. O acesso é por token de uso único (convite) ou por link coletivo do GHE (QR Code), sempre via funções `SECURITY DEFINER` (`abrir_questionario`, `registrar_respostas`, `solicitar_acolhimento`).

## 3. Decisões de sigilo (LGPD art. 11 e Código de Ética do Psicólogo)

1. **Convite sem rastro.** O banco guarda só o SHA-256 do token. Ao responder, o hash é apagado e fica apenas a data de uso. A resposta recebe um `token_anonimo` novo, gerado no envio, sem relação com o convite.
2. **Sem horário.** `respostas_anonimas.created_at` e `convites_disparo.utilizado_em` são do tipo `date`. Com horário, bastaria cruzar "quem abriu o convite às 14h03" com "respostas gravadas às 14h03".
3. **RH não sabe quem respondeu.** A coluna `utilizado_em` não tem privilégio de leitura para o perfil autenticado. A adesão chega ao RH só como contagem por GHE (`adesao_campanha`).
4. **k-anonimato em duas camadas.** O motor TypeScript só emite grupos com n ≥ k, e o gatilho `avaliacao_valida_k` recusa qualquer gravação abaixo disso, mesmo com service role. O k é por empresa, com piso fixo de 5.
5. **Ataque por diferença.** Publicar "Geral empresa" e todos os setores menos um revelaria o setor omitido. O motor faz supressão complementar: o resíduo agrupado também precisa ter n ≥ k, senão o menor grupo publicado é absorvido. A saída é sempre uma partição de grupos com n ≥ k.
6. **Acolhimento separado da pesquisa.** O pedido de apoio usa o `codigo_acolhimento` da empresa, não o token do questionário, e não guarda campanha nem GHE. Só o psicólogo da clínica vinculada lê.
7. **Documento imutável.** Depois de `VALIDADO_E_ASSINADO`, avaliações e inventário ficam travados por gatilho; o único caminho é revogar e gerar nova versão. O PDF no storage não tem política de update nem delete.

## 4. Motor de risco

Fluxo: respostas brutas → exposição por item → escore individual por dimensão → agrupamento anônimo → classificação por grupo e dimensão.

1. **Exposição por item (0 a 4).** Item invertido: `4 - v`. Dimensão de proteção (Apoio Social, Clareza de Papel, Liderança etc.): `4 - construto`. Depois disso, escore alto sempre significa mais exposição.
2. **Escore individual.** Média dos itens da dimensão, desde que a pessoa tenha respondido ao menos 50% deles.
3. **Probabilidade (1 a 5).** Maior classe entre a média do grupo (cortes 0,8 / 1,6 / 2,4 / 3,2) e a prevalência de pessoas em exposição alta, escore ≥ 3 (cortes 10% / 25% / 40% / 60%). A prevalência impede que um subgrupo muito exposto seja diluído pela média.
4. **Severidade (1 a 5).** Peso da dimensão parametrizado no instrumento (ex.: assédio e violência = 5), ajustável pelo psicólogo com justificativa.
5. **Nível.** P × S: 1-4 BAIXO, 5-9 MÉDIO, 10-14 ALTO, 15-25 CRÍTICO.
6. **Alertas.** Relato em dimensão crítica (≥ 5% com algum relato), grupo polarizado (desvio-padrão > 1,2), baixa adesão (< 50%) e resultado agrupado.

Todos os cortes estão em `parametros_globais.matriz_risco` e em `CRITERIOS_PADRAO`, para revisão do responsável técnico. São parâmetros iniciais de trabalho e não substituem a validação metodológica do instrumento escolhido.

## 5. Pendências conhecidas

- Os itens do `seed.sql` são ilustrativos. É preciso carregar a versão brasileira validada do instrumento e conferir a licença de uso.
- A assinatura atual registra CRP, nome, data e SHA-256 do PDF. Assinatura ICP-Brasil (padrão PAdES) fica para a fase do gerador de PDF.
- O formulário do colaborador deve exigir todos os itens de cada dimensão. O motor aplica k também por dimensão, mas respostas parciais em grupos pequenos ainda merecem revisão antes de liberar respostas opcionais.
- Conferir no texto vigente da NR-1 e nos guias do MTE os prazos de revisão e o que é aceito como evidência.
