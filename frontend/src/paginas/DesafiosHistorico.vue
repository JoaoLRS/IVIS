<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { listarHistoricoDesafios, type HistoricoDesafio } from "../servicos/desafios";

const historico = ref<HistoricoDesafio[]>([]);
const carregando = ref(true);
const erro = ref("");
const melhorPontuacao = computed(() => historico.value.reduce((maior, item) => Math.max(maior, item.pontos ?? 0), 0));
const dataFormatada = (data: string) => data.split("-").reverse().join("/");
function situacaoTexto(situacao: HistoricoDesafio["situacao"]) {
  if (situacao === "EM_ANDAMENTO") return "Em andamento";
  if (situacao === "EM_AVALIACAO" || situacao === "PROCESSANDO") return "Em avaliação";
  return "Avaliação indisponível";
}
onMounted(async () => {
  try { historico.value = await listarHistoricoDesafios(); }
  catch { erro.value = "Não foi possível carregar seus desafios anteriores."; }
  finally { carregando.value = false; }
});
</script>

<template>
  <main class="history-wrap">
    <RouterLink to="/inicio" class="history-back">← Voltar ao início</RouterLink>
    <header class="history-head">
      <div><span>Seu progresso</span><h1>Histórico de desafios</h1><p>Revise suas soluções e acompanhe as pontuações anteriores.</p></div>
      <div v-if="historico.length" class="history-summary">
        <div><strong>{{ historico.length }}</strong><span>{{ historico.length === 1 ? 'tentativa' : 'tentativas' }}</span></div>
        <div><strong>{{ melhorPontuacao }}</strong><span>melhor pontuação</span></div>
      </div>
    </header>
    <p v-if="carregando" class="history-message">Carregando histórico...</p>
    <p v-else-if="erro" role="alert" class="history-message history-error">{{ erro }}</p>
    <div v-else-if="!historico.length" class="history-empty">Você ainda não iniciou um desafio diário. <RouterLink to="/inicio">Ver desafios de hoje →</RouterLink></div>
    <section v-else class="history-list" aria-label="Tentativas anteriores">
      <div class="history-list-heading"><h2>Suas tentativas</h2><span>Pontuação</span></div>
      <RouterLink v-for="item in historico" :key="item.tentativaId" class="history-item" :to="`/desafios/${item.tecnologia}/tentativas/${item.tentativaId}`">
        <span class="history-date">{{ dataFormatada(item.data) }}</span>
        <span class="history-main"><small>{{ item.tecnologia.toUpperCase() }}</small><strong>{{ item.titulo }}</strong></span>
        <span class="history-score">{{ item.pontos === null ? situacaoTexto(item.situacao) : `${item.pontos} pontos` }}</span>
        <span class="history-arrow" aria-hidden="true">→</span>
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.history-wrap{max-width:1200px;margin:0 auto;padding:28px 28px 80px;color:#141b39}
.history-back{color:#5d4fd1;text-decoration:none;font-weight:700;font-size:1rem}
.history-back:hover{text-decoration:underline}
.history-back:focus-visible,.history-item:focus-visible,.history-empty a:focus-visible{outline:3px solid #aaa1f4;outline-offset:3px}
.history-head{display:flex;align-items:end;justify-content:space-between;gap:32px;margin:28px 0 22px;padding-bottom:24px;border-bottom:1px solid #e0e4ed}
.history-head>div:first-child>span{color:#5d4fd1;font-size:1rem;font-weight:800}
.history-head h1{font-size:clamp(1.9rem,3vw,2.5rem);line-height:1.15;margin:10px 0 8px;letter-spacing:-.025em}
.history-head p{color:#657089;line-height:1.6;margin:0}
.history-summary{display:flex;gap:0;flex:none;border:1px solid #e0e4ed;background:#fff}
.history-summary>div{display:flex;flex-direction:column;gap:3px;padding:15px 22px;min-width:150px}
.history-summary>div+div{border-left:1px solid #e0e4ed}
.history-summary strong{font-size:1.5rem;line-height:1.1}
.history-summary span{color:#657089;font-size:.8rem;font-weight:500}
.history-list{border:1px solid #dfe3ee;background:#fff}
.history-list-heading{display:flex;justify-content:space-between;align-items:baseline;gap:20px;padding:18px 24px;border-bottom:1px solid #e0e4ed}
.history-list-heading h2{font-size:1.1rem;margin:0}.history-list-heading span{color:#657089;font-size:.8rem}
.history-item{display:grid;grid-template-columns:120px minmax(0,1fr) auto 20px;align-items:center;gap:22px;padding:19px 24px;text-decoration:none;color:#131b39;border-bottom:1px solid #e9ebf2}
.history-item:last-child{border-bottom:0}.history-item:hover{background:#f8f7ff}
.history-date{font-size:.84rem;color:#657089;white-space:nowrap}
.history-main{display:flex;min-width:0;flex-direction:column;gap:4px}
.history-main small{color:#5d4fd1;font-size:.76rem;font-weight:800}
.history-main strong{font-size:1rem;overflow-wrap:anywhere}
.history-score{font-weight:800;white-space:nowrap}.history-arrow{font-size:1.2rem;color:#5d4fd1}
.history-message,.history-empty{padding:28px;border:1px solid #dfe3ee;color:#657089;background:#fff;line-height:1.6}
.history-error{border-color:#e59a9a;color:#9a2020}.history-empty a{display:inline-block;color:#5143cc;font-weight:700;margin-left:6px}
@media(max-width:800px){.history-head{align-items:stretch;flex-direction:column;gap:20px}.history-summary{align-self:flex-start}.history-item{grid-template-columns:minmax(0,1fr) auto 20px;gap:8px 14px}.history-date{grid-column:1/-1}}
@media(max-width:600px){.history-wrap{padding:22px 16px 60px}.history-summary{width:100%}.history-summary>div{min-width:0;flex:1;padding:14px}.history-list-heading{padding:16px}.history-item{padding:17px 16px}.history-score{font-size:.85rem}}
</style>
