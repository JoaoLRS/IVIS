<script setup lang="ts">
import axios from "axios";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Clock3,
  Code2,
  MessageSquareText,
  Plus,
} from "lucide-vue-next";
import { useRoute, useRouter } from "vue-router";
import { useEstadoAplicacao } from "../estados/estadoAplicacao";
import CabecalhoPagina from "../componentes/CabecalhoPagina.vue";
import Etiqueta from "../componentes/Etiqueta.vue";
import { definirMensagemCarregamentoGlobal } from "../servicos/clienteHttp";

const estado = useEstadoAplicacao();
const roteador = useRouter();
const rota = useRoute();
const vagaDaRota = typeof rota.query.vaga === "string" ? rota.query.vaga : "";
const modo = ref<"habilidades" | "vaga">(
  estado.vagaEmTreinamento || vagaDaRota ? "vaga" : "habilidades",
);
const vagaSelecionada = ref(estado.vagas.find((vaga) => vaga.id === vagaDaRota)?.id ?? "");
const habilidadesSelecionadas = ref<string[]>([]);
const respostaEmEdicao = ref(estado.respostaPendente ?? "");
const mensagemErro = ref("");
const processando = ref(false);
const quantidadePerguntas = ref<5 | 10 | 20>(5);
const opcoesQuantidade = [5, 10, 20] as const;
const totalPerguntas = computed(() => estado.sessaoTreino?.totalPerguntas ?? quantidadePerguntas.value);
const perguntas = computed(() => estado.perguntasDoTreino);
const respostasExpandidas = ref<number[]>([]);
const conclusaoAutomaticaTentada = ref<string | null>(null);
const limiteRespostaLonga = 300;
watch(() => estado.sessaoTreino?.id, () => {
  respostasExpandidas.value = [];
  conclusaoAutomaticaTentada.value = null;
});

function textoDaResposta(resposta: string, indice: number) {
  return resposta.length > limiteRespostaLonga && !respostasExpandidas.value.includes(indice)
    ? `${resposta.slice(0, 280).trimEnd()}…`
    : resposta;
}

function alternarResposta(indice: number) {
  respostasExpandidas.value = respostasExpandidas.value.includes(indice)
    ? respostasExpandidas.value.filter((item) => item !== indice)
    : [...respostasExpandidas.value, indice];
}
const agora = ref(Date.now());
let intervaloCronometro: ReturnType<typeof setInterval> | undefined;
let proximaTentativaAvanco = 0;
const perguntaEmAndamento = computed(() =>
  estado.sessaoTreino?.perguntas[estado.respostas.length],
);
const chatThread = ref<HTMLElement | null>(null);
watch(
  () => perguntaEmAndamento.value?.id,
  async (perguntaId) => {
    if (!perguntaId) return;
    await nextTick();
    if (chatThread.value) chatThread.value.scrollTop = chatThread.value.scrollHeight;
  },
  { immediate: true, flush: "post" },
);
const segundosRestantes = computed(() => {
  const pergunta = perguntaEmAndamento.value;
  if (!pergunta || pergunta.expiradaEm) return 0;
  return Math.max(0, Math.ceil((Date.parse(pergunta.criadoEm) + 180_000 - agora.value) / 1000));
});
const cronometro = computed(() =>
  `${String(Math.floor(segundosRestantes.value / 60)).padStart(2, "0")}:${String(segundosRestantes.value % 60).padStart(2, "0")}`,
);

async function avancarSeExpirada(forcar = false) {
  if (!estado.treinoAtivo || processando.value || Date.now() < proximaTentativaAvanco) return;
  const ultima = estado.sessaoTreino?.perguntas.at(-1);
  if (estado.respostas.length === totalPerguntas.value && ultima?.expiradaEm) {
    const chave = `${estado.sessaoTreino?.id}:${ultima.id}`;
    if (conclusaoAutomaticaTentada.value !== chave) {
      conclusaoAutomaticaTentada.value = chave;
      await encerrar();
    }
    return;
  }
  const precisaGerarProxima = !perguntaEmAndamento.value && !!ultima
    && (ultima.expiradaEm !== null || ultima.resposta !== null)
    && ultima.numero < totalPerguntas.value;
  if (!forcar && !precisaGerarProxima && (!perguntaEmAndamento.value || segundosRestantes.value > 0)) return;
  processando.value = true;
  try {
    await estado.avancarPergunta();
    respostaEmEdicao.value = "";
    mensagemErro.value = "";
    if (estado.respostas.length === totalPerguntas.value
      && estado.sessaoTreino?.perguntas.at(-1)?.expiradaEm) {
      conclusaoAutomaticaTentada.value = `${estado.sessaoTreino.id}:${estado.sessaoTreino.perguntas.at(-1)?.id}`;
      await encerrar();
    }
  } catch (erro) {
    proximaTentativaAvanco = Date.now() + 5000;
    mensagemErro.value = mensagemDaFalha(erro, false);
  } finally {
    processando.value = false;
  }
}

