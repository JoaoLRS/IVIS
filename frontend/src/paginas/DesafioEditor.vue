<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { ArrowLeft, Check, Clock3, Send } from "lucide-vue-next";
import {
  consultarTentativa, enviarSolucao, salvarCodigo, tentarAvaliacaoNovamente,
  type TentativaDesafio,
} from "../servicos/desafios";

const route = useRoute();
const id = String(route.params.id ?? "");
const tentativa = ref<TentativaDesafio | null>(null);
const codigo = ref("");
const erro = ref("");
const salvando = ref(false);
const enviando = ref(false);
const agora = ref(Date.now());
let ultimoSalvo = "";
let salvamento: Promise<void> | null = null;
let relogio: ReturnType<typeof setInterval> | null = null;
let atualizador: ReturnType<typeof setInterval> | null = null;

const segundosRestantes = computed(() => tentativa.value
  ? Math.max(0, Math.ceil((new Date(tentativa.value.prazoEm).getTime() - agora.value) / 1000)) : 0);
const tempo = computed(() => `${String(Math.floor(segundosRestantes.value / 60)).padStart(2, "0")}:${String(segundosRestantes.value % 60).padStart(2, "0")}`);
const editavel = computed(() => tentativa.value?.situacao === "EM_ANDAMENTO" && segundosRestantes.value > 0);
const pendente = computed(() => tentativa.value && ["EM_AVALIACAO", "PROCESSANDO"].includes(tentativa.value.situacao));
const nomesCriterios: Record<string, string> = {
  ESTRATEGIA: "Estratégia",
  IMPLEMENTACAO: "Implementação",
  CONTRATO: "Contrato",
  CASOS_LIMITE: "Casos limite",
  LOGICA: "Lógica",
};
const nomeCriterio = (nome: string) => nomesCriterios[nome] ?? nome.replaceAll("_", " ");

async function carregar() {
  try {
    const atual = await consultarTentativa(id);
    tentativa.value = atual;
    codigo.value = atual.codigo;
    ultimoSalvo = atual.codigo;
  } catch { erro.value = "Não foi possível carregar a tentativa."; }
}

async function salvarPendente(): Promise<void> {
  if (!editavel.value || !tentativa.value) return;
  if (salvamento) {
    await salvamento;
    if (codigo.value !== ultimoSalvo) await salvarPendente();
    return;
  }
  if (codigo.value === ultimoSalvo) return;
  const trecho = codigo.value;
  salvando.value = true;
  salvamento = (async () => {
    try {
      const atualizado = await salvarCodigo(id, tentativa.value!.revisao, trecho);
      if (tentativa.value) tentativa.value.revisao = atualizado.revisao;
      ultimoSalvo = trecho;
      erro.value = "";
    } catch {
      erro.value = "Não foi possível salvar o código. Verifique a conexão antes de enviar.";
      throw new Error("Falha ao salvar código");
    } finally { salvando.value = false; salvamento = null; }
  })();
  await salvamento;
}

async function enviar() {
  if (!tentativa.value || enviando.value) return;
  enviando.value = true;
  erro.value = "";
  try {
    await salvarPendente();
    tentativa.value = await enviarSolucao(id);
  } catch { erro.value ||= "Não foi possível enviar. Seu código salvo permanece na tentativa."; }
  finally { enviando.value = false; }
}

async function atualizar() {
  if (!tentativa.value || tentativa.value.situacao === "CONCLUIDO") return;
  try {
    const atual = await consultarTentativa(id);
    if (atual.situacao !== "EM_ANDAMENTO") tentativa.value = atual;
  } catch { /* A próxima atualização pode recuperar a conexão. */ }
}

async function reavaliar() {
  try { tentativa.value = await tentarAvaliacaoNovamente(id); erro.value = ""; }
  catch { erro.value = "Não foi possível solicitar nova avaliação agora."; }
}

function inserirTab(evento: KeyboardEvent) {
  if (evento.key !== "Tab") return;
  evento.preventDefault();
  const campo = evento.target as HTMLTextAreaElement;
  const inicio = campo.selectionStart;
  codigo.value = codigo.value.slice(0, inicio) + "    " + codigo.value.slice(campo.selectionEnd);
  requestAnimationFrame(() => { campo.selectionStart = campo.selectionEnd = inicio + 4; });
}

function aoOcultar() { if (document.hidden) void salvarPendente().catch(() => undefined); }

