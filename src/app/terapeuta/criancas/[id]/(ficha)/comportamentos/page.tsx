import { SecaoComportamentos } from "@/components/secao-comportamentos";
import { exigirPapel } from "@/lib/auth";
import { carregarComportamentos, diaValido } from "@/lib/comportamentos";

export default async function Comportamentos({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dia?: string }>;
}) {
  const { id } = await params;
  const { dia: diaPedido } = await searchParams;
  await exigirPapel("terapeuta");
  const dia = diaValido(diaPedido);
  const dados = await carregarComportamentos(id, dia);
  return <SecaoComportamentos criancaId={id} dia={dia} dados={dados} />;
}
