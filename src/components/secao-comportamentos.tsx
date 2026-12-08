import {
  alternarComportamento,
  criarComportamento,
  editarComportamento,
  excluirComportamento,
  excluirOcorrencia,
} from "@/app/actions/comportamento";
import { ActionForm } from "@/components/action-form";
import { BotaoAcao } from "@/components/botao-acao";
import { GraficoComportamento } from "@/components/grafico-comportamento";
import { RegistroComportamento } from "@/components/registro-comportamento";
import { formatarData, formatarDuracao, formatarHora, hojeNoBrasil } from "@/lib/aba";
import { CORES_OBJETIVO } from "@/lib/cores";
import type { DadosComportamentos } from "@/lib/comportamentos";

const ROTULO_TIPO = { frequencia: "Frequência (quantas vezes)", duracao: "Duração (quanto tempo)" } as const;

// Seção do terapeuta na ficha: define o que medir, registra durante a sessão
// (contador ou cronômetro), mostra o gráfico por dia e guarda as anotações ABC.
export function SecaoComportamentos({
  criancaId,
  dia,
  dados,
}: {
  criancaId: string;
  dia: string;
  dados: DadosComportamentos;
}) {
  const { comportamentos, serie, doDia } = dados;
  const hoje = hojeNoBrasil();
  const ativos = comportamentos.filter((c) => c.ativo);
  const pausados = comportamentos.filter((c) => !c.ativo);

  return (
    <section id="comportamentos" className="cartao scroll-mt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold text-tinta">Comportamentos</h2>
          <p className="mt-1 max-w-xl text-sm text-stone-600">
            Registre episódios durante a sessão e acompanhe a tendência. Você escolhe quais comportamentos a família
            enxerga; as anotações ABC ficam só com você.
          </p>
        </div>
        {comportamentos.length > 0 && (
          <form method="get" action={`/terapeuta/criancas/${criancaId}#comportamentos`} className="flex items-end gap-2">
            <label className="rotulo">
              Dia do registro
              <input name="dia" type="date" defaultValue={dia} max={hoje} required className="campo" />
            </label>
            <button type="submit" className="botao-secundario">
              Ver dia
            </button>
          </form>
        )}
      </div>
      {dia !== hoje && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Você está registrando em <strong>{formatarData(dia)}</strong>, não em hoje.
        </p>
      )}

      <ul className="mt-4 grid gap-4 lg:grid-cols-2">
        {ativos.length === 0 && (
          <li className="text-sm text-stone-500 lg:col-span-2">Nenhum comportamento definido ainda.</li>
        )}
        {ativos.map((c, i) => {
          const episodios = doDia.get(c.id) ?? [];
          const totalDoDia =
            c.tipo === "duracao" ? episodios.reduce((soma, o) => soma + (o.segundos ?? 0), 0) : episodios.length;
          return (
            <li key={c.id} className="space-y-3 rounded-xl border border-stone-200 p-4">
              <div>
                <p className="font-semibold text-tinta">{c.nome}</p>
                <p className="text-xs text-stone-500">
                  {c.tipo === "duracao" ? "Duração" : "Frequência"} ·{" "}
                  {c.visivel_familia ? "a família vê o gráfico" : "só você vê"}
                </p>
                {c.descricao && <p className="mt-1 text-sm text-stone-600">{c.descricao}</p>}
              </div>

              <RegistroComportamento
                criancaId={criancaId}
                comportamentoId={c.id}
                tipo={c.tipo}
                data={dia}
                inicial={totalDoDia}
              />

              <GraficoComportamento
                titulo={c.nome}
                tipo={c.tipo}
                pontos={serie.get(c.id) ?? []}
                cor={CORES_OBJETIVO[i % CORES_OBJETIVO.length]}
              />

              {episodios.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-stone-800">Episódios de {formatarData(dia)}</h3>
                  <ul className="mt-1 divide-y divide-stone-100">
                    {episodios.map((o) => (
                      <li key={o.id} className="flex items-start justify-between gap-2 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="text-stone-800">
                            {formatarHora(o.criado_em)}
                            {o.segundos ? ` · ${formatarDuracao(o.segundos)}` : ""}
                          </p>
                          {o.antecedente && <p className="text-xs text-stone-600">Antes: {o.antecedente}</p>}
                          {o.consequencia && <p className="text-xs text-stone-600">Depois: {o.consequencia}</p>}
                          {o.observacao && <p className="text-xs italic text-stone-500">{o.observacao}</p>}
                        </div>
                        <BotaoAcao
                          action={excluirOcorrencia}
                          campos={{ ocorrencia_id: o.id, crianca_id: criancaId }}
                          rotulo="Excluir"
                          confirmar="Excluir este episódio?"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <details>
                <summary className="cursor-pointer text-xs font-medium text-marca-700 hover:underline">
                  Editar comportamento
                </summary>
                <div className="mt-2 space-y-3">
                  <ActionForm action={editarComportamento} rotulo="Salvar" rotuloEnviando="Salvando...">
                    <input type="hidden" name="comportamento_id" value={c.id} />
                    <input type="hidden" name="crianca_id" value={criancaId} />
                    <label className="rotulo">
                      Nome
                      <input name="nome" required maxLength={120} defaultValue={c.nome} className="campo" />
                    </label>
                    <label className="rotulo">
                      Como reconhecer (definição)
                      <textarea name="descricao" rows={2} maxLength={500} defaultValue={c.descricao} className="campo" />
                    </label>
                    <label className="flex items-center gap-2 text-sm text-stone-700">
                      <input name="visivel_familia" type="checkbox" defaultChecked={c.visivel_familia} />A família vê o gráfico
                    </label>
                  </ActionForm>
                  <div className="flex flex-wrap items-center gap-4">
                    <BotaoAcao
                      action={alternarComportamento}
                      campos={{ comportamento_id: c.id, crianca_id: criancaId, campo: "ativo", valor: "false" }}
                      rotulo="Pausar"
                      className="text-xs font-medium text-marca-700 hover:underline"
                    />
                    <BotaoAcao
                      action={excluirComportamento}
                      campos={{ comportamento_id: c.id, crianca_id: criancaId }}
                      rotulo="Excluir com todos os registros"
                      confirmar={`Excluir "${c.nome}" e todos os episódios registrados? Não dá para desfazer. Se só quer parar de medir, use Pausar.`}
                    />
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      {pausados.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-stone-600 hover:underline">
            Pausados ({pausados.length})
          </summary>
          <ul className="mt-2 divide-y divide-stone-100">
            {pausados.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="text-stone-600">
                  {c.nome} <span className="text-xs text-stone-400">· {c.tipo === "duracao" ? "duração" : "frequência"}</span>
                </span>
                <BotaoAcao
                  action={alternarComportamento}
                  campos={{ comportamento_id: c.id, crianca_id: criancaId, campo: "ativo", valor: "true" }}
                  rotulo="Reativar"
                  className="text-xs font-medium text-marca-700 hover:underline"
                />
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-5 border-t border-stone-100 pt-4">
        <h3 className="text-sm font-semibold text-stone-800">Novo comportamento</h3>
        <div className="mt-2 max-w-md">
          <ActionForm action={criarComportamento} rotulo="Adicionar comportamento" limparAoSalvar>
            <input type="hidden" name="crianca_id" value={criancaId} />
            <label className="rotulo">
              Nome
              <input name="nome" required maxLength={120} placeholder="Ex.: Birra, Autoagressão, Fuga da mesa" className="campo" />
            </label>
            <label className="rotulo">
              O que medir
              <select name="tipo" defaultValue="frequencia" className="campo">
                {Object.entries(ROTULO_TIPO).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="rotulo">
              Como reconhecer (definição, opcional)
              <textarea
                name="descricao"
                rows={2}
                maxLength={500}
                placeholder="Descreva o que conta como um episódio, para todos medirem do mesmo jeito."
                className="campo"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input name="visivel_familia" type="checkbox" />A família vê o gráfico
            </label>
          </ActionForm>
        </div>
      </div>
    </section>
  );
}
