import Link from "next/link";
import { notFound } from "next/navigation";
import { responderASRS } from "@/app/actions/escalas";
import { ActionForm } from "@/components/action-form";
import { PerguntasASRS } from "@/components/perguntas-asrs";
import { exigirPapel } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function Questionario({ params }: { params: Promise<{ id: string; aplicacao: string }> }) {
  const { id, aplicacao } = await params;
  await exigirPapel("familia");
  if (!UUID.test(id) || !UUID.test(aplicacao)) notFound();
  const supabase = await createClient();
  // A RLS só devolve pedidos feitos à família desta criança.
  const { data } = await supabase
    .from("escalas_aplicacoes")
    .select("id, respostas, observacoes")
    .eq("id", aplicacao)
    .eq("crianca_id", id)
    .maybeSingle<{ id: string; respostas: number[] | null; observacoes: string }>();
  if (!data) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/familia/criancas/${id}`} className="text-sm text-stone-500 hover:text-stone-800">
          ← Voltar
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta">Questionário sobre atenção e agitação</h1>
        <p className="mt-1 text-sm text-stone-500">
          O terapeuta pediu que você responda sobre <strong>você mesmo(a)</strong>. Leva uns 5 minutos. As respostas vão
          só para o terapeuta.
        </p>
        {data.observacoes && (
          <p className="mt-3 rounded-lg bg-marca-50 px-3 py-2 text-sm text-stone-700">Recado: {data.observacoes}</p>
        )}
      </div>
      {data.respostas ? (
        <p className="cartao text-sm text-stone-600">Você já respondeu este questionário. Obrigado!</p>
      ) : (
        <section className="cartao">
          <ActionForm action={responderASRS} rotulo="Enviar respostas" rotuloEnviando="Enviando...">
            <input type="hidden" name="aplicacao_id" value={data.id} />
            <input type="hidden" name="crianca_id" value={id} />
            <PerguntasASRS />
          </ActionForm>
        </section>
      )}
    </div>
  );
}
