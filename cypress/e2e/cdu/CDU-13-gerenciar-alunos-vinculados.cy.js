import {
  prepararCadastroEVinculoInstitucional,
  abrirGestaoInstitucional,
  informarNomeDoAlunoInstitucional,
  informarEmailDoAlunoInstitucional,
  informarCpfDoAlunoInstitucional,
  informarTelefoneDoAlunoInstitucional,
  informarEnderecoDoAlunoInstitucional,
  informarSenhaDoAlunoInstitucional,
  confirmarSenhaDoAlunoInstitucional,
  enviarCadastroDoAlunoInstitucional,
  conferirCadastroEVinculoInstitucional,
  removerVinculoInstitucional,
  conferirVinculoRemovido,
} from "../funcoes/cdu.js";

describe("CDU-13 - Gerenciar alunos vinculados", () => {
  it("cadastra um aluno dentro da capacidade e depois encerra o vínculo", () => {
    prepararCadastroEVinculoInstitucional();
    abrirGestaoInstitucional();
    informarNomeDoAlunoInstitucional();
    informarEmailDoAlunoInstitucional();
    informarCpfDoAlunoInstitucional();
    informarTelefoneDoAlunoInstitucional();
    informarEnderecoDoAlunoInstitucional();
    informarSenhaDoAlunoInstitucional();
    confirmarSenhaDoAlunoInstitucional();

    cy.get('.institution-register-form button[aria-label="Mostrar senha"]')
      .first()
      .click();
    cy.get('.institution-register-form input[autocomplete="new-password"]')
      .eq(0)
      .should("have.attr", "type", "text")
      .and("have.value", "SenhaSeguraCypress123!");
    cy.get('.institution-register-form input[autocomplete="new-password"]')
      .eq(1)
      .should("have.attr", "type", "password")
      .and("have.value", "SenhaSeguraCypress123!");

    cy.get('.institution-register-form button[aria-label="Mostrar senha"]').click();
    cy.get('.institution-register-form input[autocomplete="new-password"]')
      .eq(1)
      .should("have.attr", "type", "text");
    cy.get('.institution-register-form button[aria-label="Ocultar senha"]')
      .first()
      .click();
    cy.get('.institution-register-form input[autocomplete="new-password"]')
      .eq(0)
      .should("have.attr", "type", "password");

    enviarCadastroDoAlunoInstitucional();
    conferirCadastroEVinculoInstitucional();
    removerVinculoInstitucional();
    conferirVinculoRemovido();
  });
});
