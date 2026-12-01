<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  Building2,
  Eye,
  EyeOff,
  RefreshCw,
  UserPlus,
  UserRoundX,
  Users,
} from "lucide-vue-next";
import { useEstadoSessao } from "../estados/estadoSessao";
import { obterTokenCsrf } from "../servicos/perfilAluno";
import RequisitosSenha from "../componentes/RequisitosSenha.vue";
import { senhaValida } from "../validacao/senha";
import { telefoneValido } from "../validacao/telefone";
import {
  cadastrarEVincularAluno,
  listarAlunosInstituicao,
  listarCapacidadeInstituicao,
  removerAlunoVinculado,
  vincularAluno,
  type AlunoVinculado,
  type CapacidadeInstitucional,
} from "../servicos/instituicao";

const sessao = useEstadoSessao();
const alunos = ref<AlunoVinculado[]>([]);
const capacidades = ref<CapacidadeInstitucional[]>([]);
const emailAluno = ref("");
const novoAluno = ref({
  nome: "",
  email: "",
  cpf: "",
  telefone: "",
  endereco: "",
  senha: "",
  confirmarSenha: "",
});
const mostrarSenhaAluno = ref(false);
const mostrarConfirmacaoAluno = ref(false);
const carregando = ref(true);
const processando = ref(false);
const erro = ref("");
const sucesso = ref("");
const vagasTotais = computed(() => capacidades.value.some((item) => item.quantidadeVagas === null)
  ? null : capacidades.value.reduce((soma, item) => soma + (item.quantidadeVagas ?? 0), 0));
const vagasUsadas = computed(() => capacidades.value.reduce((soma, item) => soma + item.vagasUtilizadas, 0));
const vagasLivres = computed(() => capacidades.value.some((item) => item.vagasDisponiveis === null)
  ? null : capacidades.value.reduce((soma, item) => soma + (item.vagasDisponiveis ?? 0), 0));
const haVagas = computed(() => vagasLivres.value === null || vagasLivres.value > 0);
const contratoId = computed(() => capacidades.value[0]?.contratoId ?? "");

async function carregar() {
  carregando.value = true;
  erro.value = "";
  try {
    const [lista, capacidade] = await Promise.all([
      listarAlunosInstituicao(),
      listarCapacidadeInstituicao(),
    ]);
    alunos.value = lista;
    capacidades.value = capacidade;
  } catch {
    erro.value = "Não foi possível carregar a gestão da instituição. Atualize a sessão e tente novamente.";
  } finally {
    carregando.value = false;
  }
}

async function adicionarAluno() {
  if (!contratoId.value || !emailAluno.value.trim()) return;
  processando.value = true;
  erro.value = "";
  sucesso.value = "";
  try {
    const csrf = await obterTokenCsrf();
    const resultado = await vincularAluno(emailAluno.value.trim(), contratoId.value, csrf);
    alunos.value.unshift(resultado.vinculo);
    capacidades.value = capacidades.value.map((item) => item.contratoId === resultado.capacidade.contratoId ? resultado.capacidade : item);
    emailAluno.value = "";
    sucesso.value = "Aluno vinculado ao plano da instituição.";
  } catch (falha) {
    const resposta = (falha as { response?: { data?: { mensagem?: string } } }).response;
    erro.value = resposta?.data?.mensagem ?? "Não foi possível vincular o aluno. Confira o e-mail e as vagas disponíveis.";
  } finally {
    processando.value = false;
  }
}

