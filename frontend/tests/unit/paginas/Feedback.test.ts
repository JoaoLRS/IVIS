import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Feedback from "../../../src/paginas/Feedback.vue";
import { useEstadoAplicacao } from "../../../src/estados/estadoAplicacao";

vi.mock("vue-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("vue-router")>()),
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: vi.fn() }),
}));

describe("página Feedback", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("exibe a pontuação real e omite metatexto já salvo", () => {
    const estado = useEstadoAplicacao();
    estado.feedbackAtual = {
      id: "treino-1", titulo: "Entrevista por habilidades", contexto: "Habilidades: java",
      data: "28/11/2026", nota: 0, duracao: "Entrevista concluída",
      pontosFortesItens: ["N/A"],
      melhoriasItens: [
        ")]**Note:** O JSON de saída foi adaptado para fornecer 1 a 5 itens. "
        + "avaliacao_final_notas_obrigatorias_nao_presentes",
        "Responder às perguntas restantes dentro do prazo de 3 minutos.",
      ],
    };

    const pagina = mount(Feedback, { global: { stubs: { RouterLink: true } } });

    expect(pagina.get(".score-ring").text()).toContain("0");
    expect(pagina.text()).toContain("Responder às perguntas restantes dentro do prazo");
    expect(pagina.text()).toContain("Não foi possível identificar pontos fortes com segurança");
    expect(pagina.text()).not.toContain("Note:");
    expect(pagina.text()).not.toContain("demonstrativo");
    expect(pagina.text()).not.toContain("Confiança indicada");
  });
});
