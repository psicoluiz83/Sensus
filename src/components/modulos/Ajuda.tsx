"use client";

import { useState } from "react";
import { ChevronDown, MessageCircle, Search } from "lucide-react";
import { Cartao } from "@/components/ui";

type Perfil = "empresa" | "clinica" | "lider" | "admin";

const FAQ: { p: string; r: string; perfis: Perfil[] }[] = [
  { p: "O que cada plano inclui?", r: "O Base cobre o essencial da NR-1: setores, coleta, inventário assinado, plano de ação, participação e canal de escuta. O Profissional acrescenta canal de denúncias, pulsos de eficácia, dossiê do auditor, cursos, painel da liderança e integração com o PGR. O Integral acrescenta custo e previdência, retorno ao trabalho e Selo Sensus. Veja em Meu plano ou na página de planos.", perfis: ["empresa", "lider", "admin"] },
  { p: "Por onde começo?", r: "Siga a Jornada NR-1, na página inicial. Ela mostra o próximo passo e explica o motivo de cada etapa: setores, consulta prévia, campanha, análise clínica, plano de ação, canais, capacitação, eficácia, comunicação e documentação.", perfis: ["empresa"] },
  { p: "A empresa consegue saber quem respondeu ou o que cada pessoa respondeu?", r: "Não. O link ou QR Code não guarda identidade, a resposta é gravada sem horário e com um código aleatório sem relação com o convite, e os resultados só aparecem em grupos de pelo menos 5 pessoas. Setores menores são agrupados automaticamente. Nem a Sagitas consegue ligar uma resposta a uma pessoa.", perfis: ["empresa", "clinica", "lider", "admin"] },
  { p: "Qual adesão é suficiente?", r: "Não há percentual na norma. Recomendamos 50% ou mais em cada setor: abaixo disso, o resultado fica menos representativo e mais setores são agrupados. A consulta prévia com a CIPA e as lideranças é o que mais aumenta a adesão.", perfis: ["empresa"] },
  { p: "Quanto tempo a coleta deve durar?", r: "Entre 10 e 20 dias costuma bastar. Use os cartazes com QR Code nos locais de passagem, convites por WhatsApp ou e-mail e, onde houver pouca conectividade, o modo totem em tablet.", perfis: ["empresa"] },
  { p: "Por que o inventário precisa ser assinado por psicólogo?", r: "A NR-1 não exige uma profissão específica, mas os fatores psicossociais envolvem conhecimento técnico de saúde mental do trabalho. A validação pelo psicólogo da clínica parceira dá segurança técnica à classificação e é a melhor defesa em fiscalização, perícia ou ação trabalhista.", perfis: ["empresa", "clinica"] },
  { p: "Como funciona o canal de denúncias?", r: "Quem denuncia não se identifica: recebe protocolo e senha para acompanhar e conversar com quem apura. A empresa escolhe se a apuração fica com a clínica parceira (recomendado) ou com uma comissão interna. Quando a clínica opera, o RH vê só indicadores, sem relatos.", perfis: ["empresa", "clinica"] },
  { p: "O RH vê os pedidos de apoio psicológico?", r: "Não. O pedido vai direto para a clínica. O RH vê apenas o número de pedidos por mês, e meses com 1 ou 2 pedidos aparecem zerados para não permitir identificação.", perfis: ["empresa", "clinica", "lider"] },
  { p: "O que lançar no painel de custos?", r: "Somente totais mensais de afastamento por espécie (atestado, B31, B91) e grupo de CID (F, M ou outros). Nunca nomes ou CID completo. Com folha, RAT e FAP, o painel estima o custo direto e o efeito dos afastamentos acidentários na contribuição previdenciária.", perfis: ["empresa"] },
  { p: "Como provo que as ações funcionaram?", r: "Conclua a ação, anexe a evidência e, após cerca de 90 dias, rode um pulso curto com o setor sobre o mesmo fator. O Sensus compara com a linha de base e classifica a ação como eficaz, parcialmente eficaz ou ineficaz.", perfis: ["empresa"] },
  { p: "Quando revisar a avaliação?", r: "No máximo a cada dois anos, ou antes se houver mudanças na organização do trabalho, reestruturação, incidentes graves ou se o plano de ação se mostrar ineficaz.", perfis: ["empresa", "clinica"] },
  { p: "Quando devo ajustar a classificação calculada?", r: "Quando a análise técnica indicar que o número não traduz o risco real: por exemplo, poucos relatos de um fator muito grave, contexto conhecido pela clínica, ou dispersão alta no grupo. Todo ajuste exige justificativa de pelo menos 20 caracteres e fica registrado na trilha de auditoria.", perfis: ["clinica"] },
  { p: "O assistente de redação envia dados para alguma IA externa?", r: "Não. O rascunho é montado no próprio navegador a partir dos resultados agregados, com regras fixas. Ele serve de ponto de partida: revise, complete com sua análise qualitativa e só então assine.", perfis: ["clinica"] },
  { p: "Como conduzir um retorno ao trabalho?", r: "O RH encaminha o retorno com a data e os combinados propostos, sem diagnóstico. A clínica entra em contato, registra os acompanhamentos (que só ela vê) e ajusta os combinados de trabalho, que o RH acompanha.", perfis: ["empresa", "clinica"] },
  { p: "O que eu, como liderança, vejo da minha equipe?", r: "Apenas o resultado agregado do seu setor, quando ele tem pelo menos 5 respostas, e sugestões de ações práticas para cada fator. Nunca respostas individuais.", perfis: ["lider"] },
  { p: "Como libero acesso a novas pessoas?", r: "A pessoa cria a conta em Entrar e envia a solicitação. O Super Admin aprova em Solicitações de acesso, definindo o perfil e o vínculo com a empresa ou clínica.", perfis: ["admin"] },
];

