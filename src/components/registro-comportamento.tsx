"use client";

import { useEffect, useOptimistic, useState } from "react";
import { registrarOcorrencia } from "@/app/actions/comportamento";
import { formatarDuracao, rotuloTotal } from "@/lib/aba";
import type { TipoComportamento } from "@/lib/tipos";

// Contador (frequência) ou cronômetro (duração) para usar durante a sessão.
// Cada toque grava na hora e o número sobe sem esperar o servidor responder.
export function RegistroComportamento({
  criancaId,
  comportamentoId,
  tipo,
  data,
  inicial,
}: {
  criancaId: string;
  comportamentoId: string;
  tipo: TipoComportamento;
  data: string;
  /** Total do dia já gravado: nº de episódios ou segundos. */
  inicial: number;
}) {
  const [total, somar] = useOptimistic(inicial, (atual: number, delta: number) => atual + delta);
  const [erro, setErro] = useState<string>();
  const [inicio, setInicio] = useState<number | null>(null);
  const [agora, setAgora] = useState(0);

  useEffect(() => {
    if (inicio === null) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    // Recarregar a página perderia o tempo em curso: o navegador avisa antes.
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => {
      clearInterval(t);
      window.removeEventListener("beforeunload", avisar);
    };
  }, [inicio]);

  const decorrido = inicio === null ? 0 : Math.max(0, Math.floor((agora - inicio) / 1000));

  async function enviar(dados: FormData, segundos?: number) {
    const delta = tipo === "duracao" ? (segundos ?? 0) : 1;
    if (tipo === "duracao") dados.set("segundos", String(segundos ?? 0));
    somar(delta);
    const r = await registrarOcorrencia(undefined, dados);
    setErro(r?.erro);
  }

  async function parar(dados: FormData) {
    const fim = Date.now();
    const inicioAtual = inicio;
    setInicio(null);
    if (inicioAtual === null) return;
    await enviar(dados, Math.max(1, Math.round((fim - inicioAtual) / 1000)));
  }

  async function manual(dados: FormData) {
    const minutos = Number(dados.get("minutos") || 0);
    const seg = Number(dados.get("seg") || 0);
    const segundos = Math.round(minutos * 60 + seg);
    if (!Number.isFinite(segundos) || segundos < 1) {
      setErro("Informe uma duração maior que zero.");
      return;
    }
    await enviar(dados, segundos);
  }

  const campos = (
    <>
      <input type="hidden" name="crianca_id" value={criancaId} />
      <input type="hidden" name="comportamento_id" value={comportamentoId} />
      <input type="hidden" name="data" value={data} />
    </>
  );

  const abc = (
    <details className="rounded-lg bg-stone-50 px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium text-enlace">Anotar ABC (opcional)</summary>
      <div className="mt-2 space-y-2">
        <label className="rotulo">
          Antes (o que aconteceu antes)
          <input name="antecedente" maxLength={500} className="campo" />
        </label>
        <label className="rotulo">
          Depois (o que aconteceu em seguida)
          <input name="consequencia" maxLength={500} className="campo" />
        </label>
        <label className="rotulo">
          Observação
          <input name="observacao" maxLength={500} className="campo" />
        </label>
      </div>
    </details>
  );

  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">
        No dia: <span className="text-lg font-semibold text-tinta">{rotuloTotal(tipo, total)}</span>
      </p>

      {tipo === "frequencia" ? (
        <form action={(d) => enviar(d)} className="space-y-2">
          {campos}
          {abc}
          <button type="submit" className="botao w-full py-3 text-base">
            + 1 episódio
          </button>
        </form>
      ) : inicio === null ? (
        <div className="space-y-3">
          <button
            type="button"
            className="botao w-full py-3 text-base"
            onClick={() => {
              const t = Date.now();
              setAgora(t);
              setInicio(t);
              setErro(undefined);
            }}
          >
            Iniciar cronômetro
          </button>
          <details className="rounded-lg bg-stone-50 px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium text-enlace">Digitar o tempo manualmente</summary>
            <form action={manual} className="mt-2 space-y-2">
              {campos}
              <div className="flex items-end gap-2">
                <label className="rotulo">
                  Min
                  <input name="minutos" type="number" min={0} max={1440} inputMode="numeric" className="campo w-20" />
                </label>
                <label className="rotulo">
                  Seg
                  <input name="seg" type="number" min={0} max={59} inputMode="numeric" className="campo w-20" />
                </label>
              </div>
              {abc}
              <button type="submit" className="botao-secundario">
                Adicionar tempo
              </button>
            </form>
          </details>
        </div>
      ) : (
        <form action={parar} className="space-y-2">
          {campos}
          <p role="timer" className="text-center text-3xl font-semibold tabular-nums text-tinta">
            {formatarDuracao(decorrido)}
          </p>
          {abc}
          <div className="flex gap-2">
            <button type="submit" className="botao flex-1 py-3 text-base">
              Parar e salvar
            </button>
            <button type="button" className="botao-secundario" onClick={() => setInicio(null)}>
              Descartar
            </button>
          </div>
        </form>
      )}

      {erro && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {erro}
        </p>
      )}
    </div>
  );
}
