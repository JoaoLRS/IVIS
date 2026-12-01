<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Eye, EyeOff } from "lucide-vue-next";
import { RouterLink, useRoute } from "vue-router";
import PainelDesempenho from "../componentes/PainelDesempenho.vue";
import RequisitosSenha from "../componentes/RequisitosSenha.vue";
import { obterTokenCsrf } from "../servicos/perfilAluno";
import { atualizarAlunoInstitucional, buscarAlunoInstitucional } from "../servicos/instituicao";
import { indicadoresDoAluno, type FiltroIndicadores } from "../servicos/indicadores";
import { senhaValida } from "../validacao/senha";
import { telefoneValido } from "../validacao/telefone";

const vinculoId = String(useRoute().params.id);
const nome = ref("");
const email = ref("");
const cpf = ref("");
const telefone = ref("");
const endereco = ref("");
const novaSenha = ref("");
const confirmarSenha = ref("");
const mostrarNovaSenha = ref(false);
const mostrarConfirmacaoSenha = ref(false);
const carregando = ref(true);
const salvando = ref(false);
const erro = ref("");
const sucesso = ref("");

onMounted(async () => {
  try {
    const aluno = await buscarAlunoInstitucional(vinculoId);
    nome.value = aluno.nome;
    email.value = aluno.email;
    cpf.value = aluno.cpf ?? "";
    telefone.value = aluno.telefone ?? "";
    endereco.value = aluno.endereco ?? "";
  } catch { erro.value = "Aluno não encontrado ou sem vínculo ativo com esta instituição."; }
  finally { carregando.value = false; }
});

async function salvar() {
  erro.value = "";
  sucesso.value = "";
  if (!telefoneValido(telefone.value)) { erro.value = "Informe um telefone válido com DDD."; return; }
  if (novaSenha.value && !senhaValida(novaSenha.value)) { erro.value = "A nova senha não atende aos requisitos."; return; }
  if (novaSenha.value !== confirmarSenha.value) { erro.value = "As senhas não coincidem."; return; }
  salvando.value = true;
  try {
    const csrf = await obterTokenCsrf();
    const aluno = await atualizarAlunoInstitucional(vinculoId, {
      nome: nome.value.trim(), email: email.value.trim(), cpf: cpf.value,
      telefone: telefone.value, endereco: endereco.value,
      novaSenha: novaSenha.value || null,
    }, csrf);
    nome.value = aluno.nome;
    email.value = aluno.email;
    novaSenha.value = "";
    confirmarSenha.value = "";
    sucesso.value = "Dados salvos. Se a senha foi alterada, as sessões do aluno foram encerradas.";
  } catch (falha) {
    erro.value = (falha as { response?: { data?: { mensagem?: string } } }).response?.data?.mensagem ?? "Não foi possível salvar os dados do aluno.";
  } finally { salvando.value = false; }
}

const carregarIndicadores = (filtro: FiltroIndicadores) => indicadoresDoAluno(vinculoId, filtro);
</script>

