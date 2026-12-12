import Link from "next/link";
import {
  alternarPrograma,
  arquivarCrianca,
  criarPrograma,
  criarTarefa,
  definirProximaSessao,
  editarCrianca,
  editarPrograma,
  excluirCrianca,
  excluirSessao,
  excluirTarefa,
  gerarConvite,
  registrarSessao,
  removerFamilia,
  revogarConvites,
} from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { BotaoAcao } from "@/components/botao-acao";
import { Copiar } from "@/components/copiar";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { MarcadorObjetivo } from "@/components/marcador-objetivo";
import { Mensagens } from "@/components/mensagens";
import { SecaoComportamentos } from "@/components/secao-comportamentos";
import {
  NIVEIS_AJUDA,
  formatarData,
  formatarDataHora,
  hojeNoBrasil,
  linkSeguro,
  paraCampoDataHora,
  percentual,
  rotuloAjuda,
  rotuloComoFoi,
} from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { coresPorPrograma } from "@/lib/cores";
import { carregarComportamentos, diaValido } from "@/lib/comportamentos";
import { carregarFicha, serieDoPrograma } from "@/lib/dados";
import { origem } from "@/lib/origem";
import { createClient } from "@/lib/supabase/server";
import { linkAvisoWhatsApp } from "@/lib/whatsapp";

