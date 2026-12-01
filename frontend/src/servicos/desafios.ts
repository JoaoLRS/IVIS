import { clienteHttp } from "./clienteHttp";
import { obterTokenCsrf } from "./perfilAluno";

export type SituacaoDesafio = "DISPONIVEL" | "EM_ANDAMENTO" | "EM_AVALIACAO" |
  "PROCESSANDO" | "CONCLUIDO" | "FALHA_TECNICA";

export interface CartaoDesafio {
  tecnologia: string;
  titulo: string;
  data: string;
  situacao: SituacaoDesafio;
  pontos: number | null;
}

export interface PosicaoDesafio {
  posicao: number;
  nome: string;
  pontos: number;
  propria: boolean;
  desafiosConcluidos?: number;
}

export interface RankingDesafio {
  disponivel: boolean;
  posicoes: PosicaoDesafio[];
}

export interface ApresentacaoDesafio extends CartaoDesafio {
  tentativaId: string | null;
  ranking: RankingDesafio;
  rankingGeral: RankingDesafio;
}

export interface CriterioDesafio {
  nome: string;
  nota: number;
  justificativa: string;
}

export interface TentativaDesafio {
  id: string;
  data: string;
  tecnologia: string;
  situacao: SituacaoDesafio;
  titulo: string;
  enunciado: string;
  exemplos: string;
  codigo: string;
  revisao: number;
  iniciadaEm: string;
  prazoEm: string;
  enviadaEm: string | null;
  notaBase: number | null;
  multiplicador: number | null;
  pontos: number | null;
  feedback: string | null;
  criterios: CriterioDesafio[];
}

export interface HistoricoDesafio {
  tentativaId: string;
  data: string;
  tecnologia: string;
  titulo: string;
  situacao: SituacaoDesafio;
  pontos: number | null;
}

async function escrita() {
  return { withCredentials: true, headers: { "X-XSRF-TOKEN": await obterTokenCsrf() } };
}

export async function listarDesafios(): Promise<CartaoDesafio[]> {
  return (await clienteHttp.get<CartaoDesafio[]>("/v1/desafios/hoje")).data;
}

export async function listarHistoricoDesafios(): Promise<HistoricoDesafio[]> {
  return (await clienteHttp.get<HistoricoDesafio[]>("/v1/desafios/historico")).data;
}

export async function apresentarDesafio(tecnologia: string): Promise<ApresentacaoDesafio> {
  return (await clienteHttp.get<ApresentacaoDesafio>(
    `/v1/desafios/hoje/${encodeURIComponent(tecnologia)}`,
  )).data;
}

export async function iniciarDesafio(tecnologia: string): Promise<TentativaDesafio> {
  return (await clienteHttp.post<TentativaDesafio>(
    `/v1/desafios/hoje/${encodeURIComponent(tecnologia)}/tentativa`, {}, await escrita(),
  )).data;
}

export async function consultarTentativa(id: string): Promise<TentativaDesafio> {
  return (await clienteHttp.get<TentativaDesafio>(`/v1/desafios/tentativas/${id}`)).data;
}

export async function salvarCodigo(id: string, revisao: number, codigo: string): Promise<TentativaDesafio> {
  return (await clienteHttp.put<TentativaDesafio>(
    `/v1/desafios/tentativas/${id}/codigo`, { revisao, codigo }, await escrita(),
  )).data;
}

export async function enviarSolucao(id: string): Promise<TentativaDesafio> {
  return (await clienteHttp.post<TentativaDesafio>(
    `/v1/desafios/tentativas/${id}/submeter`, {}, await escrita(),
  )).data;
}

export async function tentarAvaliacaoNovamente(id: string): Promise<TentativaDesafio> {
  return (await clienteHttp.post<TentativaDesafio>(
    `/v1/desafios/tentativas/${id}/reavaliar`, {}, await escrita(),
  )).data;
}
