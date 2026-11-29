import { clienteHttp } from "./clienteHttp";
import type { AnaliseRespostaTreino } from "../tipos/treino";

export interface TreinoPersistido {
  id: string; titulo: string; contexto: string; nota: number; data: string;
  pontosFortes: string[]; pontosMelhoria: string[];
  avaliacaoQualitativa?: boolean;
  nivelConfianca?: "BAIXA" | "MEDIA" | "ALTA";
  limitacoes?: string;
  analisesPorPergunta?: AnaliseRespostaTreino[];
}
export async function listarHistorico(): Promise<TreinoPersistido[]> {
  return (await clienteHttp.get<TreinoPersistido[]>("/v1/treinos")).data;
}
