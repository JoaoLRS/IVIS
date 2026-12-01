<script setup lang="ts">
import PainelDesempenho from "../componentes/PainelDesempenho.vue";
import { meusIndicadores } from "../servicos/indicadores";
</script>

<template>
  <main class="indicators-page">
    <header class="indicators-heading">
      <span>SEU DESENVOLVIMENTO</span>
      <h1>Meu desempenho</h1>
      <p>Acompanhe seus treinos e desafios avaliados ao longo do tempo.</p>
      <RouterLink to="/metas" class="indicators-goals-link">Ver metas por habilidade →</RouterLink>
    </header>
    <PainelDesempenho :carregar="meusIndicadores" />
  </main>
</template>

<style scoped>
.indicators-page { max-width: 1320px; margin: 0 auto; padding: 44px 24px 72px; }
.indicators-heading { margin-bottom: 30px; color: #141b39; }
.indicators-heading span { color: #6050d6; font-size: .82rem; font-weight: 800; letter-spacing: .07em; }
.indicators-heading h1 { margin: 8px 0; font-size: clamp(2rem,3vw,2.7rem); }
.indicators-heading p { margin: 0; color: #657089; }
.indicators-goals-link { display: inline-block; margin-top: 14px; color: #5948ce; font-weight: 700; }
@media(max-width:600px){.indicators-page{padding:28px 16px 48px}}
</style>
