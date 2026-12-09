/* eslint-disable react-refresh/only-export-components -- arquivo de rotas (exporta o router), não de componente; Fast Refresh não se aplica. */
import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import Login from "../components/login";
import Modulos from "../pages/Modulos";

// Páginas carregadas sob demanda (code-splitting): o login e o portal ficam no pacote inicial.
const Categorias = lazy(() => import("../pages/Categorias"));
const Dashboard = lazy(() => import("../components/dashboard/Dashboard"));

// =========================
// COMERCIAL
// =========================

const Vendas = lazy(() => import("../pages/Vendas"));
const Clientes = lazy(() => import("../pages/Clientes"));
const NovaVenda = lazy(() => import("../pages/NovaVenda"));
const Produtos = lazy(() => import("../pages/Produtos"));

const Relatorios = lazy(() => import("../pages/relatorios/Relatorios"));
const CurvaAbcComercial = lazy(() => import("../pages/relatorios/CurvaAbcComercial"));
const VendasPeriodo = lazy(() => import("../pages/relatorios/VendasPeriodo"));
const DesempenhoVendedor = lazy(() => import("../pages/relatorios/DesempenhoVendedor"));

// =========================
// ESTOQUE
// =========================

const DashboardEstoque = lazy(() => import("../pages/estoque/DashboardEstoque"));
const ControleEstoque = lazy(() => import("../pages/estoque/ControleEstoque"));
const Movimentacoes = lazy(() => import("../pages/estoque/Movimentacoes"));
const Inventario = lazy(() => import("../pages/estoque/Inventario"));
const InventarioDetalhe = lazy(() => import("../pages/estoque/InventarioDetalhe"));
const Fornecedores = lazy(() => import("../pages/estoque/Fornecedores"));
const SugestaoCompra = lazy(() => import("../pages/estoque/SugestaoCompra"));
const DecisoesReposicao = lazy(() => import("../pages/estoque/DecisoesReposicao"));
const PainelExecutivo = lazy(() => import("../pages/estoque/PainelExecutivo"));
const CurvaAbc = lazy(() => import("../pages/estoque/CurvaAbc"));
const HistoricoEstoque = lazy(() => import("../pages/estoque/HistoricoEstoque"));
const PrevisaoDemanda = lazy(() => import("../pages/estoque/PrevisaoDemanda"));
const CentralAlertas = lazy(() => import("../pages/estoque/CentralAlertas"));
const Compras = lazy(() => import("../pages/estoque/Compras"));
const ImportarProdutos = lazy(() => import("../pages/estoque/ImportarProdutos"));

// =========================
// FINANCEIRO
// =========================

const DashboardFinanceiro = lazy(() => import("../pages/financeiro/DashboardFinanceiro"));
const ContasPagar = lazy(() => import("../pages/financeiro/ContasPagar"));
const ContasReceber = lazy(() => import("../pages/financeiro/ContasReceber"));
const FluxoCaixa = lazy(() => import("../pages/financeiro/FluxoCaixa"));
const Lancamentos = lazy(() => import("../pages/financeiro/Lancamentos"));
const RelatoriosFinanceiros = lazy(() => import("../pages/financeiro/RelatoriosFinanceiros"));

// =========================
// RECURSOS HUMANOS
// =========================

const DashboardRH = lazy(() => import("../pages/rh/DashboardRH"));
const Colaboradores = lazy(() => import("../pages/rh/Colaboradores"));
const Departamentos = lazy(() => import("../pages/rh/Departamentos"));
const Cargos = lazy(() => import("../pages/rh/Cargos"));
const ControlePessoal = lazy(() => import("../pages/rh/ControlePessoal"));
const RelatoriosRH = lazy(() => import("../pages/rh/RelatoriosRH"));

// =========================
// LAYOUT / SEGURANÇA
// =========================

import AppLayout from "../components/layout/AppLayout";
import PrivateRoute from "./privateRoute";
import AdminRoute from "./AdminRoute";
import RequirePermission from "./RequirePermission";
import { PERMISSIONS } from "../config/permissions";
const Parametros = lazy(() => import("../pages/configuracoes/Parametros"));
const Empresa = lazy(() => import("../pages/configuracoes/Empresa"));
const Auditoria = lazy(() => import("../pages/Auditoria"));
const Usuarios = lazy(() => import("../pages/Usuarios"));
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
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <Dashboard />),
          },

          {
            path: "comercial/vendas",
            element: guard(PERMISSIONS.VIEW_SALES, <Vendas />),
          },

          {
            path: "comercial/nova-venda",
            element: guard(PERMISSIONS.REGISTER_SALE, <NovaVenda />),
          },

          {
            path: "comercial/clientes",
            element: guard(PERMISSIONS.VIEW_MASTER_DATA, <Clientes />),
          },

          {
            path: "comercial/vendedores",
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <DesempenhoVendedor />),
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
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <Relatorios />),
          },

          {
            path: "comercial/relatorios/vendas-periodo",
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <VendasPeriodo />),
          },

          {
            path: "comercial/relatorios/curva-abc",
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <CurvaAbcComercial />),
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
            element: guard(PERMISSIONS.MANAGE_REPLENISHMENT, <SugestaoCompra />),
          },

          {
            path: "estoque/painel-executivo",
            element: guard(PERMISSIONS.VIEW_EXECUTIVE, <PainelExecutivo />),
          },

          {
            path: "estoque/curva-abc",
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <CurvaAbc />),
          },

          {
            path: "estoque/historico",
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <HistoricoEstoque />),
          },

          {
            path: "estoque/previsao",
            element: guard(PERMISSIONS.VIEW_ANALYTICS, <PrevisaoDemanda />),
          },

          {
            path: "estoque/alertas",
            element: guard(PERMISSIONS.MANAGE_ALERTS, <CentralAlertas />),
          },

          {
            path: "estoque/decisoes",
            element: guard(PERMISSIONS.MANAGE_REPLENISHMENT, <DecisoesReposicao />),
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
            path: "estoque/inventario/:id",
            element: guard(PERMISSIONS.VIEW_STOCK, <InventarioDetalhe />),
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
