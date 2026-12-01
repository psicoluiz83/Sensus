"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, CheckCircle2, ChevronLeft, ChevronRight, Clock, GraduationCap, Printer, XCircle } from "lucide-react";
import { Logo } from "@/components/ui";
import { CURSOS, cursoPorId, type Curso, type CursoId } from "@/lib/cursos";
import { dataBR } from "@/lib/dados";
import type { Capacitacao } from "@/lib/modulos";

/** Catálogo de cursos com link para cada um. */
export function CatalogoCursos({ href, filtro }: { href: (id: CursoId) => string; filtro?: CursoId[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {CURSOS.filter((c) => !filtro || filtro.includes(c.id)).map((c) => (
        <Link key={c.id} href={href(c.id)} className="card flex flex-col p-5 transition hover:-translate-y-0.5">
          <GraduationCap size={22} className="text-acc-ink" aria-hidden />
          <h3 className="mt-2 text-base">{c.titulo}</h3>
          <p className="mt-1 flex-1 text-sm text-muted">{c.resumo}</p>
          <p className="mt-3 flex flex-wrap gap-3 text-xs text-muted"><span><Clock size={13} className="inline" /> {c.cargaHoraria}h</span><span>{c.modulos.length} módulos</span><span>{c.publico}</span></p>
        </Link>
      ))}
    </div>
  );
}

/** Curso com módulos, avaliação e emissão de certificado. */
export function CursoPlayer({
  curso,
  empresa,
  onConcluir,
  hrefCertificado,
}: {
  curso: Curso;
  empresa: string;
  onConcluir: (d: { nome: string; setor: string; acertos: number; total: number }) => Promise<string>;
  hrefCertificado: (codigo: string) => string;
}) {
  const [etapa, setEtapa] = useState(0); // 0..modulos-1, depois avaliação
  const [resp, setResp] = useState<Record<number, number>>({});
  const [corrigido, setCorrigido] = useState(false);
  const [nome, setNome] = useState("");
  const [setor, setSetor] = useState("");
  const [codigo, setCodigo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const naAvaliacao = etapa >= curso.modulos.length;
  const acertos = curso.avaliacao.filter((q, i) => resp[i] === q.correta).length;
  const aprovado = acertos / curso.avaliacao.length >= 0.7;
  const total = curso.modulos.length + 1;

  async function emitir() {
    setErro(null);
    if (nome.trim().length < 3) return setErro("Informe o nome completo para o certificado.");
    try {
      setCodigo(await onConcluir({ nome, setor, acertos, total: curso.avaliacao.length }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível emitir o certificado.");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-acc-ink">Sensus Capacita · {empresa}</p>
        <h1 className="mt-1 text-2xl sm:text-3xl">{curso.titulo}</h1>
        <p className="mt-1 text-sm text-muted">{curso.cargaHoraria}h · {curso.publico} · Base: {curso.base}</p>
      </div>
      <div className="flex gap-1.5" aria-label={`Etapa ${etapa + 1} de ${total}`}>
        {Array.from({ length: total }).map((_, i) => (
          <button key={i} type="button" onClick={() => i <= etapa && setEtapa(i)} className="h-1.5 flex-1 rounded-full" style={{ background: i <= etapa ? "var(--acc)" : "var(--surface2)" }} aria-label={i < curso.modulos.length ? curso.modulos[i].titulo : "Avaliação"} />
        ))}
      </div>

      {!naAvaliacao ? (
        <article className="card space-y-3 p-6 leading-relaxed">
          <p className="font-mono text-xs text-muted">Módulo {etapa + 1} de {curso.modulos.length}</p>
          <h2 className="text-xl">{curso.modulos[etapa].titulo}</h2>
          {curso.modulos[etapa].paragrafos.map((p, i) => <p key={i}>{p}</p>)}
          {curso.modulos[etapa].pontos && (
            <ul className="space-y-2">
              {curso.modulos[etapa].pontos!.map((p, i) => (
                <li key={i} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-acc" />{p}</li>
              ))}
            </ul>
          )}
          <div className="flex justify-between pt-3">
            <button type="button" disabled={etapa === 0} onClick={() => setEtapa(etapa - 1)} className="inline-flex items-center gap-1 rounded-full border border-line px-4 py-2 text-sm disabled:opacity-40"><ChevronLeft size={16} /> Anterior</button>
            <button type="button" onClick={() => setEtapa(etapa + 1)} className="btn text-sm">{etapa === curso.modulos.length - 1 ? "Ir para a avaliação" : "Próximo"} <ChevronRight size={16} /></button>
          </div>
        </article>
      ) : codigo ? (
        <div className="card space-y-3 p-6 text-center">
          <Award size={40} className="mx-auto text-acc-ink" />
          <h2 className="text-xl">Parabéns, {nome.split(" ")[0]}!</h2>
          <p className="text-sm text-muted">Certificado emitido com código <b className="font-mono text-ink">{codigo}</b>. Qualquer pessoa pode conferir a autenticidade pelo link abaixo.</p>
          <Link href={hrefCertificado(codigo)} className="btn mx-auto text-sm">Abrir certificado</Link>
        </div>
      ) : (
        <div className="card space-y-5 p-6">
          <h2 className="text-xl">Avaliação final</h2>
          <p className="text-sm text-muted">Acerte pelo menos 70% ({Math.ceil(curso.avaliacao.length * 0.7)} de {curso.avaliacao.length}) para receber o certificado.</p>
          {curso.avaliacao.map((q, i) => (
            <fieldset key={i} className="space-y-2">
              <legend className="font-semibold">{i + 1}. {q.pergunta}</legend>
              {q.opcoes.map((o, j) => {
                const marcada = resp[i] === j;
                const cor = corrigido ? (j === q.correta ? "var(--risco-baixo)" : marcada ? "var(--risco-critico)" : undefined) : marcada ? "var(--acc)" : undefined;
                return (
                  <label key={j} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm" style={cor ? { borderColor: cor } : undefined}>
                    <input type="radio" name={`q${i}`} checked={marcada} disabled={corrigido} onChange={() => setResp({ ...resp, [i]: j })} /> {o}
                  </label>
                );
              })}
              {corrigido && <p className="text-xs text-muted">{q.explicacao}</p>}
            </fieldset>
          ))}
          {!corrigido ? (
            <button type="button" disabled={Object.keys(resp).length < curso.avaliacao.length} onClick={() => setCorrigido(true)} className="btn text-sm">Corrigir</button>
          ) : aprovado ? (
            <div className="space-y-3 rounded-xl bg-surface2 p-4">
              <p className="flex items-center gap-2 font-semibold" style={{ color: "var(--risco-baixo)" }}><CheckCircle2 size={18} /> Aprovado com {Math.round((100 * acertos) / curso.avaliacao.length)}%</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">Nome completo (vai no certificado)<input value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2" /></label>
                <label className="text-sm">Setor (opcional)<input value={setor} onChange={(e) => setSetor(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2" /></label>
              </div>
              <p className="text-xs text-muted">O certificado é registrado em nome da empresa como evidência de capacitação (Lei 14.457/2022). Seu nome não tem nenhuma relação com a pesquisa psicossocial.</p>
              {erro && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{erro}</p>}
              <button type="button" onClick={emitir} className="btn text-sm"><Award size={16} /> Emitir certificado</button>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl bg-surface2 p-4">
              <p className="flex items-center gap-2 font-semibold" style={{ color: "var(--risco-critico)" }}><XCircle size={18} /> {acertos} de {curso.avaliacao.length} acertos. Revise os módulos e tente de novo.</p>
              <button type="button" onClick={() => { setResp({}); setCorrigido(false); setEtapa(0); }} className="rounded-full border border-line px-4 py-2 text-sm">Rever o curso</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Lista de certificados emitidos e cobertura por curso. */
export function ListaCapacitacoes({ lista, hrefCertificado }: { lista: Capacitacao[]; hrefCertificado: (c: string) => string }) {
  const porCurso = useMemo(() => CURSOS.map((c) => ({ c, n: lista.filter((x) => x.curso === c.id).length })), [lista]);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {porCurso.map(({ c, n }) => (
          <div key={c.id} className="card p-4"><div className="line-clamp-2 text-xs font-semibold text-muted">{c.titulo}</div><div className="mt-1 font-mono text-3xl font-semibold">{n}</div><div className="text-xs text-muted">certificados</div></div>
        ))}
      </div>
      {lista.length === 0 ? <p className="text-sm text-muted">Nenhum certificado emitido ainda.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Participante</th><th>Setor</th><th>Curso</th><th>Nota</th><th>Data</th><th>Certificado</th></tr></thead>
            <tbody>
              {lista.map((x) => (
                <tr key={x.id} className="border-t border-line">
                  <td className="py-2">{x.nome_participante}</td><td>{x.setor ?? "—"}</td><td className="max-w-56 truncate">{cursoPorId.get(x.curso as CursoId)?.titulo}</td>
                  <td className="font-mono">{Math.round(x.nota)}%</td><td>{dataBR(x.concluido_em)}</td>
                  <td><Link href={hrefCertificado(x.codigo_certificado)} className="font-mono text-xs underline">{x.codigo_certificado}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Certificado para impressão e verificação pública. */
export function Certificado({ dados }: { dados: { nome: string; curso: string; nota: number; concluido_em: string; empresa: string; codigo: string } }) {
  const c = cursoPorId.get(dados.curso as CursoId);
  return (
    <div className="space-y-4">
      <div className="card relative overflow-hidden p-8 text-center sm:p-12 print:border-0 print:shadow-none">
        <div className="absolute inset-x-0 top-0 h-2" style={{ background: "var(--acc)" }} />
        <div className="flex items-center justify-center gap-2 font-display text-lg font-extrabold"><Logo /> Sensus Capacita</div>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-muted">Certificado de conclusão</p>
        <p className="mt-6 text-sm text-muted">Certificamos que</p>
        <p className="mt-1 font-display text-3xl font-extrabold">{dados.nome}</p>
        <p className="mx-auto mt-4 max-w-xl text-sm">concluiu o curso <b>{c?.titulo ?? dados.curso}</b>, com carga horária de {c?.cargaHoraria ?? "—"} hora(s) e aproveitamento de {Math.round(Number(dados.nota))}%, oferecido por {dados.empresa}, em {dataBR(dados.concluido_em)}.</p>
        {c && <p className="mx-auto mt-3 max-w-xl text-xs text-muted">Conteúdo: {c.modulos.map((m) => m.titulo).join("; ")}. Base: {c.base}.</p>}
        <p className="mt-8 font-mono text-xs text-muted">Código de verificação {dados.codigo} · sensus.sagitas.com.br/certificado/{dados.codigo}</p>
      </div>
      <button type="button" onClick={() => window.print()} className="btn text-sm print:hidden"><Printer size={16} /> Imprimir ou salvar em PDF</button>
    </div>
  );
}
