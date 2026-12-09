import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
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

const percentual = (v) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function valorIndicador(i) {
  if (i.valor === null) return "—";
  if (i.formato === "nota") return `${i.valor.toLocaleString("pt-BR")} / 5`;
  return percentual(i.valor);
}

/** Cartão de indicador com memória de cálculo e drill-down. */
function Indicador({ i }) {
  const [aberto, setAberto] = useState(false);
  return (
    <article className={`executivo-indicador${i.valor === null ? " sem-base" : ""}`}>
      <header>
        <span>{i.titulo}</span>
        {i.momento === "atual" && <small className="executivo-agora">agora</small>}
      </header>
      <strong>{valorIndicador(i)}</strong>
      <small className="executivo-base">
        {i.valor === null
          ? "Sem base no período"
          : i.formato === "nota"
            ? `${numero(i.denominador)} avaliação(ões)`
            : `${numero(i.numerador)} de ${numero(i.denominador)}`}
      </small>
      <footer>
        <button type="button" className="link-button" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
          Como calculamos
        </button>
        <Link to={i.link}>Ver detalhes</Link>
      </footer>
      {aberto && <p className="executivo-formula">{i.formula}</p>}
    </article>
  );
}

/** Etapas do fluxo de reposição no período, com barras proporcionais. */
function Funil({ r, compras }) {
  const etapas = [
    { rotulo: "Recomendações registradas", valor: r.recomendacoes, link: "/app/estoque/decisoes" },
    { rotulo: "Decididas", valor: r.decididas, link: "/app/estoque/decisoes" },
    { rotulo: "Aprovadas (aceitas + ajustadas)", valor: r.aceitas + r.ajustadas, link: "/app/estoque/decisoes?situacao=ACEITAR" },
    { rotulo: "Viraram compra", valor: r.viraram_compra, link: "/app/estoque/compras" },
  ];
  const topo = Math.max(...etapas.map((e) => e.valor), 1);
  return (
    <div className="executivo-funil">
      {etapas.map((e) => (
        <Link key={e.rotulo} to={e.link} className="executivo-etapa">
          <span>{e.rotulo}</span>
          <span className="executivo-barra" aria-hidden="true">
            <span style={{ width: `${(e.valor / topo) * 100}%` }} />
          </span>
          <strong>{numero(e.valor)}</strong>
        </Link>
      ))}
      <p className="page-muted">
        Rejeitadas {numero(r.rejeitadas)} · pendentes válidas {numero(r.pendentes_validas)} · vencidas sem decisão{" "}
        {numero(r.vencidas_sem_decisao)}
        {r.horas_ate_decisao_media !== null &&
          ` · tempo médio até decidir ${r.horas_ate_decisao_media.toLocaleString("pt-BR")} h`}
        {r.variacao_media_ajuste !== null && ` · ajuste médio ${percentual(r.variacao_media_ajuste)}`}
        {` · compras criadas ${numero(compras.criadas)}, recebidas ${numero(compras.recebidas)}`}
      </p>
    </div>
  );
}

