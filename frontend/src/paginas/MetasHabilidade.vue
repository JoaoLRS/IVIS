<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Target,
  Trash2,
} from "lucide-vue-next";
import { useEstadoAplicacao } from "../estados/estadoAplicacao";
import { useEstadoSessao } from "../estados/estadoSessao";
import { listarHabilidades } from "../servicos/perfilAluno";
import type { HabilidadePerfil } from "../servicos/perfilAluno";
import {
  criarMetaHabilidade,
  excluirMetaHabilidade,
  listarMetasHabilidade,
  type MetaHabilidade,
} from "../servicos/metasHabilidade";

const estado = useEstadoAplicacao();
const sessao = useEstadoSessao();
const habilidades = ref<HabilidadePerfil[]>([]);
const metas = ref<MetaHabilidade[]>([]);
const carregando = ref(true);
const salvando = ref(false);
const erro = ref("");
const sucesso = ref("");
const formulario = reactive({ habilidadeId: "", notaAlvo: 70, prazo: "" });
const hoje = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo",
}).format(new Date());
const dataMaxima = (() => {
  const [ano, mes, dia] = hoje.split("-").map(Number);
  const ultimoDiaDoMes = new Date(Date.UTC(ano + 1, mes, 0)).getUTCDate();
  return `${ano + 1}-${String(mes).padStart(2, "0")}-${String(Math.min(dia, ultimoDiaDoMes)).padStart(2, "0")}`;
})();

const emAndamento = computed(() =>
  metas.value.filter((meta) => meta.situacao === "EM_ANDAMENTO"),
);
const encerradas = computed(() =>
  metas.value.filter((meta) => meta.situacao !== "EM_ANDAMENTO"),
);

