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
});

const P = PERMISSIONS;

const OPERACIONAIS = [
  P.ACCESS_COMERCIAL,
  P.ACCESS_ESTOQUE,
  P.VIEW_MASTER_DATA,
  P.VIEW_STOCK,
  P.VIEW_SALES,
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
    "Consulta produtos, posição de estoque e movimentações da rotina operacional.",
});

export function hasPermission(profileName, permission) {
  if (!permission) return true;
  return PROFILE_PERMISSIONS[profileName]?.includes(permission) ?? false;
}
