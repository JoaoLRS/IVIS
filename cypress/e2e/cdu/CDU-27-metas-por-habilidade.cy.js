import {
  abrirMetasSemObjetivos, conferirFormularioDaMeta, preencherMeta,
  prepararCriacaoDaMeta, confirmarCriacaoDaMeta, abrirMetasComProgresso,
  conferirProgressoAutomatico, prepararExclusaoDaMeta, excluirMetaEConferir,
} from "../funcoes/metas-habilidade.js";

describe("CDU-27 / RM-08 - Metas de evolução por habilidade", () => {
  it("oferece habilidade, nota desejada e prazo para a meta", () => {
    abrirMetasSemObjetivos();
    conferirFormularioDaMeta();
  });

  it("cria uma meta para a habilidade selecionada", () => {
    abrirMetasSemObjetivos();
    prepararCriacaoDaMeta();
    preencherMeta();
    confirmarCriacaoDaMeta();
  });

  it("mostra o progresso calculado após um treino avaliado", () => {
    abrirMetasComProgresso();
    conferirProgressoAutomatico();
  });

  it("permite excluir a meta", () => {
    abrirMetasComProgresso();
    prepararExclusaoDaMeta();
    excluirMetaEConferir();
  });
});
