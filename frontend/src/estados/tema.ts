import { computed, ref } from "vue";

export type Tema = "claro" | "escuro";
const chave = "ivis:tema";

function temaSalvo(): Tema {
  try {
    return window.localStorage.getItem(chave) === "escuro" ? "escuro" : "claro";
  } catch {
    return "claro";
  }
}

export const tema = ref<Tema>(temaSalvo());
export const temaEscuro = computed(() => tema.value === "escuro");

function aplicarTema() {
  document.documentElement.dataset.theme = tema.value;
  if (tema.value === "escuro") {
    document.documentElement.dataset.bsTheme = "dark";
  } else {
    delete document.documentElement.dataset.bsTheme;
  }
  document.documentElement.style.colorScheme = tema.value === "escuro" ? "dark" : "light";
}

export function definirTema(proximo: Tema) {
  tema.value = proximo;
  aplicarTema();
  try {
    window.localStorage.setItem(chave, proximo);
  } catch {
    // A preferência continua ativa na aba mesmo quando o armazenamento está bloqueado.
  }
}

export function iniciarTema() {
  aplicarTema();
  window.addEventListener("storage", (evento) => {
    if (evento.key !== chave) return;
    tema.value = evento.newValue === "escuro" ? "escuro" : "claro";
    aplicarTema();
  });
}
