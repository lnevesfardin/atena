"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hojeNoBrasil } from "@/lib/aba";
import { exigirPapel } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/tipos";

const id = z.string().uuid();
const ERRO = { erro: "Não foi possível salvar. Confira os dados e tente de novo." };
const ERRO_ACAO = { erro: "Não deu certo. Atualize a página e tente de novo." };

function atualizar(criancaId: string) {
  // "layout": atualiza o cabeçalho da ficha e todas as abas dela.
  revalidatePath(`/terapeuta/criancas/${criancaId}`, "layout");
  revalidatePath(`/familia/criancas/${criancaId}`);
}

const dadosComportamento = z.object({
  nome: z.string().trim().min(1, "Dê um nome ao comportamento.").max(120),
  descricao: z.string().trim().max(500, "A descrição pode ter até 500 caracteres."),
  visivel_familia: z.boolean(),
});

export async function criarComportamento(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = dadosComportamento
    .extend({ crianca_id: id, tipo: z.enum(["frequencia", "duracao"], "Escolha como medir.") })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      nome: dados.get("nome"),
      tipo: dados.get("tipo"),
      descricao: dados.get("descricao") ?? "",
      visivel_familia: dados.get("visivel_familia") === "on",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("comportamentos").insert(parsed.data);
  if (error) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: "Comportamento adicionado." };
}

// O tipo (frequência/duração) não muda depois: trocaria o significado dos registros.
export async function editarComportamento(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = dadosComportamento.extend({ comportamento_id: id, crianca_id: id }).safeParse({
    comportamento_id: dados.get("comportamento_id"),
    crianca_id: dados.get("crianca_id"),
    nome: dados.get("nome"),
    descricao: dados.get("descricao") ?? "",
    visivel_familia: dados.get("visivel_familia") === "on",
  });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const { comportamento_id, crianca_id, ...campos } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comportamentos")
    .update(campos)
    .eq("id", comportamento_id)
    .eq("crianca_id", crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO;
  atualizar(crianca_id);
  return { ok: "Comportamento atualizado." };
}

export async function alternarComportamento(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ comportamento_id: id, crianca_id: id, campo: z.enum(["ativo", "visivel_familia"]), valor: z.enum(["true", "false"]) })
    .safeParse({
      comportamento_id: dados.get("comportamento_id"),
      crianca_id: dados.get("crianca_id"),
      campo: dados.get("campo"),
      valor: dados.get("valor"),
    });
  if (!parsed.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comportamentos")
    .update({ [parsed.data.campo]: parsed.data.valor === "true" })
    .eq("id", parsed.data.comportamento_id)
    .eq("crianca_id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO_ACAO;
  atualizar(parsed.data.crianca_id);
}

export async function excluirComportamento(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ comportamento_id: id, crianca_id: id })
    .safeParse({ comportamento_id: dados.get("comportamento_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comportamentos")
    .delete()
    .eq("id", parsed.data.comportamento_id)
    .eq("crianca_id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO_ACAO;
  atualizar(parsed.data.crianca_id);
}

const anotacao = z.string().trim().max(500, "Cada anotação pode ter até 500 caracteres.");

// Um episódio. Frequência: cada chamada vale 1. Duração: precisa dos segundos.
export async function registrarOcorrencia(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const base = z
    .object({
      crianca_id: id,
      comportamento_id: id,
      data: z.iso.date("Data inválida."),
      antecedente: anotacao,
      consequencia: anotacao,
      observacao: anotacao,
    })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      comportamento_id: dados.get("comportamento_id"),
      data: dados.get("data"),
      antecedente: dados.get("antecedente") ?? "",
      consequencia: dados.get("consequencia") ?? "",
      observacao: dados.get("observacao") ?? "",
    });
  if (!base.success) return { erro: base.error.issues[0].message };
  if (base.data.data > hojeNoBrasil()) return { erro: "A data não pode estar no futuro." };

  const supabase = await createClient();
  const { data: comportamento } = await supabase
    .from("comportamentos")
    .select("tipo")
    .eq("id", base.data.comportamento_id)
    .eq("crianca_id", base.data.crianca_id)
    .maybeSingle();
  if (!comportamento) return ERRO;

  let segundos: number | null = null;
  if (comportamento.tipo === "duracao") {
    const s = z.coerce
      .number()
      .int("Informe a duração em segundos inteiros.")
      .min(1, "A duração precisa ser de pelo menos 1 segundo.")
      .max(86_400, "A duração máxima é de 24 horas.")
      .safeParse(dados.get("segundos"));
    if (!s.success) return { erro: s.error.issues[0].message };
    segundos = s.data;
  }

  const { crianca_id, ...campos } = base.data;
  const { error } = await supabase.from("ocorrencias").insert({ ...campos, segundos });
  if (error) return ERRO;
  atualizar(crianca_id);
  return { ok: "Registrado." };
}

export async function excluirOcorrencia(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ ocorrencia_id: id, crianca_id: id })
    .safeParse({ ocorrencia_id: dados.get("ocorrencia_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data, error } = await supabase.from("ocorrencias").delete().eq("id", parsed.data.ocorrencia_id).select("id");
  if (error || !data?.length) return ERRO_ACAO;
  atualizar(parsed.data.crianca_id);
}
