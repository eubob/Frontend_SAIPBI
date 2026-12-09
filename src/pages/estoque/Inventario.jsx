import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { MultiSelect } from "primereact/multiselect";
import { InputText } from "primereact/inputtext";
import { SelectButton } from "primereact/selectbutton";
import { Message } from "primereact/message";
import useApi from "../../hooks/useApi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import api from "../../services/AxiosInstance";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { TABELA_PADRAO } from "../../components/common/tabelaPadrao";
import { dataHora, numero, porcentagem } from "../../utils/formatters";
import { StatusInventario } from "./inventarioRotulos";
import "../Pages.css";
import "../../components/common/ListaCadastro.css";
import "./PainelExecutivo.css";
import "./Analises.css";
import "./Inventario.css";

const ESCOPOS = [
  { label: "Todos os produtos", value: "TODOS" },
  { label: "Uma categoria", value: "CATEGORIA" },
  { label: "Produtos escolhidos", value: "PRODUTOS" },
];

function AbrirInventario({ visivel, onFechar, onAberto }) {
  const [descricao, setDescricao] = useState("");
  const [escopo, setEscopo] = useState("TODOS");
  const [categoria, setCategoria] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const categorias = useApi(visivel ? "/categorias" : null);
  const listaProdutos = useApi(visivel && escopo === "PRODUTOS" ? "/produtos" : null);
  const ativos = useMemo(
    () => (listaProdutos.data || []).filter((p) => p.ativo).map((p) => ({ label: `${p.nome} · ${p.sku}`, value: p.id })),
    [listaProdutos.data],
  );

  async function abrir() {
    setSalvando(true);
    setErro("");
    try {
      const { data } = await api.post("/inventarios", {
        escopo,
        descricao: descricao.trim() || undefined,
        ...(escopo === "CATEGORIA" ? { categoria_id: categoria } : {}),
        ...(escopo === "PRODUTOS" ? { produto_ids: produtos } : {}),
      });
      onAberto(data);
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível abrir o inventário.");
    } finally {
      setSalvando(false);
    }
  }

  const incompleto = (escopo === "CATEGORIA" && !categoria) || (escopo === "PRODUTOS" && produtos.length === 0);
  return (
    <Dialog
      header="Abrir inventário"
      visible={visivel}
      onHide={onFechar}
      style={{ width: "min(560px, 95vw)" }}
      footer={
        <>
          <Button label="Cancelar" text onClick={onFechar} />
          <Button label="Abrir inventário" icon="pi pi-check" onClick={abrir} loading={salvando} disabled={incompleto} />
        </>
      }
    >
      <div className="inventario-form">
        <p className="executivo-base">
          A equipe conta os produtos sem ver o saldo do sistema. Você revisa as diferenças e decide o que vira ajuste de estoque.
        </p>
        <label htmlFor="inv-descricao">Descrição (opcional)</label>
        <InputText id="inv-descricao" value={descricao} maxLength={120} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Inventário mensal — dezembro" />
        <label>O que contar</label>
        <SelectButton value={escopo} options={ESCOPOS} onChange={(e) => e.value && setEscopo(e.value)} allowEmpty={false} aria-label="O que contar" />
        {escopo === "CATEGORIA" && (
          <Dropdown
            value={categoria}
            options={(categorias.data || []).map((c) => ({ label: c.nome, value: c.id }))}
            onChange={(e) => setCategoria(e.value)}
            placeholder={categorias.loading ? "Carregando..." : "Escolha a categoria"}
            aria-label="Categoria"
            filter
          />
        )}
        {escopo === "PRODUTOS" && (
          <MultiSelect
            value={produtos}
            options={ativos}
            onChange={(e) => setProdutos(e.value)}
            placeholder={listaProdutos.loading ? "Carregando..." : "Escolha os produtos"}
            aria-label="Produtos"
            filter
            display="chip"
            maxSelectedLabels={4}
          />
        )}
        {erro && <Message severity="error" text={erro} />}
      </div>
    </Dialog>
  );
}

