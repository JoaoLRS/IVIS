import { prepararSessao } from "./apoio.js";
import { rotas, temaCdu } from "./constantes.js";

export function abrirInicioComTemaClaro() {
  prepararSessao();
  cy.visit(rotas.inicioAluno, {
    onBeforeLoad(janela) {
      janela.localStorage.removeItem(temaCdu.chave);
    },
  });
}

export function conferirSwitchAntesDaConta() {
  cy.get(temaCdu.controleDesktop).should("be.visible").then(($controle) => {
    expect($controle.next()).to.have.class("top-menu-profile");
  });
  cy.get(temaCdu.controleDesktop).find('[role="switch"]')
    .should("have.attr", "aria-label", "Tema claro");
  cy.get(temaCdu.controleDesktop).find('[role="switch"]').should("not.be.checked");
  cy.get("html").should("have.attr", temaCdu.atributo, temaCdu.claro);
}

export function ativarTemaEscuro() {
  cy.get(temaCdu.controleDesktop).click();
}

export function conferirTemaEscuro() {
  cy.get("html").should("have.attr", temaCdu.atributo, temaCdu.escuro);
  cy.get(temaCdu.controleDesktop).find('[role="switch"]')
    .should("be.checked")
    .and("have.attr", "aria-label", "Tema escuro");
  cy.get("body").should("have.css", "background-color", temaCdu.fundoEscuro);
}

export function recarregarEConferirPersistencia() {
  cy.reload();
  conferirTemaEscuro();
  cy.window().then((janela) => {
    expect(janela.localStorage.getItem(temaCdu.chave)).to.eq(temaCdu.escuro);
  });
}

export function navegarParaHabilidadesEConferirTema() {
  cy.visit(rotas.habilidades);
  cy.contains("h1", "Minhas habilidades").should("be.visible");
  conferirTemaEscuro();
}

export function voltarAoTemaClaro() {
  cy.get(temaCdu.controleDesktop).click();
  cy.get("html").should("have.attr", temaCdu.atributo, temaCdu.claro);
  cy.get(temaCdu.controleDesktop).find('[role="switch"]')
    .should("not.be.checked")
    .and("have.attr", "aria-label", "Tema claro");
  cy.window().then((janela) => {
    expect(janela.localStorage.getItem(temaCdu.chave)).to.eq(temaCdu.claro);
  });
}

export function abrirMenuNoCelular() {
  cy.viewport(390, 844);
  cy.get('[aria-label="Abrir menu"]').click();
}

export function alternarTemaNoCelular() {
  cy.get(temaCdu.controleMobile).should("be.visible").click();
  cy.get(temaCdu.controleMobile).find('[role="switch"]')
    .should("be.checked")
    .and("have.attr", "aria-label", "Tema escuro");
  cy.get("html").should("have.attr", temaCdu.atributo, temaCdu.escuro);
}
