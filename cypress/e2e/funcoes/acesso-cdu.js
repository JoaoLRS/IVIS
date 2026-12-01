import { prepararVisitante, prepararSessao } from "./apoio.js";
import {
  aliases,
  codigosHttp,
  datasCypress,
  endpoints,
  metodosHttp,
  rotas,
  textos,
  valoresSistema,
} from "./constantes.js";

export const contasIsolamentoCdu = {
  alunoA: {
    id: "aluno-isolamento-a",
    nome: "Aluna Conta A",
    email: "conta-a@ivis.test",
  },
  alunoB: {
    id: "aluno-isolamento-b",
    nome: "Aluno Conta B",
    email: "conta-b@ivis.test",
  },
};

const historicosIsolamento = {
  "aluno-isolamento-a": [{
    id: "treino-privado-a",
    titulo: "Treino privado da conta A",
    contexto: "Histórico exclusivo da conta A",
    nota: 80,
    data: "2026-11-02T12:00:00Z",
    pontosFortes: [],
    pontosMelhoria: [],
  }],
  "aluno-isolamento-b": [{
    id: "treino-privado-b",
    titulo: "Treino privado da conta B",
    contexto: "Histórico exclusivo da conta B",
    nota: 90,
    data: "2026-11-02T12:00:00Z",
    pontosFortes: [],
    pontosMelhoria: [],
  }],
};

export function prepararAcessoEntreContas() {
  prepararVisitante();
  cy.intercept(metodosHttp.post, endpoints.sessao, (requisicao) => {
    const conta = Object.values(contasIsolamentoCdu).find(
      (candidata) => candidata.email === requisicao.body.email,
    );
    expect(conta, "conta usada no login").to.exist;
    requisicao.reply({
      statusCode: codigosHttp.sucesso,
      body: {
        accessToken: conta.id,
        tipoToken: valoresSistema.tipoToken,
        expiraEmSegundos: datasCypress.expiracaoTokenSegundos,
        conta: { ...conta, tipoConta: valoresSistema.conta.aluno },
      },
    });
  }).as(aliases.autenticar);
  cy.intercept(metodosHttp.get, endpoints.plano, {
    statusCode: codigosHttp.sucesso,
    body: {
      situacao: valoresSistema.plano.comVigente,
      planos: [{ situacao: valoresSistema.plano.ativo, origemAcesso: valoresSistema.origemAcesso.proprio }],
    },
  });
  cy.intercept(metodosHttp.get, endpoints.habilidades, {
    statusCode: codigosHttp.sucesso,
    body: [],
  });
  cy.intercept(metodosHttp.get, endpoints.vagas, {
    statusCode: codigosHttp.sucesso,
    body: [],
  });
  cy.intercept(metodosHttp.get, "**/api/v1/treinos/em-andamento", {
    statusCode: codigosHttp.semConteudo,
  });
  cy.intercept(metodosHttp.get, endpoints.treinos, (requisicao) => {
    const token = requisicao.headers.authorization?.replace(/^Bearer\s+/i, "");
    requisicao.reply({
      statusCode: codigosHttp.sucesso,
      body: historicosIsolamento[token] ?? [],
    });
  }).as("historicoPorConta");
  cy.intercept(metodosHttp.delete, endpoints.sessaoAtual, {
    statusCode: codigosHttp.semConteudo,
    body: null,
  }).as(aliases.encerrarSessao);
}

export function conferirHistoricoPrivadoDaConta(conta, tituloTreino, tituloAusente) {
  cy.wait("@historicoPorConta")
    .its("request.headers.authorization")
    .should("eq", `Bearer ${conta.id}`);
  cy.get("summary").contains("Seu desenvolvimento").click();
  cy.contains("a", "Histórico").click();
  cy.location("pathname").should("eq", rotas.historico);
  cy.contains(".history-list-row", tituloTreino).should("be.visible");
  if (tituloAusente) cy.contains(tituloAusente).should("not.exist");
}

export function visitarHistoricoSemSessao() {
  cy.visit(rotas.historico);
}

export function conferirRedirecionamentoAoLoginDoHistorico() {
  cy.location("pathname").should("eq", rotas.login);
  cy.location("search").then((search) => {
    expect(new URLSearchParams(search).get("redirect")).to.eq(rotas.historico);
  });
  cy.contains("h1", textos.tituloLogin).should("be.visible");
}

