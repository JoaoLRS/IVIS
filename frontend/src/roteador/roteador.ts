import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
} from "vue-router";
import { ref } from "vue";
import { useEstadoSessao } from "../estados/estadoSessao";

declare module "vue-router" {
  interface RouteMeta {
    publico?: boolean;
    layout?: string;
    exigePlano?: boolean;
    perfil?: "ALUNO" | "INSTITUICAO";
  }
}

const roteador = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/redefinir-senha",
      name: "redefinir-senha",
      component: () => import("../paginas/RedefinirSenha.vue"),
      meta: { layout: "autenticacao", publico: true },
    },
    {
      path: "/alterar-senha",
      name: "alterar-senha",
      redirect: "/login?recuperar=1",
    },
    {
      path: "/meu-plano",
      name: "meu-plano",
      component: () => import("../paginas/MeuPlano.vue"),
      meta: { exigePlano: false },
    },
    {
      path: "/",
      name: "apresentacao",
      component: () => import("../paginas/Apresentacao.vue"),
      meta: { layout: "autenticacao", publico: true },
    },
    {
      path: "/cadastro",
      name: "cadastro",
      component: () => import("../paginas/Cadastro.vue"),
      meta: { layout: "autenticacao", publico: true },
    },
    {
      path: "/login",
      name: "login",
      component: () => import("../paginas/Login.vue"),
      meta: { layout: "autenticacao", publico: true },
    },
    {
      path: "/planos",
      name: "planos",
      component: () => import("../paginas/Planos.vue"),
      meta: { layout: "autenticacao", publico: true },
    },
    {
      path: "/checkout/:planoId",
      name: "checkout",
      component: () => import("../paginas/CheckoutSimulado.vue"),
      meta: { layout: "autenticacao", exigePlano: false },
    },
    {
      path: "/inicio",
      name: "inicio",
      component: () => import("../paginas/Inicio.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/instituicao",
      name: "instituicao",
      component: () => import("../paginas/Instituicao.vue"),
      meta: { perfil: "INSTITUICAO" },
    },
    {
      path: "/instituicao/indicadores",
      name: "indicadores-instituicao",
      component: () => import("../paginas/IndicadoresInstituicao.vue"),
      meta: { perfil: "INSTITUICAO" },
    },
    {
      path: "/instituicao/alunos/:id",
      name: "aluno-institucional",
      component: () => import("../paginas/AlunoInstitucional.vue"),
      meta: { perfil: "INSTITUICAO" },
    },
    {
      path: "/meu-desempenho",
      name: "meu-desempenho",
      component: () => import("../paginas/MeuDesempenho.vue"),
      meta: { perfil: "ALUNO", exigePlano: false },
    },
    {
      path: "/vagas",
      name: "vagas",
      component: () => import("../paginas/Vagas.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/habilidades",
      name: "habilidades",
      component: () => import("../paginas/Habilidades.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/metas",
      name: "metas-habilidade",
      component: () => import("../paginas/MetasHabilidade.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/treinos",
      name: "treinos",
      component: () => import("../paginas/Treinos.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/desafios/:tecnologia",
      name: "desafio-apresentacao",
      component: () => import("../paginas/DesafioApresentacao.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/desafios-historico",
      name: "desafios-historico",
      component: () => import("../paginas/DesafiosHistorico.vue"),
      meta: { perfil: "ALUNO", exigePlano: false },
    },
    {
      path: "/desafios/:tecnologia/tentativas/:id",
      name: "desafio-editor",
      component: () => import("../paginas/DesafioEditor.vue"),
      meta: { perfil: "ALUNO", exigePlano: false },
    },
    {
      path: "/historico",
      name: "historico",
      component: () => import("../paginas/Historico.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/feedback",
      name: "feedback",
      component: () => import("../paginas/Feedback.vue"),
      meta: { perfil: "ALUNO" },
    },
    {
      path: "/conta",
      name: "conta",
      component: () => import("../paginas/Conta.vue"),
      meta: { exigePlano: false },
    },
    { path: "/:caminho(.*)*", redirect: "/" },
  ],
});

export const navegacaoEmAndamento = ref(false);

export default roteador;

export async function verificarAcesso(to: RouteLocationNormalized) {
  const sessao = useEstadoSessao();
  if (to.name === "apresentacao" || to.name === "planos") {
    return true;
  }
  const autenticado = await sessao.restaurar();

  if (to.meta.publico) {
    if (autenticado && (to.name === "cadastro" || (to.name === "login" && to.query.recuperar !== "1"))) {
      return sessao.temPlano
        ? sessao.conta?.tipoConta === "INSTITUICAO"
          ? "/instituicao"
          : "/inicio"
        : "/planos";
    }
    return true;
  }

  if (!autenticado) {
    return { name: "login", query: { redirect: to.fullPath } };
  }
  if (to.meta.perfil && sessao.conta?.tipoConta !== to.meta.perfil) {
    return {
      name:
        sessao.conta?.tipoConta === "INSTITUICAO" ? "instituicao" : "inicio",
    };
  }
  if (
    to.meta.exigePlano !== false &&
    to.name !== "historico" &&
    to.name !== "feedback" &&
    !sessao.temPlano
  ) {
    return { name: "planos", query: { acesso: "necessario" } };
  }
  return true;
}

roteador.beforeEach(() => {
  navegacaoEmAndamento.value = true;
});
roteador.beforeEach(verificarAcesso);
roteador.afterEach(() => {
  navegacaoEmAndamento.value = false;
});
roteador.onError(() => {
  navegacaoEmAndamento.value = false;
});
