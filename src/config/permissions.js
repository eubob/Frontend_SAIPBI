export const PERFIS = Object.freeze({
  ADMINISTRADOR: "Administrador",
  GESTOR: "Gestor",
  OPERADOR: "Operador",
});

/**
 * Capacidades consumidas por menus, rotas e ações. Espelham a matriz do plano
 * (seção 4.1); a autorização efetiva continua sendo feita pela API.
 */
export const PERMISSIONS = Object.freeze({
  ACCESS_COMERCIAL: "access:comercial",
  ACCESS_ESTOQUE: "access:estoque",
  VIEW_MASTER_DATA: "view:master-data",
  MANAGE_MASTER_DATA: "manage:master-data",
  VIEW_STOCK: "view:stock",
  VIEW_SALES: "view:sales",
  USE_AI: "use:ai",
  VIEW_MANAGEMENT_DEMOS: "view:management-demos",
  MANAGE_USERS: "manage:users",
  MANAGE_SETTINGS: "manage:settings",
  MANAGE_COMPANY: "manage:company",
  // FEAT 03: ajuste e saldo inicial (Admin/Gestor); reconciliar saldo com o razão (Admin).
  ADJUST_STOCK: "adjust:stock",
  RECONCILE_STOCK: "reconcile:stock",
  // FEAT 06: consultar a trilha de auditoria (Admin/Gestor).
  VIEW_AUDIT: "view:audit",
  // FEAT 15: visão executiva do fluxo de estoque (Admin/Gestor).
  VIEW_EXECUTIVE: "view:executive",
  // FEAT 04: registrar venda (todos os perfis); estornar venda (Admin/Gestor).
  REGISTER_SALE: "register:sale",
  REVERSE_SALE: "reverse:sale",
  // FEAT 07/08: histórico diário e curva ABC (Admin/Gestor).
  VIEW_ANALYTICS: "view:analytics",
  // FEAT 14: central de alertas e reconhecimento (Admin/Gestor).
  MANAGE_ALERTS: "manage:alerts",
  // Reposição: sugestão, recomendação/decisão, criar e cancelar compra (Admin/Gestor).
  MANAGE_REPLENISHMENT: "manage:replenishment",
  // Receber compra (rotina de quem confere a mercadoria: todos os perfis).
  RECEIVE_PURCHASE: "receive:purchase",
});

const P = PERMISSIONS;

const OPERACIONAIS = [
  P.ACCESS_COMERCIAL,
  P.ACCESS_ESTOQUE,
  P.VIEW_MASTER_DATA,
  P.VIEW_STOCK,
  P.VIEW_SALES,
  P.REGISTER_SALE,
  P.RECEIVE_PURCHASE,
];

export const PROFILE_PERMISSIONS = Object.freeze({
  [PERFIS.ADMINISTRADOR]: Object.values(PERMISSIONS),
  [PERFIS.GESTOR]: [
    ...OPERACIONAIS,
    P.MANAGE_MASTER_DATA,
    P.USE_AI,
    P.VIEW_MANAGEMENT_DEMOS,
    P.ADJUST_STOCK,
    P.VIEW_AUDIT,
    P.VIEW_EXECUTIVE,
    P.REVERSE_SALE,
    P.VIEW_ANALYTICS,
    P.MANAGE_ALERTS,
    P.MANAGE_REPLENISHMENT,
  ],
  [PERFIS.OPERADOR]: OPERACIONAIS,
});

/** Texto curto exibido no portal e no menu do usuário. */
export const PROFILE_DESCRIPTIONS = Object.freeze({
  [PERFIS.ADMINISTRADOR]:
    "Configura empresa, parâmetros e usuários; gerencia cadastros e acompanha indicadores.",
  [PERFIS.GESTOR]:
    "Mantém cadastros e regras de estoque, acompanha indicadores e usa o assistente de IA.",
  [PERFIS.OPERADOR]:
    "Consulta produtos, posição de estoque e movimentações e registra vendas na rotina operacional.",
});

export function hasPermission(profileName, permission) {
  if (!permission) return true;
  return PROFILE_PERMISSIONS[profileName]?.includes(permission) ?? false;
}
