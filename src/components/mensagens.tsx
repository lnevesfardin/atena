import { enviarMensagem } from "@/app/actions/crianca";
import { ActionForm } from "@/components/action-form";
import type { Mensagem } from "@/lib/tipos";

export function Mensagens({
  mensagens,
  criancaId,
  meuId,
}: {
  mensagens: Mensagem[];
  criancaId: string;
  meuId: string;
}) {
  return (
    <section className="cartao">
      <h2 className="font-semibold text-stone-900">Mensagens</h2>
      <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto">
        {mensagens.length === 0 && <li className="text-sm text-stone-500">Nenhuma mensagem ainda.</li>}
        {mensagens.map((m) => {
          const minha = m.autor_id === meuId;
          return (
            <li key={m.id} className={`flex ${minha ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  minha ? "bg-marca-600 text-white" : "bg-stone-100 text-stone-800"
                }`}
              >
                <p className={`text-xs ${minha ? "text-marca-100" : "text-stone-500"}`}>
                  {minha ? "Você" : m.autor?.nome || (m.autor?.papel === "terapeuta" ? "Terapeuta" : "Família")} ·{" "}
                  {new Date(m.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap">{m.texto}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4">
        <ActionForm action={enviarMensagem} rotulo="Enviar" rotuloEnviando="Enviando..." limparAoSalvar>
          <input type="hidden" name="crianca_id" value={criancaId} />
          <label className="rotulo">
            Nova mensagem
            <textarea name="texto" rows={2} maxLength={2000} required className="campo" />
          </label>
        </ActionForm>
      </div>
    </section>
  );
}
