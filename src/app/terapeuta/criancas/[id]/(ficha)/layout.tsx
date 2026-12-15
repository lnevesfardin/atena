import Link from "next/link";
import { arquivarCrianca } from "@/app/actions/crianca";
import { AbasFicha } from "@/components/abas-ficha";
import { BotaoAcao } from "@/components/botao-acao";
import { SetaEsquerda } from "@/components/icones";
import { aindaVaiAcontecer, formatarData, formatarDataHora } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarCrianca } from "@/lib/dados";
import { createClient } from "@/lib/supabase/server";

export default async function LayoutFicha({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const crianca = await carregarCrianca(id);

  const supabase = await createClient();
  const { count: pendentes } = await supabase
    .from("tarefas")
    .select("id", { count: "exact", head: true })
    .eq("crianca_id", id)
    .is("concluida_em", null);

  const base = `/terapeuta/criancas/${id}`;
  const proxima = aindaVaiAcontecer(crianca.proxima_sessao) ? crianca.proxima_sessao : null;

  return (
    <div className="space-y-5">
      <header>
        <Link href="/terapeuta" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-tinta">
          <SetaEsquerda />
          Crianças
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-tinta">{crianca.nome}</h1>
            <p className="mt-1 text-sm text-stone-500">
              {crianca.data_nascimento && `Nascimento: ${formatarData(crianca.data_nascimento)}`}
              {crianca.data_nascimento && proxima && " · "}
              {proxima && <span className="font-medium text-stone-700">Próxima sessão: {formatarDataHora(proxima)}</span>}
            </p>
          </div>
          <Link href={`${base}/relatorio`} className="botao-secundario h-9 py-0">
            Relatório
          </Link>
        </div>
        {crianca.arquivada && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-stone-100 px-3 py-2 text-sm text-stone-700">
            <span>Esta criança está arquivada e não aparece na lista principal.</span>
            <BotaoAcao
              action={arquivarCrianca}
              campos={{ crianca_id: id, arquivada: "false" }}
              rotulo="Reativar"
              className="text-sm font-medium text-enlace hover:underline"
            />
          </div>
        )}
      </header>

      <AbasFicha
        base={base}
        abas={[
          { href: base, rotulo: "Hoje" },
          { href: `${base}/objetivos`, rotulo: "Objetivos" },
          { href: `${base}/comportamentos`, rotulo: "Comportamentos" },
          { href: `${base}/sessoes`, rotulo: "Sessões" },
          { href: `${base}/tarefas`, rotulo: "Tarefas", contagem: pendentes ?? 0 },
          { href: `${base}/mensagens`, rotulo: "Mensagens" },
          { href: `${base}/ajustes`, rotulo: "Ajustes" },
        ]}
      />

      <div>{children}</div>
    </div>
  );
}
