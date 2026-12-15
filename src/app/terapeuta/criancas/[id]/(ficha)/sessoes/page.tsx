import { excluirSessao } from "@/app/actions/crianca";
import { BotaoAcao } from "@/components/botao-acao";
import { formatarData, percentual, rotuloAjuda } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { carregarFicha } from "@/lib/dados";

export default async function Sessoes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const { programas, sessoes } = await carregarFicha(id);
  const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));

  return (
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
  );
}
