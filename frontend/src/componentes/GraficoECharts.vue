<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";

echarts.use([BarChart, LineChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer]);

const props = defineProps<{ opcao: EChartsOption; descricao: string }>();
const elemento = ref<HTMLDivElement | null>(null);
let grafico: ReturnType<typeof echarts.init> | null = null;
let observador: ResizeObserver | null = null;

onMounted(() => {
  if (!elemento.value) return;
  grafico = echarts.init(elemento.value, null, { renderer: "svg" });
  grafico.setOption(props.opcao);
  observador = new ResizeObserver(() => grafico?.resize());
  observador.observe(elemento.value);
});
watch(() => props.opcao, (opcao) => grafico?.setOption(opcao, true));
onBeforeUnmount(() => {
  observador?.disconnect();
  grafico?.dispose();
});
</script>

<template>
  <div ref="elemento" class="ivis-chart" role="img" :aria-label="descricao" />
</template>

<style scoped>
.ivis-chart { width: 100%; height: 320px; }
</style>
