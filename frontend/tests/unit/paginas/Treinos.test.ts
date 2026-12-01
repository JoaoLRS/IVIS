import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Treinos from "../../../src/paginas/Treinos.vue";
import { useEstadoAplicacao } from "../../../src/estados/estadoAplicacao";
import {
  avancarPerguntaExpirada,
  concluirTreinoRemoto,
  enviarRespostaTreino,
  iniciarTreinoRemoto,
  type SessaoTreino,
} from "../../../src/servicos/treinos";
import { mensagemCarregamentoGlobal } from "../../../src/servicos/clienteHttp";

const navegar = vi.fn();
const substituir = vi.fn();
vi.mock("vue-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("vue-router")>()),
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: navegar, replace: substituir }),
}));
vi.mock("../../../src/servicos/treinos", () => ({
  avancarPerguntaExpirada: vi.fn(),
  iniciarTreinoRemoto: vi.fn(), enviarRespostaTreino: vi.fn(),
  concluirTreinoRemoto: vi.fn(), cancelarTreinoRemoto: vi.fn(),
  consultarTreinoEmAndamento: vi.fn(),
}));
vi.mock("../../../src/servicos/historico", () => ({ listarHistorico: vi.fn() }));
vi.mock("../../../src/servicos/perfilAluno", () => ({
  listarHabilidades: vi.fn(), listarVagas: vi.fn(),
}));

function sessao(resposta: string | null = null): SessaoTreino {
  return {
    id: "treino-1", tipoContexto: "HABILIDADES", contexto: "Habilidades: Vue.js",
    vagaId: null, habilidades: ["Vue.js"], totalPerguntas: 5,
    perguntas: [{ id: "pergunta-1", numero: 1, texto: "Explique reatividade em Vue", resposta,
      criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null }],
  };
}