onMounted(async () => {
  await carregar();
  relogio = setInterval(() => { agora.value = Date.now(); }, 500);
  atualizador = setInterval(() => {
    void atualizar();
    if (editavel.value) void salvarPendente().catch(() => undefined);
  }, 4000);
  document.addEventListener("visibilitychange", aoOcultar);
});
onBeforeUnmount(() => {
  if (relogio) clearInterval(relogio);
  if (atualizador) clearInterval(atualizador);
  document.removeEventListener("visibilitychange", aoOcultar);
  if (editavel.value) void salvarPendente().catch(() => undefined);
});
</script>

<template>
  <main class="challenge-wrap">
    <RouterLink :to="`/desafios/${tentativa?.tecnologia ?? route.params.tecnologia}`" class="challenge-back"><ArrowLeft :size="17" /> Sobre o desafio</RouterLink>
    <p v-if="!tentativa && !erro">Carregando desafio...</p>
    <p v-if="erro" class="challenge-error" role="alert">{{ erro }}</p>
    <template v-if="tentativa">
      <header class="challenge-head">
        <div><span>Desafio de hoje · {{ tentativa.tecnologia.toUpperCase() }}</span><h1>{{ tentativa.titulo }}</h1></div>
        <div v-if="tentativa.situacao === 'EM_ANDAMENTO'" class="challenge-timer" :class="{ urgent: segundosRestantes < 120 }"><Clock3 :size="20" /> {{ tempo }}</div>
        <strong v-else class="challenge-status">{{ tentativa.situacao === 'CONCLUIDO' ? 'Concluído' : tentativa.situacao === 'FALHA_TECNICA' ? 'Avaliação indisponível' : 'Em avaliação' }}</strong>
      </header>
      <section v-if="tentativa.situacao === 'CONCLUIDO'" class="challenge-panel challenge-result">
        <div class="challenge-result-head">
          <div><span>RESULTADO DO DESAFIO</span><h2>Como foi sua solução</h2></div>
          <div class="challenge-total"><strong>{{ tentativa.pontos }}</strong><span>de 300 pontos</span></div>
        </div>
        <div class="challenge-metrics">
          <div><span>Acerto avaliado pela IA</span><strong>{{ tentativa.notaBase }}%</strong></div>
          <div><span>Bônus de tempo</span><strong>{{ tentativa.multiplicador }}×</strong></div>
          <div><span>Tempo de envio</span><strong>{{ tentativa.enviadaEm ? Math.min(20, Math.ceil((new Date(tentativa.enviadaEm).getTime() - new Date(tentativa.iniciadaEm).getTime()) / 60000)) : 20 }} min</strong></div>
        </div>
        <p class="challenge-feedback">{{ tentativa.feedback }}</p>
        <div class="challenge-criteria">
          <article v-for="item in tentativa.criterios" :key="item.nome">
            <div class="challenge-criterion-head"><Check :size="16" /><strong>{{ nomeCriterio(item.nome) }}</strong><b>{{ item.nota }}%</b></div>
            <div class="challenge-criterion-track" aria-hidden="true"><span :style="{ width: `${item.nota}%` }"></span></div>
            <p>{{ item.justificativa }}</p>
          </article>
        </div>
        <RouterLink class="challenge-return" :to="`/desafios/${tentativa.tecnologia}?ranking=hoje`">Ver ranking de hoje →</RouterLink>
      </section>
      <div class="challenge-grid" :class="{ 'challenge-grid-complete': tentativa.situacao === 'CONCLUIDO' }">
        <section class="challenge-panel challenge-statement">
          <h2>Problema</h2>
          <p>{{ tentativa.enunciado }}</p>
          <h3>Exemplos</h3><pre>{{ tentativa.exemplos }}</pre>
          <p class="challenge-tip">A IA avalia estratégia, implementação, contrato e casos limite. O tempo é registrado no envio.</p>
        </section>
        <section class="challenge-panel challenge-work">
          <div class="challenge-work-head"><h2>Sua solução</h2><span>{{ salvando ? 'Salvando...' : tentativa.situacao === 'CONCLUIDO' ? 'Código enviado' : codigo === ultimoSalvo ? 'Código salvo' : 'Alterações não salvas' }}</span></div>
          <label class="sr-only" for="desafio-codigo">Código da solução</label>
          <textarea id="desafio-codigo" v-model="codigo" :disabled="!editavel" spellcheck="false" autocapitalize="off" autocomplete="off" @keydown="inserirTab"></textarea>
          <div v-if="editavel" class="challenge-actions">
            <span>O prazo continua após sair desta página.</span>
            <button class="challenge-submit" :disabled="enviando || salvando || !codigo.trim()" @click="enviar">{{ enviando ? 'Enviando...' : 'Enviar solução' }} <Send :size="16" /></button>
          </div>
          <div v-else-if="pendente" class="challenge-pending">A IA está avaliando sua solução. Você pode sair desta página e voltar depois.</div>
          <div v-else-if="tentativa.situacao === 'FALHA_TECNICA'" class="challenge-pending">A avaliação não foi concluída por um problema técnico. Sua solução continua salva. <button @click="reavaliar">Tentar avaliação novamente</button></div>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
