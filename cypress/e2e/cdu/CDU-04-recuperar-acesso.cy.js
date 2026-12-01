import { alunoCdu } from "../funcoes/apoio.js";
import { abrirRedefinicaoDeSenha, validarCodigoDeRecuperacao, informarNovaSenha, confirmarRedefinicao, conferirRedefinicaoConcluida, conferirCodigoInvalido } from "../funcoes/acesso-cdu.js";
import {
  prepararRecuperacaoDeAcesso,
  abrirFormularioDeRecuperacao,
  enviarSolicitacaoDeRecuperacao,
  voltarDoFormularioDeRecuperacao,
} from "../funcoes/cdu.js";

describe("CDU-04 - Solicitar recuperação de acesso", () => {
  it("redefine a senha após validar o código recebido", () => {
    abrirRedefinicaoDeSenha();
    validarCodigoDeRecuperacao();
    informarNovaSenha();
    confirmarRedefinicao();
    conferirRedefinicaoConcluida();
  });

  it("permite mostrar e ocultar cada senha na redefinição", () => {
    abrirRedefinicaoDeSenha();
    validarCodigoDeRecuperacao();
    informarNovaSenha();

    cy.get('.login-fields button[aria-label="Mostrar senha"]').first().click();
    cy.get("#nova-senha")
      .should("have.attr", "type", "text")
      .and("have.value", "NovaSenhaSintetica123!");
    cy.get("#confirmar-senha")
      .should("have.attr", "type", "password")
      .and("have.value", "NovaSenhaSintetica123!");

    cy.get('.login-fields button[aria-label="Mostrar senha"]').click();
    cy.get("#confirmar-senha").should("have.attr", "type", "text");
    cy.get('.login-fields button[aria-label="Ocultar senha"]').first().click();
    cy.get("#nova-senha").should("have.attr", "type", "password");
    cy.get("#confirmar-senha").should("have.attr", "type", "text");
  });

  it("informa quando o código de recuperação é inválido ou expirou", () => {
    abrirRedefinicaoDeSenha({ codigoInvalido: true });
    conferirCodigoInvalido();
  });
  it("apresenta resposta neutra ao solicitar a redefinição da senha", () => {
    prepararRecuperacaoDeAcesso();
    abrirFormularioDeRecuperacao(alunoCdu.email);
    enviarSolicitacaoDeRecuperacao(alunoCdu.email);
    voltarDoFormularioDeRecuperacao();
  });
});
