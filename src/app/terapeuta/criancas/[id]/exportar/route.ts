import { exigirPapel } from "@/lib/auth";
import { NIVEIS_AJUDA, formatarHora, rotuloComoFoi } from "@/lib/aba";
import { carregarFicha } from "@/lib/dados";
import { createClient } from "@/lib/supabase/server";

// Excel em português espera ";" como separador e UTF-8 com BOM para acentuar certo.
const SEP = ";";
const BOM = "﻿";

// Texto digitado pelo usuário que começa com = + - @ vira fórmula no Excel.
// O apóstrofo na frente impede isso (proteção contra "CSV injection").
function celula(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined) return "";
  let t = String(valor);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

function linha(valores: (string | number | null | undefined)[]): string {
  return valores.map(celula).join(SEP);
}

function nomeDeArquivo(nome: string, tipo: string): string {
  const base = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `atena-${base || "crianca"}-${tipo}.csv`;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const { crianca, programas, sessoes, tarefas } = await carregarFicha(id);

  const pedido = new URL(request.url).searchParams.get("tipo");
  const tipo = pedido === "tarefas" || pedido === "comportamentos" ? pedido : "sessoes";
  const linhas: string[] = [];

  if (tipo === "comportamentos") {
    const supabase = await createClient();
    const { data: comps } = await supabase.from("comportamentos").select("id, nome, tipo").eq("crianca_id", id);
    const porId = new Map((comps ?? []).map((c) => [c.id as string, c as { nome: string; tipo: string }]));
    const { data: eps } = porId.size
      ? await supabase
          .from("ocorrencias")
          .select("comportamento_id, data, segundos, antecedente, consequencia, observacao, criado_em")
          .in("comportamento_id", [...porId.keys()])
          .order("data")
          .order("criado_em")
          .limit(20000)
      : { data: [] };
    linhas.push(linha(["Data", "Hora", "Comportamento", "Medida", "Duração (s)", "Antes", "Depois", "Observação"]));
    for (const o of eps ?? []) {
      const c = porId.get(o.comportamento_id as string);
      linhas.push(
        linha([
          o.data,
          formatarHora(o.criado_em),
          c?.nome ?? "",
          c?.tipo === "duracao" ? "Duração" : "Frequência",
          o.segundos,
          o.antecedente,
          o.consequencia,
          o.observacao,
        ])
      );
    }
  } else if (tipo === "sessoes") {
    const tituloDe = new Map(programas.map((p) => [p.id, p.titulo]));
    const ajudaDe = new Map(NIVEIS_AJUDA.map((n) => [n.valor, n.terapeuta]));
    linhas.push(linha(["Data", "Objetivo", "Acertos", "Tentativas", "Percentual", "Nível de ajuda", "Resumo para a família"]));
    // Mais antigas primeiro: é a ordem natural para gráficos em planilha.
    for (const s of [...sessoes].reverse()) {
      if (s.registros.length === 0) {
        linhas.push(linha([s.data, "", "", "", "", "", s.resumo_familia]));
        continue;
      }
      for (const r of s.registros) {
        linhas.push(
          linha([
            s.data,
            tituloDe.get(r.programa_id) ?? "Objetivo",
            r.acertos,
            r.tentativas,
            r.tentativas > 0 ? Math.round((r.acertos / r.tentativas) * 100) : 0,
            ajudaDe.get(r.nivel_ajuda) ?? r.nivel_ajuda,
            s.resumo_familia,
          ])
        );
      }
    }
  } else {
    linhas.push(linha(["Tarefa", "Enviada em", "Feita em", "Vezes", "Como foi", "Recado da família"]));
    for (const t of [...tarefas].reverse()) {
      linhas.push(
        linha([
          t.titulo,
          t.criado_em.slice(0, 10),
          t.concluida_em ? t.concluida_em.slice(0, 10) : "",
          t.vezes,
          rotuloComoFoi(t.como_foi),
          t.obs_familia,
        ])
      );
    }
  }

  return new Response(BOM + linhas.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomeDeArquivo(crianca.nome, tipo)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
