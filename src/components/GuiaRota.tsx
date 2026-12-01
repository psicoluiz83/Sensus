"use client";

import { usePathname } from "next/navigation";
import { Orientacao } from "./Orientacao";

interface Guia { porque: string; passos: string[]; norma?: string; dica?: string }

/** Orientação de cada tela, escolhida pela rota (vale para /app e /demo). */
const GUIAS: Record<string, Guia> = {
  "empresa/setores": {
    porque: "Os setores (GHEs) são a base de tudo: definem como a pesquisa é distribuída, como os resultados são agrupados e como o inventário descreve o trabalho real.",
    passos: ["Cadastre cada setor com o número de trabalhadores ativos.", "Descreva as atividades, os processos e o ambiente de trabalho.", "Informe as medidas de prevenção que já existem.", "Use setores-pai para hierarquia (unidade, área, equipe), o que ajuda o agrupamento automático."],
    norma: "NR-1, 1.5.7.3.2, alínea a (caracterização dos processos e ambientes)",
    dica: "Tem muitos setores? Importe uma planilha com nome, total de trabalhadores e descrição.",
  },
  "empresa/campanhas": {
    porque: "A campanha é a coleta anônima da percepção dos trabalhadores, que identifica os perigos psicossociais de cada setor.",
    passos: ["Antes de abrir, registre a consulta prévia com a CIPA e as lideranças.", "Crie a campanha com datas de início e fim (10 a 20 dias).", "Imprima os cartazes com QR Code por setor e envie convites por WhatsApp, SMS ou e-mail.", "Acompanhe a adesão por setor e reforce onde estiver abaixo de 50%.", "Encerre a coleta para liberar a análise da clínica."],
    norma: "NR-1, 1.5.4.3 (identificação de perigos) e 1.5.3.3 (consulta aos trabalhadores)",
    dica: "Em locais com pouca internet, use o modo totem em tablet, com o link do setor terminado em ?modo=tablet.",
  },
  "empresa/resultados": {
    porque: "Os resultados mostram onde está o risco e qual o nível, para orientar as prioridades do plano de ação.",
    passos: ["Comece pela matriz 5x5: o canto superior direito concentra os riscos críticos.", "Use o perfil por fator para comparar cada grupo com a média da empresa.", "Observe os alertas: relatos de assédio ou violência pedem ação imediata, independentemente do nível.", "Os resultados só valem para o PGR depois da assinatura do psicólogo."],
    norma: "NR-1, 1.5.4.4 (avaliação e classificação dos riscos)",
  },
  "empresa/pulsos": {
    porque: "Pulsos são avaliações curtas que mostram a tendência dos fatores entre uma avaliação completa e outra e comprovam se as ações funcionaram.",
    passos: ["Escolha poucos fatores (até 4) e os setores-alvo.", "Para aferir uma ação, crie o pulso de eficácia a partir do plano, cerca de 90 dias após a conclusão.", "Compare com a linha de base e registre o resultado."],
    norma: "NR-1, 1.5.5.3 (acompanhamento das medidas)",
  },
  "empresa/plano": {
    porque: "O plano de ação é o que transforma o diagnóstico em prevenção, e é o principal item verificado pela fiscalização.",
    passos: ["Clique nos riscos sugeridos para criar a ação já preenchida com a medida recomendada.", "Defina o responsável, o prazo e como a eficácia será medida.", "Priorize medidas na organização do trabalho (metas, dimensionamento, processos) antes das individuais.", "Ao concluir, anexe a evidência (lista de presença, procedimento, foto, ata)."],
    norma: "NR-1, 1.5.5.2 (plano de ação) e 1.5.5.1 (medidas de prevenção)",
  },
  "empresa/participacao": {
    porque: "A participação dos trabalhadores é exigida em todo o ciclo e é o que dá legitimidade ao processo.",
    passos: ["Registre a consulta prévia antes da coleta.", "Registre reuniões da CIPA, grupos focais e treinamentos.", "Depois da assinatura, registre a comunicação dos resultados e do plano.", "Anexe atas, listas de presença ou fotos como evidência."],
    norma: "NR-1, 1.5.3.3 e 1.4.1, alínea c",
  },
  "empresa/dossie": {
    porque: "O dossiê reúne tudo o que um auditor fiscal ou perito pede, com trilha de auditoria, e mostra o que ainda falta.",
    passos: ["Confira o checklist e resolva os itens pendentes.", "Gere um link temporário para o auditor, com prazo de validade.", "Cada acesso ao link fica registrado."],
    norma: "NR-1, 1.5.7 (documentação) e 1.5.7.3.3.1 (guarda por 20 anos)",
  },
  "empresa/denuncias": {
    porque: "O canal de denúncias é obrigatório para empresas com CIPA e é a principal fonte de informação sobre assédio, o fator de maior severidade.",
    passos: ["Escolha quem apura: a clínica parceira (recomendado) ou uma comissão interna.", "Divulgue o link e o QR Code nos cartazes e no código de conduta.", "Responda cada denúncia dentro do prazo, mesmo que seja só para confirmar o recebimento.", "Transforme as conclusões em ações do plano quando houver causa organizacional."],
    norma: "Lei 14.457/2022, art. 23, incisos I e II",
  },
  "empresa/escuta": {
    porque: "O canal de escuta acolhe casos individuais de sofrimento com a clínica, sem expor ninguém à empresa, e é um dos itens do Selo Sensus.",
    passos: ["Divulgue o QR Code do canal junto com a campanha.", "Acompanhe só os números mensais; os casos ficam com a clínica.", "Aumento de pedidos em um período pode indicar um problema coletivo a investigar."],
    norma: "ISO 45003 (apoio e reabilitação) e Res. CFP 01/2009 (registro documental)",
  },
  "empresa/retorno": {
    porque: "Um retorno mal conduzido aumenta a chance de novo afastamento. Combinar a volta com apoio reduz recaídas e custos.",
    passos: ["Encaminhe o retorno com data e combinados propostos, sem diagnóstico.", "A clínica entra em contato e conduz o plano.", "Acompanhe os combinados de trabalho e garanta que a liderança os cumpra."],
    norma: "NR-1, 1.5.5.1 e Lei 13.146/2015 (adaptação razoável), quando aplicável",
  },
  "empresa/custos": {
    porque: "Mostrar quanto custam os afastamentos por saúde mental ajuda a justificar o investimento em prevenção junto à diretoria.",
    passos: ["Informe a folha mensal, a alíquota RAT e o FAP vigente.", "Lance os totais mensais de afastamento por espécie e grupo de CID.", "Acompanhe a participação dos transtornos mentais e os benefícios acidentários (B91)."],
    norma: "Decreto 3.048/1999, art. 202-A (FAP) e Lei 8.213/1991, art. 21-A (NTEP)",
  },
  "empresa/capacita": {
    porque: "A capacitação anual sobre assédio é obrigatória para empresas com CIPA, e lideranças preparadas reduzem vários fatores de risco ao mesmo tempo.",
    passos: ["Escolha os cursos para cada público: todos, lideranças, RH e CIPA.", "Divulgue o link ou QR Code dos cursos.", "Os certificados aparecem aqui automaticamente e contam como evidência."],
    norma: "Lei 14.457/2022, art. 23, inciso IV",
  },
  "empresa/selo": {
    porque: "O Selo Sensus comprova publicamente que a empresa gerencia os riscos psicossociais com método e validação técnica.",
    passos: ["Confira os critérios: todos são calculados a partir dos registros.", "Com inventário vigente e 70 pontos ou mais, emita o selo.", "Divulgue a página pública de verificação no site, em propostas e em licitações."],
  },
  "empresa/integracoes": {
    porque: "O inventário psicossocial precisa entrar no PGR da empresa, que muitas vezes é mantido em outro sistema ou por outra consultoria.",
    passos: ["Baixe a planilha de riscos e o plano em CSV, ou o pacote em JSON.", "Copie o texto pronto para o documento-base do PGR.", "Envie ao responsável pelo PGR e anexe o PDF assinado."],
    norma: "NR-1, 1.5.7.1 (documentos do PGR)",
  },
  "clinica": {
    porque: "A análise técnica é o que dá validade ao inventário. O psicólogo revisa a classificação calculada e assina com o CRP.",
    passos: ["Abra a campanha na fila quando a coleta estiver encerrada.", "Consolide os resultados com o motor de risco.", "Revise cada linha e ajuste com justificativa quando necessário.", "Escreva o parecer (o assistente gera um rascunho) e assine. Depois da assinatura, nada mais é alterado."],
    norma: "NR-1, 1.5.4.4; Res. CFP 06/2019 (documentos escritos)",
  },
  "clinica/acolhimento": {
    porque: "Pedidos de apoio chegam só à clínica. Responder rápido é o que dá credibilidade ao canal.",
    passos: ["Faça a triagem em até 2 dias úteis.", "Agende o acolhimento ou encaminhe para a rede (UBS, CAPS).", "Registre as anotações conforme a Res. CFP 01/2009.", "Risco à vida: acione CVV 188 ou SAMU 192 e não deixe a pessoa sem retorno."],
  },
  "clinica/denuncias": {
    porque: "Quando a empresa escolhe a clínica para operar o canal, a apuração ganha independência e o denunciante se sente mais seguro.",
    passos: ["Confirme o recebimento com uma primeira mensagem.", "Apure ouvindo as partes, com sigilo.", "Registre a conclusão, que o denunciante lê com protocolo e senha.", "Sugira à empresa medidas organizacionais quando a causa não for individual."],
    norma: "Lei 14.457/2022, art. 23, inciso II",
  },
  "clinica/retorno": {
    porque: "O acompanhamento do retorno reduz recaídas e protege o trabalhador e a empresa.",
    passos: ["Contate o trabalhador antes da data de retorno.", "Proponha combinados de trabalho realistas com a liderança.", "Registre os contatos e marque o próximo.", "Encerre o plano quando a adaptação estiver estável."],
  },
  "lider": {
    porque: "A liderança influencia diretamente fatores como apoio, clareza, reconhecimento e justiça. Pequenas mudanças de rotina têm grande efeito.",
    passos: ["Veja os fatores com maior risco na sua equipe.", "Escolha uma ou duas ações práticas e aplique por 30 dias.", "Converse com a equipe sobre o resultado, sem procurar quem respondeu."],
  },
};

