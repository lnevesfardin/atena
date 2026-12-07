export type Papel = "terapeuta" | "familia";

export type Perfil = { id: string; nome: string; papel: Papel };

export type Crianca = { id: string; nome: string; data_nascimento: string | null };

export type Programa = {
  id: string;
  titulo: string;
  descricao_familia: string;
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

export type Tarefa = {
  id: string;
  titulo: string;
  instrucoes: string;
  criado_em: string;
  concluida_em: string | null;
};

export type Mensagem = {
  id: string;
  texto: string;
  criado_em: string;
  autor_id: string;
  autor: { nome: string; papel: Papel } | null;
};

export type ActionState = { erro?: string; ok?: string } | undefined;
