import Categorias from "../pages/Categorias";
import { createBrowserRouter, Navigate } from "react-router-dom";

import Login from "../components/login";
import Modulos from "../pages/Modulos";

import Dashboard from "../components/dashboard/Dashboard";

// =========================
// COMERCIAL
// =========================

import Vendas from "../pages/Vendas";
import Vendedores from "../pages/Vendedores";
import Clientes from "../pages/Clientes";
import NovaVenda from "../pages/NovaVenda";
import Pedidos from "../pages/Pedidos";
import Produtos from "../pages/Produtos";

import Relatorios from "../pages/relatorios/Relatorios";
import VendasPeriodo from "../pages/relatorios/VendasPeriodo";
import DesempenhoVendedor from "../pages/relatorios/DesempenhoVendedor";

// =========================
// ESTOQUE
// =========================

import DashboardEstoque from "../pages/estoque/DashboardEstoque";
import ControleEstoque from "../pages/estoque/ControleEstoque";
import Movimentacoes from "../pages/estoque/Movimentacoes";
import Inventario from "../pages/estoque/Inventario";
import Fornecedores from "../pages/estoque/Fornecedores";
import SugestaoCompra from "../pages/estoque/SugestaoCompra";
import Compras from "../pages/estoque/Compras";
import ImportarProdutos from "../pages/estoque/ImportarProdutos";

// =========================
// FINANCEIRO
// =========================

import DashboardFinanceiro from "../pages/financeiro/DashboardFinanceiro";
import ContasPagar from "../pages/financeiro/ContasPagar";
import ContasReceber from "../pages/financeiro/ContasReceber";
import FluxoCaixa from "../pages/financeiro/FluxoCaixa";
import Lancamentos from "../pages/financeiro/Lancamentos";
import RelatoriosFinanceiros from "../pages/financeiro/RelatoriosFinanceiros";

// =========================
// RECURSOS HUMANOS
// =========================

import DashboardRH from "../pages/rh/DashboardRH";
import Colaboradores from "../pages/rh/Colaboradores";
import Departamentos from "../pages/rh/Departamentos";
import Cargos from "../pages/rh/Cargos";
import ControlePessoal from "../pages/rh/ControlePessoal";
import RelatoriosRH from "../pages/rh/RelatoriosRH";

// =========================
// LAYOUT / SEGURANÇA
// =========================

import AppLayout from "../components/layout/AppLayout";
import PrivateRoute from "./privateRoute";
import AdminRoute from "./AdminRoute";
import RequirePermission from "./RequirePermission";
import { PERMISSIONS } from "../config/permissions";
import Parametros from "../pages/configuracoes/Parametros";
import Empresa from "../pages/configuracoes/Empresa";
import Auditoria from "../pages/Auditoria";
import Usuarios from "../pages/Usuarios";
import Forbidden from "../pages/errors/Forbidden";
import NotFound from "../pages/errors/NotFound";

// Protege o acesso direto pela URL com a mesma capacidade usada no menu.
const guard = (permission, element) => (
  <RequirePermission permission={permission}>{element}</RequirePermission>
);

