import { prepararSessao } from "./apoio.js";

const data = "2026-11-29";
const id = "bee10000-0000-4000-8000-000000000001";
let revisao = 0;
let codigo = "def primeiro_unico(valores):\n    return -1";
let situacao = "DISPONIVEL";
let iniciadaEm = new Date().toISOString();

function tentativa() {
  return {
    id, data, tecnologia: "python", situacao, titulo: "Primeiro valor único",
    enunciado: "Devolva o primeiro inteiro que aparece uma vez.",
    exemplos: "[4, 2, 4, 3, 2] → 3", codigo, revisao,
    iniciadaEm,
    prazoEm: new Date(new Date(iniciadaEm).getTime() + 20 * 60000).toISOString(),
    enviadaEm: situacao === "CONCLUIDO" ? new Date().toISOString() : null,
    notaBase: situacao === "CONCLUIDO" ? 80 : null,
    multiplicador: situacao === "CONCLUIDO" ? 3 : null,
    pontos: situacao === "CONCLUIDO" ? 240 : null,
    feedback: situacao === "CONCLUIDO" ? "A lógica atende ao contrato, com um caso limite a melhorar." : null,
    criterios: situacao === "CONCLUIDO" ? [
      { nome: "ESTRATEGIA", nota: 80, justificativa: "A contagem preserva a ordem original da lista." },
      { nome: "IMPLEMENTACAO", nota: 80, justificativa: "A implementação encontra o valor solicitado." },
      { nome: "CONTRATO", nota: 80, justificativa: "A função tem a assinatura solicitada no enunciado." },
      { nome: "CASOS_LIMITE", nota: 80, justificativa: "A lista vazia precisa ser tratada explicitamente." },
    ] : [],
  };
}

export function prepararDesafioDiario() {
  revisao = 0;
  codigo = "def primeiro_unico(valores):\n    return -1";
  situacao = "DISPONIVEL";
  iniciadaEm = new Date().toISOString();
  reinstalarInterceptacoesDesafioDiario();
  cy.visit("/inicio");
  cy.wait("@desafiosHoje");
}

export function reinstalarInterceptacoesDesafioDiario() {
  prepararSessao();
  cy.intercept("GET", "**/api/v1/desafios/hoje", {
    statusCode: 200,
    body: [{ data, tecnologia: "python", titulo: "Desafio de PYTHON", situacao, pontos: null }],
  }).as("desafiosHoje");
  cy.intercept("GET", "**/api/v1/desafios/hoje/python", (req) => req.reply({
    data, tecnologia: "python", titulo: "Desafio de PYTHON", situacao,
    pontos: situacao === "CONCLUIDO" ? 240 : null,
    tentativaId: situacao === "DISPONIVEL" ? null : id,
    ranking: { disponivel: true, posicoes: situacao === "CONCLUIDO"
      ? [{ posicao: 1, nome: "Aluno Teste", pontos: 240, propria: true }] : [] },
    rankingGeral: { disponivel: true, posicoes: [
      { posicao: 1, nome: "Aluna Anterior", pontos: 300, desafiosConcluidos: 1, propria: false },
      { posicao: 2, nome: "Aluno Teste", pontos: situacao === "CONCLUIDO" ? 240 : 0,
        desafiosConcluidos: situacao === "CONCLUIDO" ? 1 : 0, propria: true },
    ] },
  })).as("apresentacaoDesafio");
  cy.intercept("POST", "**/api/v1/desafios/hoje/python/tentativa", (req) => {
    situacao = "EM_ANDAMENTO";
    iniciadaEm = new Date().toISOString();
    req.reply(tentativa());
  }).as("iniciarDesafio");
  cy.intercept("GET", `**/api/v1/desafios/tentativas/${id}`, (req) => req.reply(tentativa()))
    .as("consultarDesafio");
  cy.intercept("PUT", `**/api/v1/desafios/tentativas/${id}/codigo`, (req) => {
    codigo = req.body.codigo;
    revisao += 1;
    req.reply(tentativa());
  }).as("salvarDesafio");
  cy.intercept("POST", `**/api/v1/desafios/tentativas/${id}/submeter`, (req) => {
    situacao = "EM_AVALIACAO";
    req.reply(tentativa());
  }).as("submeterDesafio");
}

export function abrirApresentacaoDesafio() {
  cy.contains("a", "Desafio de PYTHON").click();
  cy.location("pathname").should("eq", "/desafios/python");
  cy.contains("Devolva o primeiro inteiro").should("not.exist");
  cy.contains("20 minutos").should("be.visible");
  cy.contains("Ranking da sua organização").should("be.visible");
  cy.contains("Pontos acumulados em todos os desafios").should("be.visible");
  cy.contains("Aluna Anterior").should("be.visible");
}

export function conferirRankingDiarioSeparado() {
  cy.contains("button", "Hoje").click();
  cy.contains("Ainda não há resultados avaliados hoje.").should("be.visible");
  cy.contains("button", "Geral").click();
  cy.contains("Aluna Anterior").should("be.visible");
}

export function iniciarDesafioDiario() {
  cy.contains("button", "Iniciar desafio").click();
  cy.wait("@iniciarDesafio");
  cy.location("pathname").should("include", `/tentativas/${id}`);
  cy.get("#desafio-codigo").should("be.visible");
  cy.contains("00:00").should("not.exist");
}

export function escreverESalvarSolucao() {
  cy.get("#desafio-codigo").clear().type("def primeiro_unico(valores):{enter}    return valores[0]", { parseSpecialCharSequences: true });
  cy.wait("@salvarDesafio", { requestTimeout: 10000 });
  cy.contains("Código salvo").should("be.visible");
}

export function enviarSolucaoDiaria() {
  cy.contains("button", "Enviar solução").click();
  cy.wait("@submeterDesafio");
  cy.contains("A IA está avaliando").should("be.visible");
}

export function conferirResultadoERanking() {
  situacao = "CONCLUIDO";
  cy.reload();
  cy.contains("RESULTADO DO DESAFIO").should("be.visible");
  cy.contains("240").should("be.visible");
  cy.contains("A lógica atende ao contrato").should("be.visible");
  cy.contains("Ver ranking de hoje").click();
  cy.contains("Ranking da sua organização").should("be.visible");
  cy.contains("Resultados de PYTHON em").should("be.visible");
  cy.contains("Aluno Teste").should("be.visible");
  cy.contains("button", "Geral").click();
  cy.contains("Aluna Anterior").should("be.visible");
}
