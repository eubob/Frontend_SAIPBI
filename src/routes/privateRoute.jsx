import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Button } from "primereact/button";
import useAuth from "../hooks/useAuth";

export default function PrivateRoute() {
  const { authenticated, loading, erroSessao, tentarNovamente, logout } =
    useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="session-loading">Carregando sessão...</div>;
  }

  // Falha transitória (rede/servidor): mantém o token e permite nova tentativa.
  if (erroSessao) {
    return (
      <div className="session-loading" role="alert">
        <p>{erroSessao}</p>
        <Button label="Tentar novamente" icon="pi pi-refresh" onClick={tentarNovamente} />{" "}
        <Button label="Sair" text onClick={logout} />
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