onMounted(() => {
  intervaloCronometro = setInterval(() => {
    agora.value = Date.now();
    void avancarSeExpirada();
  }, 1000);
  void avancarSeExpirada();
});
onUnmounted(() => { if (intervaloCronometro) clearInterval(intervaloCronometro); });
watch(
  () => estado.vagaEmTreinamento,
  (vaga) => { if (estado.treinoAtivo) modo.value = vaga ? "vaga" : "habilidades"; },
);
const resumoContexto = computed(() => {
  if (modo.value === "vaga") {
    const vaga = estado.vagas.find(
      (item) => item.id === vagaSelecionada.value,
    );
    return vaga
      ? `${vaga.titulo} · ${vaga.empresa}`
      : "Selecione uma vaga para continuar";
  }
  return habilidadesSelecionadas.value.length
    ? `${habilidadesSelecionadas.value.length} habilidade${habilidadesSelecionadas.value.length === 1 ? "" : "s"} selecionada${habilidadesSelecionadas.value.length === 1 ? "" : "s"}`
    : "Selecione pelo menos uma habilidade para continuar";
});

function alternarHabilidade(id: string) {
  modo.value = "habilidades";
  habilidadesSelecionadas.value = habilidadesSelecionadas.value.includes(id)
    ? habilidadesSelecionadas.value.filter((habilidadeId) => habilidadeId !== id)
    : [...habilidadesSelecionadas.value, id];
}

function selecionarTodasHabilidades() {
  modo.value = "habilidades";
  habilidadesSelecionadas.value = estado.habilidades.map((habilidade) => habilidade.id);
}

function limparSelecaoHabilidades() {
  modo.value = "habilidades";
  habilidadesSelecionadas.value = [];
}

function mensagemDaFalha(erro: unknown, respostaPreservada: boolean) {
  if (!axios.isAxiosError(erro)) throw erro;
  const detalhe = respostaPreservada
    ? " Sua resposta foi mantida; tente novamente."
    : " Tente novamente em instantes.";
  if (erro.response?.status === 503 || erro.response?.status === 504) {
    return `O serviço de IA está temporariamente indisponível.${detalhe}`;
  }
  if (erro.response?.status === 409) {
    return "O estado do treino mudou. Atualize a página para continuar.";
  }
  return `Não foi possível concluir a solicitação ao serviço de IA.${detalhe}`;
}

async function iniciar() {
  const vaga =
    modo.value === "vaga"
      ? estado.vagas.find((item) => item.id === vagaSelecionada.value)
      : undefined;
  if (modo.value === "vaga" && !vaga) return;
  processando.value = true;
  mensagemErro.value = "";
  try {
    const nomesHabilidades = estado.habilidades
      .filter((habilidade) => habilidadesSelecionadas.value.includes(habilidade.id))
      .map((habilidade) => habilidade.nome);
    await estado.iniciarTreino(vaga, nomesHabilidades, quantidadePerguntas.value);
    if (rota.query.vaga) await roteador.replace({ path: "/treinos" });
  } catch (erro) {
    mensagemErro.value = mensagemDaFalha(erro, false);
  } finally {
    processando.value = false;
  }
}

async function encerrar() {
  if (estado.respostas.length !== totalPerguntas.value) return;
  processando.value = true;
  mensagemErro.value = "";
  definirMensagemCarregamentoGlobal("Avaliando a sua entrevista");
  try {
    await estado.concluirTreino();
    await roteador.push("/feedback");
  } catch (erro) {
    mensagemErro.value = axios.isAxiosError(erro) && erro.response?.status === 502
      ? "Não foi possível gerar o feedback. Suas respostas estão salvas; tente finalizar novamente."
      : mensagemDaFalha(erro, true);
  } finally {
    definirMensagemCarregamentoGlobal();
    processando.value = false;
  }
}

