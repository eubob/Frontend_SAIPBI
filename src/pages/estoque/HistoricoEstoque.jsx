import { useMemo, useState } from "react";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { Message } from "primereact/message";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import useApi from "../../hooks/useApi";
import api from "../../services/AxiosInstance";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { dataLocalISO, isoParaData } from "../../components/common/tabelaPadrao";
import { data as formatarData, dataHora, moeda, numero } from "../../utils/formatters";
import "../Pages.css";
import "./PainelExecutivo.css";
import "./Analises.css";

const AZUL = "#257de0";
const LARANJA = "#f47230";
const curta = (iso) => formatarData(iso).slice(0, 5);
const eixo = { fontSize: 11, stroke: "#94a3b8", tickLine: false };

function Dica({ active, payload, linhas }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="analise-dica">
      <strong>{formatarData(d.data)}</strong>
      {linhas(d).map((l) => (
        <span key={l}>{l}</span>
      ))}
    </div>
  );
}

function Metrica({ rotulo, valor, formula }) {
  return (
    <article className="executivo-indicador">
      <header>
        <span>{rotulo}</span>
      </header>
      <strong>{valor}</strong>
      {formula && <small className="executivo-base">{formula}</small>}
    </article>
  );
}

/**
 * Histórico diário de estoque (FEAT 07): série derivada do razão, que o
 * gestor reprocessa quando quiser. Mostra a empresa toda ou um produto.
 */
