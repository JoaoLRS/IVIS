<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { CheckCircle2, X } from "lucide-vue-next";
import { useEstadoAplicacao } from "../estados/estadoAplicacao";
import { useEstadoSessao } from "../estados/estadoSessao";
import { atualizarMinhaConta } from "../servicos/conta";
import { telefoneValido } from "../validacao/telefone";

const estado = useEstadoAplicacao();
const sessao = useEstadoSessao();
const nome = ref(sessao.conta?.nome ?? estado.nomeAluno);
const nomeResponsavel = ref(sessao.conta?.nomeResponsavel ?? "");
const email = ref(sessao.conta?.email ?? estado.emailAluno);
const cpf = ref(sessao.conta?.cpf ?? "");
const cnpj = ref(sessao.conta?.cnpj ?? "");
const telefone = ref(sessao.conta?.telefone ?? "");
const endereco = ref(sessao.conta?.endereco ?? "");
const mostrarConfirmacao = ref(false);
const erro = ref("");
let temporizadorConfirmacao: ReturnType<typeof setTimeout> | undefined;

const dadosAlterados = computed(() => {
  const conta = sessao.conta;
  if (!conta) return false;

  return (
    nome.value !== conta.nome ||
    email.value !== conta.email ||
    telefone.value !== (conta.telefone ?? "") ||
    endereco.value !== (conta.endereco ?? "") ||
    (conta.tipoConta === "INSTITUICAO"
      ? nomeResponsavel.value !== (conta.nomeResponsavel ?? "") ||
        cnpj.value !== (conta.cnpj ?? "")
      : cpf.value !== (conta.cpf ?? ""))
  );
});

function fecharConfirmacao() {
  mostrarConfirmacao.value = false;
  if (temporizadorConfirmacao) clearTimeout(temporizadorConfirmacao);
  temporizadorConfirmacao = undefined;
}

onBeforeUnmount(fecharConfirmacao);

watch(
  () => sessao.conta,
  (conta) => {
    if (!conta) return;
    nome.value = conta.nome;
    nomeResponsavel.value = conta.nomeResponsavel ?? "";
    email.value = conta.email;
    cpf.value = conta.cpf ?? "";
    cnpj.value = conta.cnpj ?? "";
    telefone.value = conta.telefone ?? "";
    endereco.value = conta.endereco ?? "";
  },
);

async function salvar() {
  if (!dadosAlterados.value) return;
  erro.value = "";
  fecharConfirmacao();
  if (!telefoneValido(telefone.value)) {
    erro.value = "Informe um telefone válido com DDD (fixo ou celular).";
    return;
  }
  try {
    const conta = await atualizarMinhaConta({
      email: email.value,
      telefone: telefone.value,
      endereco: endereco.value,
      ...(sessao.conta?.tipoConta === "INSTITUICAO"
        ? {
            nomeInstituicao: nome.value,
            nomeResponsavel: nomeResponsavel.value,
            cnpj: cnpj.value,
          }
        : { nome: nome.value, cpf: cpf.value }),
    });
    estado.atualizarDadosAluno({ nome: conta.nome, email: conta.email });
    sessao.conta = conta;
    nome.value = conta.nome;
    nomeResponsavel.value = conta.nomeResponsavel ?? "";
    email.value = conta.email;
    cpf.value = conta.cpf ?? "";
    cnpj.value = conta.cnpj ?? "";
    telefone.value = conta.telefone ?? "";
    endereco.value = conta.endereco ?? "";
    mostrarConfirmacao.value = true;
    temporizadorConfirmacao = setTimeout(fecharConfirmacao, 5000);
  } catch (falha) {
    const resposta = (falha as { response?: { data?: { mensagem?: string } } })
      .response;
    erro.value =
      resposta?.data?.mensagem ?? "Não foi possível salvar os dados da conta.";
  }
}
</script>

