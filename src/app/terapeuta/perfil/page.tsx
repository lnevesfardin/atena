import Link from "next/link";
import { salvarPerfil } from "@/app/actions/biblioteca";
import { ActionForm } from "@/components/action-form";
import { Copiar } from "@/components/copiar";
import { Externo } from "@/components/icones";
import { exigirPapel } from "@/lib/auth";
import { origem } from "@/lib/origem";
import { sugerirSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

type Dados = {
  nome: string;
  slug: string | null;
  registro: string;
  cidade: string;
  abordagem: string;
  bio: string;
  formacao: string;
  whatsapp: string;
  publico: boolean;
};

function formatarWhatsapp(n: string): string {
  // Mostra sem o 55 para o terapeuta reconhecer o próprio número.
  return n.startsWith("55") ? n.slice(2) : n;
}

export default async function Perfil() {
  const perfil = await exigirPapel("terapeuta");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("nome, slug, registro, cidade, abordagem, bio, formacao, whatsapp, publico")
    .eq("id", perfil.id)
    .maybeSingle<Dados>();
  const d: Dados = data ?? {
    nome: perfil.nome,
    slug: null,
    registro: "",
    cidade: "",
    abordagem: "",
    bio: "",
    formacao: "",
    whatsapp: "",
    publico: false,
  };
  const endereco = d.slug ? `${await origem()}/p/${d.slug}` : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-tinta">Perfil público</h1>
        <p className="mt-1 text-sm text-stone-500">
          Uma página para divulgar seu trabalho: formação, abordagem, botão de WhatsApp e os materiais que você marcar
          como públicos. Dados das crianças nunca aparecem aqui.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          O perfil público ainda não está ativo no banco. Rode de novo o arquivo supabase/schema.sql no SQL Editor do
          Supabase.
        </p>
      )}

      {endereco && d.publico && (
        <section className="cartao space-y-2">
          <p className="text-sm text-stone-600">Seu perfil está no ar:</p>
          <Copiar texto={endereco} />
          <Link href={`/p/${d.slug}`} target="_blank" className="link-discreto">
            Ver como os visitantes veem
            <Externo />
          </Link>
        </section>
      )}

      <section className="cartao">
        <ActionForm action={salvarPerfil} rotulo="Salvar perfil">
          <label className="rotulo">
            Nome de exibição
            <input name="nome" required maxLength={120} defaultValue={d.nome} className="campo" />
          </label>
          <label className="rotulo">
            Endereço da página
            <span className="mt-1 flex items-center rounded-lg border border-stone-300 bg-stone-50 pl-3 text-sm text-stone-500 focus-within:border-marca-500">
              /p/
              <input
                name="slug"
                maxLength={50}
                pattern="[a-z0-9][a-z0-9\-]{1,48}[a-z0-9]"
                defaultValue={d.slug ?? sugerirSlug(d.nome)}
                className="min-w-0 flex-1 rounded-r-lg border-0 bg-superficie px-2 py-2 text-tinta focus:outline-none"
              />
            </span>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="rotulo">
              Registro profissional
              <input name="registro" maxLength={40} defaultValue={d.registro} placeholder="Ex.: CRP 16/12345" className="campo" />
            </label>
            <label className="rotulo">
              Cidade
              <input name="cidade" maxLength={120} defaultValue={d.cidade} placeholder="Ex.: Vitória – ES" className="campo" />
            </label>
          </div>
          <label className="rotulo">
            Abordagem / especialidades
            <input
              name="abordagem"
              maxLength={300}
              defaultValue={d.abordagem}
              placeholder="Ex.: ABA, Terapia Comportamental, orientação de pais"
              className="campo"
            />
          </label>
          <label className="rotulo">
            Sobre você
            <textarea name="bio" rows={5} maxLength={3000} defaultValue={d.bio} className="campo" />
          </label>
          <label className="rotulo">
            Formação
            <textarea
              name="formacao"
              rows={4}
              maxLength={3000}
              defaultValue={d.formacao}
              placeholder="Uma formação por linha."
              className="campo"
            />
          </label>
          <label className="rotulo">
            WhatsApp para contato (opcional)
            <input
              name="whatsapp"
              inputMode="tel"
              maxLength={20}
              defaultValue={formatarWhatsapp(d.whatsapp)}
              placeholder="27 99999-9999"
              className="campo"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            <input name="publico" type="checkbox" defaultChecked={d.publico} />
            Publicar perfil
          </label>
        </ActionForm>
      </section>
    </div>
  );
}
