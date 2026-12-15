import Link from "next/link";
import { BotaoImprimir } from "@/components/botao-imprimir";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { SetaEsquerda } from "@/components/icones";
import { Logo } from "@/components/logo";
import { MarcadorObjetivo } from "@/components/marcador-objetivo";
import { formatarData, percentual, rotuloAjuda } from "@/lib/aba";
import { coresPorPrograma } from "@/lib/cores";
import { serieDoPrograma, type FichaCrianca } from "@/lib/dados";

const MAX_SESSOES = 20;

function dataDeHoje(): string {
  return new Date().toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// Página feita para o navegador imprimir (ou "Salvar como PDF"): o cabeçalho do
// app some, os blocos não quebram no meio e sobra só logo, gráficos e sessões.
// Não inclui mensagens nem tarefas: conversa com a equipe fica fora do papel.
export function Relatorio({
  ficha,
  para,
  voltar,
}: {
  ficha: FichaCrianca;
  para: "terapeuta" | "familia";
  voltar: string;
}) {
  const { crianca, programas, sessoes } = ficha;
  const primeiroNome = crianca.nome.split(" ")[0];
  const ativos = programas.filter((p) => p.ativo);
  const cores = coresPorPrograma(programas);
  const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));
  const recentes = sessoes.slice(0, MAX_SESSOES);
  const maisNova = sessoes[0];
  const maisAntiga = sessoes[sessoes.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href={voltar} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-tinta">
          <SetaEsquerda />
          Voltar
        </Link>
        <BotaoImprimir />
      </div>

      <article className="tema-claro space-y-6 rounded-xl border border-stone-200 bg-superficie p-5 text-stone-800 print:rounded-none print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-enlace">
              Relatório de acompanhamento
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-tinta">{crianca.nome}</h1>
            <p className="mt-1 text-sm text-stone-600">
              {crianca.data_nascimento && `Nascimento: ${formatarData(crianca.data_nascimento)} · `}
              Gerado em {dataDeHoje()}
            </p>
            {maisNova && (
              <p className="text-sm text-stone-600">
                {sessoes.length === 1
                  ? `Sessão de ${formatarData(maisNova.data)}`
                  : `Sessões de ${formatarData(maisAntiga.data)} a ${formatarData(maisNova.data)}`}
              </p>
            )}
          </div>
          <Logo className="h-10 w-auto shrink-0" claro />
        </header>

        <section>
          <h2 className="font-semibold text-tinta">Objetivos da terapia</h2>
          <p className="mt-1 text-sm text-stone-600">
            A linha mostra a porcentagem de vezes em que {primeiroNome} conseguiu, sessão a sessão. Oscilar faz
            parte do aprendizado: o que importa é a tendência ao longo do tempo.
          </p>
          <ul className="mt-4 space-y-5">
            {ativos.length === 0 && <li className="text-sm text-stone-500">Nenhum objetivo cadastrado.</li>}
            {ativos.map((p) => (
              <li key={p.id} className="break-inside-avoid">
                <p className="flex items-center gap-2 font-medium text-tinta">
                  <MarcadorObjetivo cor={cores.get(p.id)!} />
                  {p.titulo}
                </p>
                {p.descricao_familia && <p className="text-sm text-stone-600">{p.descricao_familia}</p>}
                <div className="mt-2 max-w-md">
                  <GraficoProgresso
                    titulo={p.titulo}
                    pontos={serieDoPrograma(sessoes, p.id)}
                    cor={cores.get(p.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-tinta">
            Sessões{sessoes.length > MAX_SESSOES ? ` (as ${MAX_SESSOES} mais recentes)` : ""}
          </h2>
          <ul className="mt-2 divide-y divide-stone-100">
            {recentes.length === 0 && <li className="py-2 text-sm text-stone-500">Nenhuma sessão registrada.</li>}
            {recentes.map((s) => (
              <li key={s.id} className="break-inside-avoid py-3">
                <p className="font-medium text-tinta">{formatarData(s.data)}</p>
                {s.resumo_familia && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-stone-700">{s.resumo_familia}</p>
                )}
                {s.registros.length > 0 && (
                  <ul className="mt-2 space-y-0.5 text-sm text-stone-600">
                    {s.registros.map((r) => (
                      <li key={r.programa_id}>
                        <span className="font-medium">{tituloDe.get(r.programa_id) ?? "Objetivo"}</span>:{" "}
                        {para === "familia"
                          ? `conseguiu ${r.acertos} de ${r.tentativas} vezes (${percentual(r.acertos, r.tentativas)}%) — ${rotuloAjuda(r.nivel_ajuda, "familia").toLowerCase()}`
                          : `${r.acertos}/${r.tentativas} (${percentual(r.acertos, r.tentativas)}%) · ${rotuloAjuda(r.nivel_ajuda, "terapeuta")}`}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t border-stone-200 pt-3 text-xs text-stone-500">
          Este documento contém dados de saúde de {primeiroNome}. Compartilhe apenas com quem precisa ter acesso.
        </footer>
      </article>
    </div>
  );
}
