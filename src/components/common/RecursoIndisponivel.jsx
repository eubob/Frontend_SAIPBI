import { Info } from "lucide-react";

/**
 * Página de recurso que ainda não tem dados no banco. Substitui listas fixas
 * no código, que davam a impressão de dados reais.
 */
export default function RecursoIndisponivel({ titulo, descricao, motivo, previsao }) {
  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>{titulo}</h1>
          <p>{descricao}</p>
        </div>
      </div>
      <div className="page-card recurso-indisponivel">
        <Info size={22} aria-hidden="true" />
        <div>
          <strong>Ainda não disponível</strong>
          <p>{motivo}</p>
          {previsao && <small>{previsao}</small>}
        </div>
      </div>
    </div>
  );
}
