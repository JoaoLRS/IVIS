import { abrirTrocaDeSenha, solicitarCodigoDaConta, validarCodigoDaConta, informarNovaSenhaDaConta, confirmarTrocaDeSenha, conferirSenhaAlterada } from "../funcoes/acesso-cdu.js";
import {
  abrirContaDoAlunoVinculado,
  prepararEdicaoDaContaDoAluno,
  alterarNomeDaContaAluno,
  alterarEmailDaContaAluno,
  alterarCpfDaContaAluno,
  alterarTelefoneDaContaAluno,
  alterarEnderecoDaContaAluno,
  salvarDadosDaContaEditada,
  conferirContaAlunoAtualizada,
  abrirContaDaInstituicao,
  prepararEdicaoDaContaDaInstituicao,
  alterarResponsavelDaContaInstituicao,
  alterarNomeDaContaInstituicao,
  alterarEmailDaContaInstituicao,
  alterarCnpjDaContaInstituicao,
  alterarTelefoneDaContaInstituicao,
  alterarEnderecoDaContaInstituicao,
  conferirContaInstituicaoAtualizada,
} from "../funcoes/conta-cdu.js";

describe("CDU-02 - Gerenciar dados da conta", () => {
  it("abre a recuperação de acesso pela conta", () => {
    abrirTrocaDeSenha();
  });
  it("solicita um código para alterar a senha", () => {
    abrirTrocaDeSenha();
    solicitarCodigoDaConta();
  });
  it("valida o código recebido", () => {
    abrirTrocaDeSenha();
    solicitarCodigoDaConta();
    validarCodigoDaConta();
  });
  it("redefine a senha e exige novo login", () => {
    abrirTrocaDeSenha();
    solicitarCodigoDaConta();
    validarCodigoDaConta();
    informarNovaSenhaDaConta();
    confirmarTrocaDeSenha();
    conferirSenhaAlterada();
  });
  it("edita os dados pessoais do aluno sem exibir código interno da instituição", () => {
    abrirContaDoAlunoVinculado();
    prepararEdicaoDaContaDoAluno();
    alterarNomeDaContaAluno();
    alterarEmailDaContaAluno();
    alterarCpfDaContaAluno();
    alterarTelefoneDaContaAluno();
    alterarEnderecoDaContaAluno();
    salvarDadosDaContaEditada();
    conferirContaAlunoAtualizada();
  });

  it("edita nome do responsável, instituição, CNPJ e dados de contato", () => {
    abrirContaDaInstituicao();
    prepararEdicaoDaContaDaInstituicao();
    alterarResponsavelDaContaInstituicao();
    alterarNomeDaContaInstituicao();
    alterarEmailDaContaInstituicao();
    alterarCnpjDaContaInstituicao();
    alterarTelefoneDaContaInstituicao();
    alterarEnderecoDaContaInstituicao();
    salvarDadosDaContaEditada();
    conferirContaInstituicaoAtualizada();
  });
});
