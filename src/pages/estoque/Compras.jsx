import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { Tag } from "primereact/tag";
import { InputNumber } from "primereact/inputnumber";
import NovaCompraDialog from "./NovaCompraDialog";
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
  PARCIAL: { rotulo: "Recebida em parte", severity: "warning" },
  RECEBIDA: { rotulo: "Recebida", severity: "success" },
  CANCELADA: { rotulo: "Cancelada", severity: "danger" },
};
const ABERTAS = ["PEDIDA", "PARCIAL"];
// O filtro de status é feito no servidor (?status= na URL). ABERTA = PEDIDA ou PARCIAL.
const FILTROS = [
  { value: "ABERTA", label: "Em aberto" },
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
            {i.quantidade_recebida > 0 && i.quantidade_recebida < i.quantidade && (
              <small className="compras-parcial">
                {" "}
                · recebido {numero(i.quantidade_recebida)}
                {i.pendente > 0 ? `, falta ${numero(i.pendente)}` : ""}
              </small>
            )}
          </li>
        ))}
      </ul>
      {compra.recebimentos?.length > 0 && (
        <p className="compras-obs">
          Recebimentos: {compra.recebimentos.map((e) => formatarData(e.data_recebimento)).join(", ")}
        </p>
      )}
      {compra.observacao && <p className="compras-obs">{compra.observacao}</p>}
    </div>
  );
}

