import { useMemo, useState } from "react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Tag } from "primereact/tag";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { data as formatarData, numero } from "../../utils/formatters";
import "../Pages.css";
import "./PainelExecutivo.css";
import "./Analises.css";

const AZUL = "#257de0";
const LARANJA = "#f47230";
const HORIZONTES = [7, 14, 30, 60, 90].map((h) => ({ label: `${h} dias`, value: h }));
const STATUS = {
  AVALIADO: { rotulo: "Avaliado", severity: "success" },
  HISTORICO_INSUFICIENTE: { rotulo: "Histórico curto", severity: "warning" },
  SEM_DEMANDA: { rotulo: "Sem demanda", severity: "secondary" },
};
const dec = (v, casas = 1) => (v === null || v === undefined ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: casas }));
const pct = (v) => (v === null || v === undefined ? "—" : `${dec(v)}%`);
const curta = (iso) => formatarData(iso).slice(0, 5);
const eixo = { fontSize: 11, stroke: "#94a3b8", tickLine: false };

/** Ranking dos métodos pelo erro do total: o menor primeiro, com a referência marcada em todas as barras. */
function ComparacaoMetodos({ comparacao, referencia }) {
  const ordenados = [...comparacao].sort((a, b) => (a.erro_total_medio ?? Infinity) - (b.erro_total_medio ?? Infinity));
  const ref = comparacao.find((c) => c.metodo === referencia)?.erro_total_medio ?? null;
  // Folga de 15% para a marca da referência não colar na borda quando ela é o maior erro.
  const topo = Math.max(...comparacao.map((c) => c.erro_total_medio ?? 0), 1) * 1.15;
  const melhor = ordenados[0]?.erro_total_medio ?? null;
  const largura = (v) => `${Math.max(((v ?? 0) / topo) * 100, 1)}%`;

  return (
    <ol className="previsao-ranking">
      {ordenados.map((c, i) => {
        const eReferencia = c.metodo === referencia;
        const eMelhor = c.erro_total_medio !== null && c.erro_total_medio === melhor;
        const delta = ref === null || c.erro_total_medio === null || eReferencia ? null : c.erro_total_medio - ref;
        return (
          <li key={c.metodo} className={eMelhor ? "previsao-ranking-melhor" : undefined}>
            <span className="previsao-ranking-pos">{i + 1}º</span>
            <div className="previsao-ranking-nome">
              <strong>
                {c.rotulo.replace(" (referência)", "")}
                {eMelhor && <Tag value="Menor erro" severity="success" rounded />}
                {eReferencia && <Tag value="Referência" severity="secondary" rounded />}
              </strong>
              <small>
                <span>Melhor em {numero(c.recomendado_em)} produto(s)</span>
                <span>WAPE {pct(c.wape)}</span>
              </small>
            </div>
            <div className="previsao-ranking-barra" aria-hidden="true">
              <span className="previsao-ranking-valor" style={{ width: largura(c.erro_total_medio) }} />
              {ref !== null && <span className="previsao-ranking-ref" style={{ left: largura(ref) }} />}
            </div>
            <div className="previsao-ranking-erro">
              <strong>{pct(c.erro_total_medio)}</strong>
              <small>
                {eReferencia
                  ? "base de comparação"
                  : delta === null
                    ? "—"
                    : delta === 0
                      ? "igual à referência"
                      : `${delta < 0 ? "−" : "+"}${dec(Math.abs(delta))} p.p. vs. referência`}
              </small>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Dica({ active, payload, rotuloMetodo }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="analise-dica">
      <strong>{formatarData(d.data)}</strong>
      {d.real !== undefined && <span>Vendido: {numero(d.real)}</span>}
      {d.previsto !== undefined && (
        <span>
          Previsto ({rotuloMetodo}): {dec(d.previsto, 2)}
        </span>
      )}
    </div>
  );
}

/** Previsão, avaliação por bloco e comparação dos métodos para um produto. */
function DetalheProduto({ produtoId, horizonte, onFechar }) {
  const params = useMemo(() => ({ produto_id: produtoId, ...(horizonte ? { horizonte } : {}) }), [produtoId, horizonte]);
  const { data: d, loading, error, reload } = useApi("/estoque/previsao", params);
  if (!d) return <EstadoConsulta loading={loading} error={error} onRetry={reload} />;

  const metodo = d.metodos.find((m) => m.valor === d.metodo_recomendado);
  const grafico = [
    ...d.serie.map((s) => ({ data: s.data, real: s.real })),
    ...d.futuro.map((f) => ({ data: f.data, previsto: f[d.metodo_recomendado] })),
  ];
  // Liga a linha prevista ao último dia real.
  if (d.serie.length && d.futuro.length) grafico[d.serie.length - 1].previsto = d.serie.at(-1).real;
  const metricas = d.avaliacao?.metricas;

  return (
    <section className="page-card previsao-detalhe">
      <div className="module-card-heading">
        <div>
          <h2>{d.produto.nome}</h2>
          <p>
            {d.produto.sku} · {numero(d.dias_historico)} dias de histórico até {formatarData(d.historico_ate)} ·{" "}
            {pct(d.pct_dias_sem_venda)} dos dias sem venda
            {d.intermitente && " (demanda intermitente)"}
          </p>
        </div>
        <Button icon="pi pi-times" text aria-label="Fechar detalhe" onClick={onFechar} />
      </div>

      <section className="executivo-indicadores" aria-label="Resumo da previsão">
        <article className="executivo-indicador">
          <header><span>Previsto em {d.horizonte} dias</span></header>
          <strong>{dec(d.previsao_total)} {d.produto.unidade}</strong>
          <small className="executivo-base">{metodo?.rotulo} · {dec(d.previsao_diaria, 2)} por dia</small>
        </article>
        <article className="executivo-indicador">
          <header><span>Erro do total (avaliação)</span></header>
          <strong>{metricas ? pct(metricas[d.metodo_recomendado].erro_total) : "—"}</strong>
          <small className="executivo-base">
            {metricas ? `Referência: ${pct(metricas.MEDIA_90.erro_total)} · ${d.avaliacao.blocos} bloco(s) testado(s)` : STATUS[d.status].rotulo}
          </small>
        </article>
        <article className="executivo-indicador">
          <header><span>Cobertura prevista</span></header>
          <strong>{d.cobertura.dias === null ? "—" : `${numero(d.cobertura.dias)} dias`}</strong>
          <small className="executivo-base">
            {d.cobertura.dias === null
              ? "Só para produtos avaliados com demanda"
              : `Saldo ${numero(d.saldo)} + trânsito ${numero(d.em_transito)} · acaba por volta de ${formatarData(d.cobertura.data_ruptura)}`}
          </small>
        </article>
      </section>

      <div className="analise-legenda" aria-hidden="true">
        <span><i className="linha" style={{ background: AZUL }} /> Vendido por dia</span>
        <span><i className="linha tracejada" style={{ borderColor: LARANJA }} /> Previsto ({metodo?.rotulo})</span>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={grafico} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="data" tickFormatter={curta} minTickGap={24} {...eixo} />
          <YAxis width={40} allowDecimals={false} {...eixo} />
          <ReferenceLine x={d.historico_ate} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: "hoje", position: "insideTopLeft", fontSize: 11, fill: "#475569" }} />
          <Tooltip content={<Dica rotuloMetodo={metodo?.rotulo} />} />
          <Line dataKey="real" stroke={AZUL} strokeWidth={2} dot={false} isAnimationActive={false} connectNulls={false} />
          <Line dataKey="previsto" stroke={LARANJA} strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>

      {metricas ? (
        <>
          <h3 className="previsao-subtitulo">Avaliação: cada método previu os últimos blocos de {d.horizonte} dias sem ver o resultado</h3>
          <DataTable value={d.metodos} dataKey="valor" size="small" responsiveLayout="scroll">
            <Column
              header="Método"
              body={(m) => (
                <div className="analise-produto">
                  <strong>
                    {m.rotulo} {m.valor === d.metodo_recomendado && <Tag value="Recomendado" severity="success" rounded />}
                  </strong>
                  <small>{m.formula}</small>
                </div>
              )}
            />
            <Column header="Erro do total" body={(m) => pct(metricas[m.valor].erro_total)} />
            <Column header="WAPE" body={(m) => pct(metricas[m.valor].wape)} />
            <Column header="Viés" body={(m) => pct(metricas[m.valor].vies)} />
            <Column header="MAE/dia" body={(m) => dec(metricas[m.valor].mae, 2)} />
            <Column
              header="Previsto × real por bloco"
              body={(m) => d.avaliacao.por_bloco[m.valor].map((b) => `${dec(b.previsto, 0)} × ${numero(b.real)}`).join(" · ")}
            />
          </DataTable>
        </>
      ) : (
        <p className="page-muted">
          {d.status === "SEM_DEMANDA"
            ? "Sem vendas no histórico: não há o que prever."
            : "Histórico curto demais para testar os métodos. A média exibida não tem erro medido; use com cautela."}
        </p>
      )}
    </section>
  );
}

/**
 * Previsão de demanda (FEAT 09): métodos estatísticos simples, avaliados no
 * próprio histórico antes de serem recomendados. Nenhuma parte usa IA.
 */
export default function PrevisaoDemanda() {
  const [horizonte, setHorizonte] = useState(null);
  const [selecionado, setSelecionado] = useState(null);
  const params = useMemo(() => (horizonte ? { horizonte } : undefined), [horizonte]);
  const { data: p, loading, error, reload } = useApi("/estoque/previsao", params);
  const h = p?.horizonte;

  return (
    <div className="system-page analise-pagina">
      <div className="page-header">
        <div>
          <h1>Previsão de Demanda</h1>
          <p>
            Quanto cada produto deve vender nos próximos dias, por métodos estatísticos testados no próprio histórico. Não usa IA.
            {p && ` Histórico até ${formatarData(p.historico_ate)}.`}
          </p>
        </div>
        <div className="executivo-periodo analise-filtros">
          <Dropdown
            value={horizonte ?? h ?? null}
            options={HORIZONTES.some((o) => o.value === h) || !h ? HORIZONTES : [...HORIZONTES, { label: `${h} dias`, value: h }].sort((a, b) => a.value - b.value)}
            onChange={(e) => setHorizonte(e.value)}
            aria-label="Horizonte"
            placeholder="Horizonte"
          />
          <Button icon="pi pi-refresh" outlined aria-label="Atualizar" onClick={reload} loading={loading} />
        </div>
      </div>

      <EstadoConsulta loading={loading && !p} error={error} onRetry={reload} />

      {p && (
        <>
          <section className="executivo-indicadores" aria-label="Resumo">
            <article className="executivo-indicador">
              <header><span>Produtos avaliados</span></header>
              <strong>{numero(p.resumo.avaliados)} de {numero(p.resumo.produtos)}</strong>
              <small className="executivo-base">
                {numero(p.resumo.historico_insuficiente)} com histórico curto · {numero(p.resumo.sem_demanda)} sem demanda
              </small>
            </article>
            <article className="executivo-indicador">
              <header><span>Acabam em até {h} dias</span></header>
              <strong>{numero(p.resumo.ruptura_no_horizonte)}</strong>
              <small className="executivo-base">Saldo + trânsito menor que a previsão do período</small>
            </article>
            <article className="executivo-indicador">
              <header><span>Demanda intermitente</span></header>
              <strong>{numero(p.resumo.intermitentes)}</strong>
              <small className="executivo-base">Mais da metade dos dias sem venda</small>
            </article>
          </section>

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Qual método erra menos nesta empresa</h2>
                <p>Erro médio do total previsto em blocos de {h} dias que já aconteceram. Quanto menor, melhor. A linha tracejada marca a referência, usada hoje pela sugestão de compra.</p>
              </div>
            </div>
            <ComparacaoMetodos comparacao={p.comparacao} referencia={p.referencia} />
          </section>

          {selecionado && <DetalheProduto produtoId={selecionado} horizonte={horizonte} onFechar={() => setSelecionado(null)} />}

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Previsão por produto</h2>
                <p>Ordenado pela cobertura prevista. Clique em um produto para ver a série e a avaliação de cada método.</p>
              </div>
            </div>
            <DataTable
              value={p.itens}
              dataKey="produto.id"
              paginator
              rows={20}
              size="small"
              stripedRows
              responsiveLayout="scroll"
              selectionMode="single"
              selection={p.itens.find((i) => i.produto.id === selecionado) ?? null}
              onSelectionChange={(e) => {
                setSelecionado(e.value?.produto.id ?? null);
                if (e.value) window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              emptyMessage="Nenhum produto ativo."
            >
              <Column
                header="Produto"
                body={(i) => (
                  <div className="analise-produto">
                    <strong>{i.produto.nome}</strong>
                    <small>
                      {i.produto.sku}
                      {i.produto.categoria && ` · ${i.produto.categoria.nome}`}
                    </small>
                  </div>
                )}
              />
              <Column header="Situação" body={(i) => <Tag value={STATUS[i.status].rotulo} severity={STATUS[i.status].severity} rounded />} />
              <Column header="Método" body={(i) => p.metodos.find((m) => m.valor === i.metodo_recomendado)?.rotulo.replace(" (referência)", "")} />
              <Column header={`Previsto (${h} d)`} body={(i) => `${dec(i.previsao_total)} ${i.produto.unidade || ""}`} />
              <Column
                header="Erro / referência"
                body={(i) => (i.erro_total === null ? "—" : `${pct(i.erro_total)} / ${pct(i.erro_total_referencia)}`)}
              />
              <Column header="Saldo + trânsito" body={(i) => `${numero(i.saldo)} + ${numero(i.em_transito)}`} />
              <Column
                header="Cobertura"
                body={(i) =>
                  i.cobertura.dias === null ? (
                    "—"
                  ) : (
                    <span className="analise-estoque">
                      {numero(i.cobertura.dias)} dias
                      {i.cobertura.dias < h && <Tag value={`até ${formatarData(i.cobertura.data_ruptura)}`} severity="warning" rounded />}
                    </span>
                  )
                }
              />
            </DataTable>
          </section>

          <details className="page-card executivo-limitacoes">
            <summary>Limitações</summary>
            <ul>
              {p.limitacoes.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
