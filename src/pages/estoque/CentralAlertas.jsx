import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { SelectButton } from "primereact/selectbutton";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import useApi from "../../hooks/useApi";
import api from "../../services/AxiosInstance";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { TABELA_PADRAO, dataLocalISO } from "../../components/common/tabelaPadrao";
import { dataHora, numero } from "../../utils/formatters";
import "../Pages.css";
import "../../components/common/ListaCadastro.css";
import "./PainelExecutivo.css";
import "./Analises.css";

const SEVERIDADE = {
  ALTA: { rotulo: "Alta", severity: "danger" },
  MEDIA: { rotulo: "Média", severity: "warning" },
  BAIXA: { rotulo: "Baixa", severity: "info" },
};
const SITUACOES = [
  { label: "Abertos", value: "ABERTO" },
  { label: "Resolvidos", value: "RESOLVIDO" },
  { label: "Todos", value: "" },
];

function duracao(inicio, fim) {
  const min = Math.max(0, Math.round((new Date(fim) - new Date(inicio)) / 60000));
  if (min < 60) return `${min} min`;
  if (min < 48 * 60) return `${Math.round(min / 6) / 10} h`;
  return `${Math.round(min / 144) / 10} dias`;
}

/**
 * Central de alertas (FEAT 14): cada ocorrência persistida, desde quando
 * está aberta, quantas verificações a viram e quem da gestão a reconheceu.
 */
