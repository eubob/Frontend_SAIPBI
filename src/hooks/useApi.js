import { useCallback, useEffect, useState } from "react";
import api from "../services/AxiosInstance";

/**
 * Busca `url` (GET) e expõe { data, loading, error, reload }.
 * `params` deve ser estável (useMemo) para não refazer a consulta a cada render.
 * Passe url = null para não consultar.
 */
export default function useApi(url, params) {
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: "" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!url) return undefined;
    let ativo = true;
    api
      .get(url, { params })
      .then(({ data }) => ativo && setState({ data, loading: false, error: "" }))
      .catch(
        (e) =>
          ativo &&
          // Dados de uma consulta anterior não são mantidos junto do erro.
          setState({
            data: null,
            loading: false,
            error: e.response?.data?.mensagem || "Não foi possível carregar os dados.",
          }),
      );
    return () => {
      ativo = false;
    };
  }, [url, params, tentativa]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    setTentativa((n) => n + 1);
  }, []);

  return { ...state, reload };
}