<template>
  <div class="account-page">
    <Transition name="account-toast">
      <div v-if="mostrarConfirmacao" class="account-toast-notice" role="status">
        <CheckCircle2 :size="20" aria-hidden="true" />
        <span>Dados atualizados.</span>
        <button
          type="button"
          aria-label="Fechar aviso"
          @click="fecharConfirmacao"
        >
          <X :size="16" />
        </button>
      </div>
    </Transition>
    <RouterLink
      :to="
        sessao.conta?.tipoConta === 'INSTITUICAO' ? '/instituicao' : '/inicio'
      "
      class="account-back"
      >← Voltar ao início</RouterLink
    >
    <header class="account-heading">
      <span>{{
        sessao.conta?.tipoConta === "INSTITUICAO"
          ? "Conta da instituição"
          : "Conta do aluno"
      }}</span>
      <h1>
        {{
          sessao.conta?.tipoConta === "INSTITUICAO"
            ? "Dados da instituição"
            : "Meus dados"
        }}
      </h1>
      <p>Atualize os dados da sua conta.</p>
    </header>

    <div class="account-layout">
      <section class="account-edit-card">
        <form class="account-form" @submit.prevent="salvar">
          <h2>
            {{
              sessao.conta?.tipoConta === "INSTITUICAO"
                ? "Informações da instituição"
                : "Informações pessoais"
            }}
          </h2>
          <div class="account-form-grid">
            <div v-if="sessao.conta?.tipoConta === 'INSTITUICAO'" class="mb-3">
              <label class="form-label" for="nome-responsavel"
                >Nome do responsável</label
              >
              <input
                id="nome-responsavel"
                v-model="nomeResponsavel"
                class="form-control"
                autocomplete="name"
                required
              />
            </div>
            <div class="mb-3">
              <label class="form-label" for="nome-conta">{{
                sessao.conta?.tipoConta === "INSTITUICAO"
                  ? "Nome da instituição"
                  : "Nome"
              }}</label>
              <input
                id="nome-conta"
                v-model="nome"
                class="form-control"
                autocomplete="name"
                required
              />
            </div>
            <div class="mb-3">
              <label class="form-label" for="email-conta">E-mail</label>
              <input
                id="email-conta"
                v-model="email"
                class="form-control"
                type="email"
                autocomplete="email"
                required
              />
            </div>
            <div class="mb-3">
              <label
                class="form-label"
                :for="
                  sessao.conta?.tipoConta === 'INSTITUICAO'
                    ? 'cnpj-conta'
                    : 'cpf-conta'
                "
              >
                {{ sessao.conta?.tipoConta === "INSTITUICAO" ? "CNPJ" : "CPF" }}
              </label>
              <input
                v-if="sessao.conta?.tipoConta === 'INSTITUICAO'"
                id="cnpj-conta"
                v-model="cnpj"
                class="form-control"
                inputmode="numeric"
                maxlength="18"
                required
              />
              <input
                v-else
                id="cpf-conta"
                v-model="cpf"
                class="form-control"
                inputmode="numeric"
                maxlength="14"
                required
              />
            </div>
            <div class="mb-3">
              <label class="form-label" for="telefone-conta">Telefone</label>
              <input
                id="telefone-conta"
                v-model="telefone"
                class="form-control"
                type="tel"
                inputmode="tel"
                autocomplete="tel"
                maxlength="30"
                required
              />
              <small
                v-if="telefone && !telefoneValido(telefone)"
                class="text-danger"
                >Informe um telefone com DDD válido.</small
              >
            </div>
            <div class="mb-4 account-wide">
              <label class="form-label" for="endereco-conta">Endereço</label>
              <input
                id="endereco-conta"
                v-model="endereco"
                class="form-control"
                autocomplete="street-address"
                maxlength="500"
                required
              />
            </div>
          </div>
          <p v-if="erro" class="alert alert-danger" role="alert">{{ erro }}</p>
          <div class="account-actions">
            <button
              class="btn btn-primary"
              type="submit"
              :disabled="!dadosAlterados"
            >
              Salvar alterações
            </button>
          </div>
        </form>
      </section>
      <section class="account-security-card">
        <div class="account-security-body">
          <div>
            <span class="account-security-label">Segurança</span>
            <h2>Senha e acesso</h2>
            <p>
              Receba um código por e-mail para criar uma nova senha. Depois,
              entre novamente na sua conta.
            </p>
          </div>
          <RouterLink class="btn btn-outline-secondary" to="/login?recuperar=1">
            Alterar senha
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.account-page {
  width: min(100%, 1200px);
  margin: 0 auto;
  padding: 28px 28px 80px;
  color: #141b39;
}
.account-back {
  color: #5d4fd1;
  font-size: 1rem;
  font-weight: 700;
  text-decoration: none;
}
.account-back:hover {
  text-decoration: underline;
}
.account-heading {
  margin: 28px 0 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e0e4ed;
}
.account-heading span {
  color: #5d4fd1;
  font-size: 1rem;
  font-weight: 800;
}
.account-heading h1 {
  margin: 10px 0 8px;
  font-size: clamp(1.9rem, 3vw, 2.5rem);
  line-height: 1.15;
}
.account-heading p {
  margin: 0;
  color: #657089;
}
.account-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 0.8fr);
  align-items: start;
  gap: 18px;
}
.account-edit-card,
.account-security-card {
  background: #fff;
  border: 1px solid #dfe3ee;
}
.account-edit-card {
  border-top: 4px solid #5d50d6;
}
.account-form {
  padding: 28px 32px;
}
.account-form h2,
.account-security-card h2 {
  margin: 0 0 22px;
  font-size: 1.25rem;
  color: #141b39;
}
.account-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 20px;
}
.account-wide {
  grid-column: 1 / -1;
}
.account-form .form-label {
  font-weight: 700;
}
.account-form .form-control {
  min-height: 42px;
  border-color: #bfc7d8;
  border-radius: 0;
  background: #fff;
}
.account-form .form-control:focus {
  border-color: #5d50d6;
  box-shadow: 0 0 0 0.15rem #5d50d621;
}
.account-actions {
  padding-top: 4px;
}
.account-security-body {
  padding: 28px 30px;
}
.account-security-label {
  display: block;
  margin-bottom: 10px;
  color: #5d4fd1;
  font-weight: 800;
}
.account-security-card h2 {
  margin-bottom: 10px;
}
.account-security-card p {
  color: #657089;
  line-height: 1.6;
}
.account-security-card .btn {
  margin-top: 12px;
}
.account-toast-notice {
  position: fixed;
  top: 72px;
  right: 24px;
  z-index: 1050;
  width: min(360px, calc(100vw - 32px));
  min-height: 56px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #b8dbb0;
  border-left: 4px solid #4f914d;
  color: #244c2c;
  background: #f5fbf1;
  box-shadow: 0 14px 32px #151a3640;
  font-size: 14px;
  font-weight: 700;
}
.account-toast-notice > svg {
  flex: none;
  color: #4f914d;
}
.account-toast-notice button {
  margin-left: auto;
  padding: 4px;
  display: inline-flex;
  border: 0;
  color: #45664b;
  background: transparent;
  cursor: pointer;
}
.account-toast-notice button:focus-visible {
  outline: 2px solid #4f914d;
  outline-offset: 2px;
}
.account-toast-enter-active,
.account-toast-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.account-toast-enter-from,
.account-toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
@media (max-width: 900px) {
  .account-layout {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 600px) {
  .account-page {
    padding: 22px 16px 60px;
  }
  .account-form {
    padding: 22px 20px;
  }
  .account-form-grid {
    grid-template-columns: 1fr;
  }
  .account-security-body {
    padding: 22px 20px;
  }
}
</style>