export default function CentralAlertas() {
  const [status, setStatus] = useState("ABERTO");
  const [tipo, setTipo] = useState(null);
  const [periodo, setPeriodo] = useState(null);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(25);
  const [reconhecendo, setReconhecendo] = useState(null);
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroAcao, setErroAcao] = useState("");
  const [verificando, setVerificando] = useState(false);
  const [verificacao, setVerificacao] = useState(null);

  const periodoCompleto = Boolean(periodo?.[0] && periodo?.[1]);
  const params = useMemo(
    () => ({
      pagina,
      por_pagina: porPagina,
      ...(status ? { status } : {}),
      ...(tipo ? { tipo } : {}),
      ...(periodoCompleto ? { inicio: dataLocalISO(periodo[0]), fim: dataLocalISO(periodo[1]) } : {}),
    }),
    [pagina, porPagina, status, tipo, periodoCompleto, periodo],
  );
  const { data, loading, error, reload } = useApi("/alertas/ocorrencias", params);
  const r = data?.resumo;

  async function verificar() {
    setVerificando(true);
    setErroAcao("");
    try {
      const { data: v } = await api.post("/alertas/sincronizar", {});
      setVerificacao(v);
      reload();
    } catch (e) {
      setErroAcao(e.response?.data?.mensagem || "Não foi possível verificar os alertas.");
    } finally {
      setVerificando(false);
    }
  }

  async function confirmarReconhecer() {
    setSalvando(true);
    setErroAcao("");
    try {
      await api.post(`/alertas/${reconhecendo.id}/reconhecer`, { observacao: observacao.trim() || undefined });
      setReconhecendo(null);
      reload();
    } catch (e) {
      setErroAcao(e.response?.data?.mensagem || "Não foi possível reconhecer o alerta.");
    } finally {
      setSalvando(false);
    }
  }

  const filtro = (fn) => (v) => {
    fn(v);
    setPagina(1);
  };

  return (
    <div className="system-page analise-pagina">
      <div className="page-header">
        <div>
          <h1>Central de Alertas</h1>
          <p>Cada problema de estoque e compras vira uma ocorrência: abre quando a regra passa a valer e fecha sozinha quando deixa de valer.</p>
        </div>
        <div className="executivo-periodo analise-filtros">
          <Button label="Verificar agora" icon="pi pi-sync" outlined onClick={verificar} loading={verificando} />
        </div>
      </div>

      {verificacao && (
        <Message
          severity="success"
          className="analise-mensagem"
          text={`Verificado às ${dataHora(verificacao.verificado_em)}: ${numero(verificacao.abertos)} aberto(s), ${numero(verificacao.novos)} novo(s), ${numero(verificacao.resolvidos)} resolvido(s) agora.`}
        />
      )}
      {erroAcao && !reconhecendo && <Message severity="error" className="analise-mensagem" text={erroAcao} />}

      {r && (
        <section className="executivo-indicadores" aria-label="Resumo">
          <article className="executivo-indicador">
            <header><span>Abertos agora</span></header>
            <strong>{numero(r.abertos)}</strong>
            <small className="executivo-base">{numero(r.abertos_reconhecidos)} reconhecido(s) pela gestão</small>
          </article>
          <article className="executivo-indicador">
            <header><span>Ocorrências {periodoCompleto ? "no período" : "registradas"}</span></header>
            <strong>{numero(r.ocorrencias_periodo)}</strong>
            <small className="executivo-base">{numero(r.resolvidos_periodo)} já resolvida(s)</small>
          </article>
          <article className="executivo-indicador">
            <header><span>Tempo médio até resolver</span></header>
            <strong>{r.horas_ate_resolver_media === null ? "—" : `${r.horas_ate_resolver_media.toLocaleString("pt-BR")} h`}</strong>
            <small className="executivo-base">Da verificação que viu o problema à que o viu resolvido</small>
          </article>
          <article className="executivo-indicador">
            <header><span>Abertos por tipo</span></header>
            <ul className="alertas-tipos">
              {r.abertos_por_tipo.length === 0 && <li className="executivo-base">Nenhum</li>}
              {r.abertos_por_tipo.map((t) => (
                <li key={t.tipo}>
                  <button type="button" className="link-button" onClick={() => { setTipo(t.tipo); setStatus("ABERTO"); setPagina(1); }}>
                    {t.rotulo}
                  </button>
                  <strong>{numero(t.abertos)}</strong>
                </li>
              ))}
            </ul>
          </article>
        </section>
      )}

      <div className="page-card">
        <div className="lista-toolbar">
          <SelectButton value={status} options={SITUACOES} onChange={(e) => e.value !== null && filtro(setStatus)(e.value)} aria-label="Situação" allowEmpty={false} />
          <Dropdown
            value={tipo}
            options={(data?.tipos || []).map((t) => ({ label: t.rotulo, value: t.valor }))}
            onChange={(e) => filtro(setTipo)(e.value ?? null)}
            placeholder="Tipo"
            aria-label="Tipo"
            showClear
            className="lista-filtro"
          />
          <Calendar
            value={periodo}
            onChange={(e) => {
              setPeriodo(e.value);
              if (!e.value || (e.value[0] && e.value[1])) setPagina(1);
            }}
            selectionMode="range"
            readOnlyInput
            hideOnRangeSelection
            showButtonBar
            maxDate={new Date()}
            dateFormat="dd/mm/yy"
            placeholder="Aberto no período"
            aria-label="Aberto no período"
            showIcon
            className="lista-filtro"
          />
          <Button icon="pi pi-refresh" outlined aria-label="Atualizar lista" onClick={reload} loading={loading} className="lista-recarregar" />
        </div>

        <EstadoConsulta loading={false} error={error} onRetry={reload} />

        <DataTable
          {...TABELA_PADRAO}
          value={data?.itens || []}
          loading={loading}
          lazy
          paginator
          first={(pagina - 1) * porPagina}
          rows={porPagina}
          totalRecords={data?.total || 0}
          rowsPerPageOptions={[25, 50, 100]}
          onPage={(e) => {
            setPagina(e.page + 1);
            setPorPagina(e.rows);
          }}
          emptyMessage={
            <div className="lista-estado">
              <i className="pi pi-check-circle" aria-hidden="true" />
              <p>{status === "ABERTO" && !tipo ? "Nenhum alerta aberto." : "Nenhuma ocorrência com esses filtros."}</p>
            </div>
          }
        >
          <Column header="Prioridade" body={(a) => <Tag value={SEVERIDADE[a.severidade].rotulo} severity={SEVERIDADE[a.severidade].severity} rounded />} style={{ width: 100 }} />
          <Column
            header="Alerta"
            className="lista-col-principal"
            body={(a) => (
              <div className="analise-produto">
                <strong>{a.link ? <Link to={a.link}>{a.titulo}</Link> : a.titulo}</strong>
                <small>{a.descricao}</small>
              </div>
            )}
          />
          <Column
            header="Situação"
            body={(a) =>
              a.status === "ABERTO" ? (
                <span className="alerta-situacao">
                  <Tag value="Aberto" severity="warning" rounded /> há {duracao(a.primeiro_em, new Date())}
                </span>
              ) : (
                <span className="alerta-situacao">
                  <Tag value="Resolvido" severity="success" rounded /> em {duracao(a.primeiro_em, a.resolvido_em)}
                </span>
              )
            }
          />
          <Column
            header="Visto"
            body={(a) => (
              <span className="alerta-situacao" title={`Última verificação: ${dataHora(a.ultimo_em)}`}>
                {dataHora(a.primeiro_em)} · {numero(a.verificacoes)}×
              </span>
            )}
          />
          <Column
            header="Reconhecido"
            body={(a) =>
              a.reconhecido_em ? (
                <div className="analise-produto">
                  <span>{a.reconhecido_por?.nome ?? "Usuário removido"}</span>
                  <small>
                    {dataHora(a.reconhecido_em)}
                    {a.observacao && ` · ${a.observacao}`}
                  </small>
                </div>
              ) : a.status === "ABERTO" ? (
                <Button
                  label="Reconhecer"
                  size="small"
                  text
                  onClick={() => {
                    setObservacao("");
                    setErroAcao("");
                    setReconhecendo(a);
                  }}
                />
              ) : (
                "—"
              )
            }
          />
        </DataTable>
      </div>

      {data?.limitacoes && (
        <details className="page-card executivo-limitacoes">
          <summary>Como funciona e limitações</summary>
          <ul>
            {data.limitacoes.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      )}

      <Dialog
        header="Reconhecer alerta"
        visible={Boolean(reconhecendo)}
        onHide={() => setReconhecendo(null)}
        style={{ width: "min(480px, 95vw)" }}
        footer={
          <>
            <Button label="Cancelar" text onClick={() => setReconhecendo(null)} />
            <Button label="Reconhecer" icon="pi pi-check" onClick={confirmarReconhecer} loading={salvando} />
          </>
        }
      >
        {reconhecendo && (
          <div className="alerta-reconhecer">
            <p>
              <strong>{reconhecendo.titulo}</strong>
              <br />
              <small className="page-muted">{reconhecendo.descricao}</small>
            </p>
            <p className="page-muted">Reconhecer registra que a gestão viu e está tratando. O alerta continua aberto até a regra deixar de valer.</p>
            <label htmlFor="alerta-observacao">Observação (opcional)</label>
            <InputTextarea id="alerta-observacao" value={observacao} onChange={(e) => setObservacao(e.target.value)} rows={3} maxLength={255} autoResize />
            {erroAcao && <Message severity="error" text={erroAcao} />}
          </div>
        )}
      </Dialog>
    </div>
  );
}
