import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  CirclePlus,
  ClipboardCheck,
  ClipboardList,
  ClipboardPen,
  ChartColumnBig,
  History,
  TrendingUp,
  BellRing,
  ListChecks,
  Presentation,
  LayoutDashboard,
  Package,
  ShoppingBasket,
  ShoppingCart,
  Truck,
  UserRound,
  Users,
} from "lucide-react";
import { PERFIS, PERMISSIONS, hasPermission } from "./permissions";

export const MODULES = [
  {
    id: "comercial",
    titulo: "Comercial",
    descricao: "Vendas, clientes, pedidos e resultados comerciais.",
    path: "/app/comercial",
    permission: PERMISSIONS.ACCESS_COMERCIAL,
    icon: ShoppingCart,
    status: "Disponível",
  },
  {
    id: "estoque",
    titulo: "Estoque",
    descricao: "Produtos, fornecedores e operações de estoque.",
    path: "/app/estoque",
    permission: PERMISSIONS.ACCESS_ESTOQUE,
    icon: Boxes,
    status: "Disponível",
  },
];

const P = PERMISSIONS;

/**
 * Itens do menu por módulo. `permission` filtra o item (e protege a rota em
 * routes.jsx); `demo` marca páginas com dados fixos, que não representam
 * operações reais; `labelPorPerfil` troca o rótulo sem duplicar a página.
 */
export const NAVIGATION = {
  comercial: {
    nome: "COMERCIAL",
    descricao: "Gestão Comercial",
    permission: P.ACCESS_COMERCIAL,
    items: [
      {
        label: "Visão Geral",
        icon: LayoutDashboard,
        path: "/app/comercial",
        end: true,
        permission: P.VIEW_MANAGEMENT_DEMOS,
        demo: true,
      },
      {
        label: "Vendas",
        icon: ShoppingCart,
        path: "/app/comercial/vendas",
        permission: P.VIEW_SALES,
      },
      {
        label: "Nova Venda",
        icon: CirclePlus,
        path: "/app/comercial/nova-venda",
        permission: P.REGISTER_SALE,
      },
      {
        label: "Clientes",
        icon: Users,
        path: "/app/comercial/clientes",
        permission: P.VIEW_MASTER_DATA,
      },
      {
        label: "Vendedores",
        icon: UserRound,
        path: "/app/comercial/vendedores",
        permission: P.VIEW_MANAGEMENT_DEMOS,
        demo: true,
      },
      {
        label: "Pedidos",
        icon: ClipboardList,
        path: "/app/comercial/pedidos",
        permission: P.VIEW_MANAGEMENT_DEMOS,
        demo: true,
      },
      {
        label: "Produtos",
        icon: Package,
        path: "/app/comercial/produtos",
        permission: P.VIEW_MASTER_DATA,
      },
      {
        label: "Categorias",
        icon: ClipboardList,
        path: "/app/comercial/categorias",
        permission: P.VIEW_MASTER_DATA,
      },
      {
        label: "Relatórios",
        icon: BarChart3,
        path: "/app/comercial/relatorios",
        permission: P.VIEW_MANAGEMENT_DEMOS,
        demo: true,
      },
    ],
  },
  estoque: {
    nome: "ESTOQUE",
    descricao: "Gestão de Estoque",
    permission: P.ACCESS_ESTOQUE,
    items: [
      {
        label: "Visão Geral",
        labelPorPerfil: { [PERFIS.OPERADOR]: "Minha Rotina" },
        icon: LayoutDashboard,
        path: "/app/estoque",
        end: true,
        permission: P.VIEW_STOCK,
      },
      {
        label: "Painel Executivo",
        icon: Presentation,
        path: "/app/estoque/painel-executivo",
        permission: P.VIEW_EXECUTIVE,
      },
      {
        label: "Curva ABC",
        icon: ChartColumnBig,
        path: "/app/estoque/curva-abc",
        permission: P.VIEW_ANALYTICS,
      },
      {
        label: "Histórico de Estoque",
        icon: History,
        path: "/app/estoque/historico",
        permission: P.VIEW_ANALYTICS,
      },
      {
        label: "Previsão de Demanda",
        icon: TrendingUp,
        path: "/app/estoque/previsao",
        permission: P.VIEW_ANALYTICS,
      },
      {
        label: "Central de Alertas",
        icon: BellRing,
        path: "/app/estoque/alertas",
        permission: P.MANAGE_ALERTS,
      },
      {
        label: "Produtos",
        labelPorPerfil: { [PERFIS.OPERADOR]: "Consulta de Produtos" },
        icon: Package,
        path: "/app/estoque/produtos",
        permission: P.VIEW_MASTER_DATA,
      },
      {
        label: "Categorias",
        icon: ClipboardList,
        path: "/app/estoque/categorias",
        permission: P.VIEW_MASTER_DATA,
      },
      {
        label: "Controle de Estoque",
        labelPorPerfil: { [PERFIS.OPERADOR]: "Posição de Estoque" },
        icon: Boxes,
        path: "/app/estoque/controle",
        permission: P.VIEW_STOCK,
      },
      {
        label: "Sugestão de Compra",
        icon: ShoppingBasket,
        path: "/app/estoque/sugestao-compra",
        permission: P.MANAGE_REPLENISHMENT,
      },
      {
        label: "Decisões de Reposição",
        icon: ListChecks,
        path: "/app/estoque/decisoes",
        permission: P.MANAGE_REPLENISHMENT,
      },
      {
        label: "Compras",
        icon: ClipboardPen,
        path: "/app/estoque/compras",
        permission: P.VIEW_STOCK,
      },
      {
        label: "Movimentações",
        icon: ArrowLeftRight,
        path: "/app/estoque/movimentacoes",
        permission: P.VIEW_STOCK,
      },
      {
        label: "Inventário",
        icon: ClipboardCheck,
        path: "/app/estoque/inventario",
        permission: P.VIEW_STOCK,
        planejado: true,
      },
      {
        label: "Fornecedores",
        icon: Truck,
        path: "/app/estoque/fornecedores",
        permission: P.VIEW_MASTER_DATA,
      },
    ],
  },
};

