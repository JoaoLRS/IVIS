<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, Clock3, Code2, Trophy } from "lucide-vue-next";
import { apresentarDesafio, iniciarDesafio, type ApresentacaoDesafio } from "../servicos/desafios";

const route = useRoute();
const router = useRouter();
const desafio = ref<ApresentacaoDesafio | null>(null);
const carregando = ref(true);
const iniciando = ref(false);
const erro = ref("");
const tipoRanking = ref<"geral" | "diario">(route.query.ranking === "hoje" ? "diario" : "geral");
const rankingExibido = computed(() => tipoRanking.value === "geral"
  ? desafio.value?.rankingGeral : desafio.value?.ranking);
const tecnologia = () => String(route.params.tecnologia ?? "");
const dataFormatada = (data: string) => data.split("-").reverse().join("/");

async function carregar() {
  carregando.value = true;
  erro.value = "";
  tipoRanking.value = route.query.ranking === "hoje" ? "diario" : "geral";
  try { desafio.value = await apresentarDesafio(tecnologia()); }
  catch { erro.value = "Não foi possível carregar o desafio. Tente novamente."; }
  finally { carregando.value = false; }
}

async function iniciar() {
  if (iniciando.value) return;
  iniciando.value = true;
  erro.value = "";
  try {
    const tentativa = await iniciarDesafio(tecnologia());
    await router.push(`/desafios/${encodeURIComponent(tecnologia())}/tentativas/${tentativa.id}`);
  } catch { erro.value = "Não foi possível iniciar ou retomar o desafio."; }
  finally { iniciando.value = false; }
}

onMounted(carregar);
watch(() => route.params.tecnologia, carregar);
</script>

