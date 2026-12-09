import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

import { FiltroPeriodo, NotasRelatorio, useRelatorioComercial } from "../../components/comercial/relatorioComercial";
import { data as formatarData, moeda, numero } from "../../utils/formatters";
import "../Pages.css";

/**
 * Desempenho por vendedor. Vendedor = usuário que registrou a venda (não há
 * cadastro de vendedores nem metas no esquema).
 */
function DesempenhoVendedor() {
  const { data: r, loading, error, reload, setPeriodo } = useRelatorioComercial();
  const vendedores = r?.vendedores ?? [];
  const altura = Math.max(160, vendedores.length * 44);

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Desempenho por Vendedor</h1>
          <p>
            Vendas registradas por cada usuário
            {r && ` de ${formatarData(r.periodo.inicio)} a ${formatarData(r.periodo.fim)}`}. O vendedor é quem registrou a venda no
            sistema.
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
          <div className="report-chart-card">
            <div className="report-chart-header">
              <div>
                <h2>Faturamento por vendedor</h2>
                <p>Total do período: {moeda(r.indicadores.faturamento)}.</p>
              </div>
            </div>
            {vendedores.length ? (
              <div style={{ height: altura }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={vendedores} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf1f6" />
                    <XAxis type="number" tickFormatter={(v) => moeda(v)} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#8190a5" }} />
                    <YAxis type="category" dataKey="nome" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#435269" }} />
                    <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(v, _n, item) => [`${moeda(v)} · ${item.payload.vendas} venda(s)`, "Faturamento"]} />
                    <Bar dataKey="faturamento" fill="#257de0" radius={[0, 4, 4, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="comercial-vazio">Nenhuma venda no período.</p>
            )}
          </div>

          {vendedores.length > 0 && (
            <div className="report-chart-card" style={{ marginTop: 16 }}>
              <div className="table-responsive">
                <table className="comercial-tabela">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Vendedor</th>
                      <th className="num">Vendas</th>
                      <th className="num">Faturamento</th>
                      <th className="num">Ticket médio</th>
                      <th className="num">% do total</th>
                      <th className="num">Estornos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendedores.map((v, i) => (
                      <tr key={v.id ?? "sem-usuario"}>
                        <td>{i + 1}</td>
                        <td>{v.nome}</td>
                        <td className="num">{numero(v.vendas)}</td>
                        <td className="num">{moeda(v.faturamento)}</td>
                        <td className="num">{moeda(v.ticket_medio)}</td>
                        <td className="num">{v.participacao.toLocaleString("pt-BR")}%</td>
                        <td className="num">{numero(v.estornos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <NotasRelatorio notas={r.notas} />
        </>
      )}
    </div>
  );
}

export default DesempenhoVendedor;
