import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  CirclePlus,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  UserRound,
  Users,
} from "lucide-react";
import { PERMISSIONS } from "./permissions";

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

export const NAVIGATION = {
  comercial: {
    nome: "COMERCIAL",
    descricao: "Gestão Comercial",
    permission: PERMISSIONS.ACCESS_COMERCIAL,
    items: [
      {
        label: "Visão Geral",
        icon: LayoutDashboard,
        path: "/app/comercial",
        end: true,
      },
      { label: "Vendas", icon: ShoppingCart, path: "/app/comercial/vendas" },
      {
        label: "Nova Venda",
        icon: CirclePlus,
        path: "/app/comercial/nova-venda",
      },
      { label: "Clientes", icon: Users, path: "/app/comercial/clientes" },
      {
        label: "Vendedores",
        icon: UserRound,
        path: "/app/comercial/vendedores",
      },
      { label: "Pedidos", icon: ClipboardList, path: "/app/comercial/pedidos" },
      { label: "Produtos", icon: Package, path: "/app/comercial/produtos" },
      {
        label: "Categorias",
        icon: ClipboardList,
        path: "/app/comercial/categorias",
      },
      {
        label: "Relatórios",
        icon: BarChart3,
        path: "/app/comercial/relatorios",
      },
    ],
  },
  estoque: {
    nome: "ESTOQUE",
    descricao: "Gestão de Estoque",
    permission: PERMISSIONS.ACCESS_ESTOQUE,
    items: [
      {
        label: "Visão Geral",
        icon: LayoutDashboard,
        path: "/app/estoque",
        end: true,
      },
      { label: "Produtos", icon: Package, path: "/app/estoque/produtos" },
      {
        label: "Categorias",
        icon: ClipboardList,
        path: "/app/estoque/categorias",
      },
      {
        label: "Controle de Estoque",
        icon: Boxes,
        path: "/app/estoque/controle",
      },
      {
        label: "Movimentações",
        icon: ArrowLeftRight,
        path: "/app/estoque/movimentacoes",
      },
      {
        label: "Inventário",
        icon: ClipboardCheck,
        path: "/app/estoque/inventario",
      },
      { label: "Fornecedores", icon: Truck, path: "/app/estoque/fornecedores" },
    ],
  },
};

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
