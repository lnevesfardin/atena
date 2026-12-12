import Link from "next/link";
import { notFound } from "next/navigation";
import { aplicarASRS, excluirAplicacao, pedirASRSFamilia } from "@/app/actions/escalas";
import { ActionForm } from "@/components/action-form";
import { PerguntasASRS } from "@/components/perguntas-asrs";
import { formatarData } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { ITENS_ASRS, OPCOES_ASRS, RESPONDENTES, pontuarASRS, type Respondente } from "@/lib/escalas/asrs18";
import { createClient } from "@/lib/supabase/server";

type Aplicacao = {
  id: string;
  respondente: Respondente;
  respostas: number[] | null;
  aplicado_em: string | null;
  observacoes: string;
  criado_em: string;
};

const UUID = /^[0-9a-f-]{36}$/i;

function hojeNoBrasil(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

function Medida({ rotulo, valor, de }: { rotulo: string; valor: number; de: number }) {
  return (
    <div className="rounded-lg bg-stone-50 px-3 py-2">
      <p className="text-xs text-stone-500">{rotulo}</p>
      <p className="text-lg font-semibold text-tinta">
        {valor}
        <span className="text-sm font-normal text-stone-400">/{de}</span>
      </p>
    </div>
  );
}

export default async function Escalas({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: crianca }, { data: a, error }] = await Promise.all([
    supabase.from("criancas").select("id, nome").eq("id", id).maybeSingle<{ id: string; nome: string }>(),
    supabase
      .from("escalas_aplicacoes")
      .select("id, respondente, respostas, aplicado_em, observacoes, criado_em")
      .eq("crianca_id", id)
      .eq("escala", "asrs18")
      .order("aplicado_em", { ascending: false, nullsFirst: true })
      .order("criado_em", { ascending: false }),
  ]);
  if (!crianca) notFound();
  const aplicacoes = (a ?? []) as Aplicacao[];
  const pendentes = aplicacoes.filter((x) => !x.respostas);
  const feitas = aplicacoes.filter((x) => x.respostas);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/terapeuta/criancas/${id}`} className="text-sm text-stone-500 hover:text-stone-800">
          ← {crianca.nome}
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta">ASRS-18</h1>
        <p className="mt-1 max-w-2xl text-sm text-stone-500">
          Escala de autorrelato de sintomas de TDAH em adultos (OMS, v1.1). Para quem tem 18 anos ou mais: o próprio
          paciente ou o responsável, sobre si. É triagem, não diagnóstico.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          As escalas ainda não estão ativas no banco. Rode de novo o arquivo supabase/schema.sql no SQL Editor do
          Supabase.
        </p>
      )}

      <section className="cartao">
        <h2 className="font-semibold text-tinta">Histórico</h2>
        {pendentes.map((p) => (
          <div key={p.id} className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm">
            <span className="text-amber-800">Aguardando a família responder · pedido em {formatarData(p.criado_em)}</span>
            <form action={excluirAplicacao}>
              <input type="hidden" name="aplicacao_id" value={p.id} />
              <input type="hidden" name="crianca_id" value={id} />
              <button type="submit" className="text-xs text-rose-600 hover:underline">
                Cancelar pedido
              </button>
            </form>
          </div>
        ))}
        {feitas.length === 0 && pendentes.length === 0 && (
          <p className="mt-2 text-sm text-stone-500">Nenhuma aplicação ainda.</p>
        )}
        <ul className="mt-3 space-y-4">
          {feitas.map((ap, i) => {
            const r = pontuarASRS(ap.respostas!);
            const anterior = feitas[i + 1]?.respostas ? pontuarASRS(feitas[i + 1].respostas!) : null;
            const diff = anterior ? r.total - anterior.total : null;
            return (
              <li key={ap.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-tinta">{formatarData(ap.aplicado_em!)}</p>
                    <p className="text-xs text-stone-500">{RESPONDENTES[ap.respondente]}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      r.triagemPositiva ? "bg-rose-50 text-rose-700" : "bg-marca-50 text-marca-700"
                    }`}
                  >
                    {r.triagemPositiva ? "Triagem positiva (Parte A ≥ 4)" : "Triagem negativa"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Medida rotulo="Parte A (sombreados)" valor={r.parteA} de={6} />
                  <Medida rotulo="Desatenção (sombreados)" valor={r.desatencao} de={9} />
                  <Medida rotulo="Hiperatividade/impulsividade" valor={r.hiperatividade} de={9} />
                  <Medida rotulo="Escore total" valor={r.total} de={72} />
                </div>
                {diff !== null && (
                  <p className="mt-2 text-xs text-stone-500">
                    {diff === 0 ? "Escore total igual ao da aplicação anterior." : `Escore total ${diff > 0 ? "subiu" : "caiu"} ${Math.abs(diff)} ponto(s) desde a aplicação anterior.`}
                  </p>
                )}
                {ap.observacoes && <p className="mt-2 text-sm italic text-stone-600">“{ap.observacoes}”</p>}
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-medium text-marca-700 hover:underline">Ver respostas</summary>
                  <ol className="mt-2 space-y-1 text-sm">
                    {ITENS_ASRS.map((item, k) => (
                      <li key={item.n} className="flex gap-2">
                        <span className="w-6 shrink-0 text-stone-400">{item.n}.</span>
                        <span className="flex-1 text-stone-600">{item.texto}</span>
                        <span className={`shrink-0 text-right ${r.sombreados[k] ? "font-semibold text-rose-700" : "text-stone-500"}`}>
                          {OPCOES_ASRS[ap.respostas![k]].rotulo}
                          {r.sombreados[k] && " ●"}
                        </span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-2 text-xs text-stone-400">● resposta na área sombreada do formulário oficial.</p>
                </details>
                <form action={excluirAplicacao} className="mt-2 text-right">
                  <input type="hidden" name="aplicacao_id" value={ap.id} />
                  <input type="hidden" name="crianca_id" value={id} />
                  <button type="submit" className="text-xs text-rose-600 hover:underline">
                    Excluir aplicação
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-stone-400">
          Parte A com 4 ou mais respostas na área sombreada indica sintomas compatíveis com TDAH no adulto e sugere
          avaliação clínica. As contagens por domínio e a Parte B ajudam a orientar a entrevista.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Aplicar agora</h2>
          <div className="mt-3">
            <ActionForm action={aplicarASRS} rotulo="Salvar aplicação" limparAoSalvar>
              <input type="hidden" name="crianca_id" value={id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="rotulo">
                  Data
                  <input name="aplicado_em" type="date" defaultValue={hojeNoBrasil()} required className="campo" />
                </label>
                <label className="rotulo">
                  Quem respondeu
                  <select name="respondente" defaultValue="paciente" className="campo">
                    <option value="paciente">Paciente</option>
                    <option value="outro">Outro informante</option>
                  </select>
                </label>
              </div>
              <PerguntasASRS />
              <label className="rotulo">
                Observações (opcional)
                <textarea name="observacoes" rows={2} maxLength={2000} className="campo" />
              </label>
            </ActionForm>
          </div>
        </section>

        <aside className="cartao h-fit">
          <h2 className="font-semibold text-tinta">Pedir para a família responder</h2>
          <p className="mt-1 text-sm text-stone-500">
            O questionário aparece no painel da família. Ela responde sobre si mesma e não vê o resultado; só você vê.
          </p>
          <div className="mt-3">
            <ActionForm action={pedirASRSFamilia} rotulo="Enviar pedido" rotuloEnviando="Enviando...">
              <input type="hidden" name="crianca_id" value={id} />
              <label className="rotulo">
                Recado (opcional)
                <textarea name="observacoes" rows={2} maxLength={2000} className="campo" />
              </label>
            </ActionForm>
          </div>
        </aside>
      </div>
    </div>
  );
}
