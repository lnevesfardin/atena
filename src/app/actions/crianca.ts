"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { NIVEIS_AJUDA } from "@/lib/aba";
import { exigirPapel, perfilAtual } from "@/lib/auth";
import { origem } from "@/lib/origem";
import { createClient } from "@/lib/supabase/server";
import type { ActionState, NivelAjuda } from "@/lib/tipos";
import { linkAvisoWhatsApp } from "@/lib/whatsapp";

const id = z.string().uuid();

function atualizar(criancaId: string) {
  // "layout": atualiza o cabeçalho da ficha e todas as abas dela.
  revalidatePath(`/terapeuta/criancas/${criancaId}`, "layout");
  revalidatePath(`/familia/criancas/${criancaId}`);
}

// Nunca devolve a mensagem do banco ao usuário (pode citar tabela/coluna);
// a RLS barrando é o caso esperado de "sem permissão".
const ERRO = { erro: "Não foi possível salvar. Confira os dados e tente de novo." };

// Ações de um clique (apagar, pausar...) falam o que houve em vez de calar.
const ERRO_ACAO = { erro: "Não deu certo. Atualize a página e tente de novo." };

// Link de vídeo opcional: só http(s), nunca javascript: ou data:.
const linkVideo = z
  .string()
  .trim()
  .max(500, "O link do vídeo está muito longo.")
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "O link do vídeo deve começar com http:// ou https://")
  .transform((v) => v || null);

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

export async function revogarConvites(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const criancaId = id.safeParse(dados.get("crianca_id"));
  if (!criancaId.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { error } = await supabase.from("convites").delete().eq("crianca_id", criancaId.data).is("usado_em", null);
  if (error) return ERRO_ACAO;
  atualizar(criancaId.data);
}

export async function removerFamilia(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ crianca_id: id, familia_id: id })
    .safeParse({ crianca_id: dados.get("crianca_id"), familia_id: dados.get("familia_id") });
  if (!parsed.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("familia_crianca")
    .delete()
    .eq("crianca_id", parsed.data.crianca_id)
    .eq("familia_id", parsed.data.familia_id)
    .select("familia_id");
  if (error || !data?.length) return ERRO_ACAO;
  atualizar(parsed.data.crianca_id);
}

export async function criarPrograma(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({
      crianca_id: id,
      titulo: z.string().trim().min(1, "Dê um nome ao objetivo.").max(120),
      descricao_familia: z.string().trim().max(1000),
      orientacao_casa: z.string().trim().max(2000),
      video_url: linkVideo,
    })
    .safeParse({
      crianca_id: dados.get("crianca_id"),
      titulo: dados.get("titulo"),
      descricao_familia: dados.get("descricao_familia") ?? "",
      orientacao_casa: dados.get("orientacao_casa") ?? "",
      video_url: dados.get("video_url") ?? "",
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
      orientacao_casa: z.string().trim().max(2000),
      video_url: linkVideo,
    })
    .safeParse({
      programa_id: dados.get("programa_id"),
      crianca_id: dados.get("crianca_id"),
      titulo: dados.get("titulo"),
      descricao_familia: dados.get("descricao_familia") ?? "",
      orientacao_casa: dados.get("orientacao_casa") ?? "",
      video_url: dados.get("video_url") ?? "",
    });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("programas")
    .update({
      titulo: parsed.data.titulo,
      descricao_familia: parsed.data.descricao_familia,
      orientacao_casa: parsed.data.orientacao_casa,
      video_url: parsed.data.video_url,
    })
    .eq("id", parsed.data.programa_id)
    .eq("crianca_id", parsed.data.crianca_id);
  if (error) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: "Objetivo atualizado." };
}

