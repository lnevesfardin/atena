"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { NIVEIS_AJUDA } from "@/lib/aba";
import { exigirPapel, perfilAtual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState, NivelAjuda } from "@/lib/tipos";

const id = z.string().uuid();

function atualizar(criancaId: string) {
  revalidatePath(`/terapeuta/criancas/${criancaId}`);
  revalidatePath(`/familia/criancas/${criancaId}`);
}

// Nunca devolve a mensagem do banco ao usuário (pode citar tabela/coluna);
// a RLS barrando é o caso esperado de "sem permissão".
const ERRO = { erro: "Não foi possível salvar. Confira os dados e tente de novo." };

const dadosCrianca = z.object({
  nome: z.string().trim().min(1, "Informe o nome da criança.").max(120),
  data_nascimento: z.union([z.literal(""), z.iso.date()]).transform((v) => v || null),
});

export async function criarCrianca(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await exigirPapel("terapeuta");
  const parsed = dadosCrianca.safeParse({
    nome: dados.get("nome"),
    data_nascimento: dados.get("data_nascimento") ?? "",
  });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("criancas")
    .insert({ ...parsed.data, terapeuta_id: perfil.id })
    .select("id")
    .single();
  if (error || !data) return ERRO;
  redirect(`/terapeuta/criancas/${data.id}`);
}

export async function editarCrianca(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const criancaId = id.safeParse(dados.get("crianca_id"));
  if (!criancaId.success) return ERRO;
  const parsed = dadosCrianca.safeParse({
    nome: dados.get("nome"),
    data_nascimento: dados.get("data_nascimento") ?? "",
  });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("criancas").update(parsed.data).eq("id", criancaId.data);
  if (error) return ERRO;
  atualizar(criancaId.data);
  return { ok: "Dados da criança atualizados." };
}

// Cada link novo substitui os pendentes: um link antigo que vazou não
// continua dando acesso à criança por 14 dias.
export async function gerarConvite(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await exigirPapel("terapeuta");
  const criancaId = id.safeParse(dados.get("crianca_id"));
  if (!criancaId.success) return ERRO;

  const supabase = await createClient();
  const { error: erroApagar } = await supabase
    .from("convites")
    .delete()
    .eq("crianca_id", criancaId.data)
    .is("usado_em", null);
  if (erroApagar) return ERRO;

  const { error } = await supabase
    .from("convites")
    .insert({ crianca_id: criancaId.data, criado_por: perfil.id });
  if (error) return ERRO;
  atualizar(criancaId.data);
  return { ok: "Link gerado. Copie e envie para a família." };
}

export async function revogarConvites(dados: FormData) {
  await exigirPapel("terapeuta");
  const criancaId = id.safeParse(dados.get("crianca_id"));
  if (!criancaId.success) return;

  const supabase = await createClient();
  await supabase.from("convites").delete().eq("crianca_id", criancaId.data).is("usado_em", null);
  atualizar(criancaId.data);
}

export async function removerFamilia(dados: FormData) {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ crianca_id: id, familia_id: id })
    .safeParse({ crianca_id: dados.get("crianca_id"), familia_id: dados.get("familia_id") });
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase
    .from("familia_crianca")
    .delete()
    .eq("crianca_id", parsed.data.crianca_id)
    .eq("familia_id", parsed.data.familia_id);
  atualizar(parsed.data.crianca_id);
}

export async function criarPrograma(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({
      crianca_id: id,
      titulo: z.string().trim().min(1, "Dê um nome ao objetivo.").max(120),
      descricao_familia: z.string().trim().max(1000),
    })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      titulo: dados.get("titulo"),
      descricao_familia: dados.get("descricao_familia") ?? "",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("programas").insert(parsed.data);
  if (error) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: "Objetivo adicionado." };
}

export async function editarPrograma(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({
      programa_id: id,
      crianca_id: id,
      titulo: z.string().trim().min(1, "Dê um nome ao objetivo.").max(120),
      descricao_familia: z.string().trim().max(1000),
    })
    .safeParse({
      programa_id: dados.get("programa_id"),
      crianca_id: dados.get("crianca_id"),
      titulo: dados.get("titulo"),
      descricao_familia: dados.get("descricao_familia") ?? "",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("programas")
    .update({ titulo: parsed.data.titulo, descricao_familia: parsed.data.descricao_familia })
    .eq("id", parsed.data.programa_id)
    .eq("crianca_id", parsed.data.crianca_id);
  if (error) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: "Objetivo atualizado." };
}

export async function alternarPrograma(dados: FormData) {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ programa_id: id, crianca_id: id, ativo: z.enum(["true", "false"]) })
    .safeParse({
      programa_id: dados.get("programa_id"),
      crianca_id: dados.get("crianca_id"),
      ativo: dados.get("ativo"),
    });
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase
    .from("programas")
    .update({ ativo: parsed.data.ativo === "true" })
    .eq("id", parsed.data.programa_id)
    .eq("crianca_id", parsed.data.crianca_id);
  atualizar(parsed.data.crianca_id);
}

