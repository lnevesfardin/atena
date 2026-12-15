import {
  arquivarCrianca,
  editarCrianca,
  excluirCrianca,
  gerarConvite,
  removerFamilia,
  revogarConvites,
} from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { BotaoAcao } from "@/components/botao-acao";
import { Copiar } from "@/components/copiar";
import { formatarData } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarCrianca } from "@/lib/dados";
import { origem } from "@/lib/origem";
import { createClient } from "@/lib/supabase/server";
import { linkAvisoWhatsApp } from "@/lib/whatsapp";

export default async function Ajustes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const crianca = await carregarCrianca(id);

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
  const rota = `/terapeuta/criancas/${id}`;
  const linkItem = "text-sm font-medium text-enlace hover:underline";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="space-y-6">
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

        <section className="cartao">
          <h2 className="font-semibold text-tinta">Relatórios e exportação</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <a href={`${rota}/relatorio`} className={linkItem}>
                Relatório para imprimir
              </a>
            </li>
            <li>
              <a href={`${rota}/exportar?tipo=sessoes`} className={linkItem}>
                Baixar sessões (CSV)
              </a>
            </li>
            <li>
              <a href={`${rota}/exportar?tipo=tarefas`} className={linkItem}>
                Baixar tarefas (CSV)
              </a>
            </li>
            <li>
              <a href={`${rota}/exportar?tipo=comportamentos`} className={linkItem}>
                Baixar comportamentos (CSV)
              </a>
            </li>
            <li>
              <a
                href={linkAvisoWhatsApp(primeiroNome, base)}
                target="_blank"
                rel="noopener noreferrer"
                className={linkItem}
              >
                Avisar a família no WhatsApp
              </a>
            </li>
          </ul>
        </section>
      </div>

      <div className="space-y-6">
        <section className="cartao">
          <h2 className="font-semibold text-tinta">Dados da criança</h2>
          <div className="mt-3">
            <ActionForm action={editarCrianca} rotulo="Salvar dados" rotuloEnviando="Salvando...">
              <input type="hidden" name="crianca_id" value={id} />
              <label className="rotulo">
                Nome
                <input name="nome" required maxLength={120} defaultValue={crianca.nome} className="campo" />
              </label>
              <label className="rotulo">
                Data de nascimento (opcional)
                <input name="data_nascimento" type="date" defaultValue={crianca.data_nascimento ?? ""} className="campo" />
              </label>
            </ActionForm>
          </div>
        </section>

        <section className="cartao border-stone-300">
          <h2 className="font-semibold text-tinta">Arquivar ou excluir</h2>
          {!crianca.arquivada && (
            <div className="mt-2 space-y-2">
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
            <div className="mt-3 space-y-3">
              <p className="text-sm text-stone-700">
                Apaga {crianca.nome} e tudo que está ligado: objetivos, sessões, registros, tarefas, mensagens e acesso
                das famílias. <strong>Não dá para desfazer.</strong> Se só quer tirar da lista, prefira arquivar.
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
    </div>
  );
}