<template>
  <main class="student-page">
    <RouterLink class="back-link" to="/instituicao">← Voltar aos alunos</RouterLink>
    <header class="student-heading">
      <span>GESTÃO INSTITUCIONAL</span>
      <h1>{{ nome || "Dados do aluno" }}</h1>
      <p>Atualize a conta e acompanhe o desempenho deste aluno.</p>
    </header>
    <p v-if="carregando">Carregando aluno...</p>
    <p v-if="erro" class="alert-error" role="alert">{{ erro }}</p>
    <p v-if="sucesso" class="alert-success" role="status">{{ sucesso }}</p>
    <template v-if="!carregando && nome">
      <section class="student-card">
        <header><h2>Dados da conta</h2><p>O aluno usará o novo e-mail para entrar após a alteração.</p></header>
        <form class="student-form" @submit.prevent="salvar">
          <label>Nome completo<input v-model="nome" autocomplete="name" maxlength="160" required /></label>
          <label>E-mail<input v-model="email" type="email" autocomplete="email" maxlength="254" required /></label>
          <label>CPF<input v-model="cpf" maxlength="14" inputmode="numeric" required /></label>
          <label>Telefone<input v-model="telefone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" required /></label>
          <label class="wide">Endereço<input v-model="endereco" autocomplete="street-address" maxlength="500" required /></label>
          <div class="wide password-heading"><h3>Alterar senha</h3><p>Opcional. Uma nova senha encerra as sessões atuais do aluno.</p></div>
          <label>
            Nova senha
            <div class="password-field student-password-field">
              <input
                v-model="novaSenha"
                :type="mostrarNovaSenha ? 'text' : 'password'"
                autocomplete="new-password"
                minlength="8"
                maxlength="128"
              />
              <button
                class="password-toggle student-password-toggle"
                type="button"
                :aria-label="mostrarNovaSenha ? 'Ocultar senha' : 'Mostrar senha'"
                :aria-pressed="mostrarNovaSenha"
                @click="mostrarNovaSenha = !mostrarNovaSenha"
              >
                <EyeOff v-if="mostrarNovaSenha" :size="18" aria-hidden="true" />
                <Eye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
          </label>
          <label>
            Confirmar nova senha
            <div class="password-field student-password-field">
              <input
                v-model="confirmarSenha"
                :type="mostrarConfirmacaoSenha ? 'text' : 'password'"
                autocomplete="new-password"
                minlength="8"
                maxlength="128"
              />
              <button
                class="password-toggle student-password-toggle"
                type="button"
                :aria-label="
                  mostrarConfirmacaoSenha ? 'Ocultar senha' : 'Mostrar senha'
                "
                :aria-pressed="mostrarConfirmacaoSenha"
                @click="mostrarConfirmacaoSenha = !mostrarConfirmacaoSenha"
              >
                <EyeOff
                  v-if="mostrarConfirmacaoSenha"
                  :size="18"
                  aria-hidden="true"
                />
                <Eye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
          </label>
          <RequisitosSenha v-if="novaSenha" id="requisitos-senha-aluno-edicao" class="wide" :senha="novaSenha" />
          <div class="wide form-actions"><button type="submit" :disabled="salvando">{{ salvando ? "Salvando..." : "Salvar alterações" }}</button></div>
        </form>
      </section>
      <section class="performance-section">
        <h2>Desempenho do aluno</h2>
        <p>Resultados de treinos e desafios avaliados.</p>
        <PainelDesempenho :carregar="carregarIndicadores" />
      </section>
    </template>
  </main>
</template>

<style scoped>
.student-page { max-width: 1320px; margin: 0 auto; padding: 40px 24px 72px; color: #141b39; }
.back-link { color: #6050d6; font-weight: 700; }
.student-heading { margin: 28px 0 26px; }
.student-heading span { color: #6050d6; font-size: .82rem; font-weight: 800; letter-spacing: .07em; }
.student-heading h1 { margin: 8px 0; font-size: clamp(2rem,3vw,2.7rem); }
.student-heading p,.student-card header p,.password-heading p,.performance-section > p { margin: 0; color: #657089; }
.student-card { border: 1px solid #dce2ee; background: #fff; }
.student-card header { padding: 22px 26px; border-bottom: 1px solid #dce2ee; }
.student-card h2,.performance-section h2 { margin: 0 0 6px; font-size: 1.35rem; }
.student-form { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 20px; padding: 26px; }
.student-form label { display: grid; gap: 7px; font-weight: 700; font-size: .88rem; }
.student-form input { width: 100%; height: 44px; padding: 0 12px; border: 1px solid #aeb8cc; background: #fff; color: #141b39; }
.student-form .student-password-field { position: relative; width: 100%; }
.student-form .student-password-field > input { display: block; padding-right: 50px; }
.student-form .student-password-toggle { position: absolute; top: 50%; right: 7px; width: 38px; height: 38px; display: grid; place-items: center; padding: 0; transform: translateY(-50%); border: 0; background: transparent; color: #606575; cursor: pointer; }
.student-form .student-password-toggle:hover { color: #292a35; }
.student-form .student-password-toggle:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; border-radius: 4px; }
.student-form input:focus { outline: 2px solid #6654da; outline-offset: 1px; }
.wide { grid-column: 1/-1; }
.password-heading { padding-top: 16px; border-top: 1px solid #dce2ee; }
.password-heading h3 { margin: 0 0 5px; font-size: 1.05rem; }
.form-actions { display: flex; justify-content: flex-end; }
.form-actions button { min-height: 44px; padding: 0 20px; border: 0; background: #6050d6; color: #fff; font-weight: 700; }
.form-actions button:disabled { opacity: .55; }
.performance-section { margin-top: 38px; }
.performance-section > p { margin-bottom: 20px; }
.alert-error,.alert-success { padding: 12px 16px; }
.alert-error { background: #fff0f0; color: #a23949; }
.alert-success { background: #edf8f1; color: #20764d; }
@media(max-width:680px){.student-page{padding:28px 16px 48px}.student-form{grid-template-columns:1fr;padding:18px}.form-actions button{width:100%}}
</style>
