/* eslint-disable react-refresh/only-export-components -- hook e componentes do relatório comercial ficam juntos. */
import { useMemo, useState } from "react";
import { CalendarDays, FileText, RotateCcw } from "lucide-react";
import useApi from "../../hooks/useApi";
import { data as formatarData } from "../../utils/formatters";

/**
 * Relatório comercial do período (GET /vendas/relatorio, Administrador e
 * Gestor). Sem datas, o servidor usa os últimos 30 dias.
 */
export function useRelatorioComercial() {
  const [periodo, setPeriodo] = useState(null);
  const params = useMemo(() => (periodo ? { inicio: periodo.inicio, fim: periodo.fim } : undefined), [periodo]);
  const resultado = useApi("/vendas/relatorio", params);
  return { ...resultado, periodo, setPeriodo };
}

/** Datas de início e fim; aplica só ao clicar em "Gerar relatório". */
export function FiltroPeriodo({ relatorio, setPeriodo, carregando }) {
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const valorInicio = inicio || relatorio?.periodo.inicio || "";
  const valorFim = fim || relatorio?.periodo.fim || "";
  const invalido = !valorInicio || !valorFim || valorInicio > valorFim;
  const abrir = (e) => e.target.showPicker?.();

  return (
    <form
      className="report-filter-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalido) setPeriodo({ inicio: valorInicio, fim: valorFim });
      }}
    >
      <div className="report-date-field">
        <label htmlFor="relatorio-inicio">Data inicial</label>
        <div className="report-date-input">
          <input id="relatorio-inicio" type="date" value={valorInicio} max={valorFim || undefined} onClick={abrir} onChange={(e) => setInicio(e.target.value)} />
          <CalendarDays size={15} aria-hidden="true" />
        </div>
      </div>
      <div className="report-date-field">
        <label htmlFor="relatorio-fim">Data final</label>
        <div className="report-date-input">
          <input id="relatorio-fim" type="date" value={valorFim} min={valorInicio || undefined} onClick={abrir} onChange={(e) => setFim(e.target.value)} />
          <CalendarDays size={15} aria-hidden="true" />
        </div>
      </div>
      <button type="submit" className="primary-button report-generate-button" disabled={invalido || carregando}>
        <FileText size={16} aria-hidden="true" />
        Gerar relatório
      </button>
      <button
        type="button"
        className="secondary-button report-generate-button"
        onClick={() => {
          setInicio("");
          setFim("");
          setPeriodo(null);
        }}
        disabled={carregando}
      >
        <RotateCcw size={15} aria-hidden="true" />
        Últimos 30 dias
      </button>
    </form>
  );
}

/** "+12,5% vs. 01/10 a 30/10" ou "sem vendas no período anterior". */
export function Variacao({ valor, anterior }) {
  const base = anterior ? `${formatarData(anterior.inicio)} a ${formatarData(anterior.fim)}` : "";
  if (valor === null || valor === undefined) return <small className="comercial-variacao neutra">Sem vendas no período anterior ({base})</small>;
  const sinal = valor > 0 ? "+" : "";
  const classe = valor > 0 ? "alta" : valor < 0 ? "baixa" : "neutra";
  return (
    <small className={`comercial-variacao ${classe}`}>
      {sinal}
      {valor.toLocaleString("pt-BR")}% vs. {base}
    </small>
  );
}

/** Rótulo curto do dia (dd/mm) para eixos. */
export const diaCurto = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export function NotasRelatorio({ notas = [] }) {
  if (!notas.length) return null;
  return (
    <ul className="comercial-notas">
      {notas.map((n) => (
        <li key={n}>{n}</li>
      ))}
    </ul>
  );
}