function dataLegivel(data: string) {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

function mensagemErro(ocorrencia: unknown) {
  const resposta = ocorrencia as {
    response?: { data?: { mensagem?: string } };
  };
  return (
    resposta.response?.data?.mensagem ??
    "Não foi possível concluir a operação. Tente novamente."
  );
}

async function carregar() {
  erro.value = "";
  carregando.value = true;
  try {
    const [listaMetas, listaHabilidades] = await Promise.all([
      listarMetasHabilidade(),
      sessao.accessToken
        ? listarHabilidades(sessao.accessToken)
        : Promise.resolve(estado.habilidades),
    ]);
    metas.value = listaMetas;
    habilidades.value = listaHabilidades;
  } catch (ocorrencia) {
    erro.value = mensagemErro(ocorrencia);
  } finally {
    carregando.value = false;
  }
}

async function criar() {
  erro.value = "";
  sucesso.value = "";
  if (
    !formulario.habilidadeId ||
    !formulario.prazo ||
    formulario.prazo < hoje ||
    formulario.prazo > dataMaxima ||
    formulario.notaAlvo < 1 ||
    formulario.notaAlvo > 100
  ) {
    erro.value =
      "Escolha uma habilidade, uma nota de 1 a 100 e um prazo de até um ano.";
    return;
  }
  salvando.value = true;
  try {
    const criada = await criarMetaHabilidade({
      ...formulario,
      notaAlvo: Number(formulario.notaAlvo),
    });
    metas.value = [criada, ...metas.value];
    formulario.habilidadeId = "";
    formulario.notaAlvo = 70;
    formulario.prazo = "";
    sucesso.value =
      "Meta criada. Os próximos treinos avaliados desta habilidade atualizarão o progresso.";
  } catch (ocorrencia) {
    erro.value = mensagemErro(ocorrencia);
  } finally {
    salvando.value = false;
  }
}

async function excluir(meta: MetaHabilidade) {
  if (!window.confirm(`Excluir a meta de ${meta.habilidade}?`)) return;
  erro.value = "";
  sucesso.value = "";
  try {
    await excluirMetaHabilidade(meta.id);
    metas.value = metas.value.filter((item) => item.id !== meta.id);
    sucesso.value = "Meta excluída.";
  } catch (ocorrencia) {
    erro.value = mensagemErro(ocorrencia);
  }
}

onMounted(carregar);
</script>

<template>
  <main class="goals-page">
    <RouterLink to="/habilidades" class="goals-back"
      ><ArrowLeft :size="17" /> Minhas habilidades</RouterLink
    >
    <header class="goals-heading">
      <div>
        <span class="goals-eyebrow">SEU DESENVOLVIMENTO</span>
        <h1>Metas por habilidade</h1>
        <p>
          Escolha onde quer evoluir. Sua melhor nota nos próximos treinos mostra
          o avanço até o objetivo.
        </p>
      </div>
      <span class="goals-count"
        >{{ emAndamento.length }}
        {{ emAndamento.length === 1 ? "meta ativa" : "metas ativas" }}</span
      >
    </header>

    <div v-if="erro" class="goals-message goals-error" role="alert">
      {{ erro }}
    </div>
    <div v-if="sucesso" class="goals-message goals-success" role="status">
      {{ sucesso }}
    </div>

    <section class="goals-create" aria-labelledby="goals-create-title">
      <div class="goals-create-copy">
        <Target :size="23" aria-hidden="true" />
        <h2 id="goals-create-title">Defina seu próximo objetivo</h2>
        <p>
          A nota vai de 0 a 100. Cada treino concluído e avaliado por
          habilidades pode aproximar você da meta.
        </p>
        <RouterLink v-if="!habilidades.length && !carregando" to="/habilidades">
          Cadastre sua primeira habilidade <ArrowRight :size="15" />
        </RouterLink>
      </div>
      <form class="goals-form" @submit.prevent="criar">
        <label for="meta-habilidade">Habilidade</label>
        <select
          id="meta-habilidade"
          v-model="formulario.habilidadeId"
          required
          :disabled="!habilidades.length || salvando"
        >
          <option value="" disabled>Selecione uma habilidade</option>
          <option
            v-for="habilidade in habilidades"
            :key="habilidade.id"
            :value="habilidade.id"
          >
            {{ habilidade.nome }} · nível {{ habilidade.nivel }}
          </option>
        </select>
        <div class="goals-form-pair">
          <div>
            <label for="meta-nota">Nota desejada</label>
            <div class="goals-number">
              <input
                id="meta-nota"
                v-model.number="formulario.notaAlvo"
                type="number"
                min="1"
                max="100"
                required
                :disabled="salvando"
              /><span>/ 100</span>
            </div>
          </div>
          <div>
            <label for="meta-prazo">Prazo</label>
            <input
              id="meta-prazo"
              v-model="formulario.prazo"
              type="date"
              :min="hoje"
              :max="dataMaxima"
              required
              :disabled="salvando"
            />
          </div>
        </div>
        <button type="submit" :disabled="salvando || !habilidades.length">
          {{ salvando ? "Criando..." : "Criar meta" }} <ArrowRight :size="17" />
        </button>
      </form>
    </section>

    <section class="goals-list" aria-labelledby="goals-list-title">
      <div class="goals-section-heading">
        <h2 id="goals-list-title">Em andamento</h2>
        <span>{{ emAndamento.length }}</span>
      </div>
      <p v-if="carregando">Carregando metas...</p>
      <div v-else-if="!emAndamento.length" class="goals-empty">
        Nenhuma meta em andamento. Escolha uma habilidade e crie seu primeiro
        objetivo.
      </div>
      <div v-else class="goals-grid">
        <article v-for="meta in emAndamento" :key="meta.id" class="goal-card">
          <div class="goal-card-head">
            <div>
              <span class="goal-state">EM ANDAMENTO</span>
              <h3>{{ meta.habilidade }}</h3>
              <small
                >Nível {{ meta.nivel }} · até
                {{ dataLegivel(meta.prazo) }}</small
              >
            </div>
            <button
              type="button"
              :aria-label="`Excluir meta de ${meta.habilidade}`"
              @click="excluir(meta)"
            >
              <Trash2 :size="17" />
            </button>
          </div>
          <div class="goal-score">
            <strong>{{ meta.melhorNota }}</strong
            ><span>/ {{ meta.notaAlvo }} pontos</span>
          </div>
          <div
            class="goal-track"
            role="progressbar"
            :aria-label="`Progresso da meta de ${meta.habilidade}`"
            :aria-valuenow="meta.progresso"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span :style="{ width: `${meta.progresso}%` }" />
          </div>
          <div class="goal-card-foot">
            <span>{{ meta.progresso }}% da meta</span
            ><span
              >{{ meta.avaliacoes }}
              {{
                meta.avaliacoes === 1 ? "treino avaliado" : "treinos avaliados"
              }}</span
            >
          </div>
        </article>
      </div>
    </section>

    <section
      v-if="encerradas.length"
      class="goals-list"
      aria-labelledby="goals-finished-title"
    >
      <div class="goals-section-heading">
        <h2 id="goals-finished-title">Metas anteriores</h2>
        <span>{{ encerradas.length }}</span>
      </div>
      <div class="goals-grid">
        <article
          v-for="meta in encerradas"
          :key="meta.id"
          class="goal-card goal-card-finished"
        >
          <div class="goal-card-head">
            <div>
              <span
                class="goal-state"
                :class="{ achieved: meta.situacao === 'CONCLUIDA' }"
                ><CheckCircle2
                  v-if="meta.situacao === 'CONCLUIDA'"
                  :size="14"
                />
                {{
                  meta.situacao === "CONCLUIDA"
                    ? "CONCLUÍDA"
                    : "PRAZO ENCERRADO"
                }}</span
              >
              <h3>{{ meta.habilidade }}</h3>
              <small
                >Nível {{ meta.nivel }} · prazo
                {{ dataLegivel(meta.prazo) }}</small
              >
            </div>
            <button
              type="button"
              :aria-label="`Excluir meta de ${meta.habilidade}`"
              @click="excluir(meta)"
            >
              <Trash2 :size="17" />
            </button>
          </div>
          <div class="goal-score">
            <strong>{{ meta.melhorNota }}</strong
            ><span>/ {{ meta.notaAlvo }} pontos</span>
          </div>
          <div
            class="goal-track"
            role="progressbar"
            :aria-label="`Progresso da meta de ${meta.habilidade}`"
            :aria-valuenow="meta.progresso"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span :style="{ width: `${meta.progresso}%` }" />
          </div>
          <div class="goal-card-foot">
            <span>{{ meta.progresso }}% da meta</span
            ><span
              >{{ meta.avaliacoes }}
              {{
                meta.avaliacoes === 1 ? "treino avaliado" : "treinos avaliados"
              }}</span
            >
          </div>
        </article>
      </div>
    </section>
    <p class="goals-explanation">
      O progresso considera a melhor nota dos treinos por habilidades concluídos
      após criar a meta e até o fim do prazo. Treinos por vaga e desafios
      diários não entram neste cálculo.
    </p>
  </main>
</template>

<style scoped>
.goals-page {
  max-width: 1180px;
  margin: auto;
  padding: 44px 24px 70px;
  color: #111b3d;
}
.goals-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #5b49d4;
  font-weight: 700;
  text-decoration: none;
  margin-bottom: 30px;
}
.goals-back:hover {
  text-decoration: underline;
}
.goals-heading {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 20px;
  margin-bottom: 30px;
}
.goals-eyebrow {
  color: #5b49d4;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  font-weight: 800;
}
.goals-heading h1 {
  font-size: clamp(2rem, 3.5vw, 3rem);
  margin: 9px 0;
}
.goals-heading p {
  color: #58637d;
  margin: 0;
  max-width: 670px;
  line-height: 1.6;
}
.goals-count {
  font-weight: 700;
  color: #5b49d4;
  white-space: nowrap;
}
.goals-message {
  padding: 13px 16px;
  margin-bottom: 18px;
}
.goals-error {
  background: #fff1f1;
  color: #9b2525;
}
.goals-success {
  background: #eaf8ef;
  color: #13643b;
}
.goals-create {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  border: 1px solid #dce1ed;
  margin-bottom: 40px;
}
.goals-create-copy {
  background: #f5f4fc;
  padding: 32px;
}
.goals-create-copy svg {
  color: #5b49d4;
}
.goals-create-copy h2 {
  font-size: 1.45rem;
  margin: 20px 0 12px;
}
.goals-create-copy p {
  color: #596480;
  line-height: 1.6;
  max-width: 380px;
}
.goals-create-copy a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #5b49d4;
  font-weight: 700;
}
.goals-form {
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.goals-form label {
  font-weight: 700;
  font-size: 0.9rem;
}
.goals-form input,
.goals-form select {
  width: 100%;
  border: 1px solid #bfc7d9;
  background: #fff;
  color: #111b3d;
  padding: 11px 12px;
  min-height: 46px;
}
.goals-form-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 8px;
}
.goals-form-pair > div {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.goals-number {
  display: flex;
  align-items: center;
  border: 1px solid #bfc7d9;
}
.goals-number input {
  border: 0;
  min-width: 0;
}
.goals-number span {
  white-space: nowrap;
  padding-right: 12px;
  color: #69748d;
}
.goals-form button {
  margin-top: 14px;
  align-self: flex-start;
  border: 0;
  background: #5b49d4;
  color: #fff;
  font-weight: 700;
  padding: 13px 18px;
  display: inline-flex;
  align-items: center;
  gap: 18px;
}
.goals-form button:disabled {
  opacity: 0.55;
}
.goals-section-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 17px;
}
.goals-section-heading h2 {
  font-size: 1.35rem;
  margin: 0;
}
.goals-section-heading span {
  color: #69748d;
}
.goals-list {
  margin-bottom: 36px;
}
.goals-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.goals-empty {
  border: 1px dashed #cbd1df;
  padding: 32px;
  color: #58637d;
}
.goal-card {
  border: 1px solid #dce1ed;
  padding: 24px;
  background: white;
}
.goal-card-finished {
  background: #fafbfe;
}
.goal-card-head {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 12px;
}
.goal-card-head h3 {
  font-size: 1.3rem;
  margin: 8px 0 3px;
}
.goal-card-head small {
  color: #68738d;
}
.goal-card-head button {
  border: 0;
  background: transparent;
  color: #68738d;
  cursor: pointer;
  padding: 6px;
}
.goal-card-head button:hover {
  color: #b82d42;
}
.goal-state {
  color: #5b49d4;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.07em;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.goal-state.achieved {
  color: #168657;
}
.goal-score {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 24px;
}
.goal-score strong {
  font-size: 2.45rem;
  line-height: 1;
}
.goal-score span {
  color: #68738d;
}
.goal-track {
  height: 8px;
  background: #e9e7f5;
  margin: 16px 0 10px;
  overflow: hidden;
}
.goal-track span {
  display: block;
  height: 100%;
  background: #5b49d4;
}
.goal-card-foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: #58637d;
  font-size: 0.88rem;
}
.goal-card-foot span:first-child {
  font-weight: 700;
  color: #5b49d4;
}
.goals-explanation {
  border-top: 1px solid #dce1ed;
  padding-top: 18px;
  color: #58637d;
  line-height: 1.6;
  font-size: 0.9rem;
}
@media (max-width: 760px) {
  .goals-page {
    padding: 28px 16px 48px;
  }
  .goals-heading {
    align-items: start;
    flex-direction: column;
  }
  .goals-create,
  .goals-grid {
    grid-template-columns: 1fr;
  }
  .goals-create-copy,
  .goals-form {
    padding: 24px;
  }
}
@media (max-width: 420px) {
  .goals-form-pair {
    grid-template-columns: 1fr;
  }
}
</style>
