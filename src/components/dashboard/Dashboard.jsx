import { Link } from "react-router-dom";
import { DollarSign, ShoppingBag, Users, WalletCards, Undo2, ShoppingCart } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

import "./Dashboard.css";
import "../../pages/Pages.css";
import RelatorioIA from "./RelatorioIA";
import PainelIA from "../common/PainelIA";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import { FiltroPeriodo, NotasRelatorio, Variacao, diaCurto, useRelatorioComercial } from "../comercial/relatorioComercial";
import { data as formatarData, dataHora, moeda, numero } from "../../utils/formatters";

const moedaCurta = (v) => (v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : `R$ ${v}`);

function MetricCard({ icon: Icon, type, title, value, children }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${type}`}>
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="metric-content">
        <span>{title}</span>
        <strong>{value}</strong>
        {children}
      </div>
    </article>
  );
}

/** Visão geral comercial com dados reais das vendas (Administrador e Gestor). */
function Dashboard() {
  const { can } = usePermissions();
  const { data: r, loading, error, reload, setPeriodo } = useRelatorioComercial();

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>Visão Geral Comercial</h1>
          <p>
            Vendas registradas, faturamento e vendedores
            {r && ` de ${formatarData(r.periodo.inicio)} a ${formatarData(r.periodo.fim)}`}, comparados ao período anterior de
            mesmo tamanho.
          </p>
        </div>
      </div>

      <FiltroPeriodo relatorio={r} setPeriodo={setPeriodo} carregando={loading} />

      {error && (
        <div role="alert" className="master-error">
          {error}{" "}
          <button type="button" className="link-button" onClick={reload}>
            Tentar novamente
          </button>
        </div>
      )}

      {r && (
        <>
          <section className="metrics-grid">
            <MetricCard icon={DollarSign} type="green" title="Faturamento" value={moeda(r.indicadores.faturamento)}>
              <Variacao valor={r.variacao.faturamento} anterior={r.periodo_anterior} />
            </MetricCard>
            <MetricCard icon={ShoppingBag} type="blue" title="Vendas registradas" value={numero(r.indicadores.vendas)}>
              <Variacao valor={r.variacao.vendas} anterior={r.periodo_anterior} />
            </MetricCard>
            <MetricCard icon={WalletCards} type="purple" title="Ticket médio" value={moeda(r.indicadores.ticket_medio)}>
              <Variacao valor={r.variacao.ticket_medio} anterior={r.periodo_anterior} />
            </MetricCard>
            <MetricCard icon={Users} type="orange" title="Clientes identificados" value={numero(r.indicadores.clientes_identificados)}>
              <small className="comercial-variacao">{numero(r.indicadores.vendas_sem_cliente)} venda(s) sem cliente</small>
            </MetricCard>
          </section>

          <section className="dashboard-middle-grid">
            <article className="dashboard-card revenue-card">
              <div className="card-heading">
                <h2>Faturamento por dia</h2>
              </div>
              <div className="revenue-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={r.diario} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#257de0" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#257de0" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6" />
                    <XAxis dataKey="data" tickFormatter={diaCurto} axisLine={false} tickLine={false} minTickGap={12} tick={{ fontSize: 10, fill: "#8290a3" }} />
                    <YAxis axisLine={false} tickLine={false} width={70} tick={{ fontSize: 10, fill: "#8290a3" }} tickFormatter={moedaCurta} />
                    <Tooltip
                      formatter={(v, _n, item) => [`${moeda(v)} · ${item.payload.vendas} venda(s)`, "Faturamento"]}
                      labelFormatter={(d) => formatarData(d)}
                    />
                    <Area type="monotone" dataKey="faturamento" stroke="#257de0" strokeWidth={2} fill="url(#revenueGradient)" activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="dashboard-card orders-card">
              <div className="card-heading">
                <h2>Produtos mais vendidos</h2>
                <Link to="/app/comercial/relatorios/vendas-periodo" className="link-button">
                  Ver relatório
                </Link>
              </div>
              {r.produtos.length ? (
                <table className="comercial-tabela">
                  <tbody>
                    {r.produtos.slice(0, 5).map((p) => (
                      <tr key={p.id}>
                        <td>{p.nome}</td>
                        <td className="num">{moeda(p.faturamento)}</td>
                        <td className="num">{p.participacao.toLocaleString("pt-BR")}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="comercial-vazio">Nenhuma venda no período.</p>
              )}
              <p className="comercial-variacao">
                <Undo2 size={12} aria-hidden="true" /> {numero(r.indicadores.estornos)} estorno(s) ·{" "}
                {moeda(r.indicadores.valor_estornado)} fora do faturamento
              </p>
            </article>
          </section>

          <section className="dashboard-bottom-grid">
            <article className="dashboard-card sellers-card">
              <div className="card-heading">
                <h2>Vendedores</h2>
                <Link to="/app/comercial/vendedores" className="link-button">
                  Ver desempenho
                </Link>
              </div>
              {r.vendedores.length ? (
                <div className="table-responsive">
                  <table className="sellers-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Vendedor</th>
                        <th>Vendas</th>
                        <th>Faturamento</th>
                        <th>% do total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.vendedores.slice(0, 5).map((v, i) => (
                        <tr key={v.id ?? "sem-usuario"}>
                          <td>{i + 1}</td>
                          <td>{v.nome}</td>
                          <td>{numero(v.vendas)}</td>
                          <td>{moeda(v.faturamento)}</td>
                          <td>{v.participacao.toLocaleString("pt-BR")}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="comercial-vazio">Nenhuma venda no período.</p>
              )}
            </article>

            <article className="dashboard-card activities-card">
              <div className="card-heading activities-heading">
                <h2>Últimas vendas</h2>
                <Link to="/app/comercial/vendas" className="link-button">
                  Ver todas
                </Link>
              </div>
              <div className="activities-list">
                {r.ultimas.length === 0 && <p className="comercial-vazio">Nenhuma venda no período.</p>}
                {r.ultimas.map((v) => {
                  const estornada = v.status === "CANCELADA";
                  return (
                    <div className="activity-item" key={v.id}>
                      <div className={`activity-icon ${estornada ? "red" : "blue"}`}>
                        {estornada ? <Undo2 size={16} aria-hidden="true" /> : <ShoppingCart size={16} aria-hidden="true" />}
                      </div>
                      <div className="activity-info">
                        <strong>
                          Venda #{v.id} · {moeda(v.valor)}
                          {estornada && " (estornada)"}
                        </strong>
                        <span>
                          {v.cliente ?? "Sem cliente"} · {v.vendedor ?? "sem usuário"}
                        </span>
                      </div>
                      <time dateTime={v.data_hora}>{dataHora(v.data_hora)}</time>
                    </div>
                  );
                })}
              </div>
            </article>
          </section>

          <NotasRelatorio notas={r.notas} />
        </>
      )}

      {/* A API de IA aceita somente Administrador e Gestor. */}
      {can(PERMISSIONS.USE_AI) && (
        <PainelIA titulo="Relatório comercial" rotuloBotao="Abrir Saipb.IA: relatório comercial">
          <RelatorioIA />
        </PainelIA>
      )}
    </div>
  );
}

export default Dashboard;
