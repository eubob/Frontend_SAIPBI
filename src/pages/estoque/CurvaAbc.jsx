import { useMemo, useState } from "react";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { SelectButton } from "primereact/selectbutton";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Tag } from "primereact/tag";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Cell,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { dataLocalISO, isoParaData } from "../../components/common/tabelaPadrao";
import { data as formatarData, moeda, numero } from "../../utils/formatters";
import { STATUS_ESTOQUE } from "./rotulos";
import "../Pages.css";
import "./PainelExecutivo.css";
import "./Analises.css";

// Cores categóricas fixas por classe (a cor segue a classe, nunca a posição).
const COR_CLASSE = { A: "#257de0", B: "#f47230", C: "#00b894" };
const COR_ACUMULADO = "#334155";

const CRITERIOS = [
  { label: "Receita", value: "RECEITA" },
  { label: "Quantidade", value: "QUANTIDADE" },
  { label: "Custo", value: "CUSTO" },
];

const pct = (v) => `${Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

function ClasseTag({ classe }) {
  return (
    <span className="abc-classe" style={{ "--cor": COR_CLASSE[classe] }}>
      {classe}
    </span>
  );
}

function DicaGrafico({ active, payload, formatarValor }) {
  if (!active || !payload?.length) return null;
  const i = payload[0].payload;
  return (
    <div className="analise-dica">
      <strong>
        {i.posicao}º · {i.nome}
      </strong>
      <span>
        <ClasseTag classe={i.classe} /> {formatarValor(i.valor)}
      </span>
      <span>Participação {pct(i.participacao)}</span>
      <span>Acumulado {pct(i.acumulado)}</span>
    </div>
  );
}

/**
 * Curva ABC (FEAT 08): classifica os produtos pelo valor vendido na janela,
 * com a fórmula e os limites visíveis. Somente Administrador e Gestor.
 */
export default function CurvaAbc() {
  const [periodo, setPeriodo] = useState(null);
  const [criterio, setCriterio] = useState("RECEITA");
  const inicio = periodo?.[0] && periodo?.[1] ? dataLocalISO(periodo[0]) : "";
  const fim = inicio ? dataLocalISO(periodo[1]) : "";
  const params = useMemo(() => ({ criterio, ...(inicio ? { inicio, fim } : {}) }), [criterio, inicio, fim]);
  const { data: c, loading, error, reload } = useApi("/estoque/abc", params);

  const emDinheiro = c?.unidade_valor === "BRL";
  const formatarValor = (v) => (emDinheiro ? moeda(v) : `${numero(v)} un`);
  const grafico = useMemo(
    () =>
      (c?.itens || [])
        .filter((i) => !i.sem_venda)
        .map((i, n) => ({
          posicao: n + 1,
          nome: i.produto.nome,
          classe: i.classe,
          valor: i.valor,
          participacao: i.participacao,
          acumulado: i.acumulado,
        })),
    [c],
  );

  return (
    <div className="system-page analise-pagina">
      <div className="page-header">
        <div>
          <h1>Curva ABC</h1>
          <p>
            Quais produtos concentram o valor vendido.
            {c && ` Período ${formatarData(c.periodo.inicio)} a ${formatarData(c.periodo.fim)}.`}
          </p>
        </div>
        <div className="executivo-periodo analise-filtros">
          <SelectButton
            value={criterio}
            options={CRITERIOS}
            onChange={(e) => e.value && setCriterio(e.value)}
            aria-label="Critério"
            allowEmpty={false}
          />
          <Calendar
            value={periodo ?? (c ? [isoParaData(c.periodo.inicio), isoParaData(c.periodo.fim)] : null)}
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

      <EstadoConsulta loading={loading && !c} error={error} onRetry={reload} />

      {c && (
        <>
          <section className="abc-classes" aria-label="Resumo por classe">
            {["A", "B", "C"].map((k) => {
              const g = c.classes[k];
              return (
                <article key={k} className="executivo-indicador abc-cartao" style={{ "--cor": COR_CLASSE[k] }}>
                  <header>
                    <span>
                      <ClasseTag classe={k} /> Classe {k}
                    </span>
                    <small>{k === "A" ? `até ${c.limites.A}%` : k === "B" ? `até ${c.limites.B}%` : "restante"}</small>
                  </header>
                  <strong>{pct(g.pct_valor)}</strong>
                  <small className="executivo-base">
                    do valor · {numero(g.produtos)} produto(s) ({pct(g.pct_produtos)}) · {formatarValor(g.valor)}
                  </small>
                  {g.sem_estoque > 0 && <small className="abc-alerta">{numero(g.sem_estoque)} sem estoque agora</small>}
                </article>
              );
            })}
          </section>

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Curva de Pareto</h2>
                <p>
                  Barras: participação de cada produto (cor da classe). Linha: participação acumulada. Total{" "}
                  {formatarValor(c.total)}.
                </p>
              </div>
            </div>
            {grafico.length === 0 ? (
              <p className="page-muted">Nenhuma venda no período: todos os produtos ficam na classe C.</p>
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
                      <Tooltip content={<DicaGrafico formatarValor={formatarValor} />} cursor={{ fill: "rgba(148,163,184,0.15)" }} />
                      <ReferenceLine y={c.limites.A} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: `A ${c.limites.A}%`, position: "insideTopRight", fontSize: 11, fill: "#475569" }} />
                      <ReferenceLine y={c.limites.B} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: `B ${c.limites.B}%`, position: "insideBottomRight", fontSize: 11, fill: "#475569" }} />
                      <Bar dataKey="participacao" name="Participação" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                        {grafico.map((g) => (
                          <Cell key={g.posicao} fill={COR_CLASSE[g.classe]} />
                        ))}
                      </Bar>
                      <Line dataKey="acumulado" name="Acumulado" stroke={COR_ACUMULADO} strokeWidth={2} dot={false} isAnimationActive={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <p className="page-muted">Eixo horizontal: posição do produto no ranking (1 = maior valor). Produtos sem venda ficam fora do gráfico.</p>
              </>
            )}
          </section>

          <section className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Produtos classificados</h2>
                <p>{numero(c.itens.length)} produto(s) ativo(s), do maior para o menor valor.</p>
              </div>
            </div>
            <DataTable value={c.itens} dataKey="produto.id" paginator rows={20} size="small" stripedRows responsiveLayout="scroll" emptyMessage="Nenhum produto ativo.">
              <Column header="#" body={(_, o) => o.rowIndex + 1} style={{ width: 48 }} />
              <Column header="Classe" body={(i) => <ClasseTag classe={i.classe} />} style={{ width: 70 }} />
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
              <Column header="Vendido" body={(i) => `${numero(i.quantidade_vendida)} ${i.produto.unidade || ""}`} />
              <Column header="Valor" body={(i) => (i.sem_venda ? <span className="page-muted">sem venda</span> : formatarValor(i.valor))} />
              <Column header="Part." body={(i) => pct(i.participacao)} />
              <Column header="Acum." body={(i) => pct(i.acumulado)} />
              <Column
                header="Estoque agora"
                body={(i) =>
                  i.status ? (
                    <span className="analise-estoque">
                      {numero(i.saldo)}{" "}
                      <Tag value={STATUS_ESTOQUE[i.status]?.rotulo ?? i.status} severity={STATUS_ESTOQUE[i.status]?.classe} rounded />
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
            </DataTable>
          </section>

          <div className="executivo-colunas">
            <details className="page-card executivo-limitacoes" open>
              <summary>Como calculamos</summary>
              <ul>
                {c.formula.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </details>
            <details className="page-card executivo-limitacoes">
              <summary>Limitações</summary>
              <ul>
                {c.limitacoes.map((l) => (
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
