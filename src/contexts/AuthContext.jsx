import { useCallback, useEffect, useMemo, useState } from "react";
import authService from "../services/authService";
import { limparModuloAtivo } from "../services/moduloAtivoStorage";
import { encerrarSimulacao, simulacaoAtiva } from "../services/simulacao";

import { AuthContext } from "./auth-context";

function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

// Encerrar a sessão também descarta o módulo ativo da aba.
function removerToken() {
  localStorage.removeItem("token");
  sessionStorage.removeItem("token");
  limparModuloAtivo();
}

// Somente 401/403 invalidam a sessão. Falhas de rede ou 5xx são transitórias:
// o token é mantido e o usuário pode tentar novamente.
const sessaoInvalida = (error) => [401, 403].includes(error?.response?.status);

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const [erroSessao, setErroSessao] = useState("");
  // Incrementado para reexecutar a carga inicial (botão "Tentar novamente").
  const [tentativa, setTentativa] = useState(0);

  const aplicarFalha = useCallback((error) => {
    if (sessaoInvalida(error)) {
      removerToken();
      setSessao(null);
      setErroSessao("");
    } else {
      setErroSessao("Não foi possível validar a sessão. Verifique a conexão com o servidor.");
    }
  }, []);

  useEffect(() => {
    if (!getToken()) return undefined;
    let ativo = true;
    authService
      .me()
      .then((dados) => {
        if (!ativo) return;
        setSessao(dados);
        setErroSessao("");
      })
      .catch((error) => ativo && aplicarFalha(error))
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, [tentativa, aplicarFalha]);

  /** Usado após o login: valida o token recém-gravado e carrega a sessão. */
  const carregarSessao = useCallback(async () => {
    if (!getToken()) {
      setSessao(null);
      return false;
    }
    setLoading(true);
    try {
      setSessao(await authService.me());
      setErroSessao("");
      return true;
    } catch (error) {
      aplicarFalha(error);
      return false;
    } finally {
      setLoading(false);
    }
  }, [aplicarFalha]);

  const tentarNovamente = useCallback(() => {
    setLoading(true);
    setErroSessao("");
    setTentativa((n) => n + 1);
  }, []);

  /** Reflete na sessão os dados da empresa salvos pelo Administrador. */
  const atualizarEmpresaSessao = useCallback((empresa) => {
    setSessao((atual) => (atual ? { ...atual, empresa: { ...atual.empresa, ...empresa } } : atual));
  }, []);

  const logout = useCallback(() => {
    // Em simulação, "Sair" encerra a simulação e volta para o Administrador.
    if (simulacaoAtiva()) return encerrarSimulacao();
    removerToken();
    setSessao(null);
    setErroSessao("");
  }, []);

  const value = useMemo(() => {
    const perfil = sessao?.perfil ?? null;
    return {
      usuario: sessao?.usuario ?? null,
      perfil,
      empresa: sessao?.empresa ?? null,
      // { por: { id, nome }, expira_em, somente_leitura } durante a simulação.
      simulacao: sessao?.simulacao ?? null,
      loading,
      erroSessao,
      authenticated: Boolean(sessao?.usuario && perfil && sessao?.empresa),
      isAdministrador: perfil?.nome === "Administrador",
      isGestor: perfil?.nome === "Gestor",
      isOperador: perfil?.nome === "Operador",
      carregarSessao,
      tentarNovamente,
      atualizarEmpresaSessao,
      logout,
    };
  }, [sessao, loading, erroSessao, carregarSessao, tentarNovamente, atualizarEmpresaSessao, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
