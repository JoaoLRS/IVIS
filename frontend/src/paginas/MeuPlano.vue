<script setup lang="ts">
import { onMounted, ref } from "vue";
import {
  ArrowRight,
  BadgeCheck,
  CircleHelp,
  GraduationCap,
  RefreshCw,
} from "lucide-vue-next";
import { clienteHttp } from "../servicos/clienteHttp";

interface Plano {
  contratoId: string;
  nomePlano: string;
  origemAcesso: string;
  expiraEm: string | null;
  beneficios: string[];
  condicoesTitular: {
    quantidadeVagas: number | null;
    precoCentavosContratado: number;
    moeda: string;
  } | null;
}

const planos = ref<Plano[]>([]);
const carregando = ref(true);
const erro = ref("");

async function carregar() {
  carregando.value = true;
  erro.value = "";
  try {
    planos.value = (await clienteHttp.get<{ planos: Plano[] }>("/v1/conta/plano")).data.planos;
  } catch {
    erro.value = "Não foi possível consultar seu plano. Tente novamente.";
  } finally {
    carregando.value = false;
  }
}

function formatarValidade(expiraEm: string | null) {
  if (!expiraEm) return "Sem data de expiração";
  return new Date(expiraEm).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function acessoInstitucional(plano: Plano) {
  return plano.origemAcesso === "VINCULO_INSTITUCIONAL";
}

onMounted(carregar);
</script>

<template>
  <main class="my-plan-page">
    <RouterLink to="/inicio" class="plan-back">← Voltar ao início</RouterLink>
    <header class="plan-page-heading">
      <span>Seu acesso</span>
      <h1>Meu plano</h1>
      <p>Consulte a validade e os benefícios do acesso à sua área de treinamento.</p>
    </header>

    <section v-if="carregando" class="plan-message-card" role="status">
      <span class="plan-message-icon"><RefreshCw :size="20" /></span>
      <div>
        <h2>Consultando seu plano</h2>
        <p>Estamos buscando as informações do seu acesso.</p>
      </div>
    </section>

    <section v-else-if="erro" class="plan-message-card plan-message-card--error" role="alert">
      <span class="plan-message-icon"><CircleHelp :size="20" /></span>
      <div class="plan-message-copy">
        <h2>Não foi possível carregar seu plano</h2>
        <p>{{ erro }}</p>
        <button class="btn btn-primary plan-retry-button" type="button" @click="carregar">
          <RefreshCw :size="15" /> Tentar novamente
        </button>
      </div>
    </section>

    <section v-else-if="!planos.length" class="plan-message-card plan-message-card--empty">
      <span class="plan-message-icon"><GraduationCap :size="22" /></span>
      <div class="plan-message-copy">
        <span class="plan-card-kicker">Acesso IVIS</span>
        <h2>Nenhum plano vigente</h2>
        <p>Escolha uma modalidade para liberar seus treinamentos e acompanhar seu desenvolvimento.</p>
        <RouterLink class="plan-action-link" to="/planos">
          Consultar ofertas <ArrowRight :size="16" />
        </RouterLink>
      </div>
    </section>

    <div v-else class="plan-list">
      <article v-for="plano in planos" :key="plano.contratoId" class="plan-access-card">
        <header class="plan-access-header">
          <div class="plan-access-identity">
            <div>
              <span class="plan-access-label">{{ acessoInstitucional(plano) ? "Acesso institucional" : "Acesso individual" }}</span>
              <h2>{{ plano.nomePlano }}</h2>
              <p>{{ acessoInstitucional(plano) ? "Acesso por vínculo institucional" : "Plano próprio" }}</p>
            </div>
          </div>
          <span class="plan-status"><BadgeCheck :size="15" /> Vigente</span>
        </header>

        <div class="plan-details-grid">
          <section class="plan-detail-tile">
            <div>
              <span class="plan-detail-label">Validade</span>
              <strong>{{ formatarValidade(plano.expiraEm) }}</strong>
            </div>
          </section>
          <section v-if="plano.condicoesTitular" class="plan-detail-tile">
            <div>
              <span class="plan-detail-label">Vagas de alunos </span>
              <strong>{{ plano.condicoesTitular.quantidadeVagas ?? "Ilimitadas" }}</strong>
            </div>
          </section>
          <section class="plan-detail-tile">
            <div>
              <span class="plan-detail-label">Modalidade</span>
              <strong>{{ acessoInstitucional(plano) ? "Institucional" : "Individual" }}</strong>
            </div>
          </section>
        </div>

        <section class="plan-benefits">
          <header>
            <h3>Benefícios do plano</h3>
          </header>
          <ul v-if="plano.beneficios.length">
            <li v-for="beneficio in plano.beneficios" :key="beneficio">
              <BadgeCheck :size="16" aria-hidden="true" />
              <span>{{ beneficio }}</span>
            </li>
          </ul>
          <p v-else class="plan-no-benefits">Consulte a instituição responsável para conhecer os benefícios disponíveis.</p>
        </section>
      </article>
    </div>
  </main>
</template>

<style scoped>
.my-plan-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 28px 28px 80px;
  color: #141b39;
}

