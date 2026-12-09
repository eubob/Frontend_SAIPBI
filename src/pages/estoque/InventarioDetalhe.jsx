import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputNumber } from "primereact/inputnumber";
import { InputText } from "primereact/inputtext";
import { SelectButton } from "primereact/selectbutton";
import { Message } from "primereact/message";
import { Toast } from "primereact/toast";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import useApi from "../../hooks/useApi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import api from "../../services/AxiosInstance";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { TABELA_PADRAO } from "../../components/common/tabelaPadrao";
import { dataHora, moeda, numero, porcentagem } from "../../utils/formatters";
import { StatusInventario, StatusItem } from "./inventarioRotulos";
import "../Pages.css";
import "../../components/common/ListaCadastro.css";
import "./PainelExecutivo.css";
import "./Analises.css";
import "./Inventario.css";

const CONTAVEIS = ["PENDENTE", "RECONTAR", "CONTADO"];

const sinal = (n) => (n > 0 ? `+${numero(n)}` : numero(n));
const classeDif = (n) => (n < 0 ? "inventario-dif-neg" : n > 0 ? "inventario-dif-pos" : "");

/** Um inventário: contagem cega (todos os perfis) e decisão das diferenças (gestão). */
export default function InventarioDetalhe() {
  const { id } = useParams();
  const { can } = usePermissions();
  const gestao = can(PERMISSIONS.ADJUST_STOCK);
  const toast = useRef(null);
  const { data: inv, loading, error, reload } = useApi(`/inventarios/${id}`);
  const [digitado, setDigitado] = useState({});
  const [filtro, setFiltro] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [selecao, setSelecao] = useState([]);
  const [ocupado, setOcupado] = useState(false);

  const aberto = inv?.status === "ABERTO";
  const r = inv?.resumo;
  const pendentesDigitados = Object.keys(digitado).length;

  const filtros = useMemo(
    () => [
      { label: "Todos", value: "TODOS" },
      { label: "A contar", value: "A_CONTAR" },
      ...(gestao && aberto ? [{ label: "Aguardando decisão", value: "DECIDIR" }] : []),
      ...(!inv?.contagem_cega ? [{ label: "Com diferença", value: "DIFERENCA" }] : []),
    ],
    [gestao, aberto, inv?.contagem_cega],
  );

  const itens = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (inv?.itens || []).filter((i) => {
      if (filtro === "A_CONTAR" && !["PENDENTE", "RECONTAR"].includes(i.status)) return false;
      if (filtro === "DECIDIR" && i.status !== "CONTADO") return false;
      if (filtro === "DIFERENCA" && !i.diferenca) return false;
      if (!termo) return true;
      return [i.produto.nome, i.produto.sku, i.produto.categoria].some((v) => v?.toLowerCase().includes(termo));
    });
  }, [inv, filtro, busca]);

  const erroDe = (e, padrao) => e.response?.data?.mensagem || padrao;

  async function salvarContagens() {
    setOcupado(true);
    try {
      await api.post(`/inventarios/${id}/contagens`, {
        itens: Object.entries(digitado).map(([produto_id, quantidade]) => ({ produto_id: Number(produto_id), quantidade })),
      });
      toast.current?.show({ severity: "success", summary: `${pendentesDigitados} contagem(ns) salva(s)` });
      setDigitado({});
      reload();
    } catch (e) {
      toast.current?.show({ severity: "error", summary: "Contagens não salvas", detail: erroDe(e, "Tente novamente.") });
    } finally {
      setOcupado(false);
    }
  }

  async function decidir(lista, decisao) {
    setOcupado(true);
    try {
      const { data } = await api.post(`/inventarios/${id}/decisoes`, {
        itens: lista.map((i) => ({ produto_id: i.produto.id, decisao })),
      });
      const ok = lista.length - data.erros.length;
      if (ok) toast.current?.show({ severity: "success", summary: `${ok} item(ns) decidido(s)` });
      for (const erro of data.erros) toast.current?.show({ severity: "warn", summary: "Item não decidido", detail: erro.mensagem, life: 8000 });
      setSelecao([]);
      reload();
    } catch (e) {
      toast.current?.show({ severity: "error", summary: "Decisão não registrada", detail: erroDe(e, "Tente novamente.") });
    } finally {
      setOcupado(false);
    }
  }

  function encerrar(acao) {
    const fechar = acao === "fechar";
    const semContagem = (inv?.itens || []).filter((i) => ["PENDENTE", "RECONTAR"].includes(i.status)).length;
    confirmDialog({
      header: fechar ? "Fechar o inventário?" : "Cancelar o inventário?",
      message: fechar
        ? `O resultado fica registrado e não aceita mais contagens.${semContagem ? ` ${semContagem} produto(s) sem contagem ficam como "não contado" e não entram na acurácia.` : ""}`
        : "As contagens são descartadas e o estoque não muda.",
      icon: fechar ? "pi pi-lock" : "pi pi-times-circle",
      acceptLabel: fechar ? "Fechar inventário" : "Cancelar inventário",
      rejectLabel: "Voltar",
      acceptClassName: fechar ? undefined : "p-button-danger",
      accept: async () => {
        setOcupado(true);
        try {
          await api.post(`/inventarios/${id}/${acao}`, {});
          reload();
        } catch (e) {
          toast.current?.show({ severity: "error", summary: "Não foi possível concluir", detail: erroDe(e, "Tente novamente."), life: 8000 });
        } finally {
          setOcupado(false);
        }
      },
    });
  }

  if (!inv) {
    return (
      <div className="system-page analise-pagina">
        <EstadoConsulta loading={loading} error={error} onRetry={reload} />
      </div>
    );
  }

  const decidiveis = selecao.filter((i) => i.status === "CONTADO");

  return (
    <div className="system-page analise-pagina">
      <Toast ref={toast} />
      <ConfirmDialog />
      <div className="page-header">
        <div>
          <Link to="/app/estoque/inventario" className="link-voltar">← Inventários</Link>
          <h1>
            {inv.descricao} <StatusInventario status={inv.status} />
          </h1>
          <p>
            #{inv.id} · aberto por {inv.aberto_por?.nome ?? "—"} em {dataHora(inv.aberto_em)}
            {inv.encerrado_em ? ` · encerrado por ${inv.encerrado_por?.nome ?? "—"} em ${dataHora(inv.encerrado_em)}` : ""}
          </p>
        </div>
        {gestao && aberto && (
          <div className="executivo-periodo analise-filtros">
            <Button label="Cancelar" icon="pi pi-times" outlined severity="danger" onClick={() => encerrar("cancelar")} disabled={ocupado} />
            <Button label="Fechar inventário" icon="pi pi-lock" onClick={() => encerrar("fechar")} disabled={ocupado} />
          </div>
        )}
      </div>

      {inv.contagem_cega && (
        <Message
          severity="info"
          className="analise-mensagem"
          text="Conte o que está na prateleira e digite a quantidade. O saldo do sistema fica oculto até o fechamento, para a contagem não ser influenciada."
        />
      )}

      <section className="executivo-indicadores" aria-label="Resumo do inventário">
        <article className="executivo-indicador">
          <header><span>Contados</span></header>
          <strong>{numero(r.contados)} / {numero(r.produtos)}</strong>
          <small className="executivo-base">{numero(r.pendentes)} a contar</small>
        </article>
        {inv.contagem_cega ? (
          <article className="executivo-indicador">
            <header><span>Aguardando a gestão</span></header>
            <strong>{numero(r.aguardando_decisao)}</strong>
            <small className="executivo-base">Contagens já enviadas</small>
          </article>
        ) : (
          <>
            <article className="executivo-indicador">
              <header><span>Acurácia</span></header>
              <strong>{porcentagem(r.acuracia)}</strong>
              <small className="executivo-base">{numero(r.corretos)} de {numero(r.contados)} contagem(ns) bateram com o sistema</small>
            </article>
            <article className="executivo-indicador">
              <header><span>Diferença em unidades</span></header>
              <strong>{numero(r.diferenca_unidades)}</strong>
              <small className="executivo-base">Saldo líquido {sinal(r.diferenca_liquida)} un</small>
            </article>
            <article className="executivo-indicador">
              <header><span>Diferença em valor (custo)</span></header>
              <strong className={r.valor_falta > 0 ? "inventario-dif-neg" : ""}>{moeda(-r.valor_falta)}</strong>
              <small className="executivo-base">Falta. Sobra: {moeda(r.valor_sobra)}</small>
            </article>
          </>
        )}
      </section>

      <div className="page-card">
        <div className="lista-toolbar">
          <InputText value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar produto, SKU ou categoria" aria-label="Buscar produto" className="inventario-busca" />
          <SelectButton value={filtro} options={filtros} onChange={(e) => e.value && setFiltro(e.value)} allowEmpty={false} aria-label="Filtrar itens" />
        </div>

        <DataTable
          {...TABELA_PADRAO}
          value={itens}
          dataKey="id"
          selectionMode={gestao && aberto ? "checkbox" : null}
          selection={selecao}
          onSelectionChange={(e) => setSelecao(e.value)}
          isDataSelectable={(e) => e.data.status === "CONTADO"}
          emptyMessage="Nenhum produto neste filtro."
        >
          {gestao && aberto && <Column selectionMode="multiple" style={{ width: "3rem" }} />}
          <Column
            header="Produto"
            style={{ minWidth: "14rem" }}
            body={(i) => (
              <div>
                <strong>{i.produto.nome}</strong>
                <small className="inventario-sub">{[i.produto.sku, i.produto.categoria].filter(Boolean).join(" · ")}</small>
              </div>
            )}
          />
          <Column header="Situação" body={(i) => <StatusItem status={i.status} gestao={gestao} />} />
          <Column
            header="Contado"
            body={(i) =>
              aberto && CONTAVEIS.includes(i.status) ? (
                <InputNumber
                  className="inventario-qtd"
                  value={digitado[i.produto.id] ?? i.quantidade_contada}
                  onValueChange={(e) =>
                    setDigitado((d) => {
                      const novo = { ...d };
                      if (e.value === null || e.value === i.quantidade_contada) delete novo[i.produto.id];
                      else novo[i.produto.id] = e.value;
                      return novo;
                    })
                  }
                  min={0}
                  max={1000000}
                  suffix={` ${i.produto.unidade}`}
                  aria-label={`Quantidade contada de ${i.produto.nome}`}
                  disabled={ocupado}
                />
              ) : i.quantidade_contada === null ? (
                "—"
              ) : (
                `${numero(i.quantidade_contada)} ${i.produto.unidade}`
              )
            }
          />
          {!inv.contagem_cega && (
            <Column header="Sistema na contagem" body={(i) => (i.saldo_na_contagem === null ? "—" : `${numero(i.saldo_na_contagem)} ${i.produto.unidade}`)} />
          )}
          {!inv.contagem_cega && (
            <Column
              header="Diferença"
              body={(i) =>
                i.diferenca === null ? "—" : (
                  <span className={classeDif(i.diferenca)}>
                    {sinal(i.diferenca)} {i.produto.unidade}
                    <small className="inventario-sub">{moeda(i.valor_diferenca)}</small>
                  </span>
                )
              }
            />
          )}
          <Column
            header={inv.contagem_cega ? "Contado por" : "Responsáveis"}
            body={(i) => (
              <small>
                {i.contado_por ? `Contou: ${i.contado_por.nome}${i.contagens > 1 ? ` (${i.contagens}ª contagem)` : ""}` : "—"}
                {i.decidido_por && <span className="inventario-sub">Decidiu: {i.decidido_por.nome}</span>}
              </small>
            )}
          />
          {gestao && aberto && (
            <Column
              header="Decisão"
              body={(i) =>
                i.status === "CONTADO" && (
                  <div className="inventario-acoes">
                    <Button
                      icon="pi pi-check"
                      rounded
                      text
                      severity="success"
                      tooltip={i.diferenca ? `Aprovar: lançar ${sinal(i.diferenca)} no estoque` : "Aprovar (sem diferença)"}
                      aria-label={`Aprovar ${i.produto.nome}`}
                      onClick={() => decidir([i], "APROVAR")}
                      disabled={ocupado}
                    />
                    <Button icon="pi pi-minus-circle" rounded text severity="secondary" tooltip="Manter o saldo do sistema" aria-label={`Manter saldo de ${i.produto.nome}`} onClick={() => decidir([i], "MANTER")} disabled={ocupado} />
                    <Button icon="pi pi-replay" rounded text severity="warning" tooltip="Pedir recontagem" aria-label={`Recontar ${i.produto.nome}`} onClick={() => decidir([i], "RECONTAR")} disabled={ocupado} />
                  </div>
                )
              }
            />
          )}
        </DataTable>

        {aberto && (pendentesDigitados > 0 || decidiveis.length > 0) && (
          <div className="inventario-barra">
            {pendentesDigitados > 0 && (
              <>
                <span>{pendentesDigitados} contagem(ns) digitada(s) e ainda não salva(s).</span>
                <Button label="Descartar" text onClick={() => setDigitado({})} disabled={ocupado} />
                <Button label="Salvar contagens" icon="pi pi-save" onClick={salvarContagens} loading={ocupado} />
              </>
            )}
            {pendentesDigitados === 0 && decidiveis.length > 0 && (
              <>
                <span>{decidiveis.length} contagem(ns) selecionada(s).</span>
                <Button label="Pedir recontagem" icon="pi pi-replay" outlined severity="warning" onClick={() => decidir(decidiveis, "RECONTAR")} disabled={ocupado} />
                <Button label="Manter saldos" icon="pi pi-minus-circle" outlined onClick={() => decidir(decidiveis, "MANTER")} disabled={ocupado} />
                <Button label="Aprovar selecionadas" icon="pi pi-check" onClick={() => decidir(decidiveis, "APROVAR")} loading={ocupado} />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