const GLOSSARIO: [string, string][] = [
  ["GRO", "Gerenciamento de Riscos Ocupacionais: o processo contínuo de identificar perigos, avaliar e controlar riscos (NR-1, 1.5)."],
  ["PGR", "Programa de Gerenciamento de Riscos: os documentos do GRO, com inventário de riscos e plano de ação."],
  ["GHE", "Grupo Homogêneo de Exposição: trabalhadores com exposição semelhante. No Sensus, cada setor cadastrado é um GHE."],
  ["Fator de risco psicossocial", "Aspecto da organização, do conteúdo ou das relações de trabalho com potencial de causar dano à saúde, como sobrecarga, falta de apoio ou assédio."],
  ["Probabilidade × severidade", "O risco combina a chance de dano (medida pela exposição relatada) com a gravidade do dano possível (peso do fator). Resultado de 1 a 25."],
  ["Anonimato k ≥ 5", "Nenhum resultado é mostrado para grupos com menos de 5 respondentes. Grupos pequenos são somados a outros."],
  ["Pulso", "Questionário curto, só com alguns fatores, para acompanhar tendência ou aferir a eficácia de uma ação."],
  ["FAP", "Fator Acidentário de Prevenção: multiplicador de 0,5 a 2,0 sobre a alíquota RAT, calculado pela Previdência a partir dos benefícios acidentários da empresa."],
  ["B31 e B91", "Espécies de auxílio por incapacidade: B31 previdenciário (comum) e B91 acidentário (relacionado ao trabalho)."],
];

const NORMAS: [string, string][] = [
  ["NR-1 (Portaria MTE 1.419/2024)", "Inclui os fatores de risco psicossociais no GRO e no PGR."],
  ["Guia MTE de Fatores de Riscos Psicossociais (2025)", "Lista os 13 fatores e orienta a avaliação."],
  ["Lei 14.457/2022, art. 23", "Canal de denúncias, regras de conduta e capacitação anual contra assédio e violência."],
  ["ISO 45003:2021", "Diretrizes para a gestão de riscos psicossociais em sistemas de SST."],
  ["LGPD (Lei 13.709/2018), art. 11", "Tratamento de dados pessoais sensíveis, como os de saúde."],
  ["Resolução CFP 06/2019 e 01/2009", "Elaboração de documentos e registro documental pelo psicólogo."],
];

export function CentralAjuda({ perfil }: { perfil: Perfil }) {
  const [busca, setBusca] = useState("");
  const [aberta, setAberta] = useState<number | null>(0);
  const q = busca.trim().toLowerCase();
  const itens = FAQ.filter((f) => f.perfis.includes(perfil) && (!q || (f.p + f.r).toLowerCase().includes(q)));

  return (
    <div className="space-y-6">
      <label className="relative block">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar dúvida (ex.: anonimato, denúncia, FAP)" className="w-full rounded-full border border-line bg-surface py-3 pl-11 pr-4 text-sm" />
      </label>
      <Cartao titulo="Perguntas frequentes">
        {itens.length === 0 ? <p className="text-sm text-muted">Nada encontrado. Fale com a gente pelo WhatsApp abaixo.</p> : (
          <ul className="divide-y divide-[var(--line)]">
            {itens.map((f, i) => (
              <li key={f.p}>
                <button type="button" onClick={() => setAberta(aberta === i ? null : i)} aria-expanded={aberta === i} className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-semibold">
                  {f.p}<ChevronDown size={16} className="shrink-0 text-muted transition-transform" style={{ transform: aberta === i ? "rotate(180deg)" : undefined }} />
                </button>
                {aberta === i && <p className="pb-4 text-sm text-muted">{f.r}</p>}
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao titulo="Glossário">
          <dl className="space-y-3 text-sm">{GLOSSARIO.map(([t, d]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="text-muted">{d}</dd></div>)}</dl>
        </Cartao>
        <Cartao titulo="Base normativa">
          <dl className="space-y-3 text-sm">{NORMAS.map(([t, d]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="text-muted">{d}</dd></div>)}</dl>
        </Cartao>
      </div>
      <Cartao>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span><b>Precisa de ajuda com o sistema?</b><span className="block text-muted">Suporte Sagitas em dias úteis, das 8h às 18h.</span></span>
          <a href="https://wa.me/5548920021874" target="_blank" rel="noopener" className="btn text-sm"><MessageCircle size={16} /> Falar pelo WhatsApp</a>
        </div>
      </Cartao>
    </div>
  );
}
