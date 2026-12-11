"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/tipos";

const id = z.string().uuid();

const ERRO = { erro: "Não foi possível salvar. Confira os dados e tente de novo." };

function linkOpcional() {
  return z
    .string()
    .trim()
    .max(500, "Link muito longo.")
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "O link precisa começar com http:// ou https://.")
    .transform((v) => v || null);
}

function atualizarBiblioteca(criancaId: string | null) {
  revalidatePath("/terapeuta/materiais");
  if (criancaId) revalidatePath(`/familia/criancas/${criancaId}`);
  else revalidatePath("/familia/criancas/[id]", "page");
}

export async function criarMaterial(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await exigirPapel("terapeuta");
  const parsed = z
    .object({
      titulo: z.string().trim().min(1, "Dê um título ao material.").max(160),
      texto: z.string().trim().max(10000, "Texto muito longo (máx. 10 mil caracteres)."),
      link: linkOpcional(),
      destino: z.union([z.literal("todas"), id]),
      publico: z.boolean(),
    })
    .safeParse({
      titulo: dados.get("titulo"),
      texto: dados.get("texto") ?? "",
      link: dados.get("link") ?? "",
      destino: dados.get("destino") ?? "todas",
      publico: dados.get("publico") === "on",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };
  const { titulo, texto, link, destino, publico } = parsed.data;
  if (!texto && !link) return { erro: "Escreva um texto ou coloque um link." };

  const criancaId = destino === "todas" ? null : destino;
  if (publico && criancaId) {
    return { erro: "Material de uma criança específica não pode ser público. Escolha \"Todas as famílias\"." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("materiais").insert({
    terapeuta_id: perfil.id,
    crianca_id: criancaId,
    titulo,
    texto,
    link,
    publico,
  });
  if (error) return ERRO;
  atualizarBiblioteca(criancaId);
  return { ok: "Material publicado para as famílias." };
}

export async function excluirMaterial(dados: FormData) {
  const perfil = await exigirPapel("terapeuta");
  const materialId = id.safeParse(dados.get("material_id"));
  if (!materialId.success) return;
  const supabase = await createClient();
  const { data } = await supabase
    .from("materiais")
    .delete()
    .eq("id", materialId.data)
    .eq("terapeuta_id", perfil.id)
    .select("crianca_id")
    .maybeSingle();
  atualizarBiblioteca(data?.crianca_id ?? null);
}

export async function salvarPerfil(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({
      nome: z.string().trim().min(2, "Informe seu nome.").max(120),
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .refine(
          (v) => v === "" || /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(v),
          "O endereço deve ter de 3 a 50 letras minúsculas, números ou hífens (sem acento)."
        ),
      registro: z.string().trim().max(40),
      cidade: z.string().trim().max(120),
      abordagem: z.string().trim().max(300),
      bio: z.string().trim().max(3000),
      formacao: z.string().trim().max(3000),
      whatsapp: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        // Aceita com ou sem o 55 na frente; guarda sempre com DDI.
        .transform((v) => (v.length === 10 || v.length === 11 ? `55${v}` : v))
        .refine((v) => v === "" || /^[0-9]{12,13}$/.test(v), "WhatsApp inválido. Use DDD + número, ex.: 27 99999-9999."),
      publico: z.boolean(),
    })
    .safeParse({
      nome: dados.get("nome"),
      slug: dados.get("slug") ?? "",
      registro: dados.get("registro") ?? "",
      cidade: dados.get("cidade") ?? "",
      abordagem: dados.get("abordagem") ?? "",
      bio: dados.get("bio") ?? "",
      formacao: dados.get("formacao") ?? "",
      whatsapp: dados.get("whatsapp") ?? "",
      publico: dados.get("publico") === "on",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };
  const p = parsed.data;
  if (p.publico && !p.slug) return { erro: "Escolha um endereço para publicar o perfil." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("salvar_perfil", {
    p_nome: p.nome,
    p_slug: p.slug,
    p_registro: p.registro,
    p_cidade: p.cidade,
    p_abordagem: p.abordagem,
    p_bio: p.bio,
    p_formacao: p.formacao,
    p_whatsapp: p.whatsapp,
    p_publico: p.publico,
  });
  if (error) {
    if (error.code === "23505") return { erro: "Este endereço já está em uso. Escolha outro." };
    return ERRO;
  }
  revalidatePath("/terapeuta", "layout");
  if (p.slug) revalidatePath(`/p/${p.slug}`);
  return { ok: p.publico ? "Perfil salvo e publicado." : "Perfil salvo (ainda não publicado)." };
}