const router = createBrowserRouter([
  // =========================
  // LOGIN
  // =========================

  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },

  {
    path: "/login",
    element: <Login />,
  },

  // =========================
  // ÁREA AUTENTICADA
  // =========================

  {
    path: "/app",
    element: <PrivateRoute />,

    children: [
      // =========================
      // PORTAL DE MÓDULOS
      // =========================

      {
        index: true,
        element: <Modulos />,
      },

      // =========================
      // ÁREA COM SIDEBAR
      // =========================

      {
        element: <AppLayout />,

        children: [
          // =========================
          // COMERCIAL
          // =========================

          {
            path: "comercial",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Dashboard />),
          },

          {
            path: "comercial/vendas",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Vendas />),
          },

          {
            path: "comercial/nova-venda",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <NovaVenda />),
          },

          {
            path: "comercial/clientes",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Clientes />),
          },

          {
            path: "comercial/vendedores",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Vendedores />),
          },

          {
            path: "comercial/pedidos",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Pedidos />),
          },

          {
            path: "comercial/categorias",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Categorias />),
          },
          {
            path: "comercial/produtos",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Produtos />),
          },

          {
            path: "comercial/relatorios",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Relatorios />),
          },

          {
            path: "comercial/relatorios/vendas-periodo",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <VendasPeriodo />),
          },

          {
            path: "comercial/relatorios/desempenho-vendedor",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <DesempenhoVendedor />),
          },

          // =========================
          // ESTOQUE
          // =========================

          {
            path: "estoque",
            element: guard(PERMISSIONS.VIEW_STOCK, <DashboardEstoque />),
          },

          {
            path: "estoque/produtos",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Produtos />),
          },

          {
            path: "estoque/produtos/importar",
            element: guard(PERMISSIONS.MANAGE_MASTER_DATA, <ImportarProdutos />),
          },

          {
            path: "estoque/categorias",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Categorias />),
          },

          {
            path: "estoque/controle",
            element: guard(PERMISSIONS.VIEW_STOCK, <ControleEstoque />),
          },

          // Entradas e saídas foram unificadas em Movimentações (filtro de direção).
          {
            path: "estoque/entradas",
            element: <Navigate to="/app/estoque/movimentacoes?direcao=ENTRADA" replace />,
          },

          {
            path: "estoque/saidas",
            element: <Navigate to="/app/estoque/movimentacoes?direcao=SAIDA" replace />,
          },

          {
            path: "estoque/sugestao-compra",
            element: guard(PERMISSIONS.MANAGE_MASTER_DATA, <SugestaoCompra />),
          },

          {
            path: "estoque/compras",
            element: guard(PERMISSIONS.VIEW_STOCK, <Compras />),
          },

          {
            path: "estoque/movimentacoes",
            element: guard(PERMISSIONS.VIEW_STOCK, <Movimentacoes />),
          },

          {
            path: "estoque/inventario",
            element: guard(PERMISSIONS.VIEW_STOCK, <Inventario />),
          },

          {
            path: "estoque/fornecedores",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Fornecedores />),
          },

          // =========================
          // FINANCEIRO
          // =========================

          {
            path: "financeiro",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <DashboardFinanceiro />),
          },

          {
            path: "financeiro/contas-pagar",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <ContasPagar />),
          },

          {
            path: "financeiro/contas-receber",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <ContasReceber />),
          },

          {
            path: "financeiro/fluxo-caixa",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <FluxoCaixa />),
          },

          {
            path: "financeiro/lancamentos",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Lancamentos />),
          },

          {
            path: "financeiro/relatorios",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <RelatoriosFinanceiros />),
          },

          // =========================
          // RECURSOS HUMANOS
          // =========================

          {
            path: "rh",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <DashboardRH />),
          },

          {
            path: "rh/colaboradores",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Colaboradores />),
          },

          {
            path: "rh/departamentos",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Departamentos />),
          },

          {
            path: "rh/cargos",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <Cargos />),
          },

          {
            path: "rh/controle-pessoal",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <ControlePessoal />),
          },

          {
            path: "rh/relatorios",
            element: guard(PERMISSIONS.VIEW_MANAGEMENT_DEMOS, <RelatoriosRH />),
          },

          // =========================
          // CONFIGURAÇÕES / ADMINISTRAÇÃO
          // =========================

          {
            element: <AdminRoute />,
            children: [
              { path: "usuarios", element: <Usuarios /> },
              { path: "configuracoes", element: <Parametros /> },
              { path: "empresa", element: <Empresa /> },
            ],
          },
          {
            path: "auditoria",
            element: guard(PERMISSIONS.VIEW_AUDIT, <Auditoria />),
          },
          { path: "403", element: <Forbidden /> },

          // =========================
          // ROTAS ANTIGAS
          // COMERCIAL
          // =========================

          {
            path: "vendas",
            element: <Navigate to="/app/comercial/vendas" replace />,
          },

          {
            path: "clientes",
            element: <Navigate to="/app/comercial/clientes" replace />,
          },

          {
            path: "vendedores",
            element: <Navigate to="/app/comercial/vendedores" replace />,
          },

          {
            path: "nova-venda",
            element: <Navigate to="/app/comercial/nova-venda" replace />,
          },

          {
            path: "pedidos",
            element: <Navigate to="/app/comercial/pedidos" replace />,
          },

          {
            path: "produtos",
            element: <Navigate to="/app/comercial/produtos" replace />,
          },

          {
            path: "relatorios",
            element: <Navigate to="/app/comercial/relatorios" replace />,
          },

          {
            path: "vendas-periodo",
            element: (
              <Navigate to="/app/comercial/relatorios/vendas-periodo" replace />
            ),
          },

          {
            path: "desempenho-vendedor",
            element: (
              <Navigate
                to="/app/comercial/relatorios/desempenho-vendedor"
                replace
              />
            ),
          },

          // =========================
          // ROTAS ANTIGAS
          // ESTOQUE
          // =========================

          {
            path: "controle-estoque",
            element: <Navigate to="/app/estoque/controle" replace />,
          },

          {
            path: "entradas",
            element: <Navigate to="/app/estoque/movimentacoes?direcao=ENTRADA" replace />,
          },

          {
            path: "saidas",
            element: <Navigate to="/app/estoque/movimentacoes?direcao=SAIDA" replace />,
          },

          {
            path: "movimentacoes",
            element: <Navigate to="/app/estoque/movimentacoes" replace />,
          },

          {
            path: "inventario",
            element: <Navigate to="/app/estoque/inventario" replace />,
          },

          {
            path: "fornecedores",
            element: <Navigate to="/app/estoque/fornecedores" replace />,
          },
        ],
      },
    ],
  },

  // =========================
  // ROTA NÃO ENCONTRADA
  // =========================

  { path: "*", element: <NotFound /> },
]);

export default router;
