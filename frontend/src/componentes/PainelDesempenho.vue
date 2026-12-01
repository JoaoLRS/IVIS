<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import type { EChartsOption } from "echarts";
import GraficoECharts from "./GraficoECharts.vue";
import type { FiltroIndicadores, PainelIndicadores } from "../servicos/indicadores";
import { temaEscuro } from "../estados/tema";

const props = defineProps<{
  carregar: (filtro: FiltroIndicadores) => Promise<PainelIndicadores>;
  mostrarAlunos?: boolean;
}>();
const dataLocal = (data: Date) => {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(data);
  const parte = (tipo: string) => partes.find((item) => item.type === tipo)?.value;
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
};
const hoje = new Date();
const dataFim = ref(dataLocal(hoje));
const dataInicio = ref(dataLocal(new Date(hoje.getTime() - 29 * 86400000)));
const painel = ref<PainelIndicadores | null>(null);
const carregando = ref(true);
const erro = ref("");
let requisicaoAtual = 0;

async function atualizar() {
  const ordem = ++requisicaoAtual;
  if (dataInicio.value > dataFim.value) {
    erro.value = "A data inicial deve ser anterior à data final.";
    return;
  }
  carregando.value = true;
  erro.value = "";
  try {
    const dados = await props.carregar({ inicio: dataInicio.value, fim: dataFim.value });
    if (ordem === requisicaoAtual) painel.value = dados;
  } catch {
    if (ordem === requisicaoAtual) erro.value = "Não foi possível carregar os indicadores. Tente novamente.";
  } finally {
    if (ordem === requisicaoAtual) carregando.value = false;
  }
}

onMounted(atualizar);
watch(() => props.carregar, atualizar);

const temResultados = computed(() => !!painel.value && painel.value.treinos + painel.value.desafios > 0);
const diasComAtividade = computed(() => painel.value?.atividade.filter((dia) => dia.treinos + dia.desafios > 0).length ?? 0);
const alturaHabilidades = computed(() => `${Math.max(320, (painel.value?.habilidades.length ?? 0) * 44 + 80)}px`);
const corEixo = computed(() => temaEscuro.value ? "#b5c0d8" : "#66718b");
const corTexto = computed(() => temaEscuro.value ? "#edf1fb" : "#42506c");
const corGrade = computed(() => temaEscuro.value ? "#35415d" : "#e4e8f1");
const graficoAtividade = computed<EChartsOption>(() => ({
  color: temaEscuro.value ? ["#a99aff", "#55c99d"] : ["#6654da", "#2b9c72"],
  tooltip: { trigger: "axis", backgroundColor: temaEscuro.value ? "#243252" : "#fff",
    borderColor: corGrade.value, textStyle: { color: corTexto.value } },
  legend: { bottom: 0, textStyle: { color: corTexto.value } },
  grid: { left: 40, right: 16, top: 20, bottom: 48 },
  xAxis: { type: "category", data: painel.value?.atividade.map((item) => item.data) ?? [], axisLabel: {
    color: corEixo.value, formatter: (valor: string) => `${valor.slice(8, 10)}/${valor.slice(5, 7)}`,
  }, axisLine: { lineStyle: { color: corGrade.value } } },
  yAxis: { type: "value", minInterval: 1, axisLabel: { color: corEixo.value },
    splitLine: { lineStyle: { color: corGrade.value } } },
  series: [
    { type: "bar", name: "Treinos", data: painel.value?.atividade.map((item) => item.treinos) ?? [] },
    { type: "bar", name: "Desafios", data: painel.value?.atividade.map((item) => item.desafios) ?? [] },
  ],
}));
const graficoHabilidades = computed<EChartsOption>(() => ({
  color: [temaEscuro.value ? "#a99aff" : "#6654da"],
  tooltip: { trigger: "axis", axisPointer: { type: "shadow" },
    backgroundColor: temaEscuro.value ? "#243252" : "#fff",
    borderColor: corGrade.value, textStyle: { color: corTexto.value } },
  grid: { left: 120, right: 64, top: 12, bottom: 20 },
  xAxis: { type: "value", min: 0, max: 100, axisLabel: { formatter: "{value}%", color: corEixo.value },
    splitLine: { lineStyle: { color: corGrade.value } } },
  yAxis: { type: "category", inverse: true, data: painel.value?.habilidades.map((item) => item.nome) ?? [], axisLabel: { color: corTexto.value, width: 100, overflow: "truncate" } },
  series: [{ type: "bar", data: painel.value?.habilidades.map((item) => item.media) ?? [],
    barMaxWidth: 24, label: { show: true, position: "right", formatter: "{c}/100", color: corTexto.value } }],
}));
</script>

