import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { Tag } from "primereact/tag";
import api from "../../services/AxiosInstance";
import useApi from "../../hooks/useApi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import ListaCadastro from "../../components/common/ListaCadastro";
import { data as formatarData, hojeISO, moeda, numero } from "../../utils/formatters";
import "../Pages.css";
import "../../components/common/masterData.css";
import "./Compras.css";

const STATUS = {
  PEDIDA: { rotulo: "Em trânsito", severity: "info" },
  RECEBIDA: { rotulo: "Recebida", severity: "success" },
  CANCELADA: { rotulo: "Cancelada", severity: "danger" },
};
// O filtro de status é feito no servidor (?status= na URL).
const FILTROS = [
  { value: "PEDIDA", label: "Em trânsito" },
  { value: "RECEBIDA", label: "Recebidas" },
  { value: "CANCELADA", label: "Canceladas" },
  { value: "", label: "Todas" },
];

const textoDaCompra = (c) =>
  `#${c.id} ${c.id} ${c.fornecedor?.razao_social || ""} ${c.itens.map((i) => `${i.produto.nome} ${i.produto.sku}`).join(" ")}`;

function ItensDaCompra({ compra }) {
  return (
    <div className="compras-detalhe">
      <ul>
        {compra.itens.map((i) => (
          <li key={i.id}>
            {numero(i.quantidade)} {i.produto.unidade} × {i.produto.nome}{" "}
            <small>
              ({i.produto.sku}) · {moeda(i.custo_unitario)} = {moeda(i.subtotal)}
            </small>
          </li>
        ))}
      </ul>
      {compra.observacao && <p className="compras-obs">{compra.observacao}</p>}
    </div>
  );
}