export function abrirRedefinicaoDeSenha({ codigoInvalido = false } = {}) {
  prepararVisitante();
  cy.intercept("GET", "**/api/v1/senhas/redefinicao/autorizacao", {
    statusCode: 401,
  });
  cy.intercept("POST", "**/api/v1/senhas/validacao-codigo", codigoInvalido
    ? { statusCode: 400, body: { mensagem: "O código de recuperação é inválido ou expirou." } }
    : { statusCode: 204 }).as("validarCodigo");
  cy.intercept("POST", "**/api/v1/senhas/redefinicao", { statusCode: 204 }).as("redefinirSenha");
  cy.visit(rotas.redefinirSenha);
  cy.contains("h1", "Confira seu e-mail").should("be.visible");
  cy.get("#recovery-email").type("aluno@ivis.test");
  cy.get("#recovery-code").type("12345678");
}
export function validarCodigoDeRecuperacao() {
  cy.contains("button", "Verificar código").click();
  cy.wait("@validarCodigo").its("request.body").should("deep.equal", {
    email: "aluno@ivis.test", codigo: "12345678",
  });
  cy.contains("h1", "Crie sua nova senha").should("be.visible");
}
export function informarNovaSenha() {
  cy.get("#nova-senha").type("NovaSenhaSintetica123!", { log: false });
  cy.get("#confirmar-senha").type("NovaSenhaSintetica123!", { log: false });
}
export function confirmarRedefinicao() {
  cy.contains("button", "Redefinir senha").click();
  cy.wait("@redefinirSenha").its("request.body").should("deep.equal", {
    novaSenha: "NovaSenhaSintetica123!",
  });
}
export function conferirRedefinicaoConcluida() {
  cy.contains('[role="status"]', "Senha redefinida").should("be.visible");
  cy.get("#nova-senha").should("not.exist");
}
export function conferirCodigoInvalido() {
  cy.contains("button", "Verificar código").click();
  cy.wait("@validarCodigo");
  cy.contains('[role="alert"]', "O código de recuperação é inválido ou expirou.").should("be.visible");
}
export function abrirDetalhesDoPlano({ semPlano = false } = {}) {
  prepararSessao({ planoAtivo: !semPlano });
  cy.intercept("GET", "**/api/v1/conta/plano", { statusCode: 200, body: {
    situacao: semPlano ? "SEM_PLANO_VIGENTE" : "COM_PLANO_VIGENTE",
    planos: semPlano ? [] : [{ contratoId: "contrato-cdu", nomePlano: "Plano Individual IVIS", situacao: "ATIVO",
      origemAcesso: valoresSistema.origemAcesso.proprio, expiraEm: "2026-12-02T12:00:00Z", beneficios: ["Treinamentos técnicos"],
      condicoesTitular: { quantidadeVagas: 1, precoCentavosContratado: 1990, moeda: "BRL" } }],
  }});
  cy.visit("/meu-plano");
}
export function conferirDetalhesDoPlano() {
  cy.get(".plan-access-card").should("be.visible");
  cy.get(".plan-status").should("contain.text", "Vigente");
  cy.get("body").should("have.css", "font-family").and("match", /Roboto Mono/i);
  cy.contains("h2", "Plano Individual IVIS").should("be.visible");
  cy.contains(".plan-detail-tile", "Validade")
    .should("contain.text", "02 de dezembro de 2026");
  cy.contains("Treinamentos técnicos").should("be.visible");
}
export function conferirAusenciaDePlano() {
  cy.get(".plan-message-card--empty").should("be.visible");
  cy.contains("Nenhum plano vigente").should("be.visible");
  cy.contains("a", "Consultar ofertas").should("have.attr", "href", "/planos");
}

export function abrirTrocaDeSenha() {
  prepararSessao();
  cy.intercept("POST", "**/api/v1/senhas/recuperacao", { statusCode: 202, body: {} }).as("solicitarCodigoConta");
  cy.intercept("GET", "**/api/v1/senhas/redefinicao/autorizacao", { statusCode: 401 });
  cy.intercept("POST", "**/api/v1/senhas/validacao-codigo", { statusCode: 204 }).as("validarCodigoConta");
  cy.intercept("POST", "**/api/v1/senhas/redefinicao", { statusCode: 204 }).as("redefinirSenhaConta");
  cy.visit("/conta");
  cy.get("#nome-conta").should("be.visible");
  cy.contains(".account-security-card a", "Alterar senha").should("be.visible").click();
  cy.location("pathname").should("eq", "/login");
  cy.location("search").should("include", "recuperar=1");
  cy.contains("h1", "Recupere seu acesso").should("be.visible");
}
export function solicitarCodigoDaConta() {
  cy.contains("button", "Enviar código").click();
  cy.wait("@solicitarCodigoConta").its("request.body").should("deep.equal", { email: "poppy.cdu@gmail.com" });
  cy.contains("h1", "Confira seu e-mail").should("be.visible");
}
export function validarCodigoDaConta() {
  cy.get("#recovery-code").type("12345678");
  cy.contains("button", "Verificar código").click();
  cy.wait("@validarCodigoConta");
  cy.contains("h1", "Crie sua nova senha").should("be.visible");
}
export function informarNovaSenhaDaConta() {
  cy.get("#nova-senha").type("NovaSenhaSintetica123!", { log: false });
  cy.get("#confirmar-senha").type("NovaSenhaSintetica123!", { log: false });
}
export function confirmarTrocaDeSenha() {
  cy.contains("button", "Redefinir senha").click();
  cy.wait("@redefinirSenhaConta").its("request.body").should("deep.equal", { novaSenha: "NovaSenhaSintetica123!" });
}
export function conferirSenhaAlterada() {
  cy.contains('[role="status"]', "Senha redefinida").should("be.visible");
  cy.contains("a", "Entrar na conta").click();
  cy.location("pathname").should("eq", "/login");
  cy.contains("h1", "Entrar na conta").should("be.visible");
}
