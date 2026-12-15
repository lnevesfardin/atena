import Link from "next/link";
import { definirProximaSessao, registrarSessao } from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { SetaDireita } from "@/components/icones";
import { NIVEIS_AJUDA, formatarDataHora, hojeNoBrasil, paraCampoDataHora } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarFicha } from "@/lib/dados";
import { createClient } from "@/lib/supabase/server";

// "Hoje": o que se faz a cada atendimento. Registrar a sessão é o centro; ao
// lado ficam a próxima sessão e o que está esperando você.
export default async function Hoje({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirPapel("terapeuta");
  const { crianca, programas, tarefas, mensagens } = await carregarFicha(id);
  const supabase = await createClient();
  const { count: familias } = await supabase
    .from("familia_crianca")
    .select("familia_id", { count: "exact", head: true })
    .eq("crianca_id", id);

  const base = `/terapeuta/criancas/${id}`;
  const ativos = programas.filter((p) => p.ativo);
  const pendentes = tarefas.filter((t) => !t.concluida_em);
  const ultimaMensagem = mensagens[mensagens.length - 1];
  const respostaDaFamilia = ultimaMensagem && ultimaMensagem.autor_id !== perfil.id;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section className="cartao">
        <h2 className="font-semibold text-tinta">Registrar sessão</h2>
        {ativos.length === 0 && (
          <p className="mt-1 text-sm text-stone-500">
            Cadastre os{" "}
            <Link href={`${base}/objetivos`} className="font-medium text-enlace hover:underline">
              objetivos
            </Link>{" "}
            para registrar tentativas. Você já pode escrever só o resumo para a família.
          </p>
        )}
        <div className="mt-3">
          <ActionForm action={registrarSessao} rotulo="Salvar sessão" limparAoSalvar>
            <input type="hidden" name="crianca_id" value={id} />
            <label className="rotulo max-w-48">
              Data
              <input name="data" type="date" defaultValue={hojeNoBrasil()} required className="campo" />
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              {ativos.map((p) => (
                <fieldset key={p.id} className="rounded-xl border border-stone-200 p-3">
                  <legend className="px-1 text-sm font-semibold text-stone-800">{p.titulo}</legend>
                  <input type="hidden" name="programa_id" value={p.id} />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="rotulo">
                      Acertos
                      <input name={`acertos__${p.id}`} type="number" min={0} max={200} inputMode="numeric" className="campo" />
                    </label>
                    <label className="rotulo">
                      Tentativas
                      <input name={`tentativas__${p.id}`} type="number" min={1} max={200} inputMode="numeric" className="campo" />
                    </label>
                  </div>
                  <label className="rotulo mt-2">
                    Nível de ajuda
                    <select name={`nivel__${p.id}`} defaultValue="independente" className="campo">
                      {NIVEIS_AJUDA.map((n) => (
                        <option key={n.valor} value={n.valor}>
                          {n.terapeuta}
                        </option>
                      ))}
                    </select>
                  </label>
                </fieldset>
              ))}
            </div>
            {ativos.length > 0 && (
              <p className="text-xs text-stone-500">Deixe as tentativas em branco nos objetivos não trabalhados hoje.</p>
            )}
            <label className="rotulo">
              Resumo para a família
              <textarea
                name="resumo_familia"
                rows={3}
                maxLength={2000}
                placeholder="Como foi a sessão, em linguagem simples."
                className="campo"
              />
            </label>
          </ActionForm>
        </div>
      </section>

      <div className="space-y-6">
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Próxima sessão</h2>
          <p className="mt-1 text-sm text-stone-600">
            {crianca.proxima_sessao
              ? `Marcada para ${formatarDataHora(crianca.proxima_sessao)} (horário de Brasília).`
              : "Nenhuma marcada. A família vê a data no topo da ficha."}
          </p>
          <div className="mt-3">
            <ActionForm action={definirProximaSessao} rotulo="Salvar" rotuloEnviando="Salvando...">
              <input type="hidden" name="crianca_id" value={id} />
              <label className="rotulo">
                Data e hora
                <input
                  name="quando"
                  type="datetime-local"
                  defaultValue={paraCampoDataHora(crianca.proxima_sessao)}
                  className="campo"
                />
              </label>
              <p className="text-xs text-stone-500">Deixe em branco e salve para remover.</p>
            </ActionForm>
          </div>
        </section>

        <section className="cartao">
          <h2 className="font-semibold text-tinta">Pendências</h2>
          <ul className="mt-2 divide-y divide-stone-100 text-sm">
            <li className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-stone-700">
                {pendentes.length === 0
                  ? "Nenhuma tarefa esperando a família"
                  : `${pendentes.length} ${pendentes.length === 1 ? "tarefa esperando" : "tarefas esperando"} a família`}
              </span>
              <Link href={`${base}/tarefas`} className="link-discreto shrink-0">
                Ver <SetaDireita />
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 text-stone-700">
                {ultimaMensagem ? (
                  <>
                    <span className="block text-xs text-stone-500">
                      {respostaDaFamilia ? "Última mensagem da família" : "Sua última mensagem"}
                    </span>
                    <span className="block truncate">{ultimaMensagem.texto}</span>
                  </>
                ) : (
                  "Nenhuma mensagem ainda"
                )}
              </span>
              <Link href={`${base}/mensagens`} className="link-discreto shrink-0">
                Abrir <SetaDireita />
              </Link>
            </li>
            {!familias && (
              <li className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-stone-700">Nenhuma família conectada</span>
                <Link href={`${base}/ajustes`} className="link-discreto shrink-0">
                  Convidar <SetaDireita />
                </Link>
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
