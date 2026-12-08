import { hojeNoBrasil } from "@/lib/aba";
import { createClient } from "@/lib/supabase/server";
import type { Comportamento, Ocorrencia, PontoComportamento } from "@/lib/tipos";

const JANELA_DIAS = 90;

function diasAtras(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** "AAAA-MM-DD" válido e que não está no futuro; senão, hoje. */
export function diaValido(valor: string | undefined): string {
  const hoje = hojeNoBrasil();
  if (valor && /^\d{4}-\d{2}-\d{2}$/.test(valor) && !Number.isNaN(Date.parse(valor)) && valor <= hoje) return valor;
  return hoje;
}

function somarPorDia(comportamento: Comportamento, ocorrencias: Ocorrencia[]): PontoComportamento[] {
  const porDia = new Map<string, number>();
  for (const o of ocorrencias) {
    const valor = comportamento.tipo === "duracao" ? (o.segundos ?? 0) : 1;
    porDia.set(o.data, (porDia.get(o.data) ?? 0) + valor);
  }
  return [...porDia.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([data, total]) => ({ data, total }));
}

export type DadosComportamentos = {
  comportamentos: Comportamento[];
  serie: Map<string, PontoComportamento[]>;
  /** Episódios do dia escolhido, do mais novo para o mais antigo. */
  doDia: Map<string, Ocorrencia[]>;
};

// Visão do terapeuta: tudo, inclusive as anotações ABC de cada episódio.
export async function carregarComportamentos(criancaId: string, dia: string): Promise<DadosComportamentos> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("comportamentos")
    .select("id, nome, tipo, descricao, visivel_familia, ativo")
    .eq("crianca_id", criancaId)
    .order("criado_em");
  const comportamentos = (data ?? []) as Comportamento[];

  const serie = new Map<string, PontoComportamento[]>();
  const doDia = new Map<string, Ocorrencia[]>();
  if (comportamentos.length === 0) return { comportamentos, serie, doDia };

  const { data: linhas } = await supabase
    .from("ocorrencias")
    .select("id, comportamento_id, data, segundos, antecedente, consequencia, observacao, criado_em")
    .in("comportamento_id", comportamentos.map((c) => c.id))
    .gte("data", diasAtras(JANELA_DIAS))
    .order("criado_em", { ascending: false })
    .limit(5000);
  const ocorrencias = (linhas ?? []) as Ocorrencia[];

  for (const c of comportamentos) {
    const dele = ocorrencias.filter((o) => o.comportamento_id === c.id);
    serie.set(c.id, somarPorDia(c, dele));
    doDia.set(c.id, dele.filter((o) => o.data === dia));
  }
  return { comportamentos, serie, doDia };
}

// Visão da família: só os comportamentos liberados (a RLS filtra) e totais por
// dia vindos de uma função do banco — as anotações nem chegam até aqui.
export async function carregarComportamentosFamilia(
  criancaId: string
): Promise<{ comportamentos: Comportamento[]; serie: Map<string, PontoComportamento[]> }> {
  const supabase = await createClient();
  const [{ data }, { data: totais }] = await Promise.all([
    supabase
      .from("comportamentos")
      .select("id, nome, tipo, descricao, visivel_familia, ativo")
      .eq("crianca_id", criancaId)
      .order("criado_em"),
    supabase.rpc("comportamentos_familia", { crianca: criancaId }),
  ]);
  const comportamentos = (data ?? []) as Comportamento[];
  const serie = new Map<string, PontoComportamento[]>();
  for (const t of (totais ?? []) as { comportamento_id: string; data: string; total: number }[]) {
    const lista = serie.get(t.comportamento_id) ?? [];
    lista.push({ data: t.data, total: t.total });
    serie.set(t.comportamento_id, lista);
  }
  return { comportamentos, serie };
}
