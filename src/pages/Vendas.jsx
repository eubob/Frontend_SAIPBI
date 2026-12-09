import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Calendar } from "primereact/calendar";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { InputTextarea } from "primereact/inputtextarea";
import { Tag } from "primereact/tag";
import api from "../services/AxiosInstance";
import useApi from "../hooks/useApi";
import usePermissions from "../hooks/usePermissions";
import { PERMISSIONS } from "../config/permissions";
import ListaCadastro from "../components/common/ListaCadastro";
import EstadoConsulta from "../components/common/EstadoConsulta";
import { dataLocalISO, isoParaData } from "../components/common/tabelaPadrao";
import { data as formatarData, dataHora, moeda, numero } from "../utils/formatters";
import "./Pages.css";
import "../components/common/masterData.css";
import "./Vendas.css";

const STATUS = {
  REGISTRADA: { rotulo: "Registrada", severity: "success" },
  CANCELADA: { rotulo: "Estornada", severity: "danger" },
};
const FILTROS = [
  { value: "", label: "Todas" },
  { value: "REGISTRADA", label: "Registradas" },
  { value: "CANCELADA", label: "Estornadas" },
];

/** Itens e trilha de uma venda, carregados ao expandir a linha. */
function DetalheVenda({ id }) {
  const { data: v, loading, error, reload } = useApi(`/vendas/${id}`);
  if (!v) return <EstadoConsulta loading={loading} error={error} onRetry={reload} />;
  return (
    <div className="vendas-detalhe">
      <ul>
        {v.itens.map((i) => (
          <li key={i.id}>
            {numero(i.quantidade)} {i.produto.unidade} × {i.produto.nome}{" "}
            <small>
              ({i.produto.sku}) · {moeda(i.preco_unitario)} = {moeda(i.subtotal)}
            </small>
          </li>
        ))}
      </ul>
      <p>
        Registrada por {v.usuario?.nome || "carga de dados (sem autor)"} em {dataHora(v.data_hora)}.
        {v.observacao && ` Observação: ${v.observacao}`}
      </p>
      {v.status === "CANCELADA" && (
        <p className="vendas-estorno">
          Estornada por {v.cancelada_por?.nome || "—"} em {dataHora(v.cancelada_em)}
          {v.motivo_cancelamento ? `: ${v.motivo_cancelamento}` : ""}. O estoque foi devolvido.
        </p>
      )}
    </div>
  );
}

/**
 * Vendas registradas (FEAT 04): consulta por todos os perfis; estorno com
 * motivo para Administrador e Gestor. Valores brutos (quantidade × preço).
 */
