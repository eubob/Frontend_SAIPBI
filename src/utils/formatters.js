const ZONA = "America/Sao_Paulo";

export const moeda = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const numero = (v) => Number(v || 0).toLocaleString("pt-BR");

export const dataHora = (v) =>
  v
    ? new Date(v).toLocaleString("pt-BR", {
        timeZone: ZONA,
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

/** Datas sem hora (YYYY-MM-DD) são exibidas sem conversão de fuso. */
export const data = (v) => {
  if (!v) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split("-").reverse().join("/");
  return new Date(v).toLocaleDateString("pt-BR", { timeZone: ZONA });
};

/** [{unidade, quantidade}] → "120 un · 10 cx" (unidades diferentes não são somadas). */
export const quantidades = (lista = []) =>
  lista.map((q) => `${numero(q.quantidade)} ${q.unidade}`).join(" · ") || "—";

export const hojeISO = () => new Date().toISOString().slice(0, 10);

export const porcentagem = (v) =>
  v === null || v === undefined ? "—" : `${Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
