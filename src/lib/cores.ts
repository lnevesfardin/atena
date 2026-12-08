// Uma cor por objetivo, tirada das cores da logo (azul, ciano, laranja, verde,
// marinho). Ciano, laranja e verde da logo são claros demais para linha ou
// texto sobre branco, então aqui entram escurecidos até ≥ 4,5:1 de contraste.
// A cor é só uma marca de identificação: o nome do objetivo sempre aparece escrito.
export const CORES_OBJETIVO = ["#0058d8", "#008292", "#d14603", "#3b8520", "#04386c"] as const;

export const COR_PADRAO = CORES_OBJETIVO[0];

/** Cor de cada objetivo pela ordem de cadastro, igual para terapeuta e família. */
export function coresPorPrograma(programas: { id: string }[]): Map<string, string> {
  return new Map(programas.map((p, i) => [p.id, CORES_OBJETIVO[i % CORES_OBJETIVO.length]]));
}
