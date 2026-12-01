<script setup lang="ts">
import { ArrowUpRight, Check, CheckCircle2, Clock3 } from "lucide-vue-next";
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useEstadoAplicacao } from "../estados/estadoAplicacao";
import CabecalhoPagina from "../componentes/CabecalhoPagina.vue";
const roteador = useRouter();
const rota = useRoute();
const estado = useEstadoAplicacao();
const treino = computed(() => {
  const indice = Number(rota.query.indice);
  return Number.isInteger(indice) && indice >= 0
    ? estado.historico[indice]
    : (estado.feedbackAtual ?? estado.historico[0]);
});
const avaliacoesPorPergunta = computed(
  () => treino.value?.avaliacoesPorPergunta ?? [],
);
const artefatoFeedback = /\*\*\s*note\s*:|json de sa[ií]da|[a-zà-ÿ0-9]+(?:_[a-zà-ÿ0-9]+){2,}/i;
function itensValidos(itens: string[]) {
  return itens.map((item) => item.trim()).filter((item) =>
    item.length > 0 && !["N/A", "NA", "N.D.", "-"].includes(item.toUpperCase())
    && !/^[)\]}]/.test(item) && !artefatoFeedback.test(item));
}
const pontosFortes = computed(() => itensValidos(
  treino.value?.pontosFortesItens ?? (treino.value?.pontosFortes ? [treino.value.pontosFortes] : []),
));
const melhorias = computed(() => itensValidos(
  treino.value?.melhoriasItens ?? (treino.value?.melhorias ? [treino.value.melhorias] : []),
));
const temResumo = computed(() => pontosFortes.value.length > 0 || melhorias.value.length > 0);
const analisesPorPergunta = computed(() => treino.value?.analisesPorPergunta ?? []);
const respostasCorretas = computed(() => analisesPorPergunta.value.filter(
  (item) => item.situacao === "CORRETA",
));
const respostasARevisar = computed(() => analisesPorPergunta.value.filter(
  (item) => ["PARCIAL", "INCORRETA", "NAO_RESPONDIDA"].includes(item.situacao),
));
const analiseLegada = computed(() => !analisesPorPergunta.value.length
  || analisesPorPergunta.value.every((item) => item.situacao === "SEM_ANALISE"));
const nomesCriterios = {
  CORRECAO_TECNICA: "Correção técnica",
  COMPLETUDE: "Completude",
  CLAREZA: "Clareza",
};
const descricoesCriterios = {
  CORRECAO_TECNICA: "Adequação técnica ao contexto fornecido",
  COMPLETUDE: "Cobertura do que a pergunta solicita",
  CLAREZA: "Organização e compreensão do raciocínio",
};
function confiancaEmPortugues(nivel?: "BAIXA" | "MEDIA" | "ALTA") {
  return { BAIXA: "Baixa", MEDIA: "Média", ALTA: "Alta" }[nivel ?? "BAIXA"];
}
</script>

