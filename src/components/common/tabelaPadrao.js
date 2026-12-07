/**
 * Props comuns das listagens (DataTable do PrimeReact): tabela compacta no
 * desktop e cartões empilhados até 768px. Usadas pelo ListaCadastro e por
 * telas com paginação no servidor (ex.: Movimentações).
 * O visual está em ListaCadastro.css (classe `lista-tabela`).
 */
export const TABELA_PADRAO = {
  dataKey: "id",
  size: "small",
  stripedRows: true,
  rowHover: true,
  responsiveLayout: "stack",
  breakpoint: "768px",
  paginatorTemplate:
    "FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport",
  currentPageReportTemplate: "{first}–{last} de {totalRecords}",
  className: "lista-tabela",
};

/** Data local (Date) → "YYYY-MM-DD", sem passar por UTC. */
export function dataLocalISO(d) {
  if (!d) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "YYYY-MM-DD" → Date local (meia-noite). */
export function isoParaData(iso) {
  if (!iso) return null;
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}
