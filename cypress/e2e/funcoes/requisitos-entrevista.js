import { prepararSessao } from "./apoio.js";
import { dadosCaminhoFeliz, habilidadeTesteCdu, seletores, textos } from "./constantes.js";
import { prepararTreinoComIA, reinstalarInterceptacoesTreinoComIA, iniciarEntrevistaComIA } from "./funcoes.js";
import { abrirTreinoPorHabilidades, selecionarCincoPerguntas } from "./cdu.js";

export function abrirPreparacaoDosRequisitos() {
  prepararSessao({ habilidades: [habilidadeTesteCdu] });
  cy.intercept("GET", "**/api/v1/treinos/em-andamento", { statusCode: 204 });
  cy.visit("/treinos");
  cy.contains(".skill-chip", habilidadeTesteCdu.nome).click();
}

export function conferirEscolhasDeQuantidade() {
  for (const quantidade of [5, 10, 20]) {
    cy.get(seletores.treino.quantidadePerguntas(quantidade)).should("exist");
  }
  cy.get(seletores.treino.quantidadePerguntas(5)).should("be.checked");
}

export function selecionarQuantidadeEConferirEnvio(quantidade) {
  abrirPreparacaoDosRequisitos();
  cy.get(seletores.treino.quantidadePerguntas(quantidade)).check({ force: true });
  cy.intercept("POST", "**/api/v1/treinos", (requisicao) => {
    expect(requisicao.body.totalPerguntas).to.eq(quantidade);
    requisicao.reply({
      statusCode: 201,
      body: {
        id: "e8e1d732-75c7-432d-9cfb-a657df28a601",
        tipoContexto: "HABILIDADES",
        contexto: "Habilidades: React",
        vagaId: null,
        habilidades: [habilidadeTesteCdu.nome],
        totalPerguntas: quantidade,
        perguntas: [{ id: "pergunta-1", numero: 1, texto: "Pergunta da entrevista 1",
          resposta: null, criadoEm: new Date().toISOString(), expiradaEm: null }],
      },
    });
  }).as("iniciarComQuantidade");
  cy.contains("button", "Iniciar entrevista").click();
  cy.wait("@iniciarComQuantidade");
  cy.contains(seletores.treino.progressoPergunta, `PERGUNTA 1 DE ${quantidade}`).should("be.visible");
}

export function iniciarEntrevistaDosRequisitos(opcoes = {}) {
  prepararTreinoComIA(null, opcoes);
  abrirTreinoPorHabilidades();
  selecionarCincoPerguntas();
  iniciarEntrevistaComIA();
}

export function reinstalarEntrevistaDosRequisitos() {
  reinstalarInterceptacoesTreinoComIA();
}

export function conferirLimiteDeCaracteres() {
  const campo = seletores.treino.resposta;
  cy.get(campo).should("have.attr", "maxlength", String(seletores.treino.limiteResposta));
  cy.get(seletores.treino.contadorCaracteres).should("contain", "4000 caracteres restantes");
  cy.get(campo).type("Resposta de teste");
  cy.get(seletores.treino.contadorCaracteres).should("contain", "3983 caracteres restantes");
}

export function conferirContadorAposEditar() {
  cy.get(seletores.treino.resposta).clear().type("abc");
  cy.get(seletores.treino.contadorCaracteres).should("contain", "3997 caracteres restantes");
  cy.get(seletores.treino.resposta).type("de");
  cy.get(seletores.treino.contadorCaracteres).should("contain", "3995 caracteres restantes");
  cy.get(seletores.treino.resposta).clear();
  cy.get(seletores.treino.contadorCaracteres).should("contain", "4000 caracteres restantes");
}

export function conferirLimiteEfetivo() {
  cy.get(seletores.treino.resposta).type("a".repeat(4000), { delay: 0 });
  cy.get(seletores.treino.contadorCaracteres).should("contain", "0 caracteres restantes");
  cy.get(seletores.treino.resposta).invoke("val").should("have.length", 4000);
}

