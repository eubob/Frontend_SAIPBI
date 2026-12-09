import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bot,
  ChevronRight,
  ClipboardCheck,
  Gauge,
  PackageX,
  ShoppingCart,
  Star,
  Target,
  ThumbsUp,
  TrendingDown,
  Truck,
} from "lucide-react";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { dataLocalISO, isoParaData } from "../../components/common/tabelaPadrao";
import { data as formatarData, dataHora, numero } from "../../utils/formatters";
import "../Pages.css";
import "./PainelExecutivo.css";

const CRITERIOS = {
  aderencia: "Aderência aos parâmetros",
  correcao: "Correção factual",
  clareza: "Clareza",
  sem_invencao: "Sem invenções",
  utilidade: "Utilidade para decidir",
};

/** Ícone e cor de destaque de cada indicador; chaves novas caem no padrão. */
const VISUAL = {
  acuracia_saldo: { icone: Target, tom: "azul" },
  ruptura: { icone: PackageX, tom: "vermelho" },
  abaixo_minimo: { icone: TrendingDown, tom: "laranja" },
  taxa_decisao: { icone: ClipboardCheck, tom: "azul" },
  aceite_integral: { icone: ThumbsUp, tom: "verde" },
  conversao_compra: { icone: ShoppingCart, tom: "azul" },
  pontualidade: { icone: Truck, tom: "verde" },
  fallback_ia: { icone: Bot, tom: "roxo" },
  nota_ia: { icone: Star, tom: "roxo" },
};

const MOVIMENTOS = [
  { chave: "entradas", rotulo: "Entradas", cor: "#16a34a" },
  { chave: "saidas", rotulo: "Saídas", cor: "#1769e8" },
  { chave: "ajustes", rotulo: "Ajustes", cor: "#f59e0b" },
];

const percentual = (v) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function valorIndicador(i) {
  if (i.valor === null) return "—";
  if (i.formato === "nota") return i.valor.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  return percentual(i.valor);
}

