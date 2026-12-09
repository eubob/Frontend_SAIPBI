import {
  Boxes,
  TriangleAlert,
  PackageCheck,
  PackageX,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  Settings,
  ShoppingBasket,
  ShoppingCart,
  Truck,
  Users,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { dataHora, moeda, numero, quantidades } from "../../utils/formatters";
import { TIPO_MOVIMENTO } from "./rotulos";
import AssistenteEstoqueIA from "../../components/estoque/AssistenteEstoqueIA";
import PainelIA from "../../components/common/PainelIA";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import { comModulo } from "../../config/navigation";
import "../Pages.css";

function Metrica({ icon: Icon, cor, titulo, valor, detalhe }) {
  return (
    <div className="module-metric-card">
      <div className={`module-metric-icon ${cor}`}>
        <Icon size={21} />
      </div>
      <div>
        <span>{titulo}</span>
        <strong>{valor}</strong>
        <small>{detalhe}</small>
      </div>
    </div>
  );
}

/** Atalhos da Visão Geral conforme o perfil; todos levam a consultas reais. */
function atalhosDoPerfil(can) {
  const atalhos = [
    { to: "/app/estoque/controle?status=SEM_ESTOQUE", icon: PackageX, label: "Produtos sem estoque" },
    { to: "/app/estoque/controle?status=ABAIXO_MINIMO", icon: TriangleAlert, label: "Abaixo do mínimo" },
    { to: "/app/estoque/movimentacoes?direcao=ENTRADA", icon: ArrowDownToLine, label: "Entradas" },
    { to: "/app/estoque/movimentacoes?direcao=SAIDA", icon: ArrowUpFromLine, label: "Saídas" },
    { to: "/app/estoque/produtos", icon: Package, label: can(PERMISSIONS.MANAGE_MASTER_DATA) ? "Gerenciar produtos" : "Consultar produtos" },
  ];
  if (can(PERMISSIONS.REGISTER_SALE))
    atalhos.unshift({ to: "/app/comercial/nova-venda", icon: ShoppingCart, label: "Registrar venda" });
  if (can(PERMISSIONS.RECEIVE_PURCHASE))
    atalhos.splice(3, 0, { to: "/app/estoque/compras?status=ABERTA", icon: Truck, label: "Receber compras" });
  if (can(PERMISSIONS.MANAGE_REPLENISHMENT))
    atalhos.splice(3, 0, { to: "/app/estoque/sugestao-compra", icon: ShoppingBasket, label: "Sugestão de compra" });
  if (can(PERMISSIONS.MANAGE_USERS))
    atalhos.push({ to: comModulo("/app/usuarios", "estoque"), icon: Users, label: "Usuários" });
  if (can(PERMISSIONS.MANAGE_SETTINGS))
    atalhos.push({ to: comModulo("/app/configuracoes", "estoque"), icon: Settings, label: "Parâmetros de estoque" });
  return atalhos;
}

function DashboardEstoque() {
  const { data: r, loading, error, reload } = useApi("/estoque/resumo");
  const { can } = usePermissions();
  // Visão de gestão (Admin/Gestor) ou "Minha Rotina" (Operador).
  const gerencial = can(PERMISSIONS.VIEW_EXECUTIVE);

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>{gerencial ? "Dashboard de Estoque" : "Minha Rotina"}</h1>
          <p>
            {gerencial
              ? "Situação atual e movimentações do estoque"
              : "Rotina do dia: vendas, recebimento de compras e consulta da posição do estoque"}
            {r && ` · atualizado em ${dataHora(r.atualizado_em)}`}.
          </p>
        </div>
      </div>

      <nav className="estoque-atalhos" aria-label="Atalhos do estoque">
        {atalhosDoPerfil(can).map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className="estoque-atalho">
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <EstadoConsulta loading={loading && !r} error={error} onRetry={reload} />

      {r && (
        <>
          <div className="module-metrics-grid">
            <Metrica
              icon={Boxes}
              cor="blue"
              titulo="Saldo em estoque"
              valor={quantidades(r.saldo_por_unidade)}
              detalhe={`${moeda(r.valor_estoque_custo)} a custo de referência`}
            />
            <Metrica
              icon={PackageCheck}
              cor="green"
              titulo="Produtos ativos"
              valor={numero(r.produtos_ativos)}
              detalhe={`${r.compras_pendentes} compra(s) em trânsito`}
            />
            <Metrica
              icon={TriangleAlert}
              cor="orange"
              titulo="Abaixo do mínimo"
              valor={numero(r.abaixo_minimo)}
              detalhe="requerem atenção"
            />
            <Metrica
              icon={PackageX}
              cor="red"
              titulo="Sem estoque"
              valor={numero(r.sem_estoque)}
              detalhe="produtos indisponíveis"
            />
          </div>

          {can(PERMISSIONS.USE_AI) && (
            <PainelIA titulo="Assistente de Estoque com IA" rotuloBotao="Abrir assistente de estoque com IA">
              <AssistenteEstoqueIA />
            </PainelIA>
          )}

          <div className="module-dashboard-grid">
            <div className="page-card module-chart-card">
              <div className="module-card-heading">
                <div>
                  <h2>Valor em estoque por categoria</h2>
                  <p>Saldo × custo de referência (valor gerencial, não contábil).</p>
                </div>
              </div>
              <div className="module-chart">
                {r.valor_por_categoria.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={r.valor_por_categoria}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                      <XAxis
                        dataKey="categoria"
                        tick={{ fontSize: 10, fill: "#718096" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#718096" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => numero(v)}
                      />
                      <Tooltip formatter={(v) => moeda(v)} />
                      <Bar dataKey="valor" name="Valor" fill="#1769e8" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="page-muted">Nenhum produto ativo.</p>
                )}
              </div>
            </div>

            <div className="page-card stock-alert-card">
              <div className="module-card-heading">
                <div>
                  <h2>Atenção do Estoque</h2>
                  <p>Desde {r.mes.inicio.split("-").reverse().join("/")}.</p>
                </div>
              </div>
              <div className="stock-alert-list">
                <div className="stock-alert-item">
                  <div className="stock-alert-icon warning">
                    <TriangleAlert size={18} />
                  </div>
                  <div>
                    <strong>{r.abaixo_minimo} produtos</strong>
                    <span>abaixo do estoque mínimo</span>
                  </div>
                </div>
                <div className="stock-alert-item">
                  <div className="stock-alert-icon danger">
                    <PackageX size={18} />
                  </div>
                  <div>
                    <strong>{r.sem_estoque} produtos</strong>
                    <span>com estoque zerado</span>
                  </div>
                </div>
                <div className="stock-alert-item">
                  <div className="stock-alert-icon success">
                    <ArrowDownToLine size={18} />
                  </div>
                  <div>
                    <strong>{r.mes.recebimentos} recebimentos</strong>
                    <span>{moeda(r.mes.valor_recebido)} neste mês</span>
                  </div>
                </div>
                <div className="stock-alert-item">
                  <div className="stock-alert-icon info">
                    <ArrowUpFromLine size={18} />
                  </div>
                  <div>
                    <strong>{r.mes.vendas} vendas</strong>
                    <span>registradas neste mês</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Últimas Movimentações</h2>
                <p>Registros mais recentes do razão de estoque.</p>
              </div>
              <Link to="/app/estoque/movimentacoes">Ver todas</Link>
            </div>
            <div className="page-table-wrapper">
              <table className="page-table">
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Produto</th>
                    <th className="num">Quantidade</th>
                    <th>Data</th>
                  </tr>
                </thead>
                <tbody>
                  {r.ultimas_movimentacoes.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className={`status-badge ${TIPO_MOVIMENTO[m.tipo].classe}`}>
                          {TIPO_MOVIMENTO[m.tipo].rotulo}
                        </span>
                      </td>
                      <td>
                        <strong>{m.produto.nome}</strong>
                      </td>
                      <td className="num">
                        {m.quantidade > 0 ? "+" : ""}
                        {numero(m.quantidade)} {m.produto.unidade}
                      </td>
                      <td>{dataHora(m.data_hora)}</td>
                    </tr>
                  ))}
                  {!r.ultimas_movimentacoes.length && (
                    <tr>
                      <td colSpan={4}>Nenhuma movimentação registrada.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default DashboardEstoque;
