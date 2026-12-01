import {
  abrirInicioComTemaClaro, conferirSwitchAntesDaConta, ativarTemaEscuro,
  conferirTemaEscuro, recarregarEConferirPersistencia,
  navegarParaHabilidadesEConferirTema, voltarAoTemaClaro,
  abrirMenuNoCelular, alternarTemaNoCelular,
} from "../funcoes/tema.js";

describe("CDU-28 / RM-04 - Alternar entre os temas claro e escuro", () => {
  it("mostra o switch antes de Minha conta com o tema claro inicial", () => {
    abrirInicioComTemaClaro();
    conferirSwitchAntesDaConta();
  });

  it("aplica o tema escuro, preserva a escolha e permite voltar ao claro", () => {
    abrirInicioComTemaClaro();
    ativarTemaEscuro();
    conferirTemaEscuro();
    recarregarEConferirPersistencia();
    navegarParaHabilidadesEConferirTema();
    voltarAoTemaClaro();
  });

  it("oferece o mesmo controle no menu do celular", () => {
    abrirInicioComTemaClaro();
    abrirMenuNoCelular();
    alternarTemaNoCelular();
  });
});
