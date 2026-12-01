import {
  prepararDesafioDiario, reinstalarInterceptacoesDesafioDiario, abrirApresentacaoDesafio, conferirRankingDiarioSeparado, iniciarDesafioDiario,
  escreverESalvarSolucao, enviarSolucaoDiaria, conferirResultadoERanking,
} from "../funcoes/desafios.js";

describe("CDU-21 / RM-07 - Desafio diário de código, pontuação e ranking", { testIsolation: false, retries: 0 }, () => {
  it("mostra o desafio na página inicial e abre a apresentação", () => {
    prepararDesafioDiario();
    abrirApresentacaoDesafio();
  });
  it("mostra a pontuação geral e mantém o ranking de hoje separado", () => {
    reinstalarInterceptacoesDesafioDiario();
    conferirRankingDiarioSeparado();
  });
  it("inicia a única tentativa e abre o editor com o prazo", () => {
    reinstalarInterceptacoesDesafioDiario();
    iniciarDesafioDiario();
  });
  it("salva o código da solução", () => {
    reinstalarInterceptacoesDesafioDiario();
    escreverESalvarSolucao();
  });
  it("envia a solução e aguarda a avaliação da IA", () => {
    reinstalarInterceptacoesDesafioDiario();
    enviarSolucaoDiaria();
  });
  it("mostra a nota e o ranking da organização", () => {
    reinstalarInterceptacoesDesafioDiario();
    conferirResultadoERanking();
  });
});