async function cadastrarAluno() {
  if (!contratoId.value || !haVagas.value) return;
  erro.value = "";
  sucesso.value = "";
  if (!telefoneValido(novoAluno.value.telefone)) {
    erro.value = "Informe um telefone válido com DDD (fixo ou celular).";
    return;
  }
  if (!senhaValida(novoAluno.value.senha)) {
    erro.value = "A senha do aluno ainda não atende a todos os requisitos informados.";
    return;
  }
  if (novoAluno.value.senha !== novoAluno.value.confirmarSenha) {
    erro.value = "As senhas não coincidem. Confira e tente novamente.";
    return;
  }
  processando.value = true;
  try {
    const csrf = await obterTokenCsrf();
    const resultado = await cadastrarEVincularAluno(
      {
        contratoId: contratoId.value,
        nome: novoAluno.value.nome.trim(),
        email: novoAluno.value.email.trim(),
        cpf: novoAluno.value.cpf,
        telefone: novoAluno.value.telefone,
        endereco: novoAluno.value.endereco,
        senha: novoAluno.value.senha,
      },
      csrf,
    );
    alunos.value.unshift(resultado.vinculacao.vinculo);
    capacidades.value = capacidades.value.map((item) =>
      item.contratoId === resultado.vinculacao.capacidade.contratoId
        ? resultado.vinculacao.capacidade
        : item,
    );
    novoAluno.value = {
      nome: "",
      email: "",
      cpf: "",
      telefone: "",
      endereco: "",
      senha: "",
      confirmarSenha: "",
    };
    sucesso.value = "Conta criada e aluno vinculado ao plano da instituição.";
  } catch (falha) {
    const resposta = (falha as { response?: { data?: { mensagem?: string } } }).response;
    erro.value = resposta?.data?.mensagem ?? "Não foi possível cadastrar e vincular o aluno.";
  } finally {
    processando.value = false;
  }
}

async function removerAluno(aluno: AlunoVinculado) {
  processando.value = true;
  erro.value = "";
  sucesso.value = "";
  try {
    const csrf = await obterTokenCsrf();
    await removerAlunoVinculado(aluno.id, csrf);
    alunos.value = alunos.value.filter((item) => item.id !== aluno.id);
    await carregarCapacidade();
    sucesso.value = `${aluno.nomeAluno} foi removido do plano institucional.`;
  } catch (falha) {
    const resposta = (falha as { response?: { data?: { mensagem?: string } } }).response;
    erro.value = resposta?.data?.mensagem ?? "Não foi possível remover o aluno.";
  } finally {
    processando.value = false;
  }
}

async function carregarCapacidade() {
  capacidades.value = await listarCapacidadeInstituicao();
}

onMounted(carregar);
</script>

