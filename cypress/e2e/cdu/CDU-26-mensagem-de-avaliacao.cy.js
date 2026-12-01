import {
  iniciarEntrevistaDosRequisitos, responderEtapaParaAvaliacao, finalizarEConferirMensagem,
} from "../funcoes/requisitos-entrevista.js";

describe("CDU-26 / RM-05 - Mensagem durante a avaliação", { testIsolation: false, retries: 0 }, () => {
  it("inicia uma entrevista de cinco perguntas", () => {
    iniciarEntrevistaDosRequisitos({ atrasoAvaliacao: 1500 });
  });
  for (let numero = 1; numero <= 5; numero += 1) {
    it(`registra a resposta da pergunta ${numero}`, () => {
      responderEtapaParaAvaliacao(numero);
    });
  }
  it("mostra a mensagem enquanto a IA avalia e abre o feedback depois", () => {
    finalizarEConferirMensagem();
  });
});