<template>
  <main class="daily-wrap">
    <nav class="daily-navigation" aria-label="Navegação do desafio">
      <RouterLink to="/inicio" class="daily-back">← Voltar ao início</RouterLink>
      <RouterLink to="/desafios-historico" class="daily-back">Ver desafios anteriores →</RouterLink>
    </nav>
    <p v-if="carregando" class="daily-loading">Carregando desafio...</p>
    <div v-else-if="erro && !desafio" role="alert" class="daily-error">{{ erro }}</div>
    <template v-else-if="desafio">
      <header class="daily-hero">
        <div class="daily-hero-copy">
          <span class="daily-language"><Code2 :size="16" /> Desafio de hoje · {{ desafio.tecnologia.toUpperCase() }}</span>
          <h1>{{ desafio.titulo }}</h1>
          <p>Resolva um problema de programação em 20 minutos. A IA avalia o código e o tempo pode aumentar sua pontuação.</p>
        </div>
        <div class="daily-summary">
          <span class="daily-summary-label">Sua pontuação de hoje</span>
          <div v-if="desafio.pontos !== null" class="daily-score"><strong>{{ desafio.pontos }}</strong><span>de 300 pontos</span></div>
          <p v-else class="daily-score-pending">{{ desafio.situacao === 'DISPONIVEL' ? 'Pronto para começar' : 'Pontuação pendente' }}</p>
          <p class="daily-summary-note">{{ desafio.pontos === null ? 'Uma tentativa por tecnologia a cada dia.' : 'Resultado da sua tentativa de hoje.' }}</p>
          <p v-if="erro" class="daily-error" role="alert">{{ erro }}</p>
          <button v-if="desafio.situacao === 'DISPONIVEL' || desafio.situacao === 'EM_ANDAMENTO'" class="daily-primary" :disabled="iniciando" @click="iniciar">
            {{ desafio.situacao === 'EM_ANDAMENTO' ? 'Retomar desafio' : 'Iniciar desafio' }} <ArrowRight :size="17" />
          </button>
          <RouterLink v-else-if="desafio.tentativaId" class="daily-primary daily-link" :to="`/desafios/${desafio.tecnologia}/tentativas/${desafio.tentativaId}`">
            {{ desafio.situacao === 'CONCLUIDO' ? 'Ver resultado' : 'Ver avaliação' }} <ArrowRight :size="17" />
          </RouterLink>
        </div>
      </header>
      <div class="daily-content" :class="{ 'daily-content-single': !desafio.rankingGeral.disponivel }">
        <section class="daily-panel daily-guide">
          <div class="daily-section-heading">
            <h2>Como funciona</h2>
            <span>Uma tentativa · 20 minutos</span>
          </div>
          <p>O cronômetro começa ao clicar em <strong>Iniciar desafio</strong>. O enunciado e os exemplos aparecem depois disso. O prazo continua mesmo se você fechar a página.</p>
          <div class="daily-facts">
            <div><Clock3 :size="20" /><div><strong>20 minutos</strong><span>para escrever e enviar o código</span></div></div>
            <div><Trophy :size="20" /><div><strong>Até 300 pontos</strong><span>com nota técnica e bônus de tempo</span></div></div>
          </div>
          <div class="daily-bonus-heading">
            <h3>Bônus de velocidade</h3>
            <p>Disponível somente com nota técnica de pelo menos <strong>70%</strong>.</p>
          </div>
          <div class="daily-bonus" aria-label="Multiplicadores por tempo de envio">
            <div><span>Até 5 min</span><strong>3×</strong></div>
            <div><span>Até 10 min</span><strong>2×</strong></div>
            <div><span>Até 15 min</span><strong>1,5×</strong></div>
            <div><span>Até 20 min</span><strong>1×</strong></div>
          </div>
        </section>
        <aside v-if="desafio.rankingGeral.disponivel" class="daily-panel daily-ranking-panel">
          <div class="daily-section-heading daily-ranking-heading">
            <h2>Ranking da sua organização</h2>
          </div>
          <div class="daily-ranking-tabs" role="tablist" aria-label="Período do ranking">
            <button id="ranking-geral-tab" type="button" role="tab" aria-controls="ranking-posicoes" :aria-selected="tipoRanking === 'geral'" :class="{ active: tipoRanking === 'geral' }" @click="tipoRanking = 'geral'">Geral</button>
            <button id="ranking-diario-tab" type="button" role="tab" aria-controls="ranking-posicoes" :aria-selected="tipoRanking === 'diario'" :class="{ active: tipoRanking === 'diario' }" @click="tipoRanking = 'diario'">Hoje</button>
          </div>
          <div id="ranking-posicoes" role="tabpanel" :aria-labelledby="tipoRanking === 'geral' ? 'ranking-geral-tab' : 'ranking-diario-tab'">
            <p class="daily-ranking-description">{{ tipoRanking === 'geral'
              ? 'Pontos acumulados em todos os desafios da organização.'
              : `Resultados de ${desafio.tecnologia.toUpperCase()} em ${dataFormatada(desafio.data)}.` }}</p>
            <p v-if="!rankingExibido?.posicoes.length" class="daily-empty">{{ tipoRanking === 'geral' ? 'Ainda não há alunos no ranking.' : 'Ainda não há resultados avaliados hoje.' }}</p>
            <ol v-else class="daily-ranking">
              <li v-for="item in rankingExibido.posicoes" :key="`${item.posicao}-${item.nome}`" :class="{ 'daily-me': item.propria }">
                <span class="daily-rank-position">{{ item.posicao }}º</span>
                <span class="daily-rank-name">{{ item.nome }}<small v-if="item.propria">Você</small><small v-else-if="tipoRanking === 'geral' && item.desafiosConcluidos !== undefined">{{ item.desafiosConcluidos }} {{ item.desafiosConcluidos === 1 ? 'desafio' : 'desafios' }}</small></span>
                <strong>{{ item.pontos }} <small>pts</small></strong>
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </template>
  </main>
</template>

