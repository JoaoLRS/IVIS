import {
  prepararCronometroDaEntrevista, conferirCronometroInicial,
  conferirCronometroEmAndamento, conferirAvancoAposTresMinutos,
} from "../funcoes/requisitos-entrevista.js";

describe("CDU-23 / RM-01 - Cronômetro durante a entrevista", { retries: 0 }, () => {
  it("inicia o prazo de três minutos na primeira pergunta", () => {
    prepararCronometroDaEntrevista();
    conferirCronometroInicial();
  });
  it("atualiza o tempo restante", () => {
    prepararCronometroDaEntrevista();
    conferirCronometroEmAndamento();
  });
  it("avança a pergunta vencida e reinicia o prazo", () => {
    prepararCronometroDaEntrevista();
    conferirAvancoAposTresMinutos();
  });
});