.plan-back {
  color: #5d4fd1;
  font-size: 1rem;
  font-weight: 700;
  text-decoration: none;
}

.plan-back:hover,
.plan-action-link:hover {
  text-decoration: underline;
}

.plan-back:focus-visible,
.plan-action-link:focus-visible,
.plan-retry-button:focus-visible {
  outline: 3px solid #aaa1f4;
  outline-offset: 3px;
}

.plan-page-heading {
  margin: 28px 0 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e0e4ed;
}

.plan-page-heading > span {
  color: #5d4fd1;
  font-size: 1rem;
  font-weight: 800;
}

.plan-page-heading h1 {
  margin: 10px 0 8px;
  font-size: clamp(1.9rem, 3vw, 2.5rem);
  line-height: 1.15;
  letter-spacing: -.025em;
}

.plan-page-heading p {
  margin: 0;
  color: #657089;
  line-height: 1.6;
}

.plan-list {
  display: grid;
  gap: 18px;
}

.plan-access-card,
.plan-message-card {
  border: 1px solid #dfe3ee;
  background: #fff;
}

.plan-access-card {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(300px, .85fr);
  grid-template-rows: auto 1fr;
  border-top: 4px solid #5d50d6;
}

.plan-access-header {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 28px 32px 20px;
}

.plan-access-identity {
  min-width: 0;
}

.plan-access-label,
.plan-card-kicker {
  display: block;
  margin-bottom: 9px;
  color: #5143c8;
  font-size: .88rem;
  font-weight: 800;
}

.plan-access-header h2,
.plan-message-card h2 {
  margin: 0;
  color: #141b39;
  font-size: 1.55rem;
  line-height: 1.25;
}

.plan-access-header p,
.plan-message-card p {
  margin: 9px 0 0;
  color: #657089;
  line-height: 1.6;
}

.plan-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: none;
  padding: 8px 11px;
  border: 1px solid #cce8d7;
  background: #f0faf4;
  color: #247447;
  font-size: .82rem;
  font-weight: 700;
}

.plan-details-grid {
  grid-column: 1;
  grid-row: 2;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 24px;
  align-content: start;
  padding: 0 32px 28px;
}

.plan-detail-tile {
  min-width: 0;
  padding: 17px 0 0;
  border-top: 1px solid #e5e7f0;
}

.plan-detail-tile > div {
  display: grid;
  gap: 6px;
}

.plan-detail-label {
  color: #657089;
  font-size: .84rem;
}

.plan-detail-tile strong {
  overflow-wrap: anywhere;
  color: #141b39;
  font-size: 1rem;
  line-height: 1.4;
}

.plan-benefits {
  grid-column: 2;
  grid-row: 1 / span 2;
  padding: 30px 32px;
  border-left: 1px solid #e5e7f0;
}

.plan-benefits h3 {
  margin: 0 0 18px;
  color: #141b39;
  font-size: 1.2rem;
}

.plan-benefits ul {
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.plan-benefits li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: #45516c;
  line-height: 1.55;
}

.plan-benefits li svg {
  flex: 0 0 16px;
  margin-top: 3px;
  color: #36946a;
}

.plan-no-benefits {
  color: #657089;
  line-height: 1.6;
}

.plan-message-card {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 28px 32px;
}

.plan-message-icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  place-items: center;
  background: #f5f3ff;
  color: #5d50d6;
}

.plan-message-card--error .plan-message-icon {
  background: #fff1f1;
  color: #a23949;
}

.plan-message-copy {
  max-width: 660px;
}

.plan-retry-button,
.plan-action-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.plan-action-link {
  color: #5849c9;
  font-weight: 700;
  text-decoration: none;
}

@media (max-width: 900px) {
  .plan-access-card {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
  }

  .plan-access-header,
  .plan-details-grid,
  .plan-benefits {
    grid-column: 1;
    grid-row: auto;
  }

  .plan-benefits {
    border-left: 0;
    border-top: 1px solid #e5e7f0;
  }
}

@media (max-width: 600px) {
  .my-plan-page {
    padding: 22px 16px 60px;
  }

  .plan-access-header,
  .plan-benefits,
  .plan-message-card {
    padding: 23px 20px;
  }

  .plan-access-header {
    flex-wrap: wrap;
  }

  .plan-details-grid {
    grid-template-columns: 1fr;
    padding: 0 20px 23px;
  }
}
</style>
