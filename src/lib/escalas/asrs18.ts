// ASRS-18 — Adult ADHD Self-Report Scale v1.1 (OMS), 18 itens.
// Parte A (itens 1–6) é a triagem; Parte B (7–18) complementa o quadro.
// "limiar" é a partir de qual resposta o item cai na área sombreada do
// formulário oficial (2 = Algumas vezes, 3 = Frequentemente).
//
// Os textos abaixo seguem o sentido dos itens originais. Antes de uso clínico
// formal, confira com a versão brasileira validada (Mattos et al., 2006) e,
// se preferir a redação dela, troque só o campo "texto" aqui.

export const OPCOES_ASRS = [
  { valor: 0, rotulo: "Nunca" },
  { valor: 1, rotulo: "Raramente" },
  { valor: 2, rotulo: "Algumas vezes" },
  { valor: 3, rotulo: "Frequentemente" },
  { valor: 4, rotulo: "Muito frequentemente" },
] as const;

export type Dominio = "desatencao" | "hiperatividade";

export const ITENS_ASRS: { n: number; texto: string; limiar: 2 | 3; dominio: Dominio }[] = [
  { n: 1, limiar: 2, dominio: "desatencao", texto: "Com que frequência você tem dificuldade para concluir os detalhes finais de um projeto, depois que as partes mais desafiadoras já foram feitas?" },
  { n: 2, limiar: 2, dominio: "desatencao", texto: "Com que frequência você tem dificuldade para pôr as coisas em ordem quando precisa fazer uma tarefa que exige organização?" },
  { n: 3, limiar: 2, dominio: "desatencao", texto: "Com que frequência você tem dificuldade para lembrar de compromissos ou obrigações?" },
  { n: 4, limiar: 3, dominio: "desatencao", texto: "Quando você tem uma tarefa que exige muita concentração, com que frequência você evita ou adia o começo?" },
  { n: 5, limiar: 3, dominio: "hiperatividade", texto: "Com que frequência você fica mexendo ou balançando as mãos ou os pés quando precisa ficar sentado(a) por muito tempo?" },
  { n: 6, limiar: 3, dominio: "hiperatividade", texto: "Com que frequência você se sente agitado(a) demais e com necessidade de fazer coisas, como se estivesse “ligado(a) a um motor”?" },
  { n: 7, limiar: 2, dominio: "desatencao", texto: "Com que frequência você comete erros por falta de atenção quando precisa trabalhar num projeto chato ou difícil?" },
  { n: 8, limiar: 2, dominio: "desatencao", texto: "Com que frequência você tem dificuldade para manter a atenção quando faz um trabalho chato ou repetitivo?" },
  { n: 9, limiar: 2, dominio: "desatencao", texto: "Com que frequência você tem dificuldade para se concentrar no que as pessoas dizem, mesmo quando falam diretamente com você?" },
  { n: 10, limiar: 3, dominio: "desatencao", texto: "Com que frequência você perde ou tem dificuldade para encontrar coisas em casa ou no trabalho?" },
  { n: 11, limiar: 3, dominio: "desatencao", texto: "Com que frequência você se distrai com atividades ou barulho à sua volta?" },
  { n: 12, limiar: 2, dominio: "hiperatividade", texto: "Com que frequência você se levanta da cadeira em reuniões ou em outras situações em que deveria ficar sentado(a)?" },
  { n: 13, limiar: 3, dominio: "hiperatividade", texto: "Com que frequência você se sente inquieto(a) ou agitado(a)?" },
  { n: 14, limiar: 3, dominio: "hiperatividade", texto: "Com que frequência você tem dificuldade para sossegar e relaxar quando tem tempo livre para você?" },
  { n: 15, limiar: 3, dominio: "hiperatividade", texto: "Com que frequência você se pega falando demais em situações sociais?" },
  { n: 16, limiar: 2, dominio: "hiperatividade", texto: "Numa conversa, com que frequência você se pega terminando as frases das pessoas antes que elas mesmas consigam terminar?" },
  { n: 17, limiar: 3, dominio: "hiperatividade", texto: "Com que frequência você tem dificuldade para esperar a sua vez em situações em que é preciso aguardar?" },
  { n: 18, limiar: 2, dominio: "hiperatividade", texto: "Com que frequência você interrompe os outros quando eles estão ocupados?" },
];

export const INSTRUCAO_ASRS =
  "Responda pensando em como você se sentiu e se comportou nos últimos 6 meses. Marque a opção que melhor descreve cada situação.";

export type ResultadoASRS = {
  total: number; // 0–72
  parteA: number; // itens 1–6 na área sombreada (0–6)
  triagemPositiva: boolean; // 4 ou mais na Parte A
  desatencao: number; // itens sombreados de desatenção (0–9)
  hiperatividade: number; // itens sombreados de hiperatividade/impulsividade (0–9)
  sombreados: boolean[]; // por item
};

export function pontuarASRS(respostas: number[]): ResultadoASRS {
  if (respostas.length !== 18) throw new Error("ASRS-18 precisa de 18 respostas");
  const sombreados = ITENS_ASRS.map((item, i) => respostas[i] >= item.limiar);
  const contar = (f: (i: number) => boolean) => sombreados.filter((s, i) => s && f(i)).length;
  const parteA = contar((i) => i < 6);
  return {
    total: respostas.reduce((a, b) => a + b, 0),
    parteA,
    triagemPositiva: parteA >= 4,
    desatencao: contar((i) => ITENS_ASRS[i].dominio === "desatencao"),
    hiperatividade: contar((i) => ITENS_ASRS[i].dominio === "hiperatividade"),
    sombreados,
  };
}

export const RESPONDENTES = {
  paciente: "Paciente",
  familia: "Família (pelo portal)",
  outro: "Outro informante",
} as const;

export type Respondente = keyof typeof RESPONDENTES;