export async function alternarPrograma(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ programa_id: id, crianca_id: id, ativo: z.enum(["true", "false"]) })
    .safeParse({
      programa_id: dados.get("programa_id"),
      crianca_id: dados.get("crianca_id"),
      ativo: dados.get("ativo"),
    });
  if (!parsed.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("programas")
    .update({ ativo: parsed.data.ativo === "true" })
    .eq("id", parsed.data.programa_id)
    .eq("crianca_id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO_ACAO;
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

  const { data: crianca } = await supabase.from("criancas").select("nome").eq("id", base.data.crianca_id).maybeSingle();
  const primeiroNome = crianca?.nome?.split(" ")[0];
  return {
    ok: "Sessão registrada. A família já pode ver o resumo.",
    link: primeiroNome
      ? { href: linkAvisoWhatsApp(primeiroNome, await origem()), rotulo: "Avisar a família no WhatsApp" }
      : undefined,
  };
}

export async function excluirSessao(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ sessao_id: id, crianca_id: id })
    .safeParse({ sessao_id: dados.get("sessao_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return ERRO_ACAO;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sessoes")
    .delete()
    .eq("id", parsed.data.sessao_id)
    .eq("crianca_id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO_ACAO;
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

export async function excluirTarefa(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ tarefa_id: id, crianca_id: id })
    .safeParse({ tarefa_id: dados.get("tarefa_id"), crianca_id: dados.get("crianca_id") });
  if (!parsed.success) return ERRO_ACAO;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tarefas")
    .delete()
    .eq("id", parsed.data.tarefa_id)
    .eq("crianca_id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO_ACAO;
  atualizar(parsed.data.crianca_id);
}

// A família marca a tarefa como feita e, se quiser, conta quantas vezes treinou,
// como foi e deixa um recado. Desfazer limpa tudo isso (feita = "false").
export async function marcarTarefa(_: ActionState, dados: FormData): Promise<ActionState> {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/login");
  const base = z
    .object({ tarefa_id: id, crianca_id: id, feita: z.enum(["true", "false"]) })
    .safeParse({
      tarefa_id: dados.get("tarefa_id"),
      crianca_id: dados.get("crianca_id"),
      feita: dados.get("feita"),
    });
  if (!base.success) return ERRO_ACAO;

  const feita = base.data.feita === "true";
  let vezes: number | null = null;
  let comoFoi: string | null = null;
  let obs: string | null = null;
  if (feita) {
    const extra = z
      .object({
        vezes: z.union([
          z.literal("").transform(() => null),
          z.coerce.number().int("Informe um número inteiro de vezes.").min(1, "Vezes: de 1 a 200.").max(200, "Vezes: de 1 a 200."),
        ]),
        como_foi: z.union([z.literal("").transform(() => null), z.enum(["facil", "com_ajuda", "dificil"])]),
        obs: z.string().trim().max(1000, "O recado pode ter até 1000 caracteres."),
      })
      .safeParse({
        vezes: String(dados.get("vezes") ?? "").trim(),
        como_foi: String(dados.get("como_foi") ?? ""),
        obs: dados.get("obs") ?? "",
      });
    if (!extra.success) return { erro: extra.error.issues[0].message };
    vezes = extra.data.vezes;
    comoFoi = extra.data.como_foi;
    obs = extra.data.obs || null;
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("marcar_tarefa", {
    tarefa: base.data.tarefa_id,
    feita,
    vezes,
    como_foi: comoFoi,
    obs,
  });
  if (error) return ERRO_ACAO;
  atualizar(base.data.crianca_id);
}

// Próxima sessão: o terapeuta marca data e hora (horário de Brasília) e a família
// vê no topo da ficha. Campo vazio limpa.
export async function definirProximaSessao(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({
      crianca_id: id,
      quando: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Data e hora inválidas.")]),
    })
    .safeParse({ crianca_id: dados.get("crianca_id"), quando: String(dados.get("quando") ?? "") });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  // O Brasil não tem horário de verão desde 2019: Brasília é sempre UTC-3.
  const instante = parsed.data.quando ? new Date(`${parsed.data.quando}:00-03:00`) : null;
  if (instante && Number.isNaN(instante.getTime())) return { erro: "Data e hora inválidas." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("criancas")
    .update({ proxima_sessao: instante ? instante.toISOString() : null })
    .eq("id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO;
  atualizar(parsed.data.crianca_id);
  return { ok: instante ? "Próxima sessão salva. A família já vê no topo da ficha." : "Próxima sessão removida." };
}

// Arquivar some com a criança da lista principal e guarda tudo; dá para reativar.
export async function arquivarCrianca(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const parsed = z
    .object({ crianca_id: id, arquivada: z.enum(["true", "false"]) })
    .safeParse({ crianca_id: dados.get("crianca_id"), arquivada: dados.get("arquivada") });
  if (!parsed.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("criancas")
    .update({ arquivada: parsed.data.arquivada === "true" })
    .eq("id", parsed.data.crianca_id)
    .select("id");
  if (error || !data?.length) return ERRO_ACAO;
  revalidatePath("/terapeuta");
  atualizar(parsed.data.crianca_id);
}

// Apagar é definitivo e leva junto sessões, registros, tarefas e mensagens.
// Por isso exige digitar o nome da criança, conferido aqui no servidor.
export async function excluirCrianca(_: ActionState, dados: FormData): Promise<ActionState> {
  await exigirPapel("terapeuta");
  const criancaId = id.safeParse(dados.get("crianca_id"));
  if (!criancaId.success) return ERRO_ACAO;

  const supabase = await createClient();
  const { data: crianca } = await supabase.from("criancas").select("nome").eq("id", criancaId.data).maybeSingle();
  if (!crianca) return ERRO_ACAO;

  const normalizar = (t: string) => t.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
  if (normalizar(String(dados.get("confirmacao") ?? "")) !== normalizar(crianca.nome)) {
    return { erro: "O nome digitado não confere. Digite o nome completo da criança para confirmar." };
  }

  const { data, error } = await supabase.from("criancas").delete().eq("id", criancaId.data).select("id");
  if (error || !data?.length) return ERRO_ACAO;
  revalidatePath("/terapeuta");
  redirect("/terapeuta");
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
