<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import PainelDesempenho from "../componentes/PainelDesempenho.vue";
import { listarCapacidadeInstituicao, type CapacidadeInstitucional } from "../servicos/instituicao";
import { indicadoresDaTurma, type FiltroIndicadores } from "../servicos/indicadores";

const capacidades = ref<CapacidadeInstitucional[]>([]);
const contratoId = ref("");
const erro = ref("");
const carregar = computed(() => (filtro: FiltroIndicadores) => indicadoresDaTurma({ ...filtro, contratoId: contratoId.value || undefined }));

onMounted(async () => {
  try { capacidades.value = await listarCapacidadeInstituicao(); }
  catch { erro.value = "Não foi possível carregar os filtros de turma."; }
});
</script>

<template>
  <main class="indicators-page">
    <RouterLink class="back-link" to="/instituicao">← Voltar à instituição</RouterLink>
    <header class="indicators-heading">
      <span>GESTÃO INSTITUCIONAL</span>
      <h1>Indicadores da turma</h1>
      <p>Participação, frequência e desempenho dos alunos vinculados.</p>
    </header>
    <label class="cohort-filter">
      <span>Turma</span>
      <select v-model="contratoId">
        <option value="">Todos os alunos</option>
        <option v-for="(capacidade, indice) in capacidades" :key="capacidade.contratoId" :value="capacidade.contratoId">Turma {{ indice + 1 }}</option>
      </select>
    </label>
    <p v-if="erro" role="alert">{{ erro }}</p>
    <PainelDesempenho :carregar="carregar" mostrar-alunos />
  </main>
</template>

<style scoped>
.indicators-page { max-width: 1320px; margin: 0 auto; padding: 40px 24px 72px; color: #141b39; }
.back-link { color: #6050d6; font-weight: 700; }
.indicators-heading { margin: 28px 0 24px; }
.indicators-heading span { color: #6050d6; font-size: .82rem; font-weight: 800; letter-spacing: .07em; }
.indicators-heading h1 { margin: 8px 0; font-size: clamp(2rem,3vw,2.7rem); }
.indicators-heading p { margin: 0; color: #657089; }
.cohort-filter { display: grid; gap: 8px; width: min(100%,320px); margin-bottom: 18px; padding: 14px; border: 1px solid #dfe3ee; background: #fff; color: #4e5971; font-size: .86rem; font-weight: 700; }
.cohort-filter:focus-within { border-color: #6757df; }
.cohort-filter select { width: 100%; height: 42px; padding: 0 10px; border: 1px solid #bac3d6; background: #fff; color: #141b39; }
@media(max-width:600px){.indicators-page{padding:28px 16px 48px}}
</style>
