import { prepararTreinoComIA, iniciarEntrevistaComIA, reinstalarInterceptacoesTreinoComIA } from "../funcoes/funcoes.js";
import {
  abrirTreinoPorHabilidades,
  selecionarCincoPerguntas,
  conferirContadorInicialDeCaracteres,
  digitarRespostaDaEntrevista,
  enviarRespostaDaEntrevista,
  conferirProximaPerguntaDaEntrevista,
  conferirAvaliacaoDaEntrevista,
  finalizarEntrevista,
  conferirFeedbackDaEntrevista,
  conferirRespostaPreservadaAposFalha,
  reenviarRespostaPreservada,
  conferirUltimaRespostaRegistrada,
  conferirAvaliacaoPersistida,
} from "../funcoes/cdu.js";

describe("CDU-07 - Realizar treinamento e receber feedback", () => {
  describe("cinco perguntas e avaliação", { testIsolation: false, retries: 0 }, () => {
    it("seleciona cinco perguntas e inicia a entrevista", () => {
      prepararTreinoComIA();
      abrirTreinoPorHabilidades();
      selecionarCincoPerguntas();
      iniciarEntrevistaComIA();
      conferirContadorInicialDeCaracteres();
    });

    for (let numero = 1; numero <= 5; numero += 1) {
      it(`responde à pergunta ${numero}${numero < 5 ? " e recebe a próxima" : " e conclui a sequência"}`, () => {
        reinstalarInterceptacoesTreinoComIA();
        digitarRespostaDaEntrevista(numero);
        enviarRespostaDaEntrevista();
        if (numero < 5) conferirProximaPerguntaDaEntrevista(numero + 1);
        else {
          conferirUltimaRespostaRegistrada();
          conferirAvaliacaoDaEntrevista();
        }
      });
    }

    it("finaliza e confere o feedback", () => {
      reinstalarInterceptacoesTreinoComIA();
      finalizarEntrevista();
      conferirAvaliacaoPersistida();
      conferirFeedbackDaEntrevista();
    });
  });

  describe("falhas transitórias da IA", { testIsolation: false, retries: 0 }, () => {
    it("inicia uma entrevista de cinco perguntas", () => {
      prepararTreinoComIA(null, { falharUmaVez: true });
      abrirTreinoPorHabilidades();
      selecionarCincoPerguntas();
      iniciarEntrevistaComIA();
      digitarRespostaDaEntrevista(1);
    });

    it("preserva e reenvia a primeira resposta após falha", () => {
      reinstalarInterceptacoesTreinoComIA();
      enviarRespostaDaEntrevista();
      conferirRespostaPreservadaAposFalha(1);
      reenviarRespostaPreservada();
      conferirProximaPerguntaDaEntrevista(2);
    });

    for (let numero = 2; numero <= 5; numero += 1) {
      it(`registra a resposta ${numero}`, () => {
        reinstalarInterceptacoesTreinoComIA();
        digitarRespostaDaEntrevista(numero);
        enviarRespostaDaEntrevista();
        if (numero < 5) conferirProximaPerguntaDaEntrevista(numero + 1);
        else {
          conferirUltimaRespostaRegistrada();
          conferirAvaliacaoDaEntrevista();
        }
      });
    }

    it("preserva as respostas e reenvia a avaliação após falha", () => {
      reinstalarInterceptacoesTreinoComIA();
      finalizarEntrevista();
      conferirRespostaPreservadaAposFalha(5, true);
      reenviarRespostaPreservada(true);
      conferirAvaliacaoPersistida();
      conferirFeedbackDaEntrevista();
    });
  });
});
