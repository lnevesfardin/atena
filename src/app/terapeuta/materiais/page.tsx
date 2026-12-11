import { criarMaterial, excluirMaterial } from "@/app/actions/biblioteca";
import { ActionForm } from "@/components/action-form";
import { ListaMateriais } from "@/components/lista-materiais";
import { exigirPapel } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Crianca, Material } from "@/lib/tipos";

export default async function Materiais() {
  const perfil = await exigirPapel("terapeuta");
  const supabase = await createClient();
  const [{ data: m, error }, { data: c }] = await Promise.all([
    supabase
      .from("materiais")
      .select("id, titulo, texto, link, publico, crianca_id, criado_em")
      .eq("terapeuta_id", perfil.id)
      .order("criado_em", { ascending: false }),
    supabase.from("criancas").select("id, nome").eq("terapeuta_id", perfil.id).eq("arquivada", false).order("nome"),
  ]);
  const materiais = (m ?? []) as Material[];
  const criancas = (c ?? []) as Pick<Crianca, "id" | "nome">[];
  const nomeDe = new Map(criancas.map((x) => [x.id, x.nome]));

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_340px]">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Biblioteca para famílias</h1>
        <p className="mt-1 text-sm text-stone-500">
          Textos de orientação, vídeos e PDFs que aparecem no painel das famílias, em &quot;Para ler em casa&quot;.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            A biblioteca ainda não está ativa no banco. Rode de novo o arquivo supabase/schema.sql no SQL Editor do
            Supabase.
          </p>
        )}
        <div className="mt-4">
          <ListaMateriais
            itens={materiais}
            vazio="Nenhum material ainda. Publique o primeiro pelo formulário."
            acoes={(item) => {
              const mat = materiais.find((x) => x.id === item.id)!;
              return (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2 text-xs">
                  <span className="text-stone-500">
                    {mat.crianca_id ? `Só para a família de ${nomeDe.get(mat.crianca_id) ?? "uma criança"}` : "Todas as famílias"}
                    {mat.publico && " · também no perfil público"}
                  </span>
                  <form action={excluirMaterial}>
                    <input type="hidden" name="material_id" value={mat.id} />
                    <button type="submit" className="text-rose-600 hover:underline">
                      Remover
                    </button>
                  </form>
                </div>
              );
            }}
          />
        </div>
      </section>

      <aside className="cartao h-fit">
        <h2 className="font-semibold text-stone-900">Novo material</h2>
        <div className="mt-3">
          <ActionForm action={criarMaterial} rotulo="Publicar" rotuloEnviando="Publicando..." limparAoSalvar>
            <label className="rotulo">
              Título
              <input name="titulo" required maxLength={160} placeholder="Ex.: Como lidar com birras" className="campo" />
            </label>
            <label className="rotulo">
              Texto
              <textarea
                name="texto"
                rows={6}
                maxLength={10000}
                placeholder="Orientação em linguagem simples para os pais."
                className="campo"
              />
            </label>
            <label className="rotulo">
              Link (opcional)
              <input name="link" type="url" maxLength={500} placeholder="https://youtube.com/..." className="campo" />
            </label>
            <label className="rotulo">
              Para quem
              <select name="destino" defaultValue="todas" className="campo">
                <option value="todas">Todas as famílias</option>
                {criancas.map((x) => (
                  <option key={x.id} value={x.id}>
                    Só a família de {x.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-start gap-2 text-sm text-stone-700">
              <input name="publico" type="checkbox" className="mt-1" />
              <span>
                Mostrar também no meu perfil público
                <span className="block text-xs text-stone-500">Só para material de &quot;Todas as famílias&quot;.</span>
              </span>
            </label>
          </ActionForm>
        </div>
      </aside>
    </div>
  );
}