<template>
  <CabecalhoPagina
    titulo="Feedback da entrevista"
    :descricao="treino ? `${treino.titulo} · ${treino.contexto}` : 'Consulte o resultado do seu último treino.'"
  />
  <div class="feedback-page">
    <h2 class="feedback-section-title">Como foi sua entrevista</h2>
    <div class="feedback-overview">
      <section class="feedback-score-panel" aria-label="Pontuação da entrevista">
        <span class="feedback-panel-label">Pontuação</span>
        <div class="score-ring" :style="{ '--score': `${treino?.nota ?? 0}%` }">
          <div><strong>{{ treino?.nota ?? "—" }}</strong><small>de 100 pontos</small></div>
        </div>
        <p v-if="treino">Perguntas sem resposta recebem zero. Use a nota junto das orientações ao lado.</p>
        <p v-else>Conclua um treino para ver sua pontuação.</p>
      </section>

      <section class="feedback-summary-panel" aria-label="Resumo da entrevista">
        <div v-if="temResumo" class="feedback-summary-sections">
          <div class="feedback-summary-group">
            <h3><span class="point-icon"><Check :size="17" /></span> Pontos fortes</h3>
            <ul v-if="pontosFortes.length">
              <li v-for="(ponto, indice) in pontosFortes" :key="indice">{{ ponto }}</li>
            </ul>
            <p v-else>Não foi possível identificar pontos fortes com segurança neste treino.</p>
          </div>
          <div class="feedback-summary-group improvement">
            <h3><span class="point-icon"><ArrowUpRight :size="17" /></span> Próximos passos</h3>
            <ul v-if="melhorias.length">
              <li v-for="(ponto, indice) in melhorias" :key="indice">{{ ponto }}</li>
            </ul>
            <p v-else>Revise as perguntas e pratique respostas com exemplos concretos.</p>
          </div>
        </div>
        <p v-else class="feedback-summary-empty">O resumo desta avaliação não ficou disponível. Você pode consultar a pontuação e fazer outro treino.</p>
        <div v-if="treino" class="feedback-meta">
          <span><Clock3 :size="16" /> {{ treino.duracao }}</span>
          <span><CheckCircle2 :size="16" /> {{ treino.contexto }}</span>
        </div>
      </section>
    </div>
    <div v-if="treino" class="feedback-answer-grid">
      <section class="feedback-answer-card feedback-answer-card-correct">
        <h2><Check :size="19" /> Respostas corretas</h2>
        <p class="feedback-answer-intro">Perguntas em que sua resposta atendeu aos critérios técnicos e de completude.</p>
        <div v-if="respostasCorretas.length" class="feedback-answer-list">
          <article v-for="item in respostasCorretas" :key="item.numero">
            <strong>Pergunta {{ item.numero }}</strong>
            <p>{{ item.pergunta }}</p>
            <p v-if="item.explicacao" class="feedback-answer-explanation">{{ item.explicacao }}</p>
          </article>
        </div>
        <p v-else class="feedback-answer-empty">{{ analiseLegada
          ? 'O detalhamento por pergunta não foi registrado neste treino.'
          : 'Nenhuma resposta foi classificada como correta neste treino.' }}</p>
      </section>

      <section class="feedback-answer-card feedback-answer-card-review">
        <h2><ArrowUpRight :size="19" /> Respostas a revisar</h2>
        <p class="feedback-answer-intro">Compare sua resposta com o que era esperado em cada pergunta.</p>
        <div v-if="respostasARevisar.length" class="feedback-answer-list">
          <article v-for="item in respostasARevisar" :key="item.numero">
            <strong>Pergunta {{ item.numero }} · {{ item.situacao === 'PARCIAL' ? 'Parcialmente correta'
              : item.situacao === 'NAO_RESPONDIDA' ? 'Não respondida' : 'Incorreta' }}</strong>
            <p>{{ item.pergunta }}</p>
            <details v-if="item.resposta" class="feedback-original-answer">
              <summary>Ver sua resposta</summary>
              <p>{{ item.resposta }}</p>
            </details>
            <p v-else class="feedback-original-answer">Você não enviou uma resposta para esta pergunta.</p>
            <div class="feedback-reference-answer">
              <strong>Resposta esperada</strong>
              <p>{{ item.respostaEsperada || 'A resposta de referência não está disponível para esta pergunta.' }}</p>
            </div>
            <p v-if="item.explicacao" class="feedback-answer-explanation">{{ item.explicacao }}</p>
          </article>
        </div>
        <p v-else class="feedback-answer-empty">{{ analiseLegada
          ? 'O detalhamento por pergunta não foi registrado neste treino.'
          : 'Não há respostas para revisar neste treino.' }}</p>
      </section>
    </div>
    <section v-if="treino?.nivelConfianca || treino?.limitacoes" class="card mt-3">
      <div class="card-body">
        <h2 class="feedback-detail-title">Confiança e limites da avaliação</h2>
        <div class="feedback-confidence">
          <strong v-if="treino.nivelConfianca">Confiança indicada: {{ confiancaEmPortugues(treino.nivelConfianca) }}</strong>
          <p v-if="treino.limitacoes">{{ treino.limitacoes }}</p>
        </div>
      </div>
    </section>
  <section
    v-if="avaliacoesPorPergunta.length"
    class="card mt-3"
  >
    <div class="card-body">
      <div class="eyebrow">RUBRICA POR PERGUNTA</div>
      <p class="feedback-disclaimer">
        Os trechos mostram o que a IA considerou; não comprovam, por si só, que
        a análise técnica está correta.
      </p>
      <article
        v-for="avaliacao in avaliacoesPorPergunta"
        :key="avaliacao.numero"
        class="question-review"
      >
        <h3>Pergunta {{ avaliacao.numero }}</h3>
        <p class="question-review-prompt">{{ avaliacao.pergunta }}</p>
        <template v-if="avaliacao.criterios.length">
          <div
            v-for="criterio in avaliacao.criterios"
            :key="criterio.criterio"
            class="criterion-review"
          >
            <div class="criterion-review-heading">
              <strong>{{ nomesCriterios[criterio.criterio] }}</strong>
              <span>{{ criterio.nota }}/5</span>
            </div>
            <small>{{ descricoesCriterios[criterio.criterio] }}</small>
            <p>{{ criterio.justificativa }}</p>
            <blockquote v-if="criterio.trechoResposta">
              “{{ criterio.trechoResposta }}”
            </blockquote>
            <small v-else>Sem trecho citado da resposta.</small>
          </div>
        </template>
        <p v-else class="feedback-disclaimer">
          Os critérios desta pergunta não estão disponíveis neste resultado.
        </p>
        <div class="feedback-confidence">
          <strong>Confiança indicada: {{ confiancaEmPortugues(avaliacao.nivelConfianca) }}</strong>
          <p>{{ avaliacao.limitacao }}</p>
        </div>
      </article>
    </div>
  </section>
  <div class="feedback-actions d-flex justify-content-start gap-2 mt-4">
    <button
      class="btn btn-outline-secondary"
      @click="roteador.push('/historico')"
    >
      Ver histórico</button
    ><button class="btn btn-primary" @click="roteador.push('/treinos')">
      Fazer outro treino
    </button>
  </div>
  </div>
</template>
