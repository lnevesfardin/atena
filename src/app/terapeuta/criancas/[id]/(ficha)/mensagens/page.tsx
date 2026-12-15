import { Mensagens } from "@/components/mensagens";
import { exigirPapel } from "@/lib/auth";
import { carregarFicha } from "@/lib/dados";

export default async function PaginaMensagens({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirPapel("terapeuta");
  const { mensagens } = await carregarFicha(id);
  return (
    <div className="max-w-2xl">
      <Mensagens mensagens={mensagens} criancaId={id} meuId={perfil.id} />
    </div>
  );
}
