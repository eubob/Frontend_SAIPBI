import axios from "axios";
import { limparModuloAtivo } from "./moduloAtivoStorage";

const api = axios.create({
  baseURL: `${(import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "").replace(/\/api\/v1$/, "")}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor para injetar o Token no cabeçalho Authorization
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Interceptor para tratar respostas 401 (Não Autorizado)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Simulação expirada ou encerrada: volta para a conta do Administrador.
      if (sessionStorage.getItem("saipbi.simulacao.tokenAdmin")) {
        const tokenAdmin = sessionStorage.getItem("saipbi.simulacao.tokenAdmin");
        const lembrado = sessionStorage.getItem("saipbi.simulacao.adminLembrado") === "1";
        sessionStorage.removeItem("saipbi.simulacao.tokenAdmin");
        sessionStorage.removeItem("saipbi.simulacao.adminLembrado");
        sessionStorage.removeItem("token");
        (lembrado ? localStorage : sessionStorage).setItem("token", tokenAdmin);
        limparModuloAtivo();
        window.location.href = "/app/usuarios";
        return Promise.reject(error);
      }
      // Limpa credenciais inválidas ou expiradas
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
      limparModuloAtivo();

      // Redireciona para o login apenas se não estiver na tela de login
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;
