import { clienteHttp } from "./clienteHttp";

export interface PainelIndicadores {
  inicio: string;
  fim: string;
  alunos: number;
  participantes: number;
  treinos: number;
  mediaTreinos: number;
  desafios: number;
  mediaDesafios: number;
  pontosDesafios: number;
  atividade: Array<{ data: string; treinos: number; desafios: number }>;
  habilidades: Array<{ nome: string; media: number; avaliacoes: number }>;
}

export interface FiltroIndicadores {
  inicio?: string;
  fim?: string;
  contratoId?: string;
}

export async function meusIndicadores(filtro: FiltroIndicadores) {
  const resposta = await clienteHttp.get<PainelIndicadores>("/v1/indicadores/me", { params: filtro });
  return resposta.data;
}

export async function indicadoresDaTurma(filtro: FiltroIndicadores) {
  const resposta = await clienteHttp.get<PainelIndicadores>("/v1/indicadores/instituicao", { params: filtro });
  return resposta.data;
}

export async function indicadoresDoAluno(vinculoId: string, filtro: FiltroIndicadores) {
  const resposta = await clienteHttp.get<PainelIndicadores>(`/v1/indicadores/instituicao/alunos/${vinculoId}`, { params: filtro });
  return resposta.data;
}