<template>
  <section class="institution-page">
    <header class="institution-heading">
      <div>
        <span class="institution-kicker">ÁREA DA INSTITUIÇÃO</span>
        <h1>{{ sessao.conta?.nome }}</h1>
        <p>Acompanhe a turma e gerencie os alunos vinculados.</p>
      </div>
      <div class="institution-admin"><Building2 :size="18" /><span><small>Responsável</small><strong>{{ sessao.conta?.nomeResponsavel || sessao.conta?.nome }}</strong></span></div>
    </header>

    <div class="institution-stats">
      <article><Users :size="20" /><span>Alunos vinculados<strong>{{ alunos.length }}</strong></span></article>
      <article><Building2 :size="20" /><span>Vagas de alunos <strong>{{ vagasTotais ?? "Ilimitadas" }}</strong></span></article>
      <article><UserPlus :size="20" /><span>Vagas disponíveis<strong>{{ vagasLivres ?? "Ilimitadas" }}</strong></span></article>
    </div>

    <RouterLink class="institution-insights" to="/instituicao/indicadores">
      <div><span>DESEMPENHO DA TURMA</span><strong>Explore os indicadores da instituição</strong><small>Participação, frequência de treinos, habilidades e evolução no período.</small></div>
      <span aria-hidden="true">Ver indicadores →</span>
    </RouterLink>

    <section class="institution-card">
      <header><div><h2>Alunos participantes</h2><p>Selecione um aluno para editar a conta e consultar seu desempenho.</p></div><button type="button" class="institution-refresh" :disabled="carregando" @click="carregar"><RefreshCw :size="16" /> Atualizar</button></header>
      <p v-if="erro" class="institution-alert error" role="alert">{{ erro }}</p>
      <p v-if="sucesso" class="institution-alert success" role="status">{{ sucesso }}</p>
      <div v-if="carregando" class="institution-empty">Carregando os alunos vinculados...</div>
      <div v-else-if="alunos.length" class="institution-table-wrap">
        <table><thead><tr><th>Aluno</th><th>E-mail</th><th>Vinculado em</th><th><span class="visually-hidden">Ações</span></th></tr></thead>
          <tbody><tr v-for="aluno in alunos" :key="aluno.id"><td><RouterLink class="institution-student-link" :to="`/instituicao/alunos/${aluno.id}`">{{ aluno.nomeAluno }} →</RouterLink></td><td>{{ aluno.emailAluno }}</td><td>{{ new Date(aluno.vinculadoEm).toLocaleDateString('pt-BR') }}</td><td><button type="button" class="institution-remove" :disabled="processando" :aria-label="`Remover ${aluno.nomeAluno}`" @click="removerAluno(aluno)"><UserRoundX :size="16" /> Remover</button></td></tr></tbody>
        </table>
      </div>
      <div v-else-if="contratoId" class="institution-empty">Ainda não há alunos neste plano. Use uma das opções abaixo para adicionar o primeiro aluno.</div>
    </section>

    <section class="institution-management">
      <div class="institution-management-heading"><span>GERENCIAR ACESSOS</span><h2>Adicionar alunos</h2><p>Escolha uma opção para incluir alunos no plano institucional.</p></div>
      <details v-if="contratoId" class="institution-option">
        <summary>Vincular uma conta existente <span aria-hidden="true">+</span></summary>
      <form v-if="contratoId" class="institution-add-form" @submit.prevent="adicionarAluno">
        <label for="email-aluno">E-mail da conta do aluno</label>
        <div><input id="email-aluno" v-model="emailAluno" type="email" autocomplete="email" placeholder="aluno@exemplo.com" required /><button type="submit" :disabled="processando || !haVagas"><UserPlus :size="16" /> {{ processando ? "Salvando..." : "Vincular aluno" }}</button></div>
        <small>{{ vagasUsadas }} {{ vagasTotais === null ? "alunos vinculados, sem limite de vagas." : `de ${vagasTotais} vagas ocupadas. Remover um aluno libera uma vaga.` }}</small>
      </form>
      </details>
      <details v-if="contratoId" class="institution-option">
        <summary>Cadastrar novo aluno <span aria-hidden="true">+</span></summary>
      <form v-if="contratoId" class="institution-register-form" @submit.prevent="cadastrarAluno">
        <div class="institution-register-heading"><h3>Cadastrar novo aluno</h3><p>Crie a conta com os dados do aluno. O vínculo será feito com esta instituição.</p></div>
        <div class="institution-register-grid">
          <label>Nome completo<input v-model="novoAluno.nome" autocomplete="name" maxlength="160" required /></label>
          <label>E-mail<input v-model="novoAluno.email" type="email" autocomplete="email" maxlength="254" required /></label>
          <label>CPF<input v-model="novoAluno.cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required /></label>
          <label>Telefone<input v-model="novoAluno.telefone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" required /><small v-if="novoAluno.telefone && !telefoneValido(novoAluno.telefone)" class="text-danger">Informe um telefone com DDD válido.</small></label>
          <label class="institution-register-wide">Endereço<input v-model="novoAluno.endereco" autocomplete="street-address" maxlength="500" required /></label>
          <label>
            Senha
            <div class="password-field">
              <input
                v-model="novoAluno.senha"
                :type="mostrarSenhaAluno ? 'text' : 'password'"
                autocomplete="new-password"
                minlength="8"
                maxlength="128"
                aria-describedby="requisitos-senha-aluno"
                required
              />
              <button
                class="password-toggle"
                type="button"
                :aria-label="mostrarSenhaAluno ? 'Ocultar senha' : 'Mostrar senha'"
                :aria-pressed="mostrarSenhaAluno"
                @click="mostrarSenhaAluno = !mostrarSenhaAluno"
              >
                <EyeOff v-if="mostrarSenhaAluno" :size="18" aria-hidden="true" />
                <Eye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
          </label>
          <label>
            Confirmar senha
            <div class="password-field">
              <input
                v-model="novoAluno.confirmarSenha"
                :type="mostrarConfirmacaoAluno ? 'text' : 'password'"
                autocomplete="new-password"
                minlength="8"
                maxlength="128"
                required
              />
              <button
                class="password-toggle"
                type="button"
                :aria-label="
                  mostrarConfirmacaoAluno ? 'Ocultar senha' : 'Mostrar senha'
                "
                :aria-pressed="mostrarConfirmacaoAluno"
                @click="mostrarConfirmacaoAluno = !mostrarConfirmacaoAluno"
              >
                <EyeOff
                  v-if="mostrarConfirmacaoAluno"
                  :size="18"
                  aria-hidden="true"
                />
                <Eye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
          </label>
        </div>
        <RequisitosSenha id="requisitos-senha-aluno" :senha="novoAluno.senha" />
        <button type="submit" :disabled="processando || !haVagas"><UserPlus :size="16" /> {{ processando ? "Salvando..." : "Cadastrar e vincular" }}</button>
      </form>
      </details>
      <p v-else class="institution-empty">Nenhum plano institucional ativo foi encontrado. Contrate um plano para liberar as vagas para seus alunos.</p>
    </section>
  </section>
