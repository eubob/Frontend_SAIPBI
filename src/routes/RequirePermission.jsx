import { Navigate, Outlet } from "react-router-dom";
import usePermissions from "../hooks/usePermissions";

/**
 * Guarda de rota por capacidade (config/permissions.js). Protege o acesso
 * direto pela URL; a API continua sendo a autorização efetiva.
 */
export default function RequirePermission({ permission, children }) {
  const { can } = usePermissions();
  if (!can(permission)) return <Navigate to="/app/403" replace />;
  return children ?? <Outlet />;
}
