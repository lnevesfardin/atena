// Uma cor por objetivo, tirada das cores da logo (azul, ciano, laranja, verde,
// marinho). São variáveis CSS (definidas em globals.css) porque no tema escuro
// precisam de versões mais claras; no claro ficam escurecidas até >= 4,5:1 de
// contraste sobre branco. A cor é só uma marca de identificação: o nome do
// objetivo sempre aparece escrito.
export const CORES_OBJETIVO = [
  "var(--obj-1)",
  "var(--obj-2)",
  "var(--obj-3)",
  "var(--obj-4)",
  "var(--obj-5)",
] as const;

export const COR_PADRAO = CORES_OBJETIVO[0];

/** Cor de cada objetivo pela ordem de cadastro, igual para terapeuta e família. */
export function coresPorPrograma(programas: { id: string }[]): Map<string, string> {
  return new Map(programas.map((p, i) => [p.id, CORES_OBJETIVO[i % CORES_OBJETIVO.length]]));
}
