import Link from "next/link";
import { criarCrianca } from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { aindaVaiAcontecer, formatarDataHora } from "@/lib/aba";
import { createClient } from "@/lib/supabase/server";
import type { Crianca } from "@/lib/tipos";
import { SetaDireita } from "@/components/icones";

export default async function PainelTerapeuta() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("criancas")
    .select("id, nome, data_nascimento, proxima_sessao, arquivada")
    .order("nome");
  const todas = (data ?? []) as Crianca[];

  // Tarefas que a família ainda não fez, por criança. Só aparecem no cartão
  // quando há alguma; sem pendência, o cartão fica como estava.
  const { data: abertas } = await supabase.from("tarefas").select("crianca_id").is("concluida_em", null);
  const pendentes = new Map<string, number>();
  for (const t of (abertas ?? []) as { crianca_id: string }[]) {
    pendentes.set(t.crianca_id, (pendentes.get(t.crianca_id) ?? 0) + 1);
  }
  const criancas = todas.filter((c) => !c.arquivada);
  const arquivadas = todas.filter((c) => c.arquivada);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight text-tinta">Crianças</h1>
        {criancas.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">
            Nenhuma criança cadastrada ainda. Comece pelo formulário ao lado.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {criancas.map((c) => (
              <li key={c.id}>
                <Link href={`/terapeuta/criancas/${c.id}`} className="cartao block hover:border-marca-500">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-tinta">{c.nome}</p>
                    <SetaDireita className="h-4 w-4 text-stone-400" />
                  </div>
                  {(aindaVaiAcontecer(c.proxima_sessao) || pendentes.has(c.id)) && (
                    <p className="mt-1 text-xs text-stone-500">
                      {aindaVaiAcontecer(c.proxima_sessao) && <>Próxima: {formatarDataHora(c.proxima_sessao)}</>}
                      {aindaVaiAcontecer(c.proxima_sessao) && pendentes.has(c.id) && " · "}
                      {pendentes.has(c.id) && (
                        <>
                          {pendentes.get(c.id)} {pendentes.get(c.id) === 1 ? "tarefa pendente" : "tarefas pendentes"}
                        </>
                      )}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {arquivadas.length > 0 && (
          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-medium text-stone-600 hover:underline">
              Arquivadas ({arquivadas.length})
            </summary>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {arquivadas.map((c) => (
                <li key={c.id}>
                  <Link href={`/terapeuta/criancas/${c.id}`} className="cartao block opacity-70 hover:border-marca-500">
                    <p className="font-semibold text-tinta">{c.nome}</p>
                    <p className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-enlace">
                      Abrir ficha
                      <SetaDireita />
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <aside className="cartao h-fit">
        <h2 className="font-semibold text-tinta">Cadastrar criança</h2>
        <div className="mt-3">
          <ActionForm action={criarCrianca} rotulo="Cadastrar">
            <label className="rotulo">
              Nome
              <input name="nome" required maxLength={120} className="campo" />
            </label>
            <label className="rotulo">
              Data de nascimento (opcional)
              <input name="data_nascimento" type="date" className="campo" />
            </label>
          </ActionForm>
        </div>
      </aside>
    </div>
  );
}