export default function Compras() {
  const { can } = usePermissions();
  // A gestão pede e cancela; quem confere a mercadoria (qualquer perfil) recebe.
  const podeGerir = can(PERMISSIONS.MANAGE_REPLENISHMENT);
  const podeReceber = can(PERMISSIONS.RECEIVE_PURCHASE);
  const [searchParams, setSearchParams] = useSearchParams();
  // PEDIDA (links antigos) abre o filtro "Em aberto", que também mostra as parciais.
  const bruto = searchParams.get("status") ?? "ABERTA";
  const status = bruto === "PEDIDA" ? "ABERTA" : bruto;
  const params = useMemo(() => (status ? { status } : undefined), [status]);
  const { data, loading, error, reload } = useApi("/compras", params);

  const [acao, setAcao] = useState(null); // { tipo: "receber" | "cancelar", compra }
  const [dataRecebimento, setDataRecebimento] = useState(hojeISO());
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroAcao, setErroAcao] = useState("");
  const [aviso, setAviso] = useState("");
  const [receber, setReceber] = useState({}); // item_compra_id → quantidade a receber agora
  const [novaCompra, setNovaCompra] = useState(false);

  function abrirAcao(tipo, compra) {
    setAcao({ tipo, compra });
    setDataRecebimento(hojeISO());
    setTexto("");
    setErroAcao("");
    setReceber(Object.fromEntries(compra.itens.filter((i) => i.pendente > 0).map((i) => [i.id, i.pendente])));
  }

  const totalAReceber = Object.values(receber).reduce((t, q) => t + (q || 0), 0);

  async function confirmar() {
    const { tipo, compra } = acao;
    setEnviando(true);
    setErroAcao("");
    try {
      if (tipo === "receber") {
        const { data: r } = await api.post(`/compras/${compra.id}/receber`, {
          data_recebimento: dataRecebimento,
          observacao: texto || undefined,
          itens: Object.entries(receber)
            .filter(([, q]) => q > 0)
            .map(([id, q]) => ({ item_compra_id: Number(id), quantidade: q })),
        });
        setAviso(
          `Compra #${r.compra_id} ${r.status === "PARCIAL" ? "recebida em parte" : "recebida"} em ${formatarData(r.data_recebimento)}${r.no_prazo ? " (no prazo)" : " (com atraso)"}: ` +
            r.movimentos.map((m) => `+${numero(m.quantidade)} ${m.produto} (saldo ${numero(m.saldo_apos)})`).join(", ") +
            (r.status === "PARCIAL" ? `. Ainda faltam ${numero(r.pendente_total)} unidade(s), que continuam em trânsito.` : "."),
        );
      } else {
        await api.post(`/compras/${compra.id}/cancelar`, { motivo: texto || undefined });
        setAviso(
          compra.status === "PARCIAL"
            ? `Pendente da compra #${compra.id} cancelado. O que já foi recebido continua no estoque.`
            : `Compra #${compra.id} cancelada. O estoque não foi alterado.`,
        );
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
          <p>Acompanhe o que foi pedido e registre o recebimento, total ou parcial, para dar entrada no estoque.</p>
        </div>
        {podeGerir && (
          <Button label="Nova compra" icon="pi pi-plus" className="compras-nova" onClick={() => setNovaCompra(true)} />
        )}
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
            podeReceber || podeGerir
              ? (c) =>
                  ABERTAS.includes(c.status)
                    ? [
                        ...(podeReceber
                          ? [{ label: "Receber", icon: "pi pi-box", showLabel: true, primary: true, onClick: (x) => abrirAcao("receber", x) }]
                          : []),
                        ...(podeGerir
                          ? [{ label: "Cancelar compra", icon: "pi pi-times-circle", severity: "danger", onClick: (x) => abrirAcao("cancelar", x) }]
                          : []),
                      ]
                    : []
              : undefined
          }
        />
      </div>

      <Dialog
        header={
          acao?.tipo === "receber"
            ? `Receber compra #${compra?.id}`
            : compra?.status === "PARCIAL"
              ? `Cancelar o pendente da compra #${compra?.id}`
              : `Cancelar compra #${compra?.id}`
        }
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
              disabled={acao?.tipo === "receber" && (!dataRecebimento || totalAReceber === 0)}
              onClick={confirmar}
            />
          </>
        }
      >
        {compra && acao.tipo === "receber" && (
          <>
            <p>
              Confira o que <strong>{compra.fornecedor?.razao_social}</strong> entregou. Se veio menos, diminua a
              quantidade: o resto continua em trânsito para um próximo recebimento.
            </p>
            <ul className="compras-receber">
              {compra.itens
                .filter((i) => i.pendente > 0)
                .map((i) => (
                  <li key={i.id}>
                    <span>
                      <strong>{i.produto.nome}</strong>
                      <small>
                        pedido {numero(i.quantidade)} {i.produto.unidade}
                        {i.quantidade_recebida > 0 && ` · já recebido ${numero(i.quantidade_recebida)}`} · pendente{" "}
                        {numero(i.pendente)}
                      </small>
                    </span>
                    <InputNumber
                      value={receber[i.id] ?? 0}
                      onValueChange={(e) => setReceber((r) => ({ ...r, [i.id]: e.value ?? 0 }))}
                      min={0}
                      max={i.pendente}
                      locale="pt-BR"
                      suffix={` ${i.produto.unidade}`}
                      aria-label={`Quantidade recebida de ${i.produto.nome}`}
                      inputClassName="compras-receber-input"
                    />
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
              Cada recebimento gera uma entrada no estoque. A compra fica “Recebida em parte” até não restar
              pendente.
            </p>
          </>
        )}
        {compra && acao.tipo === "cancelar" && (
          <>
            <p>
              {compra.status === "PARCIAL" ? (
                <>
                  O que falta receber de {compra.fornecedor?.razao_social} deixará de contar como em trânsito. O que
                  já chegou continua no estoque.
                </>
              ) : (
                <>
                  A compra de <strong>{moeda(compra.valor)}</strong> com {compra.fornecedor?.razao_social} deixará de
                  contar como em trânsito. O estoque não muda.
                </>
              )}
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

      <NovaCompraDialog
        visible={novaCompra}
        onHide={() => setNovaCompra(false)}
        onCriada={(c) => {
          setNovaCompra(false);
          setAviso(`Compra #${c.id} criada para ${c.fornecedor?.razao_social}: ${moeda(c.valor)}, prevista para ${formatarData(c.data_prevista)}.`);
          if (status !== "ABERTA") setSearchParams({ status: "ABERTA" });
          else reload();
        }}
      />
    </div>
  );
}
