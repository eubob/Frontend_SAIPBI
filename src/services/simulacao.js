import api from "./AxiosInstance";
import { limparModuloAtivo } from "./moduloAtivoStorage";

/**
 * Simular acesso (somente leitura). O token do Administrador fica guardado
 * nesta aba enquanto ela usa o token de simulação; ao encerrar, volta.
 * Tudo fica em sessionStorage: outra aba continua na conta do Administrador.
 */
const CHAVE_ADMIN = "saipbi.simulacao.tokenAdmin";
const CHAVE_LOCAL = "saipbi.simulacao.adminLembrado";

export const simulacaoAtiva = () => Boolean(sessionStorage.getItem(CHAVE_ADMIN));

export async function iniciarSimulacao(usuarioId) {
  const { data } = await api.post(`/usuarios/${usuarioId}/simular`, {});
  const lembrado = Boolean(localStorage.getItem("token"));
  const tokenAdmin = localStorage.getItem("token") || sessionStorage.getItem("token");
  sessionStorage.setItem(CHAVE_ADMIN, tokenAdmin);
  sessionStorage.setItem(CHAVE_LOCAL, lembrado ? "1" : "");
  // O token do admin sai do localStorage só nesta troca; volta ao encerrar.
  localStorage.removeItem("token");
  sessionStorage.setItem("token", data.token);
  limparModuloAtivo();
  window.location.assign("/app");
}

/** Volta para a conta do Administrador (ou só limpa, se não houver). */
export function encerrarSimulacao({ destino = "/app/usuarios" } = {}) {
  const tokenAdmin = sessionStorage.getItem(CHAVE_ADMIN);
  const lembrado = sessionStorage.getItem(CHAVE_LOCAL) === "1";
  sessionStorage.removeItem(CHAVE_ADMIN);
  sessionStorage.removeItem(CHAVE_LOCAL);
  sessionStorage.removeItem("token");
  if (tokenAdmin) (lembrado ? localStorage : sessionStorage).setItem("token", tokenAdmin);
  limparModuloAtivo();
  window.location.assign(tokenAdmin ? destino : "/login");
}
