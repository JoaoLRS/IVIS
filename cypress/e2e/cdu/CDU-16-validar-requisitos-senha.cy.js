import { senhasRequisitosCdu, textos } from "../funcoes/constantes.js";
import {
  abrirCadastroParaConferirSenha,
  informarSenhaParaConferirRequisitos,
  conferirQuantidadeDeRequisitosAtendidos,
  conferirRequisitoEmVerde,
  conferirRequisitoPendente,
} from "../funcoes/requisitos-senha.js";

describe("CDU-16 - Validar requisitos de senha", () => {
  it("inicia o cadastro com todos os requisitos pendentes", () => {
    abrirCadastroParaConferirSenha();
    conferirQuantidadeDeRequisitosAtendidos(0);
  });

  it("permite mostrar e ocultar a senha e sua confirmação no cadastro", () => {
    abrirCadastroParaConferirSenha();
    cy.get("#senha-cadastro").type(senhasRequisitosCdu.valida, { log: false });
    cy.get("#confirmar-senha").type(senhasRequisitosCdu.valida, { log: false });

    cy.get('.cadastro-fields button[aria-label="Mostrar senha"]').first().click();
    cy.get("#senha-cadastro")
      .should("have.attr", "type", "text")
      .and("have.value", senhasRequisitosCdu.valida);
    cy.get("#confirmar-senha")
      .should("have.attr", "type", "password")
      .and("have.value", senhasRequisitosCdu.valida);

    cy.get('.cadastro-fields button[aria-label="Mostrar senha"]').click();
    cy.get("#confirmar-senha").should("have.attr", "type", "text");
    cy.get('.cadastro-fields button[aria-label="Ocultar senha"]').first().click();
    cy.get("#senha-cadastro").should("have.attr", "type", "password");
    cy.get("#confirmar-senha").should("have.attr", "type", "text");
  });

  it("marca a letra maiúscula em verde ao digitá-la", () => {
    abrirCadastroParaConferirSenha();
    informarSenhaParaConferirRequisitos(senhasRequisitosCdu.maiuscula);
    conferirQuantidadeDeRequisitosAtendidos(1);
    conferirRequisitoEmVerde(textos.requisitosSenha.maiuscula);
    conferirRequisitoPendente(textos.requisitosSenha.tamanho);
  });

  it("marca a letra minúscula em verde ao digitá-la", () => {
    abrirCadastroParaConferirSenha();
    informarSenhaParaConferirRequisitos(senhasRequisitosCdu.maiusculaEMinuscula);
    conferirQuantidadeDeRequisitosAtendidos(2);
    conferirRequisitoEmVerde(textos.requisitosSenha.maiuscula);
    conferirRequisitoEmVerde(textos.requisitosSenha.minuscula);
  });

  it("marca número e caractere especial em verde", () => {
    abrirCadastroParaConferirSenha();
    informarSenhaParaConferirRequisitos(senhasRequisitosCdu.categoriasCompletas);
    conferirQuantidadeDeRequisitosAtendidos(4);
    conferirRequisitoEmVerde(textos.requisitosSenha.numero);
    conferirRequisitoEmVerde(textos.requisitosSenha.especial);
    conferirRequisitoPendente(textos.requisitosSenha.tamanho);
  });

  it("marca o tamanho em verde ao chegar a oito caracteres", () => {
    abrirCadastroParaConferirSenha();
    informarSenhaParaConferirRequisitos(senhasRequisitosCdu.valida);
    conferirQuantidadeDeRequisitosAtendidos(5);
    conferirRequisitoEmVerde(textos.requisitosSenha.tamanho);
  });

  it("retira a marcação da maiúscula quando ela é removida", () => {
    abrirCadastroParaConferirSenha();
    informarSenhaParaConferirRequisitos(senhasRequisitosCdu.valida);
    conferirQuantidadeDeRequisitosAtendidos(5);
    informarSenhaParaConferirRequisitos(senhasRequisitosCdu.semMaiuscula);
    conferirQuantidadeDeRequisitosAtendidos(3);
    conferirRequisitoPendente(textos.requisitosSenha.maiuscula);
  });
});
