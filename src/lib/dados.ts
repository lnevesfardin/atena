import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Crianca, Mensagem, Programa, Sessao, Tarefa } from "@/lib/tipos";

export type FichaCrianca = {
  crianca: Crianca;
  programas: Programa[];
  sessoes: Sessao[];
  tarefas: Tarefa[];
  mensagens: Mensagem[];
};

const UUID = /^[0-9a-f-]{36}$/i;

// A RLS decide o que volta: quem não tem vínculo com a criança recebe zero
// linhas e cai no notFound(), sem revelar se ela existe.
export async function carregarFicha(id: string): Promise<FichaCrianca> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();

  const { data: crianca } = await supabase
    .from("criancas")
    .select("id, nome, data_nascimento, proxima_sessao, arquivada")
    .eq("id", id)
    .maybeSingle<Crianca>();
  if (!crianca) notFound();

  const [programas, sessoes, tarefas, mensagens] = await Promise.all([
    supabase
      .from("programas")
      .select("id, titulo, descricao_familia, orientacao_casa, video_url, ativo")
      .eq("crianca_id", id)
      .order("criado_em"),
    supabase
      .from("sessoes")
      .select("id, data, resumo_familia, registros(programa_id, acertos, tentativas, nivel_ajuda)")
      .eq("crianca_id", id)
      .order("data", { ascending: false })
      .order("criado_em", { ascending: false })
      .limit(60),
    supabase
      .from("tarefas")
      .select("id, titulo, instrucoes, criado_em, concluida_em, vezes, como_foi, obs_familia")
      .eq("crianca_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("mensagens")
      .select("id, texto, criado_em, autor_id, autor:profiles(nome, papel)")
      .eq("crianca_id", id)
      .order("criado_em", { ascending: false })
      .limit(50),
  ]);

  return {
    crianca,
    programas: (programas.data ?? []) as Programa[],
    sessoes: (sessoes.data ?? []) as Sessao[],
    tarefas: (tarefas.data ?? []) as Tarefa[],
    mensagens: ((mensagens.data ?? []) as unknown as Mensagem[]).reverse(),
  };
}

/** Pontos do gráfico de um objetivo, da sessão mais antiga para a mais nova. */
export function serieDoPrograma(sessoes: Sessao[], programaId: string) {
  return sessoes
    .flatMap((s) =>
      s.registros
        .filter((r) => r.programa_id === programaId)
        .map((r) => ({ data: s.data, acertos: r.acertos, tentativas: r.tentativas, nivel: r.nivel_ajuda }))
    )
    .reverse();
}
