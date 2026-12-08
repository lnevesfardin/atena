import Link from "next/link";
import { marcarTarefa } from "@/app/actions/crianca";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { MarcadorObjetivo } from "@/components/marcador-objetivo";
import { Mensagens } from "@/components/mensagens";
import { formatarData, percentual, rotuloAjuda } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { coresPorPrograma } from "@/lib/cores";
import { carregarFicha, serieDoPrograma } from "@/lib/dados";

export default async function FichaFamilia({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirPapel("familia");
  const { crianca, programas, sessoes, tarefas, mensagens } = await carregarFicha(id);

  const primeiroNome = crianca.nome.split(" ")[0];
  const ativos = programas.filter((p) => p.ativo);
  const cores = coresPorPrograma(programas);
  const pendentes = tarefas.filter((t) => !t.concluida_em);
  const feitas = tarefas.filter((t) => t.concluida_em);
  const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));
  const ultima = sessoes[0];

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
                <form action={marcarTarefa} className="mt-2">
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <input type="hidden" name="crianca_id" value={id} />
                  <input type="hidden" name="feita" value="true" />
                  <button type="submit" className="botao py-1.5">
                    Marcar como feita
                  </button>
                </form>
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
              <div className="mt-2">
                <GraficoProgresso titulo={p.titulo} pontos={serieDoPrograma(sessoes, p.id)} cor={cores.get(p.id)} />
              </div>
            </li>
          ))}
        </ul>
      </section>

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
              <li key={t.id} className="flex items-center justify-between gap-2">
                <span className="text-stone-600">
                  ✓ {t.titulo} <span className="text-stone-400">· {formatarData(t.concluida_em!)}</span>
                </span>
                <form action={marcarTarefa}>
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <input type="hidden" name="crianca_id" value={id} />
                  <input type="hidden" name="feita" value="false" />
                  <button type="submit" className="text-xs text-stone-500 hover:underline">
                    Desfazer
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Mensagens mensagens={mensagens} criancaId={id} meuId={perfil.id} />
    </div>
  );
}
