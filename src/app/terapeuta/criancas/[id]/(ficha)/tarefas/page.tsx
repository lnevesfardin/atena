import { criarTarefa, excluirTarefa } from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { BotaoAcao } from "@/components/botao-acao";
import { Check } from "@/components/icones";
import { formatarData, rotuloComoFoi } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarFicha } from "@/lib/dados";

export default async function Tarefas({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const { tarefas } = await carregarFicha(id);
  const pendentes = tarefas.filter((t) => !t.concluida_em);
  const feitas = tarefas.filter((t) => t.concluida_em);

  function Item({ t }: { t: (typeof tarefas)[number] }) {
    return (
      <li className="flex items-start justify-between gap-2 py-3 text-sm">
        <div>
          <p className="font-medium text-tinta">
            {t.concluida_em && <Check className="mr-1 inline h-4 w-4 -translate-y-px text-enlace" />}
            {t.titulo}
          </p>
          <p className="text-xs text-stone-500">
            {t.concluida_em ? `Feita em ${formatarData(t.concluida_em)}` : "Pendente"}
            {t.vezes ? ` · treinou ${t.vezes} ${t.vezes === 1 ? "vez" : "vezes"}` : ""}
            {rotuloComoFoi(t.como_foi) ? ` · ${rotuloComoFoi(t.como_foi)!.toLowerCase()}` : ""}
          </p>
          {t.obs_familia && <p className="mt-0.5 text-xs italic text-stone-600">Recado da família: “{t.obs_familia}”</p>}
        </div>
        <BotaoAcao
          action={excluirTarefa}
          campos={{ tarefa_id: t.id, crianca_id: id }}
          rotulo="Remover"
          confirmar={`Remover a tarefa "${t.titulo}"?`}
        />
      </li>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Esperando a família</h2>
          <ul className="mt-1 divide-y divide-stone-100">
            {pendentes.length === 0 && <li className="py-3 text-sm text-stone-500">Nenhuma tarefa pendente.</li>}
            {pendentes.map((t) => (
              <Item key={t.id} t={t} />
            ))}
          </ul>
        </section>
        {feitas.length > 0 && (
          <section className="cartao">
            <h2 className="font-semibold text-tinta">Já feitas</h2>
            <ul className="mt-1 divide-y divide-stone-100">
              {feitas.map((t) => (
                <Item key={t.id} t={t} />
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="cartao h-fit">
        <h2 className="font-semibold text-tinta">Nova tarefa para casa</h2>
        <div className="mt-3">
          <ActionForm action={criarTarefa} rotulo="Enviar tarefa" limparAoSalvar>
            <input type="hidden" name="crianca_id" value={id} />
            <label className="rotulo">
              Título
              <input name="titulo" required maxLength={160} placeholder="Ex.: Brincar de pedir na hora do lanche" className="campo" />
            </label>
            <label className="rotulo">
              Como fazer
              <textarea name="instrucoes" rows={3} maxLength={2000} className="campo" />
            </label>
          </ActionForm>
        </div>
      </aside>
    </div>
  );
}
