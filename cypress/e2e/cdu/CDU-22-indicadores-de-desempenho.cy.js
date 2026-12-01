import {
  abrirGestaoComAluno,
  conferirAcessoAosIndicadores,
  filtrarIndicadoresDaTurma,
  abrirEdicaoDoAluno,
  atualizarEmailESenhaDoAluno,
  abrirDesempenhoDoProprioAluno,
} from "../funcoes/indicadores-instituicao.js";

describe("CDU-22 / RM-09 - Indicadores da turma e do aluno", { testIsolation: false }, () => {
  it("mostra os indicadores da turma", () => {
    abrirGestaoComAluno();
    conferirAcessoAosIndicadores();
  });

  it("filtra a turma e o período mantendo as métricas no mesmo recorte", () => {
    filtrarIndicadoresDaTurma();
  });

  it("abre a conta do aluno vinculado e mostra o desempenho individual", () => {
    abrirGestaoComAluno();
    abrirEdicaoDoAluno();
  });

  it("atualiza o e-mail e a senha do aluno", () => {
    atualizarEmailESenhaDoAluno();
  });

  it("mostra ao aluno os seus próprios indicadores", () => {
    abrirDesempenhoDoProprioAluno();
  });
});