.challenge-wrap{max-width:1500px;margin:0 auto;padding:32px 28px 80px;color:#131b39}.challenge-back{display:inline-flex;align-items:center;gap:8px;color:#5b4ad3;text-decoration:none;font-weight:700}.challenge-head{display:flex;justify-content:space-between;align-items:center;gap:20px;margin:30px 0}.challenge-head span,.challenge-result-head span{font-size:.78rem;font-weight:800;letter-spacing:.1em;color:#5d50d6}.challenge-head h1{font-size:2rem;margin:6px 0}.challenge-timer{display:flex;align-items:center;gap:9px;border:1px solid #d9d3ff;background:#f5f3ff;color:#4d3cce;font-weight:800;font-size:1.2rem;padding:13px 18px}.challenge-timer.urgent{border-color:#efb1b1;background:#fff0f0;color:#bd3030}.challenge-status{color:#5445c9}.challenge-grid{display:grid;grid-template-columns:minmax(290px,.75fr) minmax(0,1.25fr);gap:18px;align-items:stretch}.challenge-panel{background:white;border:1px solid #dfe3ef;padding:26px}.challenge-panel h2{margin:0 0 18px;font-size:1.25rem}.challenge-statement p{line-height:1.7;white-space:pre-wrap}.challenge-statement h3{margin:27px 0 10px}.challenge-statement pre{white-space:pre-wrap;font:inherit;background:#f7f7fb;border-left:3px solid #6656dd;padding:15px;line-height:1.6}.challenge-tip{color:#606b85;font-size:.9rem;border-top:1px solid #e9eaf0;padding-top:20px}.challenge-work{display:flex;flex-direction:column;min-height:540px}.challenge-work-head{display:flex;justify-content:space-between;gap:15px}.challenge-work-head span{color:#66718a;font-size:.82rem}.challenge-work textarea{width:100%;flex:1;min-height:360px;resize:vertical;border:1px solid #ccd3e4;padding:17px;font:14px/1.55 Consolas,Monaco,monospace;color:#18213c;tab-size:4;outline:none}.challenge-work textarea:focus{border-color:#6758dc;box-shadow:0 0 0 2px #ebe8ff}.challenge-work textarea:disabled{background:#f9fafc}.challenge-actions{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:16px}.challenge-actions span{color:#66718a;font-size:.85rem}.challenge-submit{border:0;background:#5e50d7;color:white;padding:12px 17px;font-weight:800;display:inline-flex;align-items:center;gap:8px;cursor:pointer}.challenge-submit:disabled{opacity:.55;cursor:default}.challenge-pending{margin-top:20px;padding:18px;background:#f6f4ff;color:#4036a2;line-height:1.6}.challenge-pending button{border:1px solid #5e50d7;color:#5143bf;background:white;padding:9px 12px;cursor:pointer}.challenge-error{border:1px solid #e8a3a3;background:#fff1f1;color:#9d2222;padding:12px}.challenge-result{margin-top:20px}.challenge-result-head{display:flex;justify-content:space-between;gap:20px;align-items:center}.challenge-result-head strong{font-size:2.3rem}.challenge-result-head small{font-size:.8rem;color:#59647d}.challenge-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:22px 0}.challenge-metrics div{padding:16px;background:#f7f7fb;display:flex;flex-direction:column;gap:10px}.challenge-metrics span{color:#657088;font-size:.85rem}.challenge-metrics strong{font-size:1.4rem}.challenge-result>p{line-height:1.7}.challenge-criteria{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.challenge-criteria article{border:1px solid #e1e4ef;padding:16px}.challenge-criteria article>div{display:flex;align-items:center;gap:7px}.challenge-criteria b{margin-left:auto;color:#5545d1}.challenge-criteria p{color:#5d6983;line-height:1.55}.challenge-return{color:#5143cc;font-weight:800}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}@media(max-width:900px){.challenge-grid{grid-template-columns:1fr}.challenge-criteria{grid-template-columns:1fr}.challenge-wrap{padding:22px 15px 60px}}@media(max-width:600px){.challenge-metrics{grid-template-columns:1fr}.challenge-actions{flex-direction:column;align-items:stretch}}
.challenge-criteria{grid-template-columns:repeat(2,minmax(0,1fr))}
.challenge-criteria article{min-width:0}
@media(max-width:900px){.challenge-criteria{grid-template-columns:1fr}}
.challenge-wrap{max-width:1380px;padding:26px 28px 72px}
.challenge-back:hover,.challenge-return:hover{text-decoration:underline}
.challenge-back:focus-visible,.challenge-return:focus-visible,.challenge-submit:focus-visible{outline:3px solid #aaa1f4;outline-offset:3px}
.challenge-head{margin:20px 0 22px;padding-bottom:18px;border-bottom:1px solid #e2e5ee}
.challenge-head span{font-size:.86rem;letter-spacing:0;text-transform:none}
.challenge-head h1{font-size:clamp(1.8rem,2.5vw,2.25rem);line-height:1.2;margin:7px 0 0}
.challenge-status{display:inline-flex;align-items:center;border:1px solid #dcd7fa;background:#f7f5ff;padding:9px 13px;font-size:.86rem;white-space:nowrap}
.challenge-grid{grid-template-columns:minmax(280px,.85fr) minmax(0,1.35fr);align-items:start}
.challenge-panel{padding:27px 30px}
.challenge-statement h2,.challenge-work h2{font-size:1.15rem;margin:0 0 18px}
.challenge-statement h3{font-size:.96rem;margin:25px 0 10px}
.challenge-statement p{margin:0;line-height:1.65}
.challenge-statement pre{margin:0;background:#fff;border:1px solid #e0e3ee;border-left:3px solid #6656dd;overflow-wrap:anywhere}
.challenge-tip{font-size:.85rem;line-height:1.6;margin-top:24px!important}
.challenge-work{min-height:0}
.challenge-work-head{align-items:baseline}
.challenge-work-head span{white-space:nowrap}
.challenge-work textarea{flex:none;height:clamp(360px,50vh,600px);min-height:0;background:#fff;line-height:1.6}
.challenge-work textarea:disabled{background:#fff;color:#18213c;opacity:1}
.challenge-grid-complete .challenge-work textarea{height:300px}
.challenge-result{border-top:4px solid #5d50d6;margin:0 0 18px}
.challenge-result-head{align-items:end}
.challenge-result-head span{letter-spacing:.05em}
.challenge-result-head h2{font-size:1.5rem;margin:8px 0 0}
.challenge-total{display:flex;align-items:baseline;gap:9px;white-space:nowrap}
.challenge-total strong{font-size:2.7rem;line-height:1;letter-spacing:-.035em}
.challenge-total span{color:#606b84;font-size:.88rem;font-weight:600;letter-spacing:0}
.challenge-metrics{gap:0;border-top:1px solid #e3e6ef;border-bottom:1px solid #e3e6ef;margin:24px 0 18px}
.challenge-metrics div{background:#fff;padding:17px 20px;border-right:1px solid #e3e6ef;gap:6px}
.challenge-metrics div:first-child{padding-left:0}
.challenge-metrics div:last-child{border-right:0}
.challenge-metrics strong{font-size:1.4rem}
.challenge-feedback{line-height:1.65;color:#43506b;margin:0 0 20px;max-width:95ch}
.challenge-criteria{gap:12px;margin:0 0 20px}
.challenge-criteria article{padding:18px 20px;border-color:#dfe3ee;min-width:0}
.challenge-criterion-head{display:flex;align-items:center;gap:8px}
.challenge-criterion-head svg{color:#5d50d6;flex:none}
.challenge-criterion-head strong{font-size:.9rem}
.challenge-criteria b{margin-left:auto;white-space:nowrap}
.challenge-criterion-track{height:4px;background:#ecebf7;margin:14px 0 12px}
.challenge-criterion-track span{display:block;height:100%;background:#6656dd}
.challenge-criteria p{font-size:.86rem;line-height:1.6;margin:0;overflow-wrap:anywhere}
.challenge-return{display:inline-flex;margin-top:2px;font-size:.9rem}
@media(max-width:900px){.challenge-grid{grid-template-columns:1fr}.challenge-work textarea{height:400px}.challenge-grid-complete .challenge-work textarea{height:300px}}
@media(max-width:600px){.challenge-wrap{padding:20px 15px 56px}.challenge-head{align-items:flex-start}.challenge-panel{padding:22px 19px}.challenge-result-head{align-items:flex-start;flex-direction:column;gap:14px}.challenge-metrics{grid-template-columns:1fr}.challenge-metrics div,.challenge-metrics div:first-child{padding:12px 0;border-right:0;border-bottom:1px solid #e3e6ef}.challenge-metrics div:last-child{border-bottom:0}.challenge-work-head{gap:8px;flex-wrap:wrap}.challenge-actions{align-items:stretch}}
</style>