export function prepararCronometroDaEntrevista() {
  const instante = Date.now();
  cy.clock(instante, ["Date", "setInterval", "clearInterval"]);
  prepararSessao({ habilidades: [habilidadeTesteCdu] });
  const pergunta = (numero, expiradaEm = null) => ({
    id: `pergunta-${numero}`, numero, texto: `Pergunta da entrevista ${numero}`,
    resposta: null, criadoEm: new Date(instante + (numero - 1) * 180000).toISOString(), expiradaEm,
  });
  cy.intercept("GET", "**/api/v1/treinos/em-andamento", { statusCode: 204 });
  cy.intercept("POST", "**/api/v1/treinos", {
    statusCode: 201,
    body: { id: "e8e1d732-75c7-432d-9cfb-a657df28a601", tipoContexto: "HABILIDADES",
      contexto: "Habilidades: React", vagaId: null, habilidades: [habilidadeTesteCdu.nome],
      totalPerguntas: 5, perguntas: [pergunta(1)] },
  });
  cy.intercept("POST", "**/api/v1/treinos/*/avancar", (requisicao) => requisicao.reply({
    statusCode: 200,
    body: { id: "e8e1d732-75c7-432d-9cfb-a657df28a601", tipoContexto: "HABILIDADES",
      contexto: "Habilidades: React", vagaId: null, habilidades: [habilidadeTesteCdu.nome],
      totalPerguntas: 5, perguntas: [pergunta(1, new Date(instante + 180000).toISOString()), pergunta(2)] },
  })).as("avancarPorTempo");
  cy.visit("/treinos");
  cy.contains(".skill-chip", habilidadeTesteCdu.nome).click();
  cy.get(seletores.treino.quantidadePerguntas(5)).check({ force: true });
  cy.contains("button", "Iniciar entrevista").click();
}

export function conferirCronometroInicial() {
  cy.get(seletores.treino.cronometro).should("contain", "03:00");
  cy.contains(seletores.treino.progressoPergunta, "PERGUNTA 1 DE 5").should("be.visible");
}

export function conferirCronometroEmAndamento() {
  cy.tick(60000);
  cy.get(seletores.treino.cronometro).should("contain", "02:00");
}

export function conferirAvancoAposTresMinutos() {
  cy.tick(180000);
  cy.wait("@avancarPorTempo");
  cy.contains(seletores.treino.progressoPergunta, "PERGUNTA 2 DE 5").should("be.visible");
  cy.contains("Pergunta não respondida no prazo de 3 minutos.").should("be.visible");
  cy.get(seletores.treino.cronometro).should("contain", "03:00");
}

export function responderEtapaParaAvaliacao(numero) {
  reinstalarInterceptacoesTreinoComIA();
  cy.get(seletores.treino.resposta).clear().type(textos.treino.respostaDemonstracao(numero));
  cy.contains("button", textos.treino.enviarResposta).click();
  cy.wait("@gerarPerguntaIA");
  if (numero < dadosCaminhoFeliz.totalPerguntas) {
    cy.contains(seletores.treino.progressoPergunta, `PERGUNTA ${numero + 1} DE 5`).should("be.visible");
  } else {
    cy.contains(seletores.treino.finalizar, textos.treino.finalizar).should("be.enabled");
  }
}

export function finalizarEConferirMensagem() {
  reinstalarInterceptacoesTreinoComIA();
  cy.contains(seletores.treino.finalizar, textos.treino.finalizar).click();
  cy.get('[role="status"].global-loading-overlay').should("be.visible")
    .and("contain", "Avaliando a sua").and("contain", "entrevista");
  cy.wait("@avaliarTreinoIA");
  cy.location("pathname").should("eq", "/feedback");
  cy.get(".global-loading-overlay").should("not.exist");
}
