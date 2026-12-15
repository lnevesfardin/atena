import { alternarPrograma, criarPrograma, editarPrograma } from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import { BotaoAcao } from "@/components/botao-acao";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { MarcadorObjetivo } from "@/components/marcador-objetivo";
import { linkSeguro } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { coresPorPrograma } from "@/lib/cores";
import { carregarFicha, serieDoPrograma } from "@/lib/dados";

export default async function Objetivos({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const { programas, sessoes } = await carregarFicha(id);
  const cores = coresPorPrograma(programas);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="cartao">
        <h2 className="font-semibold text-tinta">Objetivos</h2>
        <ul className="mt-3 space-y-5">
          {programas.length === 0 && <li className="text-sm text-stone-500">Nenhum objetivo ainda. Adicione o primeiro ao lado.</li>}
          {programas.map((p) => (
            <li key={p.id} className={`border-b border-stone-100 pb-5 last:border-0 last:pb-0 ${p.ativo ? "" : "opacity-60"}`}>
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
                          className="font-medium text-enlace hover:underline"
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
                  className="text-xs font-medium text-enlace hover:underline"
                />
              </div>
              <details className="mt-1">
                <summary className="cursor-pointer text-xs font-medium text-enlace hover:underline">Editar objetivo</summary>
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
                      <textarea name="descricao_familia" rows={2} maxLength={1000} defaultValue={p.descricao_familia} className="campo" />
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
                      <input name="video_url" type="url" maxLength={500} defaultValue={p.video_url ?? ""} placeholder="https://..." className="campo" />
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
      </section>

      <aside className="cartao h-fit">
        <h2 className="font-semibold text-tinta">Novo objetivo</h2>
        <div className="mt-3">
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
      </aside>
    </div>
  );
}