<template>
  <div class="performance-panel">
    <form class="performance-filter" @submit.prevent="atualizar">
      <label>De <input v-model="dataInicio" type="date" :max="dataFim" required /></label>
      <label>Até <input v-model="dataFim" type="date" :min="dataInicio" required /></label>
      <button type="submit">Aplicar período</button>
    </form>
    <p v-if="erro" class="performance-error" role="alert">{{ erro }}</p>
    <p v-if="carregando" role="status">Carregando indicadores...</p>
    <template v-else-if="painel">
      <div class="performance-metrics">
        <article v-if="mostrarAlunos"><span>Participação</span><strong>{{ painel.participantes }} / {{ painel.alunos }}</strong><small>alunos com atividade</small></article>
        <article><span>Treinos avaliados</span><strong>{{ painel.treinos }}</strong><small>Média {{ painel.treinos ? `${painel.mediaTreinos}/100` : "—" }}</small></article>
        <article><span>Desafios avaliados</span><strong>{{ painel.desafios }}</strong><small>Média técnica {{ painel.desafios ? `${painel.mediaDesafios}%` : "—" }}</small></article>
        <article v-if="!mostrarAlunos"><span>Pontos em desafios</span><strong>{{ painel.pontosDesafios }}</strong><small>no período selecionado</small></article>
      </div>
      <p v-if="!temResultados" class="performance-empty">Ainda não há avaliações neste período. Os gráficos aparecerão após o primeiro treino ou desafio avaliado.</p>
      <div v-else class="performance-charts">
        <section class="performance-chart-card">
          <div class="chart-heading"><h2>Atividade no período</h2><p>Quantidade de avaliações por dia. As barras mostram treinos e desafios, não notas.</p></div>
          <div class="chart-visual">
            <GraficoECharts :opcao="graficoAtividade" :descricao="`Atividade diária: ${painel.treinos} treinos e ${painel.desafios} desafios avaliados em ${diasComAtividade} dias do período.`" />
          </div>
          <p class="chart-summary">{{ mostrarAlunos ? "A turma registrou" : "Você registrou" }} <strong>{{ painel.treinos }} {{ painel.treinos === 1 ? "treino" : "treinos" }}</strong> e <strong>{{ painel.desafios }} {{ painel.desafios === 1 ? "desafio" : "desafios" }}</strong> avaliados em {{ diasComAtividade }} {{ diasComAtividade === 1 ? "dia" : "dias" }}.</p>
        </section>
        <section class="performance-chart-card">
          <div class="chart-heading"><h2>Desempenho por habilidade</h2><p>Nota média dos treinos avaliados, em uma escala de 0 a 100.</p></div>
          <div class="chart-visual">
            <div v-if="painel.habilidades.length === 1" class="single-skill">
              <span class="single-skill-name">{{ painel.habilidades[0]!.nome }}</span>
              <strong>{{ painel.habilidades[0]!.media }}<small>/100</small></strong>
              <div class="single-skill-track" role="progressbar" :aria-label="`Nota média em ${painel.habilidades[0]!.nome}`" :aria-valuenow="painel.habilidades[0]!.media" aria-valuemin="0" aria-valuemax="100">
                <span :style="{ width: painel.habilidades[0]!.media === 0 ? '0' : `max(6px, ${painel.habilidades[0]!.media}%)` }" />
              </div>
              <span class="single-skill-scale">0 <span>100</span></span>
            </div>
            <GraficoECharts v-else-if="painel.habilidades.length > 1" :opcao="graficoHabilidades" :style="{ height: alturaHabilidades }" descricao="Nota média de 0 a 100 por habilidade nos treinos avaliados." />
            <p v-else class="performance-empty">Nenhum treino por habilidade foi avaliado neste período.</p>
          </div>
          <p v-if="painel.habilidades.length === 1" class="chart-summary">Média de <strong>{{ painel.habilidades[0]!.avaliacoes }} {{ painel.habilidades[0]!.avaliacoes === 1 ? "treino avaliado" : "treinos avaliados" }}</strong> nesta habilidade.</p>
          <ul v-else-if="painel.habilidades.length > 1" class="skill-summary">
            <li v-for="habilidade in painel.habilidades" :key="habilidade.nome"><strong>{{ habilidade.nome }}</strong><span>{{ habilidade.media }}/100 · {{ habilidade.avaliacoes }} {{ habilidade.avaliacoes === 1 ? "treino" : "treinos" }}</span></li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.performance-panel { color: #141b39; }
.performance-filter { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; margin-bottom: 22px; }
.performance-filter label { display: grid; gap: 6px; color: #4e5971; font-size: .86rem; font-weight: 700; }
.performance-filter input { height: 42px; padding: 0 10px; border: 1px solid #bac3d6; background: #fff; color: #141b39; }
.performance-filter button { min-height: 42px; padding: 0 18px; border: 0; background: #6050d6; color: #fff; font-weight: 700; }
.performance-metrics { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; }
.performance-metrics article { display: grid; align-content: start; gap: 7px; min-height: 116px; padding: 18px; border: 1px solid #dce2ee; background: #fff; }
.performance-metrics span,.performance-metrics small { color: #657089; font-size: .84rem; }
.performance-metrics strong { font-size: 1.8rem; line-height: 1; }
.performance-charts { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px; margin-top: 16px; }
.performance-chart-card { display: flex; flex-direction: column; min-width: 0; padding: 22px; border: 1px solid #dce2ee; background: #fff; }
.performance-chart-card h2 { margin: 0; font-size: 1.2rem; }
.chart-heading { min-height: 74px; }
.chart-heading p { margin: 6px 0 0; color: #657089; font-size: .86rem; }
.chart-visual { display: flex; align-items: center; flex: 1; min-height: 320px; }
.performance-chart-card > .chart-summary { margin: auto 0 0; padding-top: 12px; border-top: 1px solid #e4e8f1; color: #495672; font-size: .86rem; }
.chart-summary strong { color: #141b39; }
.single-skill { width: 100%; max-width: 420px; margin: auto; }
.single-skill-name { display: block; margin-bottom: 6px; color: #495672; font-weight: 700; }
.single-skill strong { display: block; margin-bottom: 18px; color: #141b39; font-size: clamp(2rem, 4vw, 2.8rem); line-height: 1; }
.single-skill strong small { margin-left: 4px; color: #657089; font-size: 1rem; font-weight: 500; }
.single-skill-track { height: 14px; overflow: hidden; background: #e9e9f5; }
.single-skill-track > span { display: block; height: 100%; background: #6654da; }
.single-skill-scale { display: flex; justify-content: space-between; margin-top: 6px; color: #657089; font-size: .78rem; }
.skill-summary { display: grid; gap: 8px; margin: auto 0 0; padding: 12px 0 0; border-top: 1px solid #e4e8f1; list-style: none; }
.skill-summary li { display: flex; justify-content: space-between; gap: 12px; color: #495672; font-size: .86rem; }
.skill-summary strong { color: #141b39; }
.performance-empty { padding: 24px; border: 1px solid #dce2ee; background: #fff; color: #657089; }
.performance-error { color: #a23949; }
@media(max-width:900px){.performance-charts{grid-template-columns:1fr}.performance-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:540px){.performance-metrics{grid-template-columns:1fr}.performance-filter label,.performance-filter input,.performance-filter button{width:100%}}
</style>