/** Inventário por contagem: lista das sessões e abertura de uma nova (gestão). */
export default function Inventario() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const gestao = can(PERMISSIONS.ADJUST_STOCK);
  const [abrindo, setAbrindo] = useState(false);
  const { data, loading, error, reload } = useApi("/inventarios");
  const lista = data || [];
  const aberto = lista.find((i) => i.status === "ABERTO");
  const fechados = lista.filter((i) => i.status === "FECHADO" && i.acuracia !== null);
  const ultimo = fechados[0];

  return (
    <div className="system-page analise-pagina">
      <div className="page-header">
        <div>
          <h1>Inventário</h1>
          <p>Contagem física do estoque: a equipe conta, a gestão aprova as diferenças e cada ajuste entra no histórico com autor.</p>
        </div>
        {gestao && (
          <div className="executivo-periodo analise-filtros">
            <Button label="Abrir inventário" icon="pi pi-plus" onClick={() => setAbrindo(true)} disabled={Boolean(aberto)} tooltip={aberto ? "Já existe um inventário aberto" : undefined} />
          </div>
        )}
      </div>

      {aberto && (
        <Message
          severity="info"
          className="analise-mensagem"
          content={
            <span>
              Inventário <strong>#{aberto.id}</strong> em andamento: {numero(aberto.contados)} de {numero(aberto.produtos)} produto(s) contado(s)
              {gestao && aberto.aguardando_decisao > 0 ? `, ${numero(aberto.aguardando_decisao)} aguardando sua decisão` : ""}.{" "}
              <Link to={`/app/estoque/inventario/${aberto.id}`}>{gestao ? "Abrir" : "Contar agora"}</Link>
            </span>
          }
        />
      )}

      {ultimo && (
        <section className="executivo-indicadores" aria-label="Último inventário fechado">
          <article className="executivo-indicador">
            <header><span>Acurácia do último inventário</span></header>
            <strong>{porcentagem(ultimo.acuracia)}</strong>
            <small className="executivo-base">Produtos cuja contagem bateu com o sistema (#{ultimo.id}, {dataHora(ultimo.encerrado_em)})</small>
          </article>
          <article className="executivo-indicador">
            <header><span>Inventários fechados</span></header>
            <strong>{numero(fechados.length)}</strong>
            <small className="executivo-base">
              {fechados.length > 1 ? `Média de acurácia ${porcentagem(fechados.reduce((s, i) => s + i.acuracia, 0) / fechados.length)}` : "Feche outros para comparar"}
            </small>
          </article>
        </section>
      )}

      <div className="page-card">
        <EstadoConsulta loading={false} error={error} onRetry={reload} />
        <DataTable
          {...TABELA_PADRAO}
          value={lista}
          loading={loading}
          dataKey="id"
          onRowClick={(e) => navigate(`/app/estoque/inventario/${e.data.id}`)}
          rowClassName={() => "linha-clicavel"}
          emptyMessage={gestao ? "Nenhum inventário ainda. Use \"Abrir inventário\" para começar." : "Nenhum inventário ainda. A gestão abre o inventário e você conta."}
        >
          <Column header="#" field="id" style={{ width: "4rem" }} />
          <Column
            header="Inventário"
            body={(i) => (
              <div>
                <strong>{i.descricao}</strong>
                <small className="inventario-sub">
                  {i.escopo === "CATEGORIA" ? `Categoria ${i.categoria?.nome ?? "removida"}` : i.escopo === "TODOS" ? "Todos os produtos" : "Produtos escolhidos"}
                  {" · aberto por "}{i.aberto_por?.nome ?? "—"} em {dataHora(i.aberto_em)}
                </small>
              </div>
            )}
          />
          <Column header="Situação" body={(i) => <StatusInventario status={i.status} />} />
          <Column header="Contados" body={(i) => `${numero(i.contados)} / ${numero(i.produtos)}`} />
          <Column header="Acurácia" body={(i) => (i.acuracia === null ? "—" : porcentagem(i.acuracia))} />
        </DataTable>
      </div>

      {gestao && (
        <AbrirInventario
          visivel={abrindo}
          onFechar={() => setAbrindo(false)}
          onAberto={(inv) => {
            setAbrindo(false);
            navigate(`/app/estoque/inventario/${inv.id}`);
          }}
        />
      )}
    </div>
  );
}
