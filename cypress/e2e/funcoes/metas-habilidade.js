import { prepararSessao } from "./apoio.js";
import { rotas } from "./constantes.js";

const habilidade = {
  id: "0caa9b5c-6b36-4bdd-bab7-8fa55c511301",
  nome: "Java", categoria: "Back-end", nivel: 3,
  criadoEm: "2026-11-30T12:00:00Z", atualizadoEm: "2026-11-30T12:00:00Z",
};
const idMeta = "0caa9b5c-6b36-4bdd-bab7-8fa55c511302";
const endpoint = "**/api/v1/metas-habilidade";
const prazo = (() => {
  const data = new Date();
  data.setDate(data.getDate() + 30);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(data);
})();

function meta(progresso = false) {
  return {
    id: idMeta, habilidadeId: habilidade.id, habilidade: habilidade.nome,
    nivel: habilidade.nivel, notaAlvo: 80, prazo,
    criadoEm: new Date().toISOString(), melhorNota: progresso ? 72 : 0,
    avaliacoes: progresso ? 1 : 0, progresso: progresso ? 90 : 0,
    alcancadaEm: null, situacao: "EM_ANDAMENTO",
  };
}

export function abrirMetasSemObjetivos() {
  prepararSessao({ habilidades: [habilidade] });
  cy.intercept("GET", endpoint, { statusCode: 200, body: [] }).as("listarMetas");
  cy.visit(rotas.metas);
  cy.wait("@listarMetas");
}

export function conferirFormularioDaMeta() {
  cy.contains("h1", "Metas por habilidade").should("be.visible");
  cy.get("#meta-habilidade").should("contain", habilidade.nome);
  cy.get("#meta-nota").should("have.value", "70");
  cy.contains("Nenhuma meta em andamento").should("be.visible");
}

export function preencherMeta() {
  cy.get("#meta-habilidade").select(habilidade.id);
  cy.get("#meta-nota").clear().type("80");
  cy.get("#meta-prazo").type(prazo);
}

export function prepararCriacaoDaMeta() {
  cy.intercept("POST", endpoint, requisicao => {
    expect(requisicao.body).to.deep.eq({ habilidadeId: habilidade.id, notaAlvo: 80, prazo });
    requisicao.reply({ statusCode: 201, body: meta() });
  }).as("criarMeta");
}

export function confirmarCriacaoDaMeta() {
  cy.contains("button", "Criar meta").click();
  cy.wait("@criarMeta");
  cy.contains("Meta criada").should("be.visible");
  cy.get(".goal-card").should("contain", "Java");
  cy.get(".goal-score strong").should("have.text", "0");
  cy.get(".goal-score span").should("contain", "/ 80 pontos");
}

export function abrirMetasComProgresso() {
  prepararSessao({ habilidades: [habilidade] });
  cy.intercept("GET", endpoint, { statusCode: 200, body: [meta(true)] }).as("listarMetas");
  cy.visit(rotas.metas);
  cy.wait("@listarMetas");
}

export function conferirProgressoAutomatico() {
  cy.get(".goal-score strong").should("have.text", "72");
  cy.get(".goal-score span").should("contain", "/ 80 pontos");
  cy.get(".goal-card").should("contain", "90% da meta").and("contain", "1 treino avaliado");
  cy.get('[role="progressbar"]').should("have.attr", "aria-valuenow", "90");
}

export function prepararExclusaoDaMeta() {
  cy.intercept("DELETE", `${endpoint}/${idMeta}`, { statusCode: 204 }).as("excluirMeta");
  cy.on("window:confirm", () => true);
}

export function excluirMetaEConferir() {
  cy.get(`button[aria-label="Excluir meta de ${habilidade.nome}"]`).click();
  cy.wait("@excluirMeta");
  cy.contains("Nenhuma meta em andamento").should("be.visible");
}
