import {
  prepararRetomadaDaEntrevista,
  reinstalarInterceptacoesRetomada,
  abrirEntrevistaEmAndamento,
  conferirEntrevistaRetomada,
  recarregarEntrevista,
  digitarRespostaDaEntrevista,
  enviarRespostaDaEntrevista,
  conferirProximaPerguntaDaEntrevista,
  conferirUltimaRespostaRegistrada,
  conferirAvaliacaoDaEntrevista,
  finalizarEntrevista,
  conferirAvaliacaoPersistida,
  conferirFeedbackDaEntrevista,
  conferirRetomadaSemNovoTreino,
} from "../funcoes/cdu.js";

describe("CDU-19 - Retomar treinamento em andamento", { testIsolation: false, retries: 0 }, () => {
  it("atualiza o contador de caracteres ao retomar o treinamento", () => {
    prepararRetomadaDaEntrevista();
    abrirEntrevistaEmAndamento();
    conferirEntrevistaRetomada();
    digitarRespostaDaEntrevista(2);
  });

  it("recupera as respostas após reabrir e recarregar a página", () => {
    prepararRetomadaDaEntrevista();
    abrirEntrevistaEmAndamento();
    conferirEntrevistaRetomada();
    recarregarEntrevista();
    conferirEntrevistaRetomada();
  });

  for (let numero = 2; numero <= 5; numero += 1) {
    it(`registra a resposta ${numero} na entrevista retomada`, () => {
      reinstalarInterceptacoesRetomada();
      digitarRespostaDaEntrevista(numero);
      enviarRespostaDaEntrevista();
      if (numero < 5) conferirProximaPerguntaDaEntrevista(numero + 1);
      else {
        conferirUltimaRespostaRegistrada();
        conferirAvaliacaoDaEntrevista();
      }
    });
  }

  it("conclui o treino existente e confere o feedback", () => {
    reinstalarInterceptacoesRetomada();
    finalizarEntrevista();
    conferirAvaliacaoPersistida();
    conferirFeedbackDaEntrevista();
    conferirRetomadaSemNovoTreino();
  });
});