/** Cartão de indicador (KPI tile) com medidor e drill-down. Fórmulas ficam na ajuda "?". */
function Indicador({ i }) {
  const { icone: Icone, tom } = VISUAL[i.chave] ?? { icone: Gauge, tom: "azul" };
  const semBase = i.valor === null;
  const preenchimento = semBase ? 0 : i.formato === "nota" ? i.valor / 5 : i.valor;

  return (
    <article className={`executivo-kpi tom-${tom}${semBase ? " sem-base" : ""}`}>
      <header className="executivo-kpi-topo">
        <span className="executivo-kpi-icone" aria-hidden="true">
          <Icone size={16} strokeWidth={2.2} />
        </span>
        <span className="executivo-kpi-titulo">{i.titulo}</span>
      </header>

      <div className="executivo-kpi-valor">
        <strong>{valorIndicador(i)}</strong>
        {i.formato === "nota" && !semBase && <span>/ 5</span>}
      </div>

      <div className="executivo-medidor" aria-hidden="true">
        <span style={{ width: `${Math.min(Math.max(preenchimento, 0), 1) * 100}%` }} />
      </div>

      <div className="executivo-kpi-base">
        <span>
          {semBase
            ? "Sem base no período"
            : i.formato === "nota"
              ? `${numero(i.denominador)} avaliação(ões)`
              : `${numero(i.numerador)} de ${numero(i.denominador)}`}
        </span>
        {i.formato !== "nota" && (
          <span className="executivo-direcao" title={i.menor_melhor ? "Quanto menor, melhor" : "Quanto maior, melhor"}>
            {i.menor_melhor ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
            {i.menor_melhor ? "menor é melhor" : "maior é melhor"}
          </span>
        )}
      </div>

      <footer className="executivo-kpi-acoes">
        <Link to={i.link}>
          Detalhes <ArrowRight size={13} />
        </Link>
      </footer>
    </article>
  );
}

/** Cabeçalho padrão dos blocos do painel. */
function Cabecalho({ titulo, descricao, acao }) {
  return (
    <div className="executivo-bloco-cabecalho">
      <div>
        <h2>{titulo}</h2>
        {descricao && <p>{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}

/** Etapas do fluxo de reposição no período, com conversão entre etapas. */
function Funil({ r, compras }) {
  const etapas = [
    { rotulo: "Recomendações registradas", valor: r.recomendacoes, link: "/app/estoque/decisoes" },
    { rotulo: "Decididas", valor: r.decididas, link: "/app/estoque/decisoes" },
    { rotulo: "Aprovadas (aceitas + ajustadas)", valor: r.aceitas + r.ajustadas, link: "/app/estoque/decisoes?situacao=ACEITAR" },
    { rotulo: "Viraram compra", valor: r.viraram_compra, link: "/app/estoque/compras" },
  ];
  const topo = Math.max(...etapas.map((e) => e.valor), 1);
  const resumo = [
    { rotulo: "Rejeitadas", valor: numero(r.rejeitadas) },
    { rotulo: "Pendentes válidas", valor: numero(r.pendentes_validas) },
    { rotulo: "Vencidas sem decisão", valor: numero(r.vencidas_sem_decisao) },
    {
      rotulo: "Tempo médio até decidir",
      valor: r.horas_ate_decisao_media === null ? "—" : `${r.horas_ate_decisao_media.toLocaleString("pt-BR")} h`,
    },
    { rotulo: "Ajuste médio", valor: r.variacao_media_ajuste === null ? "—" : percentual(r.variacao_media_ajuste) },
    { rotulo: "Compras criadas", valor: numero(compras.criadas) },
    { rotulo: "Compras recebidas", valor: numero(compras.recebidas) },
  ];

  return (
    <>
      <ol className="executivo-funil">
        {etapas.map((e, idx) => {
          const anterior = idx > 0 ? etapas[idx - 1].valor : null;
          return (
            <li key={e.rotulo}>
              <Link to={e.link} className="executivo-etapa">
                <span className="executivo-etapa-num">{idx + 1}</span>
                <span className="executivo-etapa-rotulo">{e.rotulo}</span>
                <span className="executivo-etapa-barra" aria-hidden="true">
                  <span style={{ width: `${Math.max((e.valor / topo) * 100, e.valor ? 3 : 0)}%` }} />
                </span>
                <strong>{numero(e.valor)}</strong>
                <span className="executivo-etapa-conversao">
                  {anterior === null ? "" : anterior ? percentual(e.valor / anterior) : "—"}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <dl className="executivo-resumo">
        {resumo.map((s) => (
          <div key={s.rotulo}>
            <dt>{s.rotulo}</dt>
            <dd>{s.valor}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function TooltipMovimentos({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((t, p) => t + (p.value ?? 0), 0);
  return (
    <div className="executivo-tooltip">
      <strong>Semana de {label}</strong>
      {payload.map((p) => (
        <div key={p.dataKey}>
          <i style={{ background: p.color }} />
          <span>{p.name}</span>
          <b>{numero(p.value)}</b>
        </div>
      ))}
      <div className="executivo-tooltip-total">
        <span>Total</span>
        <b>{numero(total)}</b>
      </div>
    </div>
  );
}

/**
 * Visão executiva do estoque (FEAT 15). Cada número leva à lista que o
 * explica (drill-down); fórmulas e limitações ficam na ajuda "?" (config/ajuda.js). Somente Administrador e
 * Gestor; os links apontam para telas que esses perfis podem abrir.
 */
export default function PainelExecutivo() {
  const navigate = useNavigate();
  const [periodo, setPeriodo] = useState(null);
  const inicio = periodo?.[0] && periodo?.[1] ? dataLocalISO(periodo[0]) : "";
  const fim = inicio ? dataLocalISO(periodo[1]) : "";
  const params = useMemo(() => (inicio ? { inicio, fim } : undefined), [inicio, fim]);
  const { data: p, loading, error, reload } = useApi("/estoque/painel-executivo", params);

  const situacao = p
    ? [
        { rotulo: "Sem estoque", valor: p.situacao.sem_estoque, link: "/app/estoque/controle?status=SEM_ESTOQUE", tom: "vermelho" },
        { rotulo: "Saldo divergente", valor: p.situacao.divergentes, link: "/app/estoque/controle?divergencia=1", tom: "vermelho" },
        { rotulo: "Compras atrasadas", valor: p.situacao.compras_atrasadas, link: "/app/estoque/compras?status=ABERTA", tom: "vermelho" },
        { rotulo: "Abaixo do mínimo", valor: p.situacao.abaixo_minimo, link: "/app/estoque/controle?status=ABAIXO_MINIMO", tom: "laranja" },
        { rotulo: "Precisam de compra", valor: p.situacao.precisam_compra, link: "/app/estoque/sugestao-compra", tom: "laranja" },
        { rotulo: "Sem fornecedor", valor: p.situacao.sem_fornecedor, link: "/app/estoque/sugestao-compra", tom: "laranja" },
        { rotulo: "Acima do máximo", valor: p.situacao.acima_maximo, link: "/app/estoque/controle?status=ACIMA_MAXIMO", tom: "azul" },
      ]
    : [];
  const pendencias = situacao.reduce((t, s) => t + (s.valor ? 1 : 0), 0);

  const indicadoresAgora = p ? p.indicadores.filter((i) => i.momento === "atual") : [];
  const indicadoresPeriodo = p ? p.indicadores.filter((i) => i.momento !== "atual") : [];
  const semanas = p ? p.movimentacao.por_semana.map((s) => ({ ...s, rotulo: formatarData(s.semana).slice(0, 5) })) : [];
  const totais = MOVIMENTOS.map((m) => ({ ...m, total: semanas.reduce((t, s) => t + (s[m.chave] ?? 0), 0) }));

  return (
    <div className="system-page painel-executivo">
      <div className="page-header executivo-cabecalho">
        <div>
          <span className="executivo-sobretitulo">Estoque · Visão gerencial</span>
          <h1>Painel Executivo</h1>
          <p>Fluxo de reposição de ponta a ponta: situação, recomendações, decisões, compras e qualidade das explicações.</p>
        </div>
        <div className="executivo-periodo">
          <Calendar
            value={periodo ?? (p ? [isoParaData(p.periodo.inicio), isoParaData(p.periodo.fim)] : null)}
            onChange={(e) => setPeriodo(e.value)}
            selectionMode="range"
            readOnlyInput
            hideOnRangeSelection
            maxDate={new Date()}
            dateFormat="dd/mm/yy"
            placeholder="Últimos 30 dias"
            aria-label="Período"
            showIcon
          />
          {periodo && <Button icon="pi pi-times" text aria-label="Voltar aos últimos 30 dias" onClick={() => setPeriodo(null)} />}
          <Button icon="pi pi-refresh" outlined aria-label="Atualizar" onClick={reload} loading={loading} />
        </div>
      </div>

      {p && (
        <div className="executivo-meta">
          <span>
            <b>Período</b> {formatarData(p.periodo.inicio)} a {formatarData(p.periodo.fim)} · {numero(p.periodo.dias)} dias
          </span>
          <span>
            <b>Produtos ativos</b> {numero(p.situacao.produtos_ativos)}
          </span>
          <span>
            <b>Atualizado em</b> {dataHora(p.atualizado_em)}
          </span>
        </div>
      )}

      <EstadoConsulta loading={loading && !p} error={error} onRetry={reload} />

      {p && (
        <>
          <section className="executivo-secao" aria-labelledby="exec-agora">
            <div className="executivo-secao-titulo">
              <h2 id="exec-agora">Situação agora</h2>
              <span className="executivo-selo-agora">
                <Activity size={12} /> tempo real
              </span>
            </div>
            <div className="executivo-agora-grade">
              <div className="executivo-kpis executivo-kpis-agora">
                {indicadoresAgora.map((i) => (
                  <Indicador key={i.chave} i={i} />
                ))}
              </div>

              <div className="page-card executivo-bloco executivo-atencao">
                <Cabecalho
                  titulo="Pontos de atenção"
                  descricao={pendencias ? `${pendencias} de ${situacao.length} com ocorrências` : "Nenhuma ocorrência"}
                />
                <ul>
                  {situacao.map((s) => (
                    <li key={s.rotulo}>
                      <button
                        type="button"
                        className={`executivo-atencao-item${s.valor ? ` tom-${s.tom}` : " zerado"}`}
                        onClick={() => navigate(s.link)}
                      >
                        <i aria-hidden="true" />
                        <span>{s.rotulo}</span>
                        <strong>{numero(s.valor)}</strong>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="executivo-secao" aria-labelledby="exec-periodo">
            <div className="executivo-secao-titulo">
              <h2 id="exec-periodo">Desempenho no período</h2>
            </div>
            <div className="executivo-kpis executivo-kpis-periodo">
              {indicadoresPeriodo.map((i) => (
                <Indicador key={i.chave} i={i} />
              ))}
            </div>
          </section>

          <div className="executivo-colunas">
            <section className="page-card executivo-bloco">
              <Cabecalho
                titulo="Fluxo de reposição"
                descricao="Da recomendação calculada à compra. A decisão é sempre do gestor."
                acao={<span className="executivo-legenda-conversao">% = conversão da etapa anterior</span>}
              />
              <div className="executivo-bloco-corpo">
                <Funil r={p.reposicao} compras={p.compras} />
              </div>
            </section>

            <section className="page-card executivo-bloco">
              <Cabecalho
                titulo="Movimentações por semana"
                descricao="Quantidade de lançamentos no razão (não de unidades)."
                acao={
                  <Link className="executivo-link" to={p.links.movimentacoes_periodo}>
                    Ver movimentações <ArrowRight size={13} />
                  </Link>
                }
              />
              <div className="executivo-bloco-corpo">
                <div className="executivo-totais">
                  {totais.map((m) => (
                    <div key={m.chave}>
                      <span>
                        <i style={{ background: m.cor }} aria-hidden="true" />
                        {m.rotulo}
                      </span>
                      <strong>{numero(m.total)}</strong>
                    </div>
                  ))}
                </div>
                {semanas.length === 0 ? (
                  <p className="executivo-vazio">Nenhum lançamento no período.</p>
                ) : (
                  <div className="executivo-grafico">
                    <ResponsiveContainer width="100%" height={230}>
                      <BarChart data={semanas} barCategoryGap="28%">
                        <CartesianGrid stroke="#edf1f5" vertical={false} />
                        <XAxis dataKey="rotulo" fontSize={11} tickLine={false} axisLine={{ stroke: "#e4eaf2" }} tick={{ fill: "#7d8ba1" }} />
                        <YAxis allowDecimals={false} fontSize={11} width={34} tickLine={false} axisLine={false} tick={{ fill: "#7d8ba1" }} />
                        <Tooltip content={<TooltipMovimentos />} cursor={{ fill: "rgba(23, 105, 232, 0.06)" }} />
                        {MOVIMENTOS.map((m, idx) => (
                          <Bar
                            key={m.chave}
                            dataKey={m.chave}
                            name={m.rotulo}
                            stackId="m"
                            fill={m.cor}
                            radius={idx === MOVIMENTOS.length - 1 ? [4, 4, 0, 0] : 0}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {p.movimentacao.ajustes_por_motivo.length > 0 && (
                  <div className="executivo-motivos">
                    <span>Ajustes por motivo</span>
                    {p.movimentacao.ajustes_por_motivo.map((m) => (
                      <span key={m.rotulo} className="executivo-tag">
                        {m.rotulo} <b>{numero(m.quantidade)}</b>
                      </span>
                    ))}
                    <Link className="executivo-link" to={p.links.ajustes_periodo}>
                      Ver ajustes <ArrowRight size={13} />
                    </Link>
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="page-card executivo-bloco">
            <Cabecalho
              titulo="Explicações da IA"
              descricao="Origem das explicações pedidas e avaliação humana por critério (notas de 1 a 5)."
            />
            <div className="executivo-bloco-corpo executivo-ia">
              <dl className="executivo-ia-numeros">
                <div>
                  <dt>Explicações pedidas</dt>
                  <dd>{numero(p.ia.explicacoes)}</dd>
                </div>
                <div>
                  <dt>Pela IA</dt>
                  <dd>{numero(p.ia.por_ia)}</dd>
                </div>
                <div>
                  <dt>Pelas regras (IA indisponível)</dt>
                  <dd>{numero(p.ia.por_regras)}</dd>
                </div>
                <div>
                  <dt>Avaliações · avaliadores</dt>
                  <dd>
                    {numero(p.ia.avaliacoes)} · {numero(p.ia.avaliadores)}
                  </dd>
                </div>
              </dl>
              {p.ia.avaliacoes === 0 ? (
                <div className="executivo-vazio executivo-vazio-ia">
                  <Star size={18} aria-hidden="true" />
                  <p>
                    Nenhuma avaliação no período. Avalie as explicações em{" "}
                    <Link to="/app/estoque/decisoes">Decisões de Reposição</Link> ou no diálogo de decisão.
                  </p>
                </div>
              ) : (
                <ul className="executivo-criterios">
                  {Object.entries(CRITERIOS).map(([c, rotulo]) => (
                    <li key={c}>
                      <span>{rotulo}</span>
                      <span className="executivo-medidor" aria-hidden="true">
                        <span style={{ width: `${((p.ia.medias[c] ?? 0) / 5) * 100}%` }} />
                      </span>
                      <strong>{p.ia.medias[c]?.toLocaleString("pt-BR") ?? "—"}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