export default function Compras() {
  const { can } = usePermissions();
  const podeOperar = can(PERMISSIONS.MANAGE_MASTER_DATA);
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") ?? "PEDIDA";
  const params = useMemo(() => (status ? { status } : undefined), [status]);
  const { data, loading, error, reload } = useApi("/compras", params);

  const [acao, setAcao] = useState(null); // { tipo: "receber" | "cancelar", compra }
  const [dataRecebimento, setDataRecebimento] = useState(hojeISO());
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroAcao, setErroAcao] = useState("");
  const [aviso, setAviso] = useState("");

  function abrirAcao(tipo, compra) {
    setAcao({ tipo, compra });
    setDataRecebimento(hojeISO());
    setTexto("");
    setErroAcao("");
  }

  async function confirmar() {
    const { tipo, compra } = acao;
    setEnviando(true);
    setErroAcao("");
    try {
      if (tipo === "receber") {
        const { data: r } = await api.post(`/compras/${compra.id}/receber`, {
          data_recebimento: dataRecebimento,
          observacao: texto || undefined,
        });
        setAviso(
          `Compra #${r.compra_id} recebida em ${formatarData(r.data_recebimento)}${r.no_prazo ? " (no prazo)" : " (com atraso)"}: ` +
            r.movimentos.map((m) => `+${numero(m.quantidade)} ${m.produto} (saldo ${numero(m.saldo_apos)})`).join(", ") +
            ".",
        );
      } else {
        await api.post(`/compras/${compra.id}/cancelar`, { motivo: texto || undefined });
        setAviso(`Compra #${compra.id} cancelada. O estoque não foi alterado.`);
      }
      setAcao(null);
      reload();
    } catch (e) {
      setErroAcao(e.response?.data?.mensagem || "Não foi possível concluir a operação.");
    } finally {
      setEnviando(false);
    }
  }

  const compra = acao?.compra;
  const colunas = [
    {
      field: "id",
      header: "Compra",
      primary: true,
      body: (c) => (
        <span className="lista-duas-linhas">
          <span>#{c.id}</span>
          <small>{c.itens.length} item(ns)</small>
        </span>
      ),
    },
    { field: "fornecedor.razao_social", header: "Fornecedor" },
    { field: "data_pedido", header: "Pedido", body: (c) => formatarData(c.data_pedido) },
    {
      field: "data_prevista",
      header: "Previsão",
      body: (c) => (
        <span className="compras-previsao">
          {formatarData(c.data_prevista)}
          {c.atrasada && <Tag value="Atrasada" severity="warning" rounded />}
        </span>
      ),
    },
    { field: "valor", header: "Valor", align: "right", body: (c) => moeda(c.valor) },
    {
      field: "status",
      header: "Status",
      body: (c) => <Tag value={STATUS[c.status].rotulo} severity={STATUS[c.status].severity} rounded />,
    },
    {
      field: "data_recebimento",
      header: "Recebida em",
      body: (c) => (c.data_recebimento ? formatarData(c.data_recebimento) : <span className="lista-vazio">—</span>),
    },
  ];

  return (
    <div className="system-page compras-page">
      <div className="page-header">
        <div>
          <h1>Compras</h1>
          <p>Acompanhe o que foi pedido e registre o recebimento para dar entrada no estoque.</p>
        </div>
      </div>

      {aviso && (
        <div className="compras-aviso" role="status">
          {aviso}{" "}
          <button type="button" className="link-button" onClick={() => setAviso("")}>
            Fechar
          </button>
        </div>
      )}

      <div className="page-card">
        {error && (
          <div role="alert" className="master-error">
            {error} <Button label="Tentar novamente" text onClick={reload} />
          </div>
        )}
        <ListaCadastro
          value={data}
          loading={loading}
          columns={colunas}
          statusField={null}
          searchFields={[textoDaCompra]}
          searchPlaceholder="Buscar nº, fornecedor ou produto..."
          statusOptions={FILTROS}
          statusValue={status}
          onStatusChange={(valor) => setSearchParams({ status: valor })}
          entityLabel="compra"
          onReload={reload}
          rowExpansion={(c) => <ItensDaCompra compra={c} />}
          actions={
            podeOperar
              ? (c) =>
                  c.status === "PEDIDA"
                    ? [
                        { label: "Receber", icon: "pi pi-box", showLabel: true, primary: true, onClick: (x) => abrirAcao("receber", x) },
                        { label: "Cancelar compra", icon: "pi pi-times-circle", severity: "danger", onClick: (x) => abrirAcao("cancelar", x) },
                      ]
                    : []
              : undefined
          }
        />
      </div>

      <Dialog
        header={acao?.tipo === "receber" ? `Receber compra #${compra?.id}` : `Cancelar compra #${compra?.id}`}
        visible={Boolean(acao)}
        onHide={() => !enviando && setAcao(null)}
        style={{ width: "min(540px, 95vw)" }}
        footer={
          <>
            <Button label="Voltar" text onClick={() => setAcao(null)} disabled={enviando} />
            <Button
              label={acao?.tipo === "receber" ? "Confirmar recebimento" : "Cancelar compra"}
              icon={acao?.tipo === "receber" ? "pi pi-check" : "pi pi-times"}
              severity={acao?.tipo === "receber" ? undefined : "danger"}
              loading={enviando}
              disabled={acao?.tipo === "receber" && !dataRecebimento}
              onClick={confirmar}
            />
          </>
        }
      >
        {compra && acao.tipo === "receber" && (
          <>
            <p>
              Confira os itens entregues por <strong>{compra.fornecedor?.razao_social}</strong>. As quantidades
              abaixo serão somadas ao estoque e registradas nas movimentações.
            </p>
            <ul className="compras-lista-dialogo">
              {compra.itens.map((i) => (
                <li key={i.id}>
                  <strong>
                    +{numero(i.quantidade)} {i.produto.unidade}
                  </strong>{" "}
                  {i.produto.nome}
                </li>
              ))}
            </ul>
            <label className="compras-campo">
              Data do recebimento
              <input
                type="date"
                value={dataRecebimento}
                min={compra.data_pedido}
                max={hojeISO()}
                onChange={(e) => setDataRecebimento(e.target.value)}
              />
            </label>
            <label className="compras-campo">
              Observação (opcional)
              <textarea
                rows={2}
                maxLength={500}
                value={texto}
                placeholder="Ex.: nota fiscal 1234, conferido por..."
                onChange={(e) => setTexto(e.target.value)}
              />
            </label>
            <p className="compras-nota">
              Recebimento total: se a entrega veio incompleta, receba somente quando estiver completa
              (recebimento parcial ainda não é suportado).
            </p>
          </>
        )}
        {compra && acao.tipo === "cancelar" && (
          <>
            <p>
              A compra de <strong>{moeda(compra.valor)}</strong> com {compra.fornecedor?.razao_social} deixará de
              contar como em trânsito. O estoque não muda.
            </p>
            <label className="compras-campo">
              Motivo (opcional)
              <textarea rows={2} maxLength={200} value={texto} onChange={(e) => setTexto(e.target.value)} />
            </label>
          </>
        )}
        {erroAcao && (
          <p className="compras-erro" role="alert">
            {erroAcao}
          </p>
        )}
      </Dialog>
    </div>
  );
}
