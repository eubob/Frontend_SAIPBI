import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { numero } from "../../utils/formatters";
import { STATUS_ESTOQUE } from "./rotulos";
import "../Pages.css";

const regra = (r) => (r?.valor === null || r?.valor === undefined ? "—" : numero(r.valor));

function ControleEstoque() {
  const { data, loading, error, reload } = useApi("/estoque/posicao");
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");
  const [categoria, setCategoria] = useState("todas");

  const produtos = useMemo(() => data || [], [data]);
  const categorias = useMemo(
    () => [...new Set(produtos.map((p) => p.categoria?.nome).filter(Boolean))].sort(),
    [produtos],
  );
  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter(
      (p) =>
        (status === "todos" || p.status === status) &&
        (categoria === "todas" || p.categoria?.nome === categoria) &&
        (!termo || `${p.nome} ${p.sku}`.toLowerCase().includes(termo)),
    );
  }, [produtos, busca, status, categoria]);

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Controle de Estoque</h1>
          <p>Saldos, regras efetivas (mínimo/máximo) e mercadoria em trânsito.</p>
        </div>
      </div>

      <div className="page-card">
        <div className="table-toolbar">
          <div className="page-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar produto ou SKU..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className="toolbar-filters">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="todos">Todos os status</option>
              {Object.entries(STATUS_ESTOQUE).map(([valor, s]) => (
                <option key={valor} value={valor}>
                  {s.rotulo}
                </option>
              ))}
            </select>
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="todas">Todas as categorias</option>
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <EstadoConsulta loading={loading} error={error} onRetry={reload} />

        {data && (
          <div className="page-table-wrapper">
            <table className="page-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th className="num">Saldo</th>
                  <th className="num">Em trânsito</th>
                  <th className="num">Mínimo</th>
                  <th className="num">Máximo</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.nome}</strong>
                      <br />
                      <small>{p.sku}</small>
                    </td>
                    <td>{p.categoria?.nome || "—"}</td>
                    <td className="num">
                      {numero(p.saldo)} {p.unidade}
                    </td>
                    <td className="num">{p.em_transito ? numero(p.em_transito) : "—"}</td>
                    <td className="num">{regra(p.regras_estoque.minimo)}</td>
                    <td className="num">{regra(p.regras_estoque.maximo)}</td>
                    <td>
                      <span className={`status-badge ${STATUS_ESTOQUE[p.status].classe}`}>
                        {STATUS_ESTOQUE[p.status].rotulo}
                      </span>
                    </td>
                  </tr>
                ))}
                {!filtrados.length && (
                  <tr>
                    <td colSpan={7}>Nenhum produto encontrado.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ControleEstoque;
