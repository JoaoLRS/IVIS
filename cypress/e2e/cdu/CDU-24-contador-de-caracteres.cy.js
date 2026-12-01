import {
  iniciarEntrevistaDosRequisitos, conferirLimiteDeCaracteres,
  conferirContadorAposEditar, conferirLimiteEfetivo,
} from "../funcoes/requisitos-entrevista.js";

describe("CDU-24 / RM-02 - Contador de caracteres", { testIsolation: false, retries: 0 }, () => {
  it("mostra o limite e desconta os caracteres digitados", () => {
    iniciarEntrevistaDosRequisitos();
    conferirLimiteDeCaracteres();
  });
  it("atualiza o contador ao editar e apagar a resposta", () => {
    conferirContadorAposEditar();
  });
  it("impede texto acima de quatro mil caracteres", () => {
    conferirLimiteEfetivo();
  });
});
