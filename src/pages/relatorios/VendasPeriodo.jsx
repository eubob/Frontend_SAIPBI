import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

import { FiltroPeriodo, NotasRelatorio, Variacao, diaCurto, useRelatorioComercial } from "../../components/comercial/relatorioComercial";
import { data as formatarData, moeda, numero } from "../../utils/formatters";
import "../Pages.css";

const moedaCurta = (v) => (v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : `R$ ${v}`);

function Participacao({ valor }) {
  return (
    <>
      <span className="comercial-barra" aria-hidden="true">
        <span style={{ width: `${Math.min(valor, 100)}%` }} />
      </span>
      {valor.toLocaleString("pt-BR")}%
    </>
  );
}

/** Vendas do período com dados reais (vendas registradas e estornos). */
function VendasPeriodo() {
  const { data: r, loading, error, reload, setPeriodo } = useRelatorioComercial();

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Vendas por Período</h1>
          <p>
            Faturamento, ticket médio e produtos vendidos no período
            {r && `: ${formatarData(r.periodo.inicio)} a ${formatarData(r.periodo.fim)} (${r.periodo.dias} dias)`}.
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
          <div className="report-summary-grid">
            <div className="report-summary-card">
              <span>Vendas registradas</span>
              <strong>{numero(r.indicadores.vendas)}</strong>
              <Variacao valor={r.variacao.vendas} anterior={r.periodo_anterior} />
            </div>
            <div className="report-summary-card">
              <span>Faturamento</span>
              <strong>{moeda(r.indicadores.faturamento)}</strong>
              <Variacao valor={r.variacao.faturamento} anterior={r.periodo_anterior} />
            </div>
            <div className="report-summary-card">
              <span>Ticket médio</span>
              <strong>{moeda(r.indicadores.ticket_medio)}</strong>
              <Variacao valor={r.variacao.ticket_medio} anterior={r.periodo_anterior} />
            </div>
            <div className="report-summary-card">
              <span>Estornos</span>
              <strong>{numero(r.indicadores.estornos)}</strong>
              <small className="comercial-variacao">{moeda(r.indicadores.valor_estornado)} fora do faturamento</small>
            </div>
          </div>

          <div className="report-chart-card">
            <div className="report-chart-header">
              <div>
                <h2>Faturamento por dia</h2>
                <p>Vendas registradas em cada dia do período (dias sem venda aparecem zerados).</p>
              </div>
            </div>
            <div className="report-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r.diario} margin={{ top: 10, right: 10, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6" />
                  <XAxis dataKey="data" tickFormatter={diaCurto} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#8190a5" }} minTickGap={12} />
                  <YAxis tickFormatter={moedaCurta} tickLine={false} axisLine={false} width={70} tick={{ fontSize: 10, fill: "#8190a5" }} />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9" }}
                    formatter={(v, _n, item) => [`${moeda(v)} · ${item.payload.vendas} venda(s)`, "Faturamento"]}
                    labelFormatter={(d) => formatarData(d)}
                  />
                  <Bar dataKey="faturamento" fill="#257de0" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="comercial-grade">
            <div className="report-chart-card">
              <div className="report-chart-header">
                <div>
                  <h2>Produtos mais vendidos</h2>
                  <p>
                    Top 10 por faturamento. Para a classificação completa, veja a{" "}
                    <Link to="/app/comercial/relatorios/curva-abc">Curva ABC comercial</Link>.
                  </p>
                </div>
              </div>
              {r.produtos.length ? (
                <div className="table-responsive">
                  <table className="comercial-tabela">
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th className="num">Quantidade</th>
                        <th className="num">Faturamento</th>
                        <th>% do total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.produtos.map((p) => (
                        <tr key={p.id}>
                          <td>{p.nome}</td>
                          <td className="num">
                            {numero(p.quantidade)} {p.unidade}
                          </td>
                          <td className="num">{moeda(p.faturamento)}</td>
                          <td>
                            <Participacao valor={p.participacao} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="comercial-vazio">Nenhuma venda registrada no período.</p>
              )}
            </div>

            <div className="report-chart-card">
              <div className="report-chart-header">
                <div>
                  <h2>Principais clientes</h2>
                  <p>
                    {numero(r.indicadores.clientes_identificados)} cliente(s) identificado(s);{" "}
                    {numero(r.indicadores.vendas_sem_cliente)} venda(s) sem cliente.
                  </p>
                </div>
              </div>
              {r.clientes.length ? (
                <table className="comercial-tabela">
                  <thead>
                    <tr>
                      <th>Cliente</th>
                      <th className="num">Vendas</th>
                      <th className="num">Faturamento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.clientes.map((c) => (
                      <tr key={c.id}>
                        <td>{c.nome}</td>
                        <td className="num">{numero(c.vendas)}</td>
                        <td className="num">{moeda(c.faturamento)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="comercial-vazio">Nenhuma venda com cliente identificado.</p>
              )}
            </div>
          </div>

          <NotasRelatorio notas={r.notas} />
        </>
      )}
    </div>
  );
}

export default VendasPeriodo;