const NIVEIS = NIVEIS_AJUDA.map((n) => n.valor) as [NivelAjuda, ...NivelAjuda[]];

export async function registrarSessao(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await exigirPapel("terapeuta");
  const base = z
    .object({
      crianca_id: id,
      data: z.iso.date("Informe a data da sessão."),
      resumo_familia: z.string().trim().max(2000),
    })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      data: dados.get("data"),
      resumo_familia: dados.get("resumo_familia") ?? "",
    });
  if (!base.success) return { erro: base.error.issues[0].message };

  // Cada objetivo vem como campos "<campo>__<programaId>". Objetivo sem
  // tentativas preenchidas não foi trabalhado nesta sessão e fica de fora.
  const programaIds = [...new Set(dados.getAll("programa_id").map(String))];
  const registros: { programa_id: string; acertos: number; tentativas: number; nivel_ajuda: NivelAjuda }[] = [];
  for (const pid of programaIds) {
    if (!id.safeParse(pid).success) return ERRO;
    const tentativasBruto = String(dados.get(`tentativas__${pid}`) ?? "").trim();
    if (tentativasBruto === "") continue;

    const r = z
      .object({
        tentativas: z.coerce.number().int().min(1, "Tentativas precisa ser pelo menos 1.").max(200),
        acertos: z.coerce.number().int().min(0),
        nivel_ajuda: z.enum(NIVEIS),
      })
      .refine((v) => v.acertos <= v.tentativas, "Acertos não pode ser maior que tentativas.")
      .safeParse({
        tentativas: tentativasBruto,
        acertos: dados.get(`acertos__${pid}`) || 0,
        nivel_ajuda: dados.get(`nivel__${pid}`),
      });
    if (!r.success) return { erro: r.error.issues[0].message };
    registros.push({ programa_id: pid, ...r.data });
  }

  if (registros.length === 0 && !base.data.resumo_familia) {
    return { erro: "Preencha pelo menos um objetivo ou o resumo para a família." };
  }

  const supabase = await createClient();
  const { data: sessao, error } = await supabase
    .from("sessoes")
    .insert({ ...base.data, terapeuta_id: perfil.id })
    .select("id")
    .single();
  if (error || !sessao) return ERRO;

  if (registros.length > 0) {
    const { error: erroRegistros } = await supabase
      .from("registros")
      .insert(registros.map((r) => ({ ...r, sessao_id: sessao.id })));
    if (erroRegistros) {
      // Sem transação pelo client: desfaz a sessão para não ficar pela metade.
      await supabase.from("sessoes").delete().eq("id", sessao.id);
      return ERRO;
    }
  }

  atualizar(base.data.crianca_id);
  return { ok: "Sessão registrada. A família já pode ver o resumo." };
}

export async function excluirSessao(dados: FormData) {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ sessao_id: id, crianca_id: id })
    .safeParse({ sessao_id: dados.get("sessao_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.from("sessoes").delete().eq("id", parsed.data.sessao_id).eq("crianca_id", parsed.data.crianca_id);
  atualizar(parsed.data.crianca_id);
}

export async function criarTarefa(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({
      crianca_id: id,
      titulo: z.string().trim().min(1, "Dê um título à tarefa.").max(160),
      instrucoes: z.string().trim().max(2000),
    })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      titulo: dados.get("titulo"),
      instrucoes: dados.get("instrucoes") ?? "",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("tarefas").insert(parsed.data);
  if (error) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: "Tarefa enviada para a família." };
}

export async function excluirTarefa(dados: FormData) {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ tarefa_id: id, crianca_id: id })
    .safeParse({ tarefa_id: dados.get("tarefa_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.from("tarefas").delete().eq("id", parsed.data.tarefa_id).eq("crianca_id", parsed.data.crianca_id);
  atualizar(parsed.data.crianca_id);
}

export async function marcarTarefa(dados: FormData) {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/login");
  const parsed = z
    .object({ tarefa_id: id, crianca_id: id, feita: z.enum(["true", "false"]) })
    .safeParse({
      tarefa_id: dados.get("tarefa_id"),
      crianca_id: dados.get("crianca_id"),
      feita: dados.get("feita"),
    });
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.rpc("marcar_tarefa", { tarefa: parsed.data.tarefa_id, feita: parsed.data.feita === "true" });
  atualizar(parsed.data.crianca_id);
}

export async function enviarMensagem(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/login");
  const parsed = z
    .object({ crianca_id: id, texto: z.string().trim().min(1, "Escreva a mensagem.").max(2000) })
    .safeParse({ crianca_id: dados.get("crianca_id"), texto: dados.get("texto") });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("mensagens").insert({ ...parsed.data, autor_id: perfil.id });
  if (error) return { erro: "Não foi possível enviar. Tente de novo." };
  atualizar(parsed.data.crianca_id);
  return { ok: "Mensagem enviada." };
}
