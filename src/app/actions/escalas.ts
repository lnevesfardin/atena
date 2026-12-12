"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/tipos";

const id = z.string().uuid();
const ERRO = { erro: "Não foi possível salvar. Confira os dados e tente de novo." };

function lerRespostas(dados: FormData): number[] | null {
  const r: number[] = [];
  for (let n = 1; n <= 18; n++) {
    const v = Number(dados.get(`r${n}`));
    if (dados.get(`r${n}`) === null || !Number.isInteger(v) || v < 0 || v > 4) return null;
    r.push(v);
  }
  return r;
}

function atualizar(criancaId: string) {
  revalidatePath(`/terapeuta/criancas/${criancaId}/escalas`);
  revalidatePath(`/terapeuta/criancas/${criancaId}`);
  revalidatePath(`/familia/criancas/${criancaId}`);
}

export async function aplicarASRS(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await exigirPapel("terapeuta");
  const base = z
    .object({
      crianca_id: id,
      respondente: z.enum(["paciente", "outro"]),
      aplicado_em: z.iso.date("Informe a data da aplicação."),
      observacoes: z.string().trim().max(2000),
    })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      respondente: dados.get("respondente"),
      aplicado_em: dados.get("aplicado_em"),
      observacoes: dados.get("observacoes") ?? "",
    });
  if (!base.success) return { erro: base.error.issues[0].message };
  const respostas = lerRespostas(dados);
  if (!respostas) return { erro: "Responda todas as 18 perguntas." };

  const supabase = await createClient();
  const { error } = await supabase.from("escalas_aplicacoes").insert({
    ...base.data,
    escala: "asrs18",
    respostas,
    solicitado_por: perfil.id,
    respondido_por: perfil.id,
  });
  if (error) return ERRO;
  atualizar(base.data.crianca_id);
  return { ok: "Aplicação salva. O resultado está no histórico abaixo." };
}

export async function pedirASRSFamilia(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await exigirPapel("terapeuta");
  const parsed = z
    .object({ crianca_id: id, observacoes: z.string().trim().max(2000) })
    .safeParse({ crianca_id: dados.get("crianca_id"), observacoes: dados.get("observacoes") ?? "" });
  if (!parsed.success) return ERRO;

  const supabase = await createClient();
  const { error } = await supabase.from("escalas_aplicacoes").insert({
    ...parsed.data,
    escala: "asrs18",
    respondente: "familia",
    solicitado_por: perfil.id,
  });
  if (error) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: "Pedido enviado. A família vê o questionário no painel dela." };
}

export async function excluirAplicacao(dados: FormData) {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ aplicacao_id: id, crianca_id: id })
    .safeParse({ aplicacao_id: dados.get("aplicacao_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase
    .from("escalas_aplicacoes")
    .delete()
    .eq("id", parsed.data.aplicacao_id)
    .eq("crianca_id", parsed.data.crianca_id);
  atualizar(parsed.data.crianca_id);
}

export async function responderASRS(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("familia");
  const parsed = z
    .object({ aplicacao_id: id, crianca_id: id })
    .safeParse({ aplicacao_id: dados.get("aplicacao_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return ERRO;
  const respostas = lerRespostas(dados);
  if (!respostas) return { erro: "Responda todas as 18 perguntas." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("responder_escala", { aplicacao: parsed.data.aplicacao_id, r: respostas });
  if (error) {
    if (/já respondido/.test(error.message)) return { erro: "Este questionário já foi respondido." };
    return ERRO;
  }
  atualizar(parsed.data.crianca_id);
  redirect(`/familia/criancas/${parsed.data.crianca_id}?questionario=enviado`);
}
