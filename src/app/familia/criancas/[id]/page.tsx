import Link from "next/link";
import { marcarTarefa } from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { BotaoAcao } from "@/components/botao-acao";
import { GraficoComportamento } from "@/components/grafico-comportamento";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { MarcadorObjetivo } from "@/components/marcador-objetivo";
import { ListaMateriais } from "@/components/lista-materiais";
import { Mensagens } from "@/components/mensagens";
import { COMO_FOI, aindaVaiAcontecer, formatarData, formatarDataHora, linkSeguro, percentual, rotuloAjuda, rotuloComoFoi } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarComportamentosFamilia } from "@/lib/comportamentos";
import { CORES_OBJETIVO, coresPorPrograma } from "@/lib/cores";
import { carregarFicha, serieDoPrograma } from "@/lib/dados";
import { createClient } from "@/lib/supabase/server";

export default async function FichaFamilia({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ questionario?: string }>;
}) {
  const { id } = await params;
  const { questionario } = await searchParams;
  const perfil = await exigirPapel("familia");
  const { crianca, programas, sessoes, tarefas, mensagens, materiais } = await carregarFicha(id);
  const { comportamentos, serie: serieComportamentos } = await carregarComportamentosFamilia(id);
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("escalas_aplicacoes")
    .select("id")
    .eq("crianca_id", id)
    .eq("respondente", "familia")
    .is("respostas", null);
  const questionarios = (q ?? []) as { id: string }[];

  const primeiroNome = crianca.nome.split(" ")[0];
  const ativos = programas.filter((p) => p.ativo);
  const cores = coresPorPrograma(programas);
  const pendentes = tarefas.filter((t) => !t.concluida_em);
  const feitas = tarefas.filter((t) => t.concluida_em);
  const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));
  const ultima = sessoes[0];
  const proxima = aindaVaiAcontecer(crianca.proxima_sessao) ? crianca.proxima_sessao : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tinta">Como {primeiroNome} está indo</h1>
        <p className="mt-1 text-sm text-stone-500">
          {ultima ? `Última sessão em ${formatarData(ultima.data)}.` : "Ainda não há sessões registradas."}
        </p>
        <Link
          href={`/familia/criancas/${id}/relatorio`}
          className="mt-2 inline-block text-sm font-medium text-marca-700 hover:underline"
        >
          Relatório para imprimir ou levar à consulta
        </Link>
      </div>

      {questionario === "enviado" && (
        <p role="status" className="rounded-xl bg-marca-50 px-4 py-3 text-sm text-marca-700">
          Respostas enviadas. Obrigado! O terapeuta já pode ver.
        </p>
      )}

      {questionarios.map((qq) => (
        <section key={qq.id} className="cartao border-amber-200 bg-amber-50">
          <h2 className="font-semibold text-tinta">Questionário para você responder</h2>
          <p className="mt-1 text-sm text-stone-600">O terapeuta pediu que você responda um questionário curto (uns 5 minutos).</p>
          <Link href={`/familia/criancas/${id}/questionario/${qq.id}`} className="botao mt-3">
            Responder agora
          </Link>
        </section>
      ))}

      {proxima && (
        <section className="cartao border-marca-100 bg-marca-50">
          <h2 className="text-sm font-semibold text-marca-700">Próxima sessão</h2>
          <p className="mt-1 text-lg font-semibold text-tinta">{formatarDataHora(proxima)}</p>
        </section>
      )}

      {ultima?.resumo_familia && (
        <section className="cartao border-marca-100 bg-marca-50">
          <h2 className="text-sm font-semibold text-marca-700">Recado da última sessão</h2>
          <p className="mt-1 whitespace-pre-wrap text-stone-800">{ultima.resumo_familia}</p>
        </section>
      )}

      {pendentes.length > 0 && (
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Tarefas para casa</h2>
          <ul className="mt-3 space-y-3">
            {pendentes.map((t) => (
              <li key={t.id} className="rounded-xl border border-stone-200 p-3">
                <p className="font-medium text-tinta">{t.titulo}</p>
                {t.instrucoes && <p className="mt-1 whitespace-pre-wrap text-sm text-stone-600">{t.instrucoes}</p>}
                <div className="mt-3">
                  <ActionForm action={marcarTarefa} rotulo="Marcar como feita" rotuloEnviando="Salvando...">
                    <input type="hidden" name="tarefa_id" value={t.id} />
                    <input type="hidden" name="crianca_id" value={id} />
                    <input type="hidden" name="feita" value="true" />
                    <details className="rounded-lg bg-stone-50 px-3 py-2">
                      <summary className="cursor-pointer text-sm font-medium text-marca-700">
                        Contar como foi (opcional)
                      </summary>
                      <div className="mt-2 space-y-3">
                        <label className="rotulo">
                          Quantas vezes treinaram?
                          <input
                            name="vezes"
                            type="number"
                            min={1}
                            max={200}
                            inputMode="numeric"
                            className="campo max-w-28"
                          />
                        </label>
                        <label className="rotulo">
                          Como foi?
                          <select name="como_foi" defaultValue="" className="campo">
                            <option value="">Prefiro não dizer</option>
                            {COMO_FOI.map((c) => (
                              <option key={c.valor} value={c.valor}>
                                {c.rotulo}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="rotulo">
                          Recado para o terapeuta
                          <textarea
                            name="obs"
                            rows={2}
                            maxLength={1000}
                            placeholder="Ex.: Pediu sozinho no jantar, mas na hora do banho precisou de ajuda."
                            className="campo"
                          />
                        </label>
                      </div>
                    </details>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="cartao">
        <h2 className="font-semibold text-tinta">Objetivos da terapia</h2>
        <p className="mt-1 text-sm text-stone-500">
          A linha mostra a porcentagem de vezes em que {primeiroNome} conseguiu, sessão a sessão. Oscilar faz parte do
          aprendizado — o que importa é a tendência ao longo do tempo.
        </p>
        <ul className="mt-4 space-y-6">
          {ativos.length === 0 && <li className="text-sm text-stone-500">A equipe ainda não cadastrou objetivos.</li>}
          {ativos.map((p) => (
            <li key={p.id}>
              <p className="flex items-center gap-2 font-medium text-tinta">
                <MarcadorObjetivo cor={cores.get(p.id)!} />
                {p.titulo}
              </p>
              {p.descricao_familia && <p className="text-sm text-stone-600">{p.descricao_familia}</p>}
              {(p.orientacao_casa || linkSeguro(p.video_url)) && (
                <div className="mt-2 rounded-lg bg-marca-50 px-3 py-2 text-sm">
                  <p className="font-medium text-marca-700">Como treinar em casa</p>
                  {p.orientacao_casa && (
                    <p className="mt-0.5 whitespace-pre-wrap text-stone-700">{p.orientacao_casa}</p>
                  )}
                  {linkSeguro(p.video_url) && (
                    <a
                      href={linkSeguro(p.video_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block font-medium text-marca-700 hover:underline"
                    >
                      Ver vídeo de exemplo →
                    </a>
                  )}
                </div>
              )}
              <div className="mt-2">
                <GraficoProgresso titulo={p.titulo} pontos={serieDoPrograma(sessoes, p.id)} cor={cores.get(p.id)} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {comportamentos.length > 0 && (
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Comportamentos acompanhados</h2>
          <p className="mt-1 text-sm text-stone-500">
            A equipe registra esses comportamentos durante as sessões para ver a tendência ao longo do tempo. Um dia
            mais difícil não muda o quadro geral.
          </p>
          <ul className="mt-4 space-y-6">
            {comportamentos.map((c, i) => (
              <li key={c.id}>
                <p className="flex items-center gap-2 font-medium text-tinta">
                  <MarcadorObjetivo cor={CORES_OBJETIVO[i % CORES_OBJETIVO.length]} />
                  {c.nome}
                </p>
                {c.descricao && <p className="text-sm text-stone-600">{c.descricao}</p>}
                <div className="mt-2">
                  <GraficoComportamento
                    titulo={c.nome}
                    tipo={c.tipo}
                    pontos={serieComportamentos.get(c.id) ?? []}
                    cor={CORES_OBJETIVO[i % CORES_OBJETIVO.length]}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {materiais.length > 0 && (
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Para ler em casa</h2>
          <p className="mt-1 text-sm text-stone-500">Orientações e materiais que a equipe separou para vocês.</p>
          <div className="mt-3">
            <ListaMateriais itens={materiais} vazio="" />
          </div>
        </section>
      )}

      <section className="cartao">
        <h2 className="font-semibold text-tinta">Sessões</h2>
        <ul className="mt-3 divide-y divide-stone-100">
          {sessoes.length === 0 && <li className="text-sm text-stone-500">Nenhuma sessão ainda.</li>}
          {sessoes.slice(0, 20).map((s) => (
            <li key={s.id} className="py-3">
              <p className="font-medium text-tinta">{formatarData(s.data)}</p>
              {s.resumo_familia && <p className="mt-1 whitespace-pre-wrap text-sm text-stone-700">{s.resumo_familia}</p>}
              {s.registros.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-sm text-stone-600">
                  {s.registros.map((r) => (
                    <li key={r.programa_id}>
                      <span className="font-medium">{tituloDe.get(r.programa_id) ?? "Objetivo"}</span>: conseguiu{" "}
                      {r.acertos} de {r.tentativas} vezes ({percentual(r.acertos, r.tentativas)}%) —{" "}
                      {rotuloAjuda(r.nivel_ajuda, "familia").toLowerCase()}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>

      {feitas.length > 0 && (
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Tarefas já feitas</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {feitas.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-2">
                <span className="text-stone-600">
                  ✓ {t.titulo} <span className="text-stone-400">· {formatarData(t.concluida_em!)}</span>
                  {(t.vezes || t.como_foi) && (
                    <span className="block text-xs text-stone-500">
                      {t.vezes ? `${t.vezes} ${t.vezes === 1 ? "vez" : "vezes"}` : ""}
                      {t.vezes && t.como_foi ? " · " : ""}
                      {rotuloComoFoi(t.como_foi)}
                    </span>
                  )}
                  {t.obs_familia && <span className="block text-xs italic text-stone-500">“{t.obs_familia}”</span>}
                </span>
                <BotaoAcao
                  action={marcarTarefa}
                  campos={{ tarefa_id: t.id, crianca_id: id, feita: "false" }}
                  rotulo="Desfazer"
                  className="text-xs text-stone-500 hover:underline"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Mensagens mensagens={mensagens} criancaId={id} meuId={perfil.id} />
    </div>
  );
}
