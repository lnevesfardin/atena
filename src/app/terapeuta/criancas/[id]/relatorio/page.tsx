import type { Metadata } from "next";
import { Relatorio } from "@/components/relatorio";
import { exigirPapel } from "@/lib/auth";
import { carregarFicha } from "@/lib/dados";

export const metadata: Metadata = { title: "Relatório de acompanhamento — Atena" };

export default async function RelatorioTerapeuta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirPapel("terapeuta");
  const ficha = await carregarFicha(id);
  return <Relatorio ficha={ficha} para="terapeuta" voltar={`/terapeuta/criancas/${id}`} />;
}