</template>

<style scoped>
.institution-page{max-width:1180px;margin:0 auto;padding:20px 0 48px;color:#282936}.institution-heading{display:flex;justify-content:space-between;align-items:end;gap:24px;margin:10px 0 26px}.institution-kicker{color:#6555dc;font-size:11px;font-weight:700;letter-spacing:1.2px}.institution-heading h1{margin:7px 0;color:#292a35;font:700 28px Manrope,sans-serif}.institution-heading p{margin:0;color:#707284;font-size:14px}.institution-admin{display:flex;align-items:center;gap:10px;padding:13px 16px;border:1px solid #e4e4ed;background:#fff}.institution-admin span{display:grid;gap:3px}.institution-admin small{color:#777988;font-size:11px}.institution-admin strong{font-size:13px}.institution-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:20px}.institution-stats article{display:flex;align-items:center;gap:13px;padding:18px;border:1px solid #e4e4ed;background:#fff;color:#6655dc}.institution-stats span{display:grid;gap:4px;color:#707284;font-size:12px}.institution-stats strong{color:#22232f;font-size:22px}.institution-card{border:1px solid #e4e4ed;background:#fff}.institution-card>header{display:flex;justify-content:space-between;align-items:center;padding:20px 22px;border-bottom:1px solid #ededf2}.institution-card h2{margin:0;color:#292a35;font:700 18px Manrope,sans-serif}.institution-card header p{margin:5px 0 0;color:#777988;font-size:12px}.institution-refresh,.institution-remove{display:inline-flex;align-items:center;gap:7px;border:1px solid #dedde9;background:#fff;padding:9px 12px;color:#5144bf;font-size:12px;font-weight:600}.institution-add-form{display:grid;gap:8px;padding:18px 22px;border-bottom:1px solid #ededf2}.institution-add-form label{font-size:12px;font-weight:700}.institution-add-form>div{display:flex;gap:9px}.institution-add-form input{flex:1;min-width:0;height:42px;padding:0 12px;border:1px solid #dcdce7}.institution-add-form button,.institution-register-form>button{display:inline-flex;align-items:center;gap:7px;padding:0 15px;border:0;background:#604fe0;color:#fff;font-weight:600}.institution-add-form button:disabled,.institution-register-form>button:disabled{opacity:.55}.institution-add-form small{color:#777988;font-size:11px}.institution-register-form{display:grid;gap:14px;padding:20px 22px;border-bottom:1px solid #ededf2;background:#fbfbfe}.institution-register-heading h3{margin:0;color:#292a35;font:700 15px Manrope,sans-serif}.institution-register-heading p{margin:5px 0 0;color:#777988;font-size:12px}.institution-register-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.institution-register-grid label{display:grid;gap:6px;color:#444552;font-size:12px;font-weight:700}.institution-register-grid input{min-width:0;height:40px;padding:0 11px;border:1px solid #dcdce7;background:#fff;font:400 13px sans-serif}.institution-register-wide{grid-column:1/-1}.institution-register-form>button{justify-self:start;height:40px}.institution-table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:14px 18px;border-bottom:1px solid #ededf2;font-size:12px}th{color:#777988;font-weight:600}td{color:#383946}.institution-remove{color:#a13b49}.institution-empty{padding:22px;color:#777988;font-size:13px}.institution-alert{margin:14px 22px;padding:11px 13px;font-size:12px}.institution-alert.error{background:#fff0f0;color:#a13b49}.institution-alert.success{background:#ecf8ef;color:#287a49}@media(max-width:700px){.institution-heading{align-items:flex-start;flex-direction:column}.institution-stats{grid-template-columns:1fr}.institution-card>header{align-items:flex-start;gap:12px;flex-direction:column}.institution-add-form>div{align-items:stretch;flex-direction:column}.institution-add-form button{justify-content:center;height:42px}.institution-register-grid{grid-template-columns:1fr}.institution-register-wide{grid-column:auto}.institution-register-form>button{width:100%;justify-content:center}}
.institution-register-grid .password-field input{padding-right:50px}
  .institution-page input:not([type="radio"]):not([type="checkbox"]) {
    background: #fff;
    border: 1px solid #9298a7;
    color: #292a35;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  .institution-page input:not([type="radio"]):not([type="checkbox"]):hover {
    border-color: #687084;
  }

  .institution-page input:not([type="radio"]):not([type="checkbox"]):focus {
    border-color: #6757df;
    box-shadow: 0 0 0 0.2rem #6757df1b;
    outline: 0;
  }
  .institution-page { max-width: 1320px; padding: 44px 24px 72px; color: #141b39; }
  .institution-heading { align-items: center; }
  .institution-heading h1 { font-size: clamp(2rem, 3vw, 2.7rem); color: #141b39; }
  .institution-heading p { font-size: .95rem; }
  .institution-stats article { min-height: 116px; padding: 23px; }
  .institution-stats span { font-size: .86rem; }
  .institution-stats strong { font-size: 2rem; color: #141b39; }
  .institution-insights { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 24px; padding: 22px 26px; border: 1px solid #dce2ee; border-left: 4px solid #6050d6; background: #fff; color: #141b39; text-decoration: none; }
  .institution-insights div { display: grid; gap: 5px; }
  .institution-insights div span,.institution-management-heading span { color: #6050d6; font-size: .8rem; font-weight: 800; letter-spacing: .07em; }
  .institution-insights strong { font-size: 1.15rem; }
  .institution-insights small { color: #657089; font-size: .86rem; }
  .institution-insights > span { white-space: nowrap; color: #6050d6; font-weight: 700; }
  .institution-student-link { color: #5144bf; font-weight: 700; text-decoration: none; }
  .institution-student-link:hover { text-decoration: underline; }
  .institution-card > header { padding: 24px 26px; }
  .institution-card h2,.institution-management-heading h2 { color: #141b39; font-size: 1.35rem; }
  .institution-card header p { font-size: .88rem; }
  th,td { padding: 18px 24px; font-size: .88rem; }
  .institution-management { margin-top: 34px; }
  .institution-management-heading { margin-bottom: 18px; }
  .institution-management-heading h2 { margin: 7px 0; }
  .institution-management-heading p { margin: 0; color: #657089; }
  .institution-option { margin-bottom: 10px; border: 1px solid #dce2ee; background: #fff; }
  .institution-option summary { display: flex; justify-content: space-between; align-items: center; padding: 18px 22px; color: #141b39; font-weight: 700; cursor: pointer; list-style: none; }
  .institution-option summary::-webkit-details-marker { display: none; }
  .institution-option summary span { color: #6050d6; font-size: 1.4rem; line-height: 1; }
  .institution-option[open] summary span { transform: rotate(45deg); }
  .institution-add-form,.institution-register-form { border-top: 1px solid #dce2ee; border-bottom: 0; background: #fff; }
  @media(max-width:700px){.institution-page{padding:28px 16px 48px}.institution-insights{align-items:flex-start;flex-direction:column}}
</style>
