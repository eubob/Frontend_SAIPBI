// Rótulos e classes visuais compartilhados pelas telas de estoque.

export const TIPO_MOVIMENTO = {
  INVENTARIO_INICIAL: { rotulo: "Saldo inicial", classe: "info" },
  ENTRADA_COMPRA: { rotulo: "Entrada", classe: "success" },
  SAIDA_VENDA: { rotulo: "Venda", classe: "info" },
  ESTORNO_VENDA: { rotulo: "Estorno", classe: "warning" },
  AJUSTE: { rotulo: "Ajuste", classe: "danger" },
};

export const STATUS_ESTOQUE = {
  NORMAL: { rotulo: "Normal", classe: "success" },
  ABAIXO_MINIMO: { rotulo: "Estoque baixo", classe: "warning" },
  SEM_ESTOQUE: { rotulo: "Sem estoque", classe: "danger" },
  ACIMA_MAXIMO: { rotulo: "Acima do máximo", classe: "info" },
};