export default function Vendas() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") ?? "";
  const [periodo, setPeriodo] = useState(null);
  const inicio = periodo?.[0] && periodo?.[1] ? dataLocalISO(periodo[0]) : "";
  const fim = inicio ? dataLocalISO(periodo[1]) : "";
  const params = useMemo(
    () => ({ ...(status ? { status } : {}), ...(inicio ? { inicio, fim } : {}) }),
    [status, inicio, fim],
  );
  const { data, loading, error, reload } = useApi("/vendas", params);

  const [estorno, setEstorno] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  async function estornar() {
    setEnviando(true);
    setErro("");
    try {
      await api.post(`/vendas/${estorno.id}/estornar`, { motivo: motivo.trim() });
      setAviso(`Venda #${estorno.id} estornada. As quantidades voltaram ao estoque.`);
      setEstorno(null);
      reload();
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível estornar a venda.");
    } finally {
      setEnviando(false);
    }
  }

  const colunas = [
    {
      field: "id",
      header: "Venda",
      primary: true,
      body: (v) => (
        <span className="lista-duas-linhas">
          <span>#{v.id}</span>
          <small>{v.itens} item(ns)</small>
        </span>
      ),
    },
    { field: "data_hora", header: "Data", body: (v) => dataHora(v.data_hora) },
    { field: "cliente.nome", header: "Cliente", body: (v) => v.cliente?.nome || <span className="lista-vazio">—</span> },
    { field: "usuario.nome", header: "Registrada por", hideOnMobile: true, body: (v) => v.usuario?.nome || <span className="lista-vazio">—</span> },
    { field: "valor", header: "Valor", align: "right", body: (v) => moeda(v.valor) },
    {
      field: "status",
      header: "Status",
      body: (v) => <Tag value={STATUS[v.status].rotulo} severity={STATUS[v.status].severity} rounded />,
    },
  ];

  return (
    <div className="system-page vendas-page">
      <div className="page-header">
        <div>
          <h1>Vendas</h1>
          <p>
            Vendas registradas com baixa de estoque.
            {data && ` Período ${formatarData(data.periodo.inicio)} a ${formatarData(data.periodo.fim)}.`}
          </p>
        </div>
        <div className="vendas-periodo">
          <Calendar
            value={periodo ?? (data ? [isoParaData(data.periodo.inicio), isoParaData(data.periodo.fim)] : null)}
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
        </div>
      </div>

      {aviso && (
        <div className="compras-aviso vendas-aviso" role="status">
          {aviso}{" "}
          <button type="button" className="link-button" onClick={() => setAviso("")}>
            Fechar
          </button>
        </div>
      )}

      <div className="page-card">
        <EstadoConsulta loading={false} error={error} onRetry={reload} />
        <ListaCadastro
          value={data?.vendas}
          loading={loading}
          columns={colunas}
          statusField={null}
          searchFields={[(v) => `#${v.id} ${v.id} ${v.cliente?.nome || ""} ${v.usuario?.nome || ""}`]}
          searchPlaceholder="Buscar nº, cliente ou vendedor..."
          statusOptions={FILTROS}
          statusValue={status}
          onStatusChange={(valor) => setSearchParams(valor ? { status: valor } : {}, { replace: true })}
          entityLabel="venda"
          onReload={reload}
          onNew={can(PERMISSIONS.REGISTER_SALE) ? () => navigate("/app/comercial/nova-venda") : undefined}
          newLabel="Nova venda"
          rowExpansion={(v) => <DetalheVenda id={v.id} />}
          actions={
            can(PERMISSIONS.REVERSE_SALE)
              ? (v) =>
                  v.status === "REGISTRADA"
                    ? [
                        {
                          label: "Estornar",
                          icon: "pi pi-replay",
                          severity: "danger",
                          onClick: (x) => {
                            setEstorno(x);
                            setMotivo("");
                            setErro("");
                          },
                        },
                      ]
                    : []
              : undefined
          }
        />
      </div>

      <Dialog
        header={`Estornar venda #${estorno?.id ?? ""}`}
        visible={Boolean(estorno)}
        onHide={() => !enviando && setEstorno(null)}
        style={{ width: "min(500px, 95vw)" }}
        footer={
          <>
            <Button label="Voltar" text onClick={() => setEstorno(null)} disabled={enviando} />
            <Button
              label="Estornar venda"
              icon="pi pi-replay"
              severity="danger"
              loading={enviando}
              disabled={!motivo.trim()}
              onClick={estornar}
            />
          </>
        }
      >
        {estorno && (
          <div className="venda-form">
            <p>
              A venda de <strong>{moeda(estorno.valor)}</strong>
              {estorno.cliente ? ` para ${estorno.cliente.nome}` : ""} será marcada como estornada e as quantidades
              voltam ao estoque. A venda e o estorno continuam no histórico.
            </p>
            <label className="venda-campo">
              <span>Motivo (obrigatório)</span>
              <InputTextarea
                rows={2}
                autoResize
                maxLength={255}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ex.: cliente desistiu, venda lançada em duplicidade"
              />
            </label>
            {erro && (
              <p className="venda-erro" role="alert">
                {erro}
              </p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