/** Itens do módulo visíveis para o perfil, já com o rótulo do perfil. */
export function itensDoModulo(moduloId, profileName) {
  const modulo = NAVIGATION[moduloId];
  if (!modulo || !hasPermission(profileName, modulo.permission)) return [];
  return modulo.items
    .filter((item) => hasPermission(profileName, item.permission))
    .map((item) => ({ ...item, label: item.labelPorPerfil?.[profileName] || item.label }));
}

/** Primeira página do módulo que o perfil pode abrir (entrada do portal). */
export function entradaDoModulo(moduloId, profileName) {
  return itensDoModulo(moduloId, profileName)[0]?.path ?? null;
}

/** Item de navegação correspondente exatamente ao caminho, se houver. */
export function itemDoCaminho(pathname) {
  for (const modulo of Object.values(NAVIGATION)) {
    const item = modulo.items.find((i) => i.path === pathname);
    if (item) return item;
  }
  return null;
}

/**
 * Módulo dono da rota, ou null para páginas compartilhadas (Usuários,
 * Configurações, Empresa, 403...). Nunca assume um módulo por exclusão.
 */
export function moduloDoCaminho(pathname) {
  return (
    Object.keys(NAVIGATION).find(
      (id) => pathname === `/app/${id}` || pathname.startsWith(`/app/${id}/`),
    ) || null
  );
}

/** Link para página compartilhada preservando o módulo de origem (?modulo=). */
export function comModulo(path, moduloId) {
  return moduloId ? `${path}?modulo=${encodeURIComponent(moduloId)}` : path;
}
