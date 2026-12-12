import { INSTRUCAO_ASRS, ITENS_ASRS, OPCOES_ASRS } from "@/lib/escalas/asrs18";

// As 18 perguntas como grupos de rádio (um nome por item: r1..r18). Vai dentro
// de um ActionForm; o "required" do navegador já impede envio incompleto.
export function PerguntasASRS() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">{INSTRUCAO_ASRS}</p>
      {ITENS_ASRS.map((item) => (
        <fieldset key={item.n} className="rounded-xl border border-stone-200 p-3">
          {item.n === 1 && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Parte A</p>}
          {item.n === 7 && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Parte B</p>}
          <legend className="sr-only">Pergunta {item.n}</legend>
          <p className="text-sm font-medium text-tinta">
            {item.n}. {item.texto}
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-5">
            {OPCOES_ASRS.map((o) => (
              <label
                key={o.valor}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm text-stone-700 has-[:checked]:border-marca-500 has-[:checked]:bg-marca-50 has-[:checked]:text-marca-700"
              >
                <input type="radio" name={`r${item.n}`} value={o.valor} required className="accent-marca-600" />
                {o.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
