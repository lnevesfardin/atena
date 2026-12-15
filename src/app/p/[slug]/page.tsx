import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AlternarTema } from "@/components/alternar-tema";
import { ListaMateriais } from "@/components/lista-materiais";
import { Logo } from "@/components/logo";
import { linkWhatsapp } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import type { PerfilPublico } from "@/lib/tipos";

const SLUG = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;

// Só o que as funções perfil_publico/materiais_publicos liberam: perfil
// marcado como público e material geral marcado como público.
const carregar = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("perfil_publico", { s: slug });
  const perfil = (data as PerfilPublico[] | null)?.[0];
  if (!perfil) return null;
  const { data: m } = await supabase.rpc("materiais_publicos", { s: slug });
  const materiais = (m ?? []) as { id: string; titulo: string; texto: string; link: string | null; criado_em: string }[];
  return { perfil, materiais };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const dados = await carregar((await params).slug);
  if (!dados) return { title: "Perfil não encontrado · Atena" };
  const { perfil } = dados;
  return {
    title: `${perfil.nome} · Atena`,
    description: perfil.abordagem || perfil.bio.slice(0, 150) || undefined,
  };
}

export default async function PaginaPublica({ params }: { params: Promise<{ slug: string }> }) {
  const dados = await carregar((await params).slug);
  if (!dados) notFound();
  const { perfil, materiais } = dados;
  const formacao = perfil.formacao
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const iniciais = perfil.nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <main className="min-h-screen">
      <div className="border-b border-stone-200 bg-superficie">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link href="/" aria-label="Atena, início">
            <Logo className="h-7 w-auto" />
          </Link>
          <AlternarTema />
        </div>
      </div>
      <section className="border-b border-stone-200 bg-superficie">
        <div className="mx-auto max-w-3xl px-4 pb-10 pt-10">
          <div className="flex items-center gap-4">
            <div
              aria-hidden
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-marca-600 text-xl font-semibold text-white"
            >
              {iniciais}
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">{perfil.nome}</h1>
              <p className="text-sm text-stone-600">
                {[perfil.registro, perfil.cidade].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          {perfil.abordagem && <p className="mt-5 text-lg text-stone-700">{perfil.abordagem}</p>}
          {perfil.whatsapp && (
            <a
              href={linkWhatsapp(perfil.whatsapp, "Olá! Vi seu perfil no Atena e gostaria de mais informações.")}
              target="_blank"
              rel="noopener noreferrer"
              className="botao mt-6 h-11 px-6 text-[15px]"
            >
              Conversar no WhatsApp
            </a>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        {perfil.bio && (
          <section className="cartao">
            <h2 className="font-semibold text-tinta">Sobre</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{perfil.bio}</p>
          </section>
        )}

        {formacao.length > 0 && (
          <section className="cartao">
            <h2 className="font-semibold text-tinta">Formação</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
              {formacao.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </section>
        )}

        {materiais.length > 0 && (
          <section className="cartao">
            <h2 className="font-semibold text-tinta">Material informativo</h2>
            <p className="mt-1 text-sm text-stone-500">Textos e vídeos para pais e cuidadores.</p>
            <div className="mt-3">
              <ListaMateriais itens={materiais} vazio="" />
            </div>
          </section>
        )}

        <footer className="pt-4 text-center text-xs text-stone-400">
          Página criada no{" "}
          <Link href="/" className="hover:underline">
            Atena
          </Link>{" "}
          — acompanhamento de terapia para famílias.
        </footer>
      </div>
    </main>
  );
}
