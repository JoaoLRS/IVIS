import { clienteHttp } from "./clienteHttp";
import { obterTokenCsrf } from "./perfilAluno";

export interface MetaHabilidade {
  id: string;
  habilidadeId: string | null;
  habilidade: string;
  nivel: number;
  notaAlvo: number;
  prazo: string;
  criadoEm: string;
  melhorNota: number;
  avaliacoes: number;
  progresso: number;
  alcancadaEm: string | null;
  situacao: "EM_ANDAMENTO" | "CONCLUIDA" | "EXPIRADA";
}

export interface NovaMetaHabilidade {
  habilidadeId: string;
  notaAlvo: number;
  prazo: string;
}

export async function listarMetasHabilidade(): Promise<MetaHabilidade[]> {
  const resposta = await clienteHttp.get<MetaHabilidade[]>("/v1/metas-habilidade");
  return resposta.data;
}

export async function criarMetaHabilidade(entrada: NovaMetaHabilidade): Promise<MetaHabilidade> {
  const csrf = await obterTokenCsrf();
  const resposta = await clienteHttp.post<MetaHabilidade>("/v1/metas-habilidade", entrada, {
    withCredentials: true,
    headers: { "X-XSRF-TOKEN": csrf },
  });
  return resposta.data;
}

export async function excluirMetaHabilidade(id: string): Promise<void> {
  const csrf = await obterTokenCsrf();
  await clienteHttp.delete(`/v1/metas-habilidade/${encodeURIComponent(id)}`, {
    withCredentials: true,
    headers: { "X-XSRF-TOKEN": csrf },
  });
}