<style scoped>
.daily-wrap{max-width:1320px;margin:0 auto;padding:38px 28px 80px;color:#131b39}
.daily-navigation{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-bottom:28px}
.daily-back{color:#5148c9;text-decoration:none;font-weight:700;font-size:.9rem}
.daily-back:hover{text-decoration:underline}
.daily-back:focus-visible,.daily-primary:focus-visible{outline:3px solid #afa7fa;outline-offset:3px}
.daily-loading{padding:30px 0;color:#5b6680}
.daily-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,340px);gap:42px;align-items:center;background:#fff;border:1px solid #dfe3ef;border-top:4px solid #5d50d6;padding:34px 38px;margin-bottom:18px}
.daily-language{display:inline-flex;align-items:center;gap:9px;color:#5143c8;font-size:.86rem;font-weight:800}
.daily-hero h1{font-size:clamp(2rem,3.3vw,2.8rem);line-height:1.12;margin:15px 0 12px;letter-spacing:-.025em}
.daily-hero-copy>p{max-width:60ch;color:#55617a;line-height:1.65;margin:0}
.daily-summary{border-left:1px solid #e5e7f0;padding-left:32px}
.daily-summary-label{font-weight:700;color:#52607a;font-size:.88rem}
.daily-score{display:flex;align-items:baseline;gap:10px;margin:8px 0 2px}
.daily-score strong{font-size:3.5rem;line-height:1;letter-spacing:-.04em}
.daily-score span{font-size:.9rem;color:#68738d}
.daily-score-pending{font-size:1.2rem;font-weight:800;margin:12px 0 4px}
.daily-summary-note{font-size:.85rem;color:#66718a;margin:8px 0 0}
.daily-primary{border:0;background:#5d50d6;color:white;font-weight:800;padding:13px 18px;display:inline-flex;align-items:center;justify-content:space-between;gap:24px;cursor:pointer;margin-top:20px;min-width:190px}
.daily-primary:hover{background:#493bbd}.daily-primary:disabled{opacity:.6;cursor:wait}.daily-link{text-decoration:none}
.daily-content{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(280px,1fr);gap:18px;align-items:start}
.daily-content-single{grid-template-columns:1fr}
.daily-panel{border:1px solid #dfe3ef;background:#fff;padding:30px 32px}
.daily-section-heading{display:flex;justify-content:space-between;align-items:baseline;gap:16px;border-bottom:1px solid #e5e7f0;padding-bottom:17px;margin-bottom:20px}
.daily-section-heading h2{font-size:1.25rem;line-height:1.3;margin:0}.daily-section-heading>span{color:#69748d;font-size:.82rem;white-space:nowrap}
.daily-guide>p{color:#55617a;line-height:1.65;max-width:75ch;margin:0}
.daily-facts{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:25px 0 28px}
.daily-facts>div{display:flex;align-items:flex-start;gap:13px;border:1px solid #e5e7f0;padding:18px}
.daily-facts svg{flex:none;color:#5d50d6}.daily-facts>div>div{display:flex;flex-direction:column;gap:4px}
.daily-facts strong{font-size:.95rem}.daily-facts span{font-size:.83rem;color:#66718a;line-height:1.45}
.daily-bonus-heading h3{font-size:1rem;margin:0 0 5px}.daily-bonus-heading p{font-size:.87rem;color:#647089;margin:0;line-height:1.5}
.daily-bonus{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:1px solid #dedff0;margin-top:17px}
.daily-bonus>div{display:flex;flex-direction:column;gap:7px;padding:14px 16px;border-right:1px solid #dedff0}
.daily-bonus>div:last-child{border-right:0}.daily-bonus span{font-size:.8rem;color:#647089}.daily-bonus strong{font-size:1.2rem;color:#5143cc}
.daily-ranking-description{color:#66718a;font-size:.87rem;margin:0 0 18px}
.daily-ranking-tabs{display:flex;gap:6px;border-bottom:1px solid #e5e7f0;margin:-5px 0 20px}
.daily-ranking-tabs button{border:0;border-bottom:3px solid transparent;background:transparent;color:#66718a;font:inherit;font-size:.88rem;font-weight:700;padding:10px 16px;cursor:pointer}
.daily-ranking-tabs button.active{color:#5143c8;border-bottom-color:#5d50d6}
.daily-ranking-tabs button:focus-visible{outline:3px solid #afa7fa;outline-offset:2px}
.daily-empty{color:#647089;font-size:.9rem;padding:22px 0;margin:0}
.daily-ranking{list-style:none;padding:0;margin:0;max-height:450px;overflow:auto}
.daily-ranking li{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:10px;padding:12px 8px;border-bottom:1px solid #edf0f5;font-size:.88rem}
.daily-ranking li:last-child{border-bottom:0}.daily-rank-position{font-weight:800;color:#5d50d6}
.daily-rank-name{min-width:0;overflow-wrap:anywhere}.daily-rank-name small{display:block;color:#5143c8;font-size:.75rem;margin-top:2px}
.daily-ranking li>strong{white-space:nowrap}.daily-ranking li>strong small{font-weight:500;color:#67728b}
.daily-me{background:#f5f3ff}
.daily-error{padding:12px;border:1px solid #e59a9a;background:#fff2f2;color:#9a2020;margin-top:16px;line-height:1.4}
@media(max-width:900px){.daily-hero{grid-template-columns:1fr;gap:26px}.daily-summary{border-left:0;border-top:1px solid #e5e7f0;padding:22px 0 0}.daily-content{grid-template-columns:1fr}}
@media(max-width:600px){.daily-wrap{padding:24px 16px 60px}.daily-navigation{align-items:flex-start}.daily-hero,.daily-panel{padding:24px 20px}.daily-section-heading{flex-direction:column;gap:5px}.daily-facts{grid-template-columns:1fr;gap:10px}.daily-bonus{grid-template-columns:repeat(2,1fr)}.daily-bonus>div:nth-child(2){border-right:0}.daily-bonus>div:nth-child(-n+2){border-bottom:1px solid #dedff0}.daily-primary{width:100%}}
</style>
