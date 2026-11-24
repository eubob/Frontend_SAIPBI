import { Button } from "primereact/button";

/** Mensagens padrão de carregamento e erro para páginas que consultam a API. */
export default function EstadoConsulta({ loading, error, onRetry }) {
  if (error)
    return (
      <div role="alert" className="master-error">
        {error} {onRetry && <Button label="Tentar novamente" text onClick={onRetry} />}
      </div>
    );
  if (loading) return <p className="page-muted">Carregando...</p>;
  return null;
}
