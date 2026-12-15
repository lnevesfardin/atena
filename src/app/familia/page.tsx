import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Crianca } from "@/lib/tipos";
import { SetaDireita } from "@/components/icones";

export default async function PainelFamilia() {
  const supabase = await createClient();
  const { data } = await supabase.from("criancas").select("id, nome, data_nascimento, proxima_sessao, arquivada").order("nome");
  const criancas = (data ?? []) as Crianca[];

  // O caso comum é uma criança só: vai direto para ela.
  if (criancas.length === 1) redirect(`/familia/criancas/${criancas[0].id}`);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-tinta">Olá!</h1>
      {criancas.length === 0 ? (
        <div className="cartao mt-4 text-sm text-stone-600">
          Sua conta ainda não está ligada a nenhuma criança. Abra o link de convite que o terapeuta enviou
          (com esta conta conectada) para começar a acompanhar.
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {criancas.map((c) => (
            <li key={c.id}>
              <Link href={`/familia/criancas/${c.id}`} className="cartao block hover:border-marca-500">
                <p className="font-semibold text-tinta">{c.nome}</p>
                <p className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-enlace">
                  Ver progresso
                  <SetaDireita />
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