export default function HistoricoEstoque() {
  const [periodo, setPeriodo] = useState(null);
  const [produtoId, setProdutoId] = useState("");
  const [processando, setProcessando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erroAcao, setErroAcao] = useState("");
  const inicio = periodo?.[0] && periodo?.[1] ? dataLocalISO(periodo[0]) : "";
  const fim = inicio ? dataLocalISO(periodo[1]) : "";
  const params = useMemo(
    () => ({ ...(inicio ? { inicio, fim } : {}), ...(produtoId ? { produto_id: produtoId } : {}) }),
    [inicio, fim, produtoId],
  );
  const { data: h, loading, error, reload } = useApi("/estoque/historico", params);
  const produtos = useApi("/produtos");
  const opcoesProduto = useMemo(
    () => (produtos.data || []).map((p) => ({ label: `${p.nome} (${p.sku})`, value: String(p.id) })),
    [produtos.data],
  );

  async function reprocessar() {
    setProcessando(true);
    setErroAcao("");
    try {
      const { data: r } = await api.post("/estoque/historico/reprocessar", {});
      setResultado(r);
      reload();
    } catch (e) {
      setErroAcao(e.response?.data?.mensagem || "Não foi possível reprocessar o histórico.");
    } finally {
      setProcessando(false);
    }
  }

  const s = h?.status;
  const serie = h?.serie || [];

  return (
    <div className="system-page analise-pagina">
      <div className="page-header">
        <div>
          <h1>Histórico de Estoque</h1>
          <p>
            Saldo, entradas e saídas dia a dia, calculados a partir das movimentações.
            {h && ` Período ${formatarData(h.periodo.inicio)} a ${formatarData(h.periodo.fim)}.`}
          </p>
        </div>
        <div className="executivo-periodo analise-filtros">
          <Dropdown
            value={produtoId || null}
            options={opcoesProduto}
            onChange={(e) => setProdutoId(e.value ?? "")}
            placeholder="Empresa toda"
            aria-label="Produto"
            filter
            showClear
            className="analise-produto-filtro"
          />
          <Calendar
            value={periodo ?? (h ? [isoParaData(h.periodo.inicio), isoParaData(h.periodo.fim)] : null)}
            onChange={(e) => setPeriodo(e.value)}
            selectionMode="range"
            readOnlyInput
            hideOnRangeSelection
            maxDate={new Date()}
            dateFormat="dd/mm/yy"
            placeholder="Últimos 90 dias"
            aria-label="Período"
            showIcon
          />
          {periodo && <Button icon="pi pi-times" text aria-label="Voltar aos últimos 90 dias" onClick={() => setPeriodo(null)} />}
          <Button icon="pi pi-refresh" outlined aria-label="Atualizar" onClick={reload} loading={loading} />
        </div>
      </div>

      {s && (
        <section className={`page-card historico-status${s.defasado ? " defasado" : ""}`}>
          <div>
            <strong>{s.processado ? (s.defasado ? "Histórico desatualizado" : "Histórico em dia") : "Histórico ainda não processado"}</strong>
            <p className="page-muted">
              {s.processado
                ? `${formatarData(s.primeira_data)} a ${formatarData(s.ultima_data)} · ${numero(s.produtos)} produto(s) · ${numero(s.linhas)} linha(s) · processado em ${dataHora(s.processado_em)}.`
                : "Gere o histórico a partir do razão de movimentações para ver os gráficos."}
              {s.processado && s.defasado && " Há dias ou lançamentos depois do último processamento."}
            </p>
          </div>
          <Button
            label="Reprocessar histórico"
            icon="pi pi-sync"
            severity={s.defasado ? undefined : "secondary"}
            outlined={!s.defasado}
            onClick={reprocessar}
            loading={processando}
          />
        </section>
      )}
      {resultado && (
        <Message
          severity="success"
          className="analise-mensagem"
          text={`Reprocessado de ${formatarData(resultado.inicio)} a ${formatarData(resultado.fim)}: ${numero(resultado.linhas)} linha(s) de ${numero(resultado.produtos)} produto(s), a partir de ${numero(resultado.movimentos_lidos)} lançamento(s), em ${numero(resultado.duracao_ms)} ms.`}
        />
      )}
      {erroAcao && <Message severity="error" className="analise-mensagem" text={erroAcao} />}

      <EstadoConsulta loading={loading && !h} error={error} onRetry={reload} />

      {h && serie.length === 0 && (
        <section className="page-card">
          <p className="page-muted">
            Sem linhas de histórico no período{h.produto ? ` para ${h.produto.nome}` : ""}. Reprocesse o histórico ou escolha outro período.
          </p>
        </section>
      )}

      {h && serie.length > 0 && !h.produto && (
        <div className="executivo-colunas">
          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Valor do estoque por dia</h2>
                <p title={h.formulas.valor_estoque}>Saldo positivo × custo de referência atual. Hoje: {moeda(serie.at(-1).valor_estoque)}.</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="data" tickFormatter={curta} minTickGap={24} {...eixo} />
                <YAxis width={72} tickFormatter={(v) => moeda(v).replace(",00", "")} {...eixo} />
                <Tooltip content={<Dica linhas={(d) => [`Valor ${moeda(d.valor_estoque)}`, `${numero(d.produtos)} produto(s) no histórico`]} />} />
                <Line dataKey="valor_estoque" stroke={AZUL} strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </section>

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Produtos sem estoque por dia</h2>
                <p title={h.formulas.produtos_sem_estoque}>Saldo final ≤ 0 no fim do dia. Hoje: {numero(serie.at(-1).produtos_sem_estoque)}.</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={1}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="data" tickFormatter={curta} minTickGap={24} {...eixo} />
                <YAxis width={40} allowDecimals={false} {...eixo} />
                <Tooltip
                  cursor={{ fill: "rgba(148,163,184,0.15)" }}
                  content={<Dica linhas={(d) => [`${numero(d.produtos_sem_estoque)} sem estoque`, `Vendas ${numero(d.vendas - d.estornos)} · compras ${numero(d.compras)}`]} />}
                />
                <Bar dataKey="produtos_sem_estoque" fill={LARANJA} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </section>
        </div>
      )}

      {h && serie.length > 0 && h.produto && (
        <>
          <section className="executivo-indicadores" aria-label="Resumo do produto">
            <Metrica rotulo="Dias sem estoque" valor={`${numero(h.resumo.dias_sem_estoque)} de ${numero(h.resumo.dias)}`} formula={h.formulas.dias_sem_estoque} />
            <Metrica rotulo="Saldo médio" valor={`${(h.resumo.saldo_medio ?? 0).toLocaleString("pt-BR")} ${h.produto.unidade || ""}`} formula={h.formulas.saldo_medio} />
            <Metrica rotulo="Giro no período" valor={h.resumo.giro === null ? "—" : `${h.resumo.giro.toLocaleString("pt-BR")}×`} formula={h.formulas.giro} />
            <Metrica rotulo="Vendas líquidas" valor={numero(h.resumo.vendas_liquidas)} formula={`Compras ${numero(h.resumo.compras)} · ajustes ${numero(h.resumo.ajustes)}`} />
          </section>
          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Saldo de {h.produto.nome}</h2>
                <p>Saldo final de cada dia. A linha tracejada marca o zero.</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="data" tickFormatter={curta} minTickGap={24} {...eixo} />
                <YAxis width={48} allowDecimals={false} {...eixo} />
                <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="4 4" />
                <Tooltip
                  content={
                    <Dica
                      linhas={(d) => [
                        `Saldo final ${numero(d.saldo_final)} (início ${numero(d.saldo_inicial)})`,
                        `Vendas ${numero(d.vendas)} · estornos ${numero(d.estornos)}`,
                        `Compras ${numero(d.compras)} · ajustes ${numero(d.ajustes)} · inventário ${numero(d.inventario)}`,
                      ]}
                    />
                  }
                />
                <Line type="stepAfter" dataKey="saldo_final" stroke={AZUL} strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </section>
        </>
      )}

      {h?.limitacoes && (
        <details className="page-card executivo-limitacoes">
          <summary>Limitações</summary>
          <ul>
            {h.limitacoes.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
