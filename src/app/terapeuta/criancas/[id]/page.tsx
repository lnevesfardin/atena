import Link from "next/link";
import {
  alternarPrograma,
  criarPrograma,
  criarTarefa,
  excluirSessao,
  excluirTarefa,
  gerarConvite,
  registrarSessao,
} from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { Copiar } from "@/components/copiar";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { Mensagens } from "@/components/mensagens";
import { NIVEIS_AJUDA, formatarData, percentual, rotuloAjuda } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarFicha, serieDoPrograma } from "@/lib/dados";
import { origem } from "@/lib/origem";
import { createClient } from "@/lib/supabase/server";

function hojeNoBrasil(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

export default async function FichaTerapeuta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirPapel("terapeuta");
  const { crianca, programas, sessoes, tarefas, mensagens } = await carregarFicha(id);

  const supabase = await createClient();
  const [{ data: convites }, { data: familias }] = await Promise.all([
    supabase
      .from("convites")
      .select("token, expira_em")
      .eq("crianca_id", id)
      .is("usado_em", null)
      .gt("expira_em", new Date().toISOString())
      .order("criado_em", { ascending: false })
      .limit(1),
    supabase.from("familia_crianca").select("familia:profiles(nome)").eq("crianca_id", id),
  ]);
  const convite = convites?.[0];
  const base = await origem();
  const nomesFamilias = ((familias ?? []) as unknown as { familia: { nome: string } | null }[])
    .map((f) => f.familia?.nome || "Família")
    .filter(Boolean);

  const ativos = programas.filter((p) => p.ativo);
  const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/terapeuta" className="text-sm text-stone-500 hover:text-stone-800">
          ← Crianças
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">{crianca.nome}</h1>
        {crianca.data_nascimento && (
          <p className="text-sm text-stone-500">Nascimento: {formatarData(crianca.data_nascimento)}</p>
        )}
      </div>

      <section className="cartao">
        <h2 className="font-semibold text-stone-900">Família</h2>
        <p className="mt-1 text-sm text-stone-600">
          {nomesFamilias.length > 0
            ? `Acompanhando: ${nomesFamilias.join(", ")}.`
            : "Nenhuma família conectada ainda."}
        </p>
        {convite ? (
          <div className="mt-3 space-y-1">
            <p className="text-sm text-stone-600">
              Link de convite (vale até {formatarData(convite.expira_em)}, uso único):
            </p>
            <Copiar texto={`${base}/convite/${convite.token}`} />
          </div>
        ) : (
          <div className="mt-3">
            <ActionForm action={gerarConvite} rotulo="Gerar link de convite" rotuloEnviando="Gerando...">
              <input type="hidden" name="crianca_id" value={id} />
            </ActionForm>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cartao">
          <h2 className="font-semibold text-stone-900">Registrar sessão</h2>
          {ativos.length === 0 && (
            <p className="mt-1 text-sm text-stone-500">Cadastre objetivos abaixo para registrar tentativas.</p>
          )}
          <div className="mt-3">
            <ActionForm action={registrarSessao} rotulo="Salvar sessão" limparAoSalvar>
              <input type="hidden" name="crianca_id" value={id} />
              <label className="rotulo">
                Data
                <input name="data" type="date" defaultValue={hojeNoBrasil()} required className="campo" />
              </label>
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
              <p className="text-xs text-stone-500">Deixe as tentativas em branco nos objetivos não trabalhados hoje.</p>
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

        <section className="cartao">
          <h2 className="font-semibold text-stone-900">Objetivos</h2>
          <ul className="mt-3 space-y-4">
            {programas.length === 0 && <li className="text-sm text-stone-500">Nenhum objetivo ainda.</li>}
            {programas.map((p) => (
              <li key={p.id} className={p.ativo ? "" : "opacity-60"}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-stone-900">{p.titulo}</p>
                    {p.descricao_familia && <p className="text-sm text-stone-500">{p.descricao_familia}</p>}
                  </div>
                  <form action={alternarPrograma}>
                    <input type="hidden" name="programa_id" value={p.id} />
                    <input type="hidden" name="crianca_id" value={id} />
                    <input type="hidden" name="ativo" value={String(!p.ativo)} />
                    <button type="submit" className="text-xs font-medium text-marca-700 hover:underline">
                      {p.ativo ? "Pausar" : "Reativar"}
                    </button>
                  </form>
                </div>
                <div className="mt-2">
                  <GraficoProgresso titulo={p.titulo} pontos={serieDoPrograma(sessoes, p.id)} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-stone-100 pt-4">
            <h3 className="text-sm font-semibold text-stone-800">Novo objetivo</h3>
            <div className="mt-2">
              <ActionForm action={criarPrograma} rotulo="Adicionar objetivo" limparAoSalvar>
                <input type="hidden" name="crianca_id" value={id} />
                <label className="rotulo">
                  Nome do objetivo
                  <input name="titulo" required maxLength={120} placeholder="Ex.: Pedir água com palavra" className="campo" />
                </label>
                <label className="rotulo">
                  Explicação para a família
                  <textarea
                    name="descricao_familia"
                    rows={2}
                    maxLength={1000}
                    placeholder="O que isso significa no dia a dia, sem termos técnicos."
                    className="campo"
                  />
                </label>
              </ActionForm>
            </div>
          </div>
        </section>
      </div>

      <section className="cartao">
        <h2 className="font-semibold text-stone-900">Histórico de sessões</h2>
        <ul className="mt-3 divide-y divide-stone-100">
          {sessoes.length === 0 && <li className="text-sm text-stone-500">Nenhuma sessão registrada.</li>}
          {sessoes.map((s) => (
            <li key={s.id} className="py-3">
              <div className="flex items-center justify-between">
                <p className="font-medium text-stone-900">{formatarData(s.data)}</p>
                <form action={excluirSessao}>
                  <input type="hidden" name="sessao_id" value={s.id} />
                  <input type="hidden" name="crianca_id" value={id} />
                  <button type="submit" className="text-xs text-rose-600 hover:underline">
                    Excluir
                  </button>
                </form>
              </div>
              <ul className="mt-1 text-sm text-stone-600">
                {s.registros.map((r) => (
                  <li key={r.programa_id}>
                    {tituloDe.get(r.programa_id) ?? "Objetivo"}: {r.acertos}/{r.tentativas} (
                    {percentual(r.acertos, r.tentativas)}%) · {rotuloAjuda(r.nivel_ajuda, "terapeuta")}
                  </li>
                ))}
              </ul>
              {s.resumo_familia && <p className="mt-1 text-sm italic text-stone-500">“{s.resumo_familia}”</p>}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cartao">
          <h2 className="font-semibold text-stone-900">Tarefas para casa</h2>
          <ul className="mt-3 space-y-2">
            {tarefas.length === 0 && <li className="text-sm text-stone-500">Nenhuma tarefa enviada.</li>}
            {tarefas.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-stone-900">
                    {t.concluida_em ? "✓ " : ""}
                    {t.titulo}
                  </p>
                  <p className="text-xs text-stone-500">
                    {t.concluida_em ? `Feita em ${formatarData(t.concluida_em)}` : "Pendente"}
                  </p>
                </div>
                <form action={excluirTarefa}>
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <input type="hidden" name="crianca_id" value={id} />
                  <button type="submit" className="text-xs text-rose-600 hover:underline">
                    Remover
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-stone-100 pt-4">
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
        </section>

        <Mensagens mensagens={mensagens} criancaId={id} meuId={perfil.id} />
      </div>
    </div>
  );
}
