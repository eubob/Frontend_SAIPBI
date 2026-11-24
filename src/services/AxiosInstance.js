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