const COR_AREA: Record<string, string> = {
  setores: "var(--c-diag)", campanhas: "var(--c-diag)", resultados: "var(--c-diag)", pulsos: "var(--c-diag)",
  plano: "var(--c-gestao)", participacao: "var(--c-gestao)", dossie: "var(--c-gestao)",
  denuncias: "var(--c-saude)", escuta: "var(--c-saude)", retorno: "var(--c-saude)", custos: "var(--c-saude)", capacita: "var(--c-saude)", acolhimento: "var(--c-saude)",
  selo: "var(--c-fora)", integracoes: "var(--c-fora)", clinica: "var(--c-diag)",
};

export function GuiaRota() {
  const caminho = usePathname();
  const partes = caminho.split("/").filter(Boolean).slice(1); // remove "app" ou "demo"
  // campanha/[id] da clínica usa o guia da clínica
  const chave = partes[0] === "clinica" && partes[1] === "campanha" ? "clinica" : partes.slice(0, 2).join("/");
  const g = GUIAS[chave];
  if (!g) return null;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-8 print:hidden">
      <Orientacao cor={COR_AREA[chave.split("/")[1] ?? chave] ?? (chave.startsWith("clinica") ? "var(--c-saude)" : "var(--c-gestao)")} id={chave} porque={g.porque} passos={g.passos} norma={g.norma} dica={g.dica} />
    </div>
  );
}
