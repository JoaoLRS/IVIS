import {
  prepararDesafioDiario, abrirApresentacaoDesafio, iniciarDesafioDiario,
  escreverESalvarSolucao, enviarSolucaoDiaria, conferirResultadoERanking,
} from "../funcoes/desafios.js";

describe("CDU-21 - Desafio diário de código", { testIsolation: false, retries: 0 }, () => {
  it("mostra o desafio na página inicial e abre a apresentação", () => {
    prepararDesafioDiario();
    abrirApresentacaoDesafio();
  });
  it("inicia a única tentativa e abre o editor com o prazo", () => {
    iniciarDesafioDiario();
  });
  it("salva o código da solução", () => {
    escreverESalvarSolucao();
  });
  it("envia a solução e aguarda a avaliação da IA", () => {
    enviarSolucaoDiaria();
  });
  it("mostra a nota e o ranking da organização", () => {
    conferirResultadoERanking();
  });
});
