import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { NAVIGATION, moduloDoCaminho } from "../config/navigation";
import { lerModuloAtivo, salvarModuloAtivo } from "../services/moduloAtivoStorage";
import usePermissions from "./usePermissions";

/**
 * Resolve o módulo exibido no layout, em ordem:
 * 1. rota do próprio módulo (/app/estoque/..., /app/comercial/...);
 * 2. ?modulo= na URL das páginas compartilhadas (sobrevive a recarga e histórico);
 * 3. último módulo usado nesta aba;
 * 4. nenhum: o layout mostra a área administrativa neutra.
 * Um módulo sem permissão do perfil é ignorado. Só afeta a navegação visual.
 */
export default function useModuloAtivo() {
  const { pathname, search } = useLocation();
  const { can } = usePermissions();
  const valido = (id) => Boolean(id && NAVIGATION[id] && can(NAVIGATION[id].permission));

  const doCaminho = moduloDoCaminho(pathname);
  const daUrl = new URLSearchParams(search).get("modulo");
  let id = null;
  if (doCaminho) id = valido(doCaminho) ? doCaminho : null;
  else if (valido(daUrl)) id = daUrl;
  else if (valido(lerModuloAtivo())) id = lerModuloAtivo();

  useEffect(() => {
    if (id) salvarModuloAtivo(id);
  }, [id]);

  return { id, modulo: id ? NAVIGATION[id] : null };
}
