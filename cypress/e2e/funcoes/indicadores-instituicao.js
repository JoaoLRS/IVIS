import { prepararSessao } from "./apoio.js";
import { instituicaoCdu } from "./constantes.js";

const vinculoId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const contratoId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const aluno = {
  id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  tipoConta: "ALUNO",
  nome: "Aluna Exemplo",
  email: "aluna@example.com",
  cpf: "12345678909",
  telefone: "11987654321",
  endereco: "Rua Exemplo, 1",
};
const vinculo = { id: vinculoId, contratoId, contaAlunoId: aluno.id, nomeAluno: aluno.nome,
  emailAluno: aluno.email, vinculadoEm: "2026-11-29T12:00:00Z" };
const capacidade = { contratoId, quantidadeVagas: 50, vagasUtilizadas: 1, vagasDisponiveis: 49 };
const painel = { inicio: "2026-11-01", fim: "2026-11-30", alunos: 1, participantes: 1,
  treinos: 2, mediaTreinos: 80, desafios: 1, mediaDesafios: 90, pontosDesafios: 180,
  atividade: [{ data: "2026-11-29", treinos: 2, desafios: 1 }],
  habilidades: [{ nome: "Java", media: 80, avaliacoes: 2 }] };

export function abrirGestaoComAluno() {
  prepararSessao({ tipoConta: "INSTITUICAO" });
  cy.intercept("GET", "**/api/v1/instituicao/alunos", [vinculo]);
  cy.intercept("GET", "**/api/v1/instituicao/resumo-vagas", [capacidade]);
  cy.visit("/instituicao");
  cy.contains("h1", instituicaoCdu.nome).should("be.visible");
}

export function conferirAcessoAosIndicadores() {
  cy.intercept("GET", "**/api/v1/indicadores/instituicao*", painel).as("painelTurma");
  cy.contains("a", "Explore os indicadores da instituição").click();
  cy.location("pathname").should("eq", "/instituicao/indicadores");
  cy.wait("@painelTurma");
  cy.contains("h1", "Indicadores da turma").should("be.visible");
  cy.contains("Participação").should("be.visible");
  cy.contains("Desempenho por habilidade").should("be.visible");
  cy.contains("As barras mostram treinos e desafios, não notas.").should("be.visible");
  cy.contains("Nota média dos treinos avaliados").should("be.visible");
}

export function filtrarIndicadoresDaTurma() {
  cy.contains("label", "Turma").find("select").select(contratoId);
  cy.contains("label", "De").find('input[type="date"]').clear().type("2026-11-01");
  cy.contains("label", "Até").find('input[type="date"]').clear().type("2026-11-30");
  cy.intercept("GET", "**/api/v1/indicadores/instituicao*", (requisicao) => {
    const url = new URL(requisicao.url);
    expect(url.searchParams.get("inicio")).to.eq("2026-11-01");
    expect(url.searchParams.get("fim")).to.eq("2026-11-30");
    expect(url.searchParams.get("contratoId")).to.eq(contratoId);
    requisicao.reply({ ...painel, treinos: 1, mediaTreinos: 75,
      atividade: [{ data: "2026-11-29", treinos: 1, desafios: 1 }] });
  }).as("painelFiltrado");
  cy.contains("button", "Aplicar período").click();
  cy.wait("@painelFiltrado");
  cy.contains("article", "Treinos avaliados").should("contain", "1").and("contain", "75/100");
}

export function abrirEdicaoDoAluno() {
  cy.intercept("GET", `**/api/v1/instituicao/alunos/${vinculoId}`, aluno);
  cy.intercept("GET", `**/api/v1/indicadores/instituicao/alunos/${vinculoId}*`, painel);
  cy.contains("a", aluno.nome).click();
  cy.location("pathname").should("eq", `/instituicao/alunos/${vinculoId}`);
  cy.contains("h1", aluno.nome).should("be.visible");
  cy.contains("h2", "Desempenho do aluno").should("be.visible");
  cy.contains("As barras mostram treinos e desafios, não notas.").should("be.visible");
}

export function atualizarEmailESenhaDoAluno() {
  cy.intercept("PUT", `**/api/v1/instituicao/alunos/${vinculoId}`, {
    ...aluno, email: "novo@example.com",
  }).as("salvarAluno");
  cy.contains("label", "E-mail").find("input").clear().type("novo@example.com");
  cy.contains("label", "Nova senha").find("input").type("NovaSenha1!");
  cy.contains("label", "Confirmar nova senha").find("input").type("NovaSenha1!");
  cy.contains("button", "Salvar alterações").click();
  cy.wait("@salvarAluno").its("request.body").should("include", {
    email: "novo@example.com", novaSenha: "NovaSenha1!",
  });
  cy.contains("Dados salvos").should("be.visible");
}

export function abrirDesempenhoDoProprioAluno() {
  prepararSessao({ tipoConta: "ALUNO" });
  cy.intercept("GET", "**/api/v1/indicadores/me*", painel).as("painelAluno");
  cy.visit("/meu-desempenho");
  cy.wait("@painelAluno");
  cy.contains("h1", "Meu desempenho").should("be.visible");
  cy.contains("Treinos avaliados").should("be.visible");
  cy.contains("Nota média dos treinos avaliados").should("be.visible");
}
