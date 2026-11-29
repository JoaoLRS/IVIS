import { defineStore } from "pinia";
import { ref } from "vue";
import type { Treino } from "../tipos/treino";
import { listarHistorico } from "../servicos/historico";
import {
  listarHabilidades,
  listarVagas,
  type HabilidadePerfil,
  type VagaInteressePerfil,
} from "../servicos/perfilAluno";
import {
  avancarPerguntaExpirada,
  cancelarTreinoRemoto,
  concluirTreinoRemoto,
  consultarTreinoEmAndamento,
  enviarRespostaTreino,
  iniciarTreinoRemoto,
  type SessaoTreino,
} from "../servicos/treinos";

export const useEstadoAplicacao = defineStore("aplicacao", () => {
  const nomeAluno = ref("Nome do aluno");
  const emailAluno = ref("aluno@exemplo.com");
  const vagas = ref<VagaInteressePerfil[]>([]);
  const habilidades = ref<HabilidadePerfil[]>([]);
  const historico = ref<Treino[]>([]);
  const treinoAtivo = ref(false);
  const perguntaAtual = ref(0);
  const respostas = ref<string[]>([]);
  const contextoTreino = ref("Perfil de habilidades");
  const vagaEmTreinamento = ref<string | null>(null);
  const vagaIdEmTreinamento = ref<string | null>(null);
  const habilidadesDoTreino = ref<string[]>([]);
  const perguntasDoTreino = ref<string[]>([]);
  const feedbackAtual = ref<Treino | null>(null);
  const respostaPendente = ref<string | null>(null);
  const sessaoTreino = ref<SessaoTreino | null>(null);

  function aplicarSessaoTreino(sessao: SessaoTreino) {
    sessaoTreino.value = sessao;
    treinoAtivo.value = true;
    contextoTreino.value = sessao.contexto;
    vagaIdEmTreinamento.value = sessao.vagaId;
    vagaEmTreinamento.value =
      sessao.tipoContexto === "VAGA"
        ? sessao.contexto.replace(/^Vaga: /, "").split(" · ")[0]
        : null;
    habilidadesDoTreino.value = sessao.habilidades;
    perguntasDoTreino.value = sessao.perguntas.map(
      (pergunta) => pergunta.texto,
    );
    respostas.value = sessao.perguntas
      .filter((pergunta) => pergunta.resposta !== null || pergunta.expiradaEm !== null)
      .map((pergunta) => pergunta.resposta ?? "");
    perguntaAtual.value = respostas.value.length;
  }

  function atualizarDadosAluno(dados: { nome: string; email: string }) {
    nomeAluno.value = dados.nome.trim();
    emailAluno.value = dados.email.trim();
  }

  function limparDadosDaConta() {
    nomeAluno.value = "Nome do aluno";
    emailAluno.value = "";
    vagas.value = [];
    habilidades.value = [];
    historico.value = [];
    treinoAtivo.value = false;
    perguntaAtual.value = 0;
    respostas.value = [];
    contextoTreino.value = "Perfil de habilidades";
    vagaEmTreinamento.value = null;
    vagaIdEmTreinamento.value = null;
    habilidadesDoTreino.value = [];
    perguntasDoTreino.value = [];
    feedbackAtual.value = null;
    respostaPendente.value = null;
    sessaoTreino.value = null;
  }

  async function carregarPerfil(
    token: string,
    contaId: string,
    contaAtual: () => string | null,
  ) {
    const [
      habilidadesPersistidas,
      vagasPersistidas,
      treinosPersistidos,
      treinoPendente,
    ] = await Promise.all([
      listarHabilidades(token),
      listarVagas(token),
      listarHistorico(),
      consultarTreinoEmAndamento(),
    ]);
    if (contaAtual() !== contaId) return;
    habilidades.value = habilidadesPersistidas;
    vagas.value = vagasPersistidas;
    historico.value = treinosPersistidos.map((treino) => ({
      ...treino,
      data: new Date(treino.data).toLocaleString("pt-BR"),
      duracao: "Entrevista concluída",
      pontosFortes: treino.pontosFortes.join(" "),
      melhorias: treino.pontosMelhoria.join(" "),
      pontosFortesItens: treino.pontosFortes,
      melhoriasItens: treino.pontosMelhoria,
      avaliacaoQualitativa: treino.avaliacaoQualitativa,
      nivelConfianca: treino.avaliacaoQualitativa ? treino.nivelConfianca : undefined,
      limitacoes: treino.avaliacaoQualitativa ? treino.limitacoes : undefined,
      analisesPorPergunta: treino.analisesPorPergunta,
    }));
    if (treinoPendente) aplicarSessaoTreino(treinoPendente);
  }

  async function carregarHistorico(
    contaId: string,
    contaAtual: () => string | null,
  ) {
    const treinosPersistidos = await listarHistorico();
    if (contaAtual() !== contaId) return;
    historico.value = treinosPersistidos.map((treino) => ({
      ...treino,
      data: new Date(treino.data).toLocaleString("pt-BR"),
      duracao: "Entrevista concluída",
      pontosFortes: treino.pontosFortes.join(" "),
      melhorias: treino.pontosMelhoria.join(" "),
      pontosFortesItens: treino.pontosFortes,
      melhoriasItens: treino.pontosMelhoria,
      avaliacaoQualitativa: treino.avaliacaoQualitativa,
      nivelConfianca: treino.avaliacaoQualitativa ? treino.nivelConfianca : undefined,
      limitacoes: treino.avaliacaoQualitativa ? treino.limitacoes : undefined,
      analisesPorPergunta: treino.analisesPorPergunta,
    }));
  }

  function adicionarVaga(vaga: VagaInteressePerfil) {
    vagas.value.unshift(vaga);
  }
  function removerVaga(indice: number) {
    vagas.value.splice(indice, 1);
  }
  function editarVaga(indice: number, vaga: VagaInteressePerfil) {
    vagas.value.splice(indice, 1, vaga);
  }
  function adicionarHabilidade(habilidade: HabilidadePerfil) {
    habilidades.value.unshift(habilidade);
  }
  function removerHabilidade(indice: number) {
    habilidades.value.splice(indice, 1);
  }
  function editarHabilidade(indice: number, habilidade: HabilidadePerfil) {
    habilidades.value.splice(indice, 1, habilidade);
  }
  async function iniciarTreino(
    vaga?: VagaInteressePerfil,
    habilidadesSelecionadas?: string[],
    totalPerguntas: 5 | 10 | 20 = 5,
  ) {
    const sessao = await iniciarTreinoRemoto({
      tipoContexto: vaga ? "VAGA" : "HABILIDADES",
      vagaId: vaga?.id ?? null,
      habilidades: vaga
        ? []
        : (habilidadesSelecionadas ??
          habilidades.value.map((item) => item.nome)),
      totalPerguntas,
    });
    respostaPendente.value = null;
    aplicarSessaoTreino(sessao);
  }

  async function responder(resposta: string) {
    const respostaAtual = resposta.trim();
    if (respostaAtual) respostaPendente.value = respostaAtual;
    if (!respostaPendente.value || !sessaoTreino.value) {
      throw new Error("Não há uma resposta pendente para enviar.");
    }
    const pergunta = sessaoTreino.value.perguntas[respostas.value.length];
    if (!pergunta) {
      throw new Error("Não há uma pergunta ativa para receber a resposta.");
    }
    const sessao = await enviarRespostaTreino(
      sessaoTreino.value.id,
      pergunta.id,
      respostaPendente.value,
    );
    aplicarSessaoTreino(sessao);
    respostaPendente.value = null;
  }
  async function avancarPergunta() {
    if (!sessaoTreino.value) return;
    const sessao = await avancarPerguntaExpirada(sessaoTreino.value.id);
    respostaPendente.value = null;
    aplicarSessaoTreino(sessao);
  }
  function encerrarTreino() {
    treinoAtivo.value = false;
    vagaEmTreinamento.value = null;
    vagaIdEmTreinamento.value = null;
    sessaoTreino.value = null;
    respostaPendente.value = null;
  }
  async function cancelarTreino() {
    if (!sessaoTreino.value) return;
    await cancelarTreinoRemoto(sessaoTreino.value.id);
    encerrarTreino();
  }
  async function concluirTreino() {
    if (!sessaoTreino.value || respostas.value.length !== sessaoTreino.value.totalPerguntas) {
      throw new Error(
        "Responda a todas as perguntas antes de finalizar o treino.",
      );
    }
    const salvo = await concluirTreinoRemoto(sessaoTreino.value.id);
    const treino: Treino = {
      id: salvo.id,
      titulo: salvo.titulo,
      contexto: salvo.contexto,
      data: new Date(salvo.data).toLocaleString("pt-BR"),
      nota: salvo.nota,
      duracao: "Entrevista concluída",
      pontosFortes: salvo.pontosFortes.join(" "),
      melhorias: salvo.pontosMelhoria.join(" "),
      pontosFortesItens: salvo.pontosFortes,
      melhoriasItens: salvo.pontosMelhoria,
      avaliacaoQualitativa: salvo.avaliacaoQualitativa,
      nivelConfianca: salvo.avaliacaoQualitativa ? salvo.nivelConfianca : undefined,
      limitacoes: salvo.avaliacaoQualitativa ? salvo.limitacoes : undefined,
      analisesPorPergunta: salvo.analisesPorPergunta,
    };
    historico.value.unshift(treino);
    feedbackAtual.value = treino;
    encerrarTreino();
  }

  return {
    nomeAluno,
    emailAluno,
    vagas,
    habilidades,
    historico,
    treinoAtivo,
    perguntaAtual,
    respostas,
    contextoTreino,
    vagaEmTreinamento,
    vagaIdEmTreinamento,
    habilidadesDoTreino,
    feedbackAtual,
    respostaPendente,
    sessaoTreino,
    carregarPerfil,
    carregarHistorico,
    limparDadosDaConta,
    atualizarDadosAluno,
    perguntasDoTreino,
    adicionarVaga,
    removerVaga,
    editarVaga,
    adicionarHabilidade,
    removerHabilidade,
    editarHabilidade,
    iniciarTreino,
    responder,
    avancarPergunta,
    encerrarTreino,
    cancelarTreino,
    concluirTreino,
  };
});
