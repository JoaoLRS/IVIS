export interface CriterioAvaliacaoTreino {
  criterio: "CORRECAO_TECNICA" | "COMPLETUDE" | "CLAREZA";
  nota: number;
  justificativa: string;
  trechoResposta: string;
}

export interface AvaliacaoPerguntaTreino {
  numero: number;
  pergunta: string;
  criterios: CriterioAvaliacaoTreino[];
  nivelConfianca: "BAIXA" | "MEDIA" | "ALTA";
  limitacao: string;
}

export interface AnaliseRespostaTreino {
  numero: number;
  pergunta: string;
  resposta: string | null;
  situacao: "CORRETA" | "PARCIAL" | "INCORRETA" | "NAO_RESPONDIDA" | "SEM_ANALISE";
  explicacao: string | null;
  respostaEsperada: string | null;
}

export interface Treino {
  id?: string;
  titulo: string;
  contexto: string;
  data: string;
  nota: number | null;
  duracao: string;
  pontosFortes?: string;
  melhorias?: string;
  pontosFortesItens?: string[];
  melhoriasItens?: string[];
  avaliacaoQualitativa?: boolean;
  nivelConfianca?: "BAIXA" | "MEDIA" | "ALTA";
  limitacoes?: string;
  avaliacoesPorPergunta?: AvaliacaoPerguntaTreino[];
  analisesPorPergunta?: AnaliseRespostaTreino[];
}
