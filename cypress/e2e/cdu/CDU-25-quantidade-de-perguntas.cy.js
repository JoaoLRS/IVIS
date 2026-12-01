import {
  abrirPreparacaoDosRequisitos, conferirEscolhasDeQuantidade,
  selecionarQuantidadeEConferirEnvio,
} from "../funcoes/requisitos-entrevista.js";

describe("CDU-25 / RM-03 - Quantidade de perguntas escolhida", () => {
  it("oferece cinco, dez e vinte perguntas com cinco como padrão", () => {
    abrirPreparacaoDosRequisitos();
    conferirEscolhasDeQuantidade();
  });
  for (const quantidade of [5, 10, 20]) {
    it(`envia a escolha de ${quantidade} perguntas e mostra o progresso correspondente`, () => {
      selecionarQuantidadeEConferirEnvio(quantidade);
    });
  }
});