/**
 * Visão executiva do estoque (FEAT 15). Cada número leva à lista que o
 * explica (drill-down) e mostra a própria fórmula. Somente Administrador e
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
        { rotulo: "Sem estoque", valor: p.situacao.sem_estoque, link: "/app/estoque/controle?status=SEM_ESTOQUE", cor: "red" },
        { rotulo: "Abaixo do mínimo", valor: p.situacao.abaixo_minimo, link: "/app/estoque/controle?status=ABAIXO_MINIMO", cor: "orange" },
        { rotulo: "Acima do máximo", valor: p.situacao.acima_maximo, link: "/app/estoque/controle?status=ACIMA_MAXIMO", cor: "blue" },
        { rotulo: "Saldo divergente", valor: p.situacao.divergentes, link: "/app/estoque/controle?divergencia=1", cor: "red" },
        { rotulo: "Precisam de compra", valor: p.situacao.precisam_compra, link: "/app/estoque/sugestao-compra", cor: "orange" },
        { rotulo: "Sem fornecedor", valor: p.situacao.sem_fornecedor, link: "/app/estoque/sugestao-compra", cor: "orange" },
        { rotulo: "Compras atrasadas", valor: p.situacao.compras_atrasadas, link: "/app/estoque/compras?status=ABERTA", cor: "red" },
      ]
    : [];

  return (
    <div className="system-page painel-executivo">
      <div className="page-header">
        <div>
          <h1>Painel Executivo</h1>
          <p>
            Fluxo de reposição de ponta a ponta: situação, recomendações, decisões, compras e qualidade das explicações.
            {p && ` Período ${formatarData(p.periodo.inicio)} a ${formatarData(p.periodo.fim)} · atualizado em ${dataHora(p.atualizado_em)}.`}
          </p>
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

      <EstadoConsulta loading={loading && !p} error={error} onRetry={reload} />

      {p && (
        <>
          <section className="executivo-indicadores" aria-label="Indicadores">
            {p.indicadores.map((i) => (
              <Indicador key={i.chave} i={i} />
            ))}
          </section>

          <div className="executivo-colunas">
            <section className="page-card">
              <div className="module-card-heading">
                <div>
                  <h2>Situação agora</h2>
                  <p>{numero(p.situacao.produtos_ativos)} produtos ativos. Clique para abrir a lista filtrada.</p>
                </div>
              </div>
              <div className="executivo-situacao">
                {situacao.map((s) => (
                  <button key={s.rotulo} type="button" className={`executivo-chip ${s.valor ? s.cor : ""}`} onClick={() => navigate(s.link)}>
                    <strong>{numero(s.valor)}</strong>
                    <span>{s.rotulo}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="page-card">
              <div className="module-card-heading">
                <div>
                  <h2>Fluxo de reposição no período</h2>
                  <p>Da recomendação calculada à compra. A decisão é sempre do gestor.</p>
                </div>
              </div>
              <Funil r={p.reposicao} compras={p.compras} />
            </section>
          </div>

          <div className="executivo-colunas">
            <section className="page-card">
              <div className="module-card-heading">
                <div>
                  <h2>Movimentações por semana</h2>
                  <p>
                    Quantidade de lançamentos no razão (não de unidades).{" "}
                    <Link to={p.links.movimentacoes_periodo}>Ver movimentações do período</Link>
                  </p>
                </div>
              </div>
              {p.movimentacao.por_semana.length === 0 ? (
                <p className="page-muted">Nenhum lançamento no período.</p>
              ) : (
                <div className="executivo-grafico">
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={p.movimentacao.por_semana.map((s) => ({ ...s, rotulo: formatarData(s.semana).slice(0, 5) }))}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="rotulo" fontSize={12} />
                      <YAxis allowDecimals={false} fontSize={12} width={32} />
                      <Tooltip labelFormatter={(l) => `Semana de ${l}`} />
                      <Legend />
                      <Bar dataKey="entradas" name="Entradas" stackId="m" fill="#16a34a" />
                      <Bar dataKey="saidas" name="Saídas" stackId="m" fill="#2563eb" />
                      <Bar dataKey="ajustes" name="Ajustes" stackId="m" fill="#f59e0b" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              {p.movimentacao.ajustes_por_motivo.length > 0 && (
                <p className="page-muted">
                  Ajustes por motivo:{" "}
                  {p.movimentacao.ajustes_por_motivo.map((m) => `${m.rotulo} (${numero(m.quantidade)})`).join(" · ")} ·{" "}
                  <Link to={p.links.ajustes_periodo}>ver ajustes</Link>
                </p>
              )}
            </section>

            <section className="page-card">
              <div className="module-card-heading">
                <div>
                  <h2>Explicações da IA</h2>
                  <p>
                    {numero(p.ia.explicacoes)} pedida(s): {numero(p.ia.por_ia)} pela IA e {numero(p.ia.por_regras)} pelas regras
                    (IA indisponível). Avaliação humana: {numero(p.ia.avaliacoes)} avaliação(ões) de{" "}
                    {numero(p.ia.avaliadores)} avaliador(es).
                  </p>
                </div>
              </div>
              {p.ia.avaliacoes === 0 ? (
                <p className="page-muted">
                  Nenhuma avaliação no período. Avalie as explicações em Decisões de Reposição ou no diálogo de decisão.
                </p>
              ) : (
                <ul className="executivo-criterios">
                  {Object.entries(CRITERIOS).map(([c, rotulo]) => (
                    <li key={c}>
                      <span>{rotulo}</span>
                      <span className="executivo-barra" aria-hidden="true">
                        <span style={{ width: `${((p.ia.medias[c] ?? 0) / 5) * 100}%` }} />
                      </span>
                      <strong>{p.ia.medias[c]?.toLocaleString("pt-BR") ?? "—"}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <details className="page-card executivo-limitacoes">
            <summary>Limitações destes números</summary>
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
