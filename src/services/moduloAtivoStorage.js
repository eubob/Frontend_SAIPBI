// Último módulo usado nesta aba. Apenas contexto visual: não concede permissão.
const CHAVE = "saipbi.moduloAtivo";

export function lerModuloAtivo() {
  try {
    return sessionStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export function salvarModuloAtivo(id) {
  try {
    sessionStorage.setItem(CHAVE, id);
  } catch {
    // Armazenamento indisponível: o contexto continua vindo da URL.
  }
}

export function limparModuloAtivo() {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    // Nada a limpar.
  }
}
