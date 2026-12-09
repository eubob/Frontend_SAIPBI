import { useMemo, useState } from "react";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { SelectButton } from "primereact/selectbutton";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { ResponsiveContainer, ComposedChart, Bar, Cell, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { dataLocalISO, isoParaData } from "../../components/common/tabelaPadrao";
import { data as formatarData, moeda, numero } from "../../utils/formatters";
import "../Pages.css";
import "../estoque/PainelExecutivo.css";
import "../estoque/Analises.css";

// Mesmas cores da Curva ABC de estoque: a cor segue a classe.
const COR_CLASSE = { A: "#257de0", B: "#f47230", C: "#00b894" };
const COR_ACUMULADO = "#334155";

const DIMENSOES = [
  { label: "Produtos", value: "PRODUTO", singular: "produto", plural: "produtos" },
  { label: "Clientes", value: "CLIENTE", singular: "cliente", plural: "clientes" },
  { label: "Vendedores", value: "VENDEDOR", singular: "vendedor", plural: "vendedores" },
];

const pct = (v) => `${Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

function ClasseTag({ classe }) {
  return (
    <span className="abc-classe" style={{ "--cor": COR_CLASSE[classe] }}>
      {classe}
    </span>
  );
}

function DicaGrafico({ active, payload }) {
  if (!active || !payload?.length) return null;
  const i = payload[0].payload;
  return (
    <div className="analise-dica">
      <strong>
        {i.posicao}º · {i.nome}
      </strong>
      <span>
        <ClasseTag classe={i.classe} /> {moeda(i.faturamento)}
      </span>
      <span>Participação {pct(i.participacao)}</span>
      <span>Acumulado {pct(i.acumulado)}</span>
    </div>
  );
}

/**
 * Curva ABC comercial: produtos, clientes ou vendedores classificados pelo
 * faturamento das vendas registradas (GET /vendas/abc). Administrador e Gestor.
 */
export default function CurvaAbcComercial() {
  const [periodo, setPeriodo] = useState(null);
  const [dimensao, setDimensao] = useState("PRODUTO");
  const inicio = periodo?.[0] && periodo?.[1] ? dataLocalISO(periodo[0]) : "";
  const fim = inicio ? dataLocalISO(periodo[1]) : "";
  const params = useMemo(() => ({ dimensao, ...(inicio ? { inicio, fim } : {}) }), [dimensao, inicio, fim]);
  const { data: c, loading, error, reload } = useApi("/vendas/abc", params);
  const d = DIMENSOES.find((x) => x.value === dimensao);
  // A resposta pode ser de outra dimensão enquanto a nova carrega.
  const atual = c && c.dimensao === dimensao ? c : null;
  const grafico = useMemo(() => (atual?.itens || []).map((i, n) => ({ ...i, posicao: n + 1 })), [atual]);

  return (
    <div className="system-page analise-pagina">
      <div className="page-header">
        <div>
          <h1>Curva ABC Comercial</h1>
          <p>
            Quais {d.plural} concentram o faturamento.
            {atual && ` Período ${formatarData(atual.periodo.inicio)} a ${formatarData(atual.periodo.fim)}.`}
          </p>
        </div>
        <div className="executivo-periodo analise-filtros">
          <SelectButton value={dimensao} options={DIMENSOES} onChange={(e) => e.value && setDimensao(e.value)} aria-label="Classificar" allowEmpty={false} />
          <Calendar
            value={periodo ?? (atual ? [isoParaData(atual.periodo.inicio), isoParaData(atual.periodo.fim)] : null)}
            onChange={(e) => setPeriodo(e.value)}
            selectionMode="range"
            readOnlyInput
            hideOnRangeSelection
            maxDate={new Date()}
            dateFormat="dd/mm/yy"
            placeholder="Janela padrão"
            aria-label="Período"
            showIcon
          />
          {periodo && <Button icon="pi pi-times" text aria-label="Voltar à janela padrão" onClick={() => setPeriodo(null)} />}
          <Button icon="pi pi-refresh" outlined aria-label="Atualizar" onClick={reload} loading={loading} />
        </div>
      </div>

      <EstadoConsulta loading={loading && !atual} error={error} onRetry={reload} />

      {atual && (
        <>
          <section className="abc-classes" aria-label="Resumo por classe">
            {["A", "B", "C"].map((k) => {
              const g = atual.classes[k];
              return (
                <article key={k} className="executivo-indicador abc-cartao" style={{ "--cor": COR_CLASSE[k] }}>
                  <header>
                    <span>
                      <ClasseTag classe={k} /> Classe {k}
                    </span>
                    <small>{k === "A" ? `até ${atual.limites.A}%` : k === "B" ? `até ${atual.limites.B}%` : "restante"}</small>
                  </header>
                  <strong>{pct(g.pct_faturamento)}</strong>
                  <small className="executivo-base">
                    do faturamento · {numero(g.quantidade)} {d.singular}(s) ({pct(g.pct_quantidade)}) · {moeda(g.faturamento)}
                  </small>
                </article>
              );
            })}
          </section>

          {atual.nao_identificado?.vendas > 0 && (
            <p className="page-muted" role="note">
              {numero(atual.nao_identificado.vendas)} venda(s) sem {d.singular} identificado ({moeda(atual.nao_identificado.faturamento)},{" "}
              {pct(atual.nao_identificado.participacao)} do faturamento do período) ficam fora da curva.
            </p>
          )}

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Curva de Pareto</h2>
                <p>
                  Barras: participação de cada {d.singular} (cor da classe). Linha: participação acumulada. Total classificado{" "}
                  {moeda(atual.total)}.
                </p>
              </div>
            </div>
            {grafico.length === 0 ? (
              <p className="page-muted">Nenhuma venda com {d.singular} identificado no período.</p>
            ) : (
              <>
                <div className="analise-legenda" aria-hidden="true">
                  {["A", "B", "C"].map((k) => (
                    <span key={k}>
                      <i style={{ background: COR_CLASSE[k] }} /> Classe {k}
                    </span>
                  ))}
                  <span>
                    <i className="linha" style={{ background: COR_ACUMULADO }} /> Acumulado
                  </span>
                </div>
                <div className="executivo-grafico">
                  <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart data={grafico} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={1}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="posicao" fontSize={11} tickLine={false} interval="preserveStartEnd" stroke="#94a3b8" />
                      <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} fontSize={11} width={40} stroke="#94a3b8" />
                      <Tooltip content={<DicaGrafico />} cursor={{ fill: "rgba(148,163,184,0.15)" }} />
                      <ReferenceLine y={atual.limites.A} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: `A ${atual.limites.A}%`, position: "insideTopRight", fontSize: 11, fill: "#475569" }} />
                      <ReferenceLine y={atual.limites.B} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: `B ${atual.limites.B}%`, position: "insideBottomRight", fontSize: 11, fill: "#475569" }} />
                      <Bar dataKey="participacao" name="Participação" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                        {grafico.map((g) => (
                          <Cell key={g.posicao} fill={COR_CLASSE[g.classe]} />
                        ))}
                      </Bar>
                      <Line dataKey="acumulado" name="Acumulado" stroke={COR_ACUMULADO} strokeWidth={2} dot={false} isAnimationActive={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <p className="page-muted">Eixo horizontal: posição no ranking (1 = maior faturamento).</p>
              </>
            )}
          </section>

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>{d.label} classificados</h2>
                <p>
                  {numero(atual.itens.length)} {d.singular}(s) com venda no período, do maior para o menor faturamento.
                </p>
              </div>
            </div>
            <DataTable value={atual.itens} dataKey="id" paginator rows={20} size="small" stripedRows responsiveLayout="scroll" emptyMessage="Nenhuma venda no período.">
              <Column header="#" body={(_, o) => o.rowIndex + 1} style={{ width: 48 }} />
              <Column header="Classe" body={(i) => <ClasseTag classe={i.classe} />} style={{ width: 70 }} />
              <Column
                header={d.label.slice(0, -1)}
                body={(i) => (
                  <div className="analise-produto">
                    <strong>{i.nome}</strong>
                    {i.sku && <small>{i.sku}</small>}
                  </div>
                )}
              />
              {dimensao === "PRODUTO" && <Column header="Vendido" body={(i) => `${numero(i.quantidade)} ${i.unidade || ""}`} />}
              <Column header="Vendas" body={(i) => numero(i.vendas)} />
              <Column header="Faturamento" body={(i) => moeda(i.faturamento)} />
              {dimensao !== "PRODUTO" && <Column header="Ticket médio" body={(i) => moeda(i.ticket_medio)} />}
              <Column header="Part." body={(i) => pct(i.participacao)} />
              <Column header="Acum." body={(i) => pct(i.acumulado)} />
            </DataTable>
          </section>

          <div className="executivo-colunas">
            <details className="page-card executivo-limitacoes" open>
              <summary>Como calculamos</summary>
              <ul>
                {atual.formula.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </details>
            <details className="page-card executivo-limitacoes">
              <summary>Limitações</summary>
              <ul>
                {atual.limitacoes.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </details>
          </div>
        </>
      )}
    </div>
  );
}