export default async function FichaTerapeuta({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dia?: string }>;
}) {
  const { id } = await params;
  const { dia: diaPedido } = await searchParams;
  const perfil = await exigirPapel("terapeuta");
  const { crianca, programas, sessoes, tarefas, mensagens } = await carregarFicha(id);
  const dia = diaValido(diaPedido);
  const comportamentos = await carregarComportamentos(id, dia);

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
    supabase.from("familia_crianca").select("familia_id, familia:profiles(nome)").eq("crianca_id", id),
  ]);
  const convite = convites?.[0];
  const base = await origem();
  const familiasConectadas = ((familias ?? []) as unknown as {
    familia_id: string;
    familia: { nome: string } | null;
  }[]).map((f) => ({ id: f.familia_id, nome: f.familia?.nome || "Família" }));

  const primeiroNome = crianca.nome.split(" ")[0];
  const ativos = programas.filter((p) => p.ativo);
  const cores = coresPorPrograma(programas);
  const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/terapeuta" className="text-sm text-stone-500 hover:text-stone-800">
          ← Crianças
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta">{crianca.nome}</h1>
        {crianca.data_nascimento && (
          <p className="text-sm text-stone-500">Nascimento: {formatarData(crianca.data_nascimento)}</p>
        )}
        {crianca.arquivada && (
          <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-stone-100 px-3 py-2 text-sm text-stone-700">
            <span>Esta criança está arquivada e não aparece na lista principal.</span>
            <BotaoAcao
              action={arquivarCrianca}
              campos={{ crianca_id: id, arquivada: "false" }}
              rotulo="Reativar"
              className="text-sm font-medium text-marca-700 hover:underline"
            />
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link
            href={`/terapeuta/criancas/${id}/relatorio`}
            className="text-sm font-medium text-marca-700 hover:underline"
          >
            Relatório para imprimir
          </Link>
          <Link
            href={`/terapeuta/criancas/${id}/escalas`}
            className="text-sm font-medium text-marca-700 hover:underline"
          >
            Escalas (ASRS-18)
          </Link>
          <a
            href={`/terapeuta/criancas/${id}/exportar?tipo=sessoes`}
            className="text-sm font-medium text-marca-700 hover:underline"
          >
            Baixar sessões (CSV)
          </a>
          <a
            href={`/terapeuta/criancas/${id}/exportar?tipo=tarefas`}
            className="text-sm font-medium text-marca-700 hover:underline"
          >
            Baixar tarefas (CSV)
          </a>
          <a
            href={`/terapeuta/criancas/${id}/exportar?tipo=comportamentos`}
            className="text-sm font-medium text-marca-700 hover:underline"
          >
            Baixar comportamentos (CSV)
          </a>
          <a
            href={linkAvisoWhatsApp(primeiroNome, base)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-marca-700 hover:underline"
          >
            Avisar a família no WhatsApp
          </a>
        </div>
        <details className="mt-2">
          <summary className="cursor-pointer text-sm font-medium text-marca-700 hover:underline">
            Editar dados da criança
          </summary>
          <div className="mt-3 max-w-md">
            <ActionForm action={editarCrianca} rotulo="Salvar dados" rotuloEnviando="Salvando...">
              <input type="hidden" name="crianca_id" value={id} />
              <label className="rotulo">
                Nome
                <input name="nome" required maxLength={120} defaultValue={crianca.nome} className="campo" />
              </label>
              <label className="rotulo">
                Data de nascimento (opcional)
                <input
                  name="data_nascimento"
                  type="date"
                  defaultValue={crianca.data_nascimento ?? ""}
                  className="campo"
                />
              </label>
            </ActionForm>
          </div>
        </details>
      </div>

      <section className="cartao">
        <h2 className="font-semibold text-tinta">Próxima sessão</h2>
        <p className="mt-1 text-sm text-stone-600">
          {crianca.proxima_sessao
            ? `Marcada para ${formatarDataHora(crianca.proxima_sessao)} (horário de Brasília). A família vê no topo da ficha.`
            : "Nenhuma marcada. Quando você definir, a família vê no topo da ficha."}
        </p>
        <div className="mt-3 max-w-xs">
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
        <h2 className="font-semibold text-tinta">Família</h2>
        {familiasConectadas.length === 0 ? (
          <p className="mt-1 text-sm text-stone-600">Nenhuma família conectada ainda.</p>
        ) : (
          <ul className="mt-2 divide-y divide-stone-100">
            {familiasConectadas.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="text-stone-700">{f.nome}</span>
                <BotaoAcao
                  action={removerFamilia}
                  campos={{ crianca_id: id, familia_id: f.id }}
                  rotulo="Remover acesso"
                  confirmar={`Remover o acesso de ${f.nome} a esta criança? A conta continua existindo; um novo convite devolve o acesso.`}
                />
              </li>
            ))}
          </ul>
        )}
        {convite ? (
          <div className="mt-3 space-y-2">
            <p className="text-sm text-stone-600">
              Link de convite (vale até {formatarData(convite.expira_em)}, uso único):
            </p>
            <Copiar texto={`${base}/convite/${convite.token}`} />
            <BotaoAcao
              action={revogarConvites}
              campos={{ crianca_id: id }}
              rotulo="Revogar este link"
              confirmar="Revogar este link? Quem ainda não abriu não vai conseguir usar."
            />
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
          <h2 className="font-semibold text-tinta">Registrar sessão</h2>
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
          <h2 className="font-semibold text-tinta">Objetivos</h2>
          <ul className="mt-3 space-y-4">
            {programas.length === 0 && <li className="text-sm text-stone-500">Nenhum objetivo ainda.</li>}
            {programas.map((p) => (
              <li key={p.id} className={p.ativo ? "" : "opacity-60"}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-2 font-medium text-tinta">
                      <MarcadorObjetivo cor={cores.get(p.id)!} />
                      {p.titulo}
                    </p>
                    {p.descricao_familia && <p className="text-sm text-stone-500">{p.descricao_familia}</p>}
                    {(p.orientacao_casa || p.video_url) && (
                      <p className="text-xs text-stone-500">
                        Em casa: {p.orientacao_casa ? "orientação cadastrada" : ""}
                        {p.orientacao_casa && p.video_url ? " · " : ""}
                        {linkSeguro(p.video_url) && (
                          <a
                            href={linkSeguro(p.video_url)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-marca-700 hover:underline"
                          >
                            vídeo
                          </a>
                        )}
                      </p>
                    )}
                  </div>
                  <BotaoAcao
                    action={alternarPrograma}
                    campos={{ programa_id: p.id, crianca_id: id, ativo: String(!p.ativo) }}
                    rotulo={p.ativo ? "Pausar" : "Reativar"}
                    className="text-xs font-medium text-marca-700 hover:underline"
                  />
                </div>
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs font-medium text-marca-700 hover:underline">
                    Editar objetivo
                  </summary>
                  <div className="mt-2">
                    <ActionForm action={editarPrograma} rotulo="Salvar objetivo" rotuloEnviando="Salvando...">
                      <input type="hidden" name="programa_id" value={p.id} />
                      <input type="hidden" name="crianca_id" value={id} />
                      <label className="rotulo">
                        Nome do objetivo
                        <input name="titulo" required maxLength={120} defaultValue={p.titulo} className="campo" />
                      </label>
                      <label className="rotulo">
                        Explicação para a família
                        <textarea
                          name="descricao_familia"
                          rows={2}
                          maxLength={1000}
                          defaultValue={p.descricao_familia}
                          className="campo"
                        />
                      </label>
                      <label className="rotulo">
                        Como treinar em casa (a família vê)
                        <textarea
                          name="orientacao_casa"
                          rows={3}
                          maxLength={2000}
                          defaultValue={p.orientacao_casa}
                          placeholder="Passo a passo simples para o dia a dia."
                          className="campo"
                        />
                      </label>
                      <label className="rotulo">
                        Link de vídeo (opcional)
                        <input
                          name="video_url"
                          type="url"
                          maxLength={500}
                          defaultValue={p.video_url ?? ""}
                          placeholder="https://..."
                          className="campo"
                        />
                      </label>
                    </ActionForm>
                  </div>
                </details>
                <div className="mt-2">
                  <GraficoProgresso titulo={p.titulo} pontos={serieDoPrograma(sessoes, p.id)} cor={cores.get(p.id)} />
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
                <label className="rotulo">
                  Como treinar em casa (opcional)
                  <textarea
                    name="orientacao_casa"
                    rows={3}
                    maxLength={2000}
                    placeholder="Passo a passo simples para a família repetir no dia a dia."
                    className="campo"
                  />
                </label>
                <label className="rotulo">
                  Link de vídeo (opcional)
                  <input name="video_url" type="url" maxLength={500} placeholder="https://..." className="campo" />
                </label>
              </ActionForm>
            </div>
          </div>
        </section>
      </div>

      <SecaoComportamentos criancaId={id} dia={dia} dados={comportamentos} />

      <section className="cartao">
        <h2 className="font-semibold text-tinta">Histórico de sessões</h2>
        <ul className="mt-3 divide-y divide-stone-100">
          {sessoes.length === 0 && <li className="text-sm text-stone-500">Nenhuma sessão registrada.</li>}
          {sessoes.map((s) => (
            <li key={s.id} className="py-3">
              <div className="flex items-center justify-between">
                <p className="font-medium text-tinta">{formatarData(s.data)}</p>
                <BotaoAcao
                  action={excluirSessao}
                  campos={{ sessao_id: s.id, crianca_id: id }}
                  rotulo="Excluir"
                  confirmar={`Excluir a sessão de ${formatarData(s.data)}? Isso também remove os registros dela e não dá para desfazer.`}
                />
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
          <h2 className="font-semibold text-tinta">Tarefas para casa</h2>
          <ul className="mt-3 space-y-2">
            {tarefas.length === 0 && <li className="text-sm text-stone-500">Nenhuma tarefa enviada.</li>}
            {tarefas.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-tinta">
                    {t.concluida_em ? "✓ " : ""}
                    {t.titulo}
                  </p>
                  <p className="text-xs text-stone-500">
                    {t.concluida_em ? `Feita em ${formatarData(t.concluida_em)}` : "Pendente"}
                    {t.vezes ? ` · treinou ${t.vezes} ${t.vezes === 1 ? "vez" : "vezes"}` : ""}
                    {rotuloComoFoi(t.como_foi) ? ` · ${rotuloComoFoi(t.como_foi)!.toLowerCase()}` : ""}
                  </p>
                  {t.obs_familia && (
                    <p className="mt-0.5 text-xs italic text-stone-600">Recado da família: “{t.obs_familia}”</p>
                  )}
                </div>
                <BotaoAcao
                  action={excluirTarefa}
                  campos={{ tarefa_id: t.id, crianca_id: id }}
                  rotulo="Remover"
                  confirmar={`Remover a tarefa "${t.titulo}"?`}
                />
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

      <section className="cartao border-stone-300">
        <h2 className="font-semibold text-tinta">Arquivar ou excluir</h2>
        {!crianca.arquivada && (
          <div className="mt-2 space-y-1">
            <p className="text-sm text-stone-600">
              Arquivar tira {primeiroNome} da lista principal, mas guarda todo o histórico. Dá para reativar quando quiser.
            </p>
            <BotaoAcao
              action={arquivarCrianca}
              campos={{ crianca_id: id, arquivada: "true" }}
              rotulo="Arquivar criança"
              className="botao-secundario"
              confirmar={`Arquivar ${crianca.nome}? O histórico fica guardado e você pode reativar depois.`}
            />
          </div>
        )}
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-rose-700 hover:underline">
            Excluir definitivamente
          </summary>
          <div className="mt-3 max-w-md space-y-3">
            <p className="text-sm text-stone-700">
              Apaga {crianca.nome} e tudo que está ligado: objetivos, sessões, registros, tarefas, mensagens e acesso das
              famílias. <strong>Não dá para desfazer.</strong> Se só quer tirar da lista, prefira arquivar.
            </p>
            <ActionForm action={excluirCrianca} rotulo="Excluir para sempre" rotuloEnviando="Excluindo...">
              <input type="hidden" name="crianca_id" value={id} />
              <label className="rotulo">
                Para confirmar, digite o nome completo: <span className="font-semibold">{crianca.nome}</span>
                <input name="confirmacao" required autoComplete="off" className="campo" />
              </label>
            </ActionForm>
          </div>
        </details>
      </section>
    </div>
  );
}
