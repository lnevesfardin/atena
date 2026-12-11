export type Papel = "terapeuta" | "familia";

export type Perfil = { id: string; nome: string; papel: Papel };

export type Crianca = {
  id: string;
  nome: string;
  data_nascimento: string | null;
  proxima_sessao: string | null;
  arquivada: boolean;
  terapeuta_id?: string;
};

export type Programa = {
  id: string;
  titulo: string;
  descricao_familia: string;
  orientacao_casa: string;
  video_url: string | null;
  ativo: boolean;
};

export type NivelAjuda =
  | "independente"
  | "verbal"
  | "gestual"
  | "modelo"
  | "fisica_parcial"
  | "fisica_total";

export type Registro = {
  programa_id: string;
  acertos: number;
  tentativas: number;
  nivel_ajuda: NivelAjuda;
};

export type Sessao = {
  id: string;
  data: string;
  resumo_familia: string;
  registros: Registro[];
};

export type ComoFoi = "facil" | "com_ajuda" | "dificil";

export type Tarefa = {
  id: string;
  titulo: string;
  instrucoes: string;
  criado_em: string;
  concluida_em: string | null;
  vezes: number | null;
  como_foi: ComoFoi | null;
  obs_familia: string;
};

export type TipoComportamento = "frequencia" | "duracao";

export type Comportamento = {
  id: string;
  nome: string;
  tipo: TipoComportamento;
  descricao: string;
  visivel_familia: boolean;
  ativo: boolean;
};

export type Ocorrencia = {
  id: string;
  comportamento_id: string;
  data: string;
  segundos: number | null;
  antecedente: string;
  consequencia: string;
  observacao: string;
  criado_em: string;
};

/** Total de um dia: nº de episódios (frequência) ou segundos (duração). */
export type PontoComportamento = { data: string; total: number };

export type Mensagem = {
  id: string;
  texto: string;
  criado_em: string;
  autor_id: string;
  autor: { nome: string; papel: Papel } | null;
};

// "link" é um atalho que a ação oferece depois de salvar (ex.: avisar no WhatsApp).
export type ActionState = { erro?: string; ok?: string; link?: { href: string; rotulo: string } } | undefined;

export type Material = {
  id: string;
  titulo: string;
  texto: string;
  link: string | null;
  publico: boolean;
  crianca_id: string | null;
  criado_em: string;
};

export type PerfilPublico = {
  nome: string;
  registro: string;
  cidade: string;
  abordagem: string;
  bio: string;
  formacao: string;
  whatsapp: string;
};