async function responder() {
  if (!respostaEmEdicao.value.trim() && !estado.respostaPendente) return;
  processando.value = true;
  mensagemErro.value = "";
  try {
    await estado.responder(respostaEmEdicao.value);
    respostaEmEdicao.value = "";
  } catch (erro) {
    if (axios.isAxiosError(erro) && erro.response?.data?.codigo === "prazo_esgotado") {
      respostaEmEdicao.value = "";
      processando.value = false;
      await avancarSeExpirada(true);
    } else {
      mensagemErro.value = mensagemDaFalha(erro, true);
    }
  } finally {
    processando.value = false;
  }
}

async function cancelar() {
  processando.value = true;
  mensagemErro.value = "";
  try {
    await estado.cancelarTreino();
  } catch (erro) {
    mensagemErro.value = mensagemDaFalha(erro, false);
  } finally {
    processando.value = false;
  }
}
</script>

<template>
  <template v-if="!estado.treinoAtivo">
    <CabecalhoPagina
      eyebrow="NOVO TREINO"
      titulo="Prepare seu treino"
      descricao="Escolha o contexto que será usado para personalizar suas perguntas."
    >
      <RouterLink class="btn btn-outline-secondary" to="/historico"
        ><Clock3 :size="15" /> Histórico</RouterLink
      >
    </CabecalhoPagina>
    <section class="training-setup">
      <div class="training-context-grid">
        <article
          class="context-card context-card-skills"
          :class="{ 'context-card-selected': modo === 'habilidades' }"
        >
          <label class="context-card-heading">
            <input
              v-model="modo"
              class="form-check-input"
              type="radio"
              name="modo-treino"
              value="habilidades"
            />
            <span class="context-card-icon"><Code2 :size="18" /></span>
            <span class="context-card-title">
              <strong>Treinar com habilidades</strong>
              <small>
                Ideal para praticar temas específicos. Selecione as habilidades
                do seu perfil e as perguntas serão criadas com base nelas.
              </small>
            </span>
            <span class="context-count">{{ estado.habilidades.length }}</span>
          </label>

          <div v-if="estado.habilidades.length" class="skill-picker">
            <div class="skill-picker-heading">
              <span>Habilidades do perfil</span>
              <div>
                <button type="button" @click="selecionarTodasHabilidades">
                  Selecionar todas
                </button>
                <button type="button" @click="limparSelecaoHabilidades">
                  Limpar
                </button>
              </div>
            </div>
            <div class="skill-chip-list">
              <button
                v-for="habilidade in estado.habilidades"
                :key="habilidade.id"
                type="button"
                class="skill-chip"
                :class="{
                  'skill-chip-selected': habilidadesSelecionadas.includes(habilidade.id),
                }"
                :aria-pressed="
                  habilidadesSelecionadas.includes(habilidade.id)
                "
                @click="alternarHabilidade(habilidade.id)"
              >
                {{ habilidade.nome }}
                <small>{{ habilidade.nivel }}/5</small>
              </button>
            </div>
            <RouterLink class="context-manage-link" to="/habilidades">
              <Plus :size="14" /> Gerenciar habilidades
            </RouterLink>
          </div>
          <div v-else class="context-empty">
            <p>Seu perfil ainda não tem habilidades cadastradas.</p>
            <RouterLink to="/habilidades">Adicionar habilidades</RouterLink>
          </div>
        </article>

        <article
          class="context-card"
          :class="{ 'context-card-selected': modo === 'vaga' }"
        >
          <label class="context-card-heading">
            <input
              v-model="modo"
              class="form-check-input"
              type="radio"
              name="modo-treino"
              value="vaga"
              :disabled="!estado.vagas.length"
            />
            <span class="context-card-icon"
              ><BriefcaseBusiness :size="18"
            /></span>
            <span class="context-card-title">
              <strong>Treinar para uma vaga</strong>
              <small>
                Ideal para se preparar para uma oportunidade. As perguntas vão
                considerar o cargo e os requisitos da vaga escolhida.
              </small>
            </span>
            <span class="context-count">{{ estado.vagas.length }}</span>
          </label>

          <div v-if="estado.vagas.length" class="vacancy-picker">
            <label
              v-for="vaga in estado.vagas"
              :key="vaga.id"
              class="vacancy-option"
              :class="{
                'vacancy-option-selected': vagaSelecionada === vaga.id,
              }"
            >
              <input
                v-model="vagaSelecionada"
                class="form-check-input"
                type="radio"
                name="vaga-treino"
                :value="vaga.id"
                @change="modo = 'vaga'"
              />
              <span class="vacancy-option-copy">
                <strong>{{ vaga.titulo }}</strong>
                <small>{{ vaga.empresa }} · {{ vaga.senioridade }}</small>
                <span class="vacancy-tags">
                  <span
                    v-for="habilidade in vaga.requisitos.slice(0, 3)"
                    :key="habilidade"
                  >
                    {{ habilidade }}
                  </span>
                </span>
              </span>
            </label>
          </div>
          <div v-else class="context-empty">
            <p>Você ainda não cadastrou vagas de interesse.</p>
            <RouterLink to="/vagas">Cadastrar uma vaga</RouterLink>
          </div>
        </article>
      </div>

      <fieldset class="training-question-count">
        <legend class="visually-hidden">Quantidade de perguntas</legend>
        <h2 class="training-question-heading">Quantidade de perguntas</h2>
        <p>Escolha a duração do treino. Você terá até 3 minutos para responder a cada pergunta.</p>
        <div class="training-question-options">
          <label v-for="quantidade in opcoesQuantidade" :key="quantidade"
            class="training-question-option"
            :class="{ 'training-question-option-selected': quantidadePerguntas === quantidade }">
            <input v-model="quantidadePerguntas" type="radio" name="quantidade-perguntas"
              :value="quantidade" />
            <span><strong>{{ quantidade }} perguntas</strong><small>Até {{ quantidade * 3 }} minutos</small></span>
          </label>
        </div>
      </fieldset>

      <div class="training-setup-footer">
        <div class="training-context-summary">
          <span
            ><small>CONTEXTO DO TREINO</small
            ><strong>{{ resumoContexto }}</strong></span
          >
        </div>
        <div class="training-start-actions">
          <button
            class="btn btn-primary"
            :disabled="
              modo === 'habilidades'
                ? habilidadesSelecionadas.length === 0 || processando
                : !estado.vagas.length || !vagaSelecionada || processando
            "
            @click="iniciar"
          >
            {{
              processando ? "Conectando ao serviço..." : "Iniciar entrevista"
            }}
            <ArrowRight v-if="!processando" :size="15" />
          </button>
        </div>
      </div>
      <div
        v-if="mensagemErro"
        class="alert alert-danger mt-3 mb-0"
        role="alert"
      >
        {{ mensagemErro }}
      </div>
    </section>
  </template>
  <template v-else>
    <div class="interview-top">
      <span class="interview-status"><i aria-hidden="true" /> Entrevista em andamento</span>
      <div class="interview-top-actions">
        <span v-if="perguntaEmAndamento" class="interview-timer"
          :class="{ 'interview-timer-urgent': segundosRestantes <= 30 }"
          role="timer" aria-label="Tempo restante para responder à pergunta"
          ><Clock3 :size="18" /> {{ cronometro }}</span
        >
        <button
          type="button"
          class="btn btn-outline-danger interview-cancel"
          :disabled="processando"
          @click="cancelar"
        >Cancelar treino</button>
      </div>
    </div>
    <div class="row g-3 interview-layout">
      <div class="col-xl-8">
        <section class="card interview-card">
          <div class="card-body">
            <div
              v-if="mensagemErro"
              class="alert alert-danger mt-3 mb-0"
              role="alert"
            >
              {{ mensagemErro }}
            </div>
            <div class="question-progress">
              <span v-if="estado.perguntaAtual < perguntas.length"
                >PERGUNTA {{ estado.perguntaAtual + 1 }} DE
                {{ totalPerguntas }}</span
              ><span v-else>ENTREVISTA CONCLUÍDA</span>
              <small v-if="perguntaEmAndamento">Você tem até 3 minutos para responder</small>
              <div class="progress">
                <div
                  class="progress-bar"
                  :style="{
                    width: `${Math.min((estado.perguntaAtual / totalPerguntas) * 100, 100)}%`,
                  }"
                />
              </div>
            </div>
            <div class="chat-panel">
              <div ref="chatThread" class="chat-thread">
                <div
                  v-for="(resposta, indice) in estado.respostas"
                  :key="indice"
                >
                  <div v-if="perguntas[indice]" class="chat-message">
                    <div>
                      <strong>IVIS <small>pergunta</small></strong>
                      <p>{{ perguntas[indice] }}</p>
                    </div>
                  </div>
                  <div class="chat-message user-message">
                    <div>
                      <strong
                        >Você <small>{{ resposta ? `resposta ${indice + 1}` : "tempo esgotado" }}</small></strong
                      >
                      <p>{{ resposta ? textoDaResposta(resposta, indice) : "Pergunta não respondida no prazo de 3 minutos." }}</p>
                      <button
                        v-if="resposta.length > limiteRespostaLonga"
                        type="button"
                        class="chat-read-more"
                        :aria-expanded="respostasExpandidas.includes(indice)"
                        @click="alternarResposta(indice)"
                      >{{ respostasExpandidas.includes(indice) ? "Ler menos" : "Ler mais" }}</button>
                    </div>
                  </div>
                </div>
                <div
                  v-if="estado.perguntaAtual < perguntas.length"
                  class="chat-message"
                >
                  <div>
                    <strong>IVIS <small>pergunta</small></strong>
                    <p>{{ perguntas[estado.perguntaAtual] }}</p>
                  </div>
                </div>
                <div
                  v-if="estado.perguntaAtual >= perguntas.length"
                  class="chat-message"
                >
                  <div>
                    <strong>IVIS <small>concluído</small></strong>
                    <p>
                      As {{ totalPerguntas }} perguntas foram concluídas. Finalize para registrar
                      a avaliação e consultar o feedback.
                    </p>
                  </div>
                </div>
              </div>
              <form
                v-if="estado.perguntaAtual < perguntas.length"
                class="chat-composer"
                @submit.prevent="responder"
              >
                <textarea
                  v-model="respostaEmEdicao"
                  class="form-control answer-input"
                  name="resposta"
                  rows="2"
                  required
                  maxlength="4000"
                  :disabled="processando"
                  placeholder="Escreva sua resposta aqui..."
                />
                <div
                  class="d-flex justify-content-between align-items-center mt-2"
                >
                  <small
                    class="text-secondary"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {{ 4000 - respostaEmEdicao.length }} caracteres restantes
                  </small>
                  <button class="btn btn-primary btn-sm">
                    {{
                      processando
                        ? "Aguardando serviço..."
                        : estado.respostaPendente
                          ? "Tentar novamente"
                          : "Enviar resposta"
                    }}
                    <ArrowRight v-if="!processando" :size="14" />
                  </button>
                </div>
              </form>
              <div v-else class="chat-composer chat-composer-finished">
                <button class="btn btn-primary" :disabled="processando" @click="encerrar">
                  <Check :size="16" /> Finalizar e ver feedback
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div class="col-xl-4">
        <aside class="card interview-aside">
          <div class="card-body">
            <h2 class="panel-title">Sobre esta entrevista</h2>
            <hr />
            <div class="interview-detail">
              <small>OBJETIVO</small
              ><strong>{{ estado.contextoTreino }}</strong>
            </div>
            <div class="interview-detail" v-if="modo === 'habilidades'">
              <small>HABILIDADES DO PERFIL</small>
              <div class="d-flex flex-wrap gap-2">
                <Etiqueta
                  v-for="habilidade in estado.habilidadesDoTreino"
                  :key="habilidade"
                  tom="purple"
                  >{{ habilidade }}</Etiqueta
                ><span
                  v-if="!estado.habilidadesDoTreino.length"
                  class="text-secondary"
                  >Nenhuma habilidade cadastrada</span
                >
              </div>
            </div>
            <div class="interview-detail">
              <small>FORMATO</small
              ><strong>Entrevista técnica por texto</strong>
            </div>
            <div class="tip-card">
              <MessageSquareText :size="16" /><strong
                >Condição de encerramento</strong
              >
              <p>
                Você tem 3 minutos para cada pergunta. Sem resposta no prazo,
                a entrevista avança. Após as {{ totalPerguntas }} perguntas,
                finalize para ver o feedback.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </template>
</template>
