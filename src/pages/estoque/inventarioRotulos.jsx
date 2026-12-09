import { Tag } from "primereact/tag";

const INVENTARIO = {
  ABERTO: { rotulo: "Em andamento", severity: "info" },
  FECHADO: { rotulo: "Fechado", severity: "success" },
  CANCELADO: { rotulo: "Cancelado", severity: "secondary" },
};
const ITEM = {
  PENDENTE: { rotulo: "A contar", severity: "secondary" },
  RECONTAR: { rotulo: "Recontar", severity: "warning" },
  CONTADO: { rotulo: "Contado", severity: "info" },
  APROVADO: { rotulo: "Ajuste aprovado", severity: "success" },
  MANTIDO: { rotulo: "Saldo mantido", severity: "contrast" },
  NAO_CONTADO: { rotulo: "Não contado", severity: "secondary" },
};

export function StatusInventario({ status }) {
  const s = INVENTARIO[status] ?? { rotulo: status };
  return <Tag value={s.rotulo} severity={s.severity} />;
}

export function StatusItem({ status, gestao }) {
  const s = ITEM[status] ?? { rotulo: status };
  // Para quem conta, "Contado" basta; "aguardando decisão" é linguagem da gestão.
  const rotulo = status === "CONTADO" && gestao ? "Aguardando decisão" : s.rotulo;
  return <Tag value={rotulo} severity={s.severity} />;
}