describe("página Treinos", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.mocked(iniciarTreinoRemoto).mockReset();
    vi.mocked(avancarPerguntaExpirada).mockReset();
    vi.mocked(enviarRespostaTreino).mockReset();
    vi.mocked(concluirTreinoRemoto).mockReset();
    mensagemCarregamentoGlobal.value = "Carregando...";
    navegar.mockReset();
    substituir.mockReset();
  });

  it("só inicia com contexto selecionado e mostra a pergunta recebida do backend", async () => {
    const estado = useEstadoAplicacao();
    estado.adicionarHabilidade({
      id: "h-1", nome: "Vue.js", categoria: "Frontend", nivel: 3,
      criadoEm: "2026-11-01", atualizadoEm: "2026-11-01",
    });
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(sessao());
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    const iniciar = pagina.findAll("button").find((botao) => botao.text().includes("Iniciar entrevista"));
    expect(iniciar).toBeDefined();
    expect(pagina.text()).toMatch(/Habilidades do perfil/i);
    expect(pagina.text()).toMatch(/Quantidade de perguntas/i);
    await pagina.get(".skill-picker-heading button:last-child").trigger("click");
    expect(iniciar?.attributes("disabled")).toBeDefined();
    await pagina.get(".skill-chip").trigger("click");
    await iniciar?.trigger("click");
    await flushPromises();

    expect(iniciarTreinoRemoto).toHaveBeenCalledWith({
      tipoContexto: "HABILIDADES", vagaId: null, habilidades: ["Vue.js"], totalPerguntas: 5,
    });
    expect(pagina.text()).toContain("Explique reatividade em Vue");
    expect(pagina.text()).toContain("PERGUNTA 1 DE 5");
    expect(pagina.text()).not.toContain("Simulação");
    expect(pagina.get(".interview-cancel").classes()).toContain("btn-outline-danger");
    expect(pagina.get(".interview-status i").attributes("aria-hidden")).toBe("true");
  });

  it("avança automaticamente após três minutos e mostra a omissão", async () => {
    const inicial = sessao();
    inicial.perguntas[0].criadoEm = "2020-01-01T00:00:00Z";
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(inicial);
    const seguinte = sessao();
    seguinte.perguntas[0].expiradaEm = "2020-01-01T00:03:00Z";
    seguinte.perguntas.push({
      id: "pergunta-2", numero: 2, texto: "Explique composição",
      resposta: null, criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null,
    });
    vi.mocked(avancarPerguntaExpirada).mockResolvedValue(seguinte);
    const estado = useEstadoAplicacao();
    await estado.iniciarTreino(undefined, ["Vue.js"]);

    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(avancarPerguntaExpirada).toHaveBeenCalledWith("treino-1");
    expect(pagina.text()).toContain("Pergunta não respondida no prazo");
    expect(pagina.text()).toContain("PERGUNTA 2 DE 5");
    expect(pagina.get(".interview-timer").text()).toMatch(/\d{2}:\d{2}/);
    pagina.unmount();
  });

  it("rola o chat até a pergunta recém-aberta", async () => {
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(sessao());
    const estado = useEstadoAplicacao();
    await estado.iniciarTreino(undefined, ["Vue.js"]);
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    const chat = pagina.get(".chat-thread").element as HTMLElement;
    Object.defineProperty(chat, "scrollHeight", { configurable: true, value: 900 });
    const seguinte = sessao("Resposta 1");
    seguinte.perguntas.push({
      id: "pergunta-2", numero: 2, texto: "Pergunta atual sobre composição",
      resposta: null, criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null,
    });
    vi.mocked(enviarRespostaTreino).mockResolvedValue(seguinte);

    await estado.responder("Resposta 1");
    await flushPromises();

    expect(pagina.text()).toContain("Pergunta atual sobre composição");
    expect(chat.scrollTop).toBe(900);
    pagina.unmount();
  });

  it("finaliza automaticamente quando a última pergunta expira", async () => {
    const estado = useEstadoAplicacao();
    const completa = sessao("Resposta 1");
    completa.perguntas.push(
      { id: "p2", numero: 2, texto: "P2", resposta: "Resposta 2", criadoEm: "2020-01-01T00:00:00Z", expiradaEm: null },
      { id: "p3", numero: 3, texto: "P3", resposta: "Resposta 3", criadoEm: "2020-01-01T00:00:00Z", expiradaEm: null },
      { id: "p4", numero: 4, texto: "P4", resposta: "Resposta 4", criadoEm: "2020-01-01T00:00:00Z", expiradaEm: null },
      { id: "p5", numero: 5, texto: "P5", resposta: null, criadoEm: "2020-01-01T00:00:00Z", expiradaEm: "2020-01-01T00:03:00Z" },
    );
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(completa);
    vi.mocked(concluirTreinoRemoto).mockResolvedValue({
      id: "treino-1", titulo: "Entrevista", contexto: "Habilidades: Vue.js",
      nota: 50, data: "2026-11-28T00:00:00Z",
      pontosFortes: [], pontosMelhoria: ["Responder no prazo"],
    });
    await estado.iniciarTreino(undefined, ["Vue.js"]);

    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(concluirTreinoRemoto).toHaveBeenCalledWith("treino-1");
    expect(navegar).toHaveBeenCalledWith("/feedback");
    pagina.unmount();
  });

  it("encerra o carregamento e não repete a conclusão automática após erro 502", async () => {
    const estado = useEstadoAplicacao();
    const completa = sessao("Resposta 1");
    completa.perguntas.push(
      { id: "p2", numero: 2, texto: "P2", resposta: null, criadoEm: "2020-01-01T00:00:00Z", expiradaEm: "2020-01-01T00:03:00Z" },
      { id: "p3", numero: 3, texto: "P3", resposta: null, criadoEm: "2020-01-01T00:00:00Z", expiradaEm: "2020-01-01T00:03:00Z" },
      { id: "p4", numero: 4, texto: "P4", resposta: null, criadoEm: "2020-01-01T00:00:00Z", expiradaEm: "2020-01-01T00:03:00Z" },
      { id: "p5", numero: 5, texto: "P5", resposta: null, criadoEm: "2020-01-01T00:00:00Z", expiradaEm: "2020-01-01T00:03:00Z" },
    );
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(completa);
    vi.mocked(concluirTreinoRemoto).mockRejectedValue({
      isAxiosError: true, response: { status: 502 },
    });
    await estado.iniciarTreino(undefined, ["Vue.js"]);
    let atualizar!: () => void;
    const intervalo = vi.spyOn(globalThis, "setInterval").mockImplementation((callback) => {
      atualizar = callback as () => void;
      return 123 as unknown as ReturnType<typeof setInterval>;
    });
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(concluirTreinoRemoto).toHaveBeenCalledTimes(1);
    expect(pagina.get('[role="alert"]').text()).toContain("tente finalizar novamente");
    expect(mensagemCarregamentoGlobal.value).toBe("Carregando...");
    atualizar();
    await flushPromises();
    expect(concluirTreinoRemoto).toHaveBeenCalledTimes(1);
    expect(pagina.get(".chat-composer-finished button").attributes("disabled")).toBeUndefined();

    pagina.unmount();
    intervalo.mockRestore();
  });

  it("preserva a resposta e mostra orientação quando o serviço de IA falha", async () => {
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(sessao());
    vi.mocked(enviarRespostaTreino).mockRejectedValue({
      isAxiosError: true, response: { status: 503 },
    });
    const estado = useEstadoAplicacao();
    await estado.iniciarTreino(undefined, ["Vue.js"]);
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    const campo = pagina.find("textarea");
    expect(campo.exists()).toBe(true);
    await campo.setValue("  Resposta técnica  ");
    await pagina.get(".chat-composer").trigger("submit");
    await flushPromises();

    expect(enviarRespostaTreino).toHaveBeenCalledWith(
      "treino-1", "pergunta-1", "Resposta técnica",
    );
    expect(estado.respostaPendente).toBe("Resposta técnica");
    expect(pagina.get('[role="alert"]').text()).toContain("Sua resposta foi mantida");
  });

  it("atualiza os caracteres restantes enquanto a resposta é digitada", async () => {
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(sessao());
    const estado = useEstadoAplicacao();
    await estado.iniciarTreino(undefined, ["Vue.js"]);
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    const contador = () => pagina.find('[aria-live="polite"]').text();
    const campo = pagina.find("textarea");

    expect(contador()).toContain("4000 caracteres restantes");
    await campo.setValue("Olá!");
    expect(contador()).toContain("3996 caracteres restantes");
  });

  it("resume uma resposta longa e permite expandir e recolher o texto", async () => {
    const respostaLonga = "Explicação técnica detalhada. ".repeat(20).trim();
    const comResposta = sessao(respostaLonga);
    comResposta.perguntas.push({
      id: "pergunta-2", numero: 2, texto: "Próxima pergunta", resposta: null,
      criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null,
    });
    vi.mocked(iniciarTreinoRemoto).mockResolvedValue(comResposta);
    const estado = useEstadoAplicacao();
    await estado.iniciarTreino(undefined, ["Vue.js"]);
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    const balao = pagina.get(".user-message");
    const botao = balao.get(".chat-read-more");

    expect(balao.get("p").text().length).toBeLessThan(respostaLonga.length);
    expect(botao.text()).toBe("Ler mais");
    await botao.trigger("click");
    expect(balao.get("p").text()).toBe(respostaLonga);
    expect(botao.attributes("aria-expanded")).toBe("true");
    await botao.trigger("click");
    expect(botao.text()).toBe("Ler mais");
    pagina.unmount();
  });

  it("mostra avaliação no carregamento central até concluir o treino", async () => {
    const estado = useEstadoAplicacao();
    estado.treinoAtivo = true;
    estado.perguntaAtual = 5;
    estado.respostas = ["R1", "R2", "R3", "R4", "R5"];
    estado.perguntasDoTreino = ["P1", "P2", "P3", "P4", "P5"];
    estado.sessaoTreino = {
      id: "treino-1",
      tipoContexto: "HABILIDADES",
      contexto: "Habilidades: Vue.js",
      vagaId: null,
      habilidades: ["Vue.js"],
      totalPerguntas: 5,
      perguntas: [
        { id: "p1", numero: 1, texto: "P1", resposta: "R1", criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null },
        { id: "p2", numero: 2, texto: "P2", resposta: "R2", criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null },
        { id: "p3", numero: 3, texto: "P3", resposta: "R3", criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null },
        { id: "p4", numero: 4, texto: "P4", resposta: "R4", criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null },
        { id: "p5", numero: 5, texto: "P5", resposta: "R5", criadoEm: "2099-01-01T00:00:00Z", expiradaEm: null },
      ],
    };
    let concluir!: (
      treino: Awaited<ReturnType<typeof concluirTreinoRemoto>>,
    ) => void;
    vi.mocked(concluirTreinoRemoto).mockImplementation(
      () =>
        new Promise((resolve) => {
          concluir = resolve;
        }),
    );
    const pagina = mount(Treinos, { global: { stubs: { RouterLink: true } } });
    const botao = pagina.get(".chat-composer-finished button");

    await botao.trigger("click");

    expect(botao.text()).toContain("Finalizar e ver feedback");
    expect(botao.attributes("disabled")).toBeDefined();
    expect(mensagemCarregamentoGlobal.value).toBe("Avaliando a sua entrevista");

    concluir({
      id: "treino-1",
      titulo: "Entrevista",
      contexto: "Habilidades: Vue.js",
      nota: 90,
      data: "2026-11-27T00:00:00Z",
      pontosFortes: ["Boa resposta"],
      pontosMelhoria: ["Aprofundar"],
    });
    await flushPromises();

    expect(navegar).toHaveBeenCalledWith("/feedback");
    expect(mensagemCarregamentoGlobal.value).toBe("Carregando...");
  });
});
