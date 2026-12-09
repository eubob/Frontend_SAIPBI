import { useEffect, useMemo, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { IconField } from "primereact/iconfield";
import { InputIcon } from "primereact/inputicon";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { Tag } from "primereact/tag";
import useApi from "../hooks/useApi";
import EstadoConsulta from "../components/common/EstadoConsulta";
import { TABELA_PADRAO, dataLocalISO } from "../components/common/tabelaPadrao";
import { dataHora } from "../utils/formatters";
import "./Pages.css";
import "../components/common/ListaCadastro.css";
import "./Auditoria.css";

const ENTIDADES = [
  { label: "Produtos e estoque", value: "PRODUTO" },
  { label: "Compras", value: "COMPRA" },
  { label: "Categorias", value: "CATEGORIA" },
  { label: "Clientes", value: "CLIENTE" },
  { label: "Fornecedores", value: "FORNECEDOR" },
  { label: "Usuários", value: "USUARIO" },
  { label: "Parâmetros", value: "PARAMETRO" },
  { label: "Empresa", value: "EMPRESA" },
];

const ACOES = {
  CRIAR: { rotulo: "Criação", severity: "success" },
  ATUALIZAR: { rotulo: "Alteração", severity: "info" },
  INATIVAR: { rotulo: "Inativação", severity: "warning" },
  STATUS: { rotulo: "Status", severity: "warning" },
  RECEBER: { rotulo: "Recebimento", severity: "success" },
  CANCELAR: { rotulo: "Cancelamento", severity: "danger" },
  IMPORTAR: { rotulo: "Importação", severity: "info" },
  "DA-SUGESTAO": { rotulo: "Compra sugerida", severity: "info" },
  FORNECEDORES: { rotulo: "Fornecedores", severity: "info" },
  AJUSTE: { rotulo: "Ajuste de estoque", severity: "danger" },
  SALDO_INICIAL: { rotulo: "Saldo inicial", severity: "info" },
  RECONCILIAR: { rotulo: "Reconciliação", severity: "danger" },
  REGISTRAR: { rotulo: "Registro", severity: "success" },
  ESTORNAR: { rotulo: "Estorno", severity: "warning" },
  HISTORICO_REPROCESSAR: { rotulo: "Reprocessar histórico", severity: "info" },
  RECONHECER: { rotulo: "Alerta reconhecido", severity: "info" },
};

function acao(codigo) {
  const sufixo = codigo.split(".").slice(1).join(".");
  return (
    ACOES[sufixo] || { rotulo: sufixo.toLowerCase(), severity: "secondary" }
  );
}

const ROTULO_CAMPO = {
  metodo: "Método",
  rota: "Rota",
  corpo: "Dados enviados",
  operacao: "Operação",
  quantidade_informada: "Quantidade informada",
  variacao: "Variação",
  saldo_anterior: "Saldo anterior",
  saldo_apos: "Saldo após",
  saldo_razao: "Saldo do histórico",
  motivo: "Motivo",
  observacao: "Observação",
  movimentacao_id: "Movimentação",
};

const ORDEM_CAMPO = Object.keys(ROTULO_CAMPO);

function valorLegivel(v) {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "object")
    return <pre className="auditoria-json">{JSON.stringify(v, null, 2)}</pre>;
  return String(v);
}

function Detalhes({ registro }) {
  const dados = registro.dados || {};
  // O MySQL reordena as chaves do JSON: mostra primeiro as mais úteis.
  const campos = Object.entries(dados).sort(
    ([a], [b]) => (ORDEM_CAMPO.indexOf(a) + 1 || 99) - (ORDEM_CAMPO.indexOf(b) + 1 || 99),
  );
  return (
    <div className="auditoria-detalhes">
      <dl>
        <dt>Registro</dt>
        <dd>
          {registro.entidade}
          {registro.entidade_id ? ` #${registro.entidade_id}` : ""}
        </dd>
        {campos.map(([k, v]) => (
          <div key={k} className="auditoria-par">
            <dt>{ROTULO_CAMPO[k] || k}</dt>
            <dd>{valorLegivel(v)}</dd>
          </div>
        ))}
      </dl>
      <small>Senhas, tokens e chaves nunca são gravados na trilha.</small>
    </div>
  );
}

/**
 * Trilha de auditoria (FEAT 06): quem fez o quê, quando e em qual registro.
 * Somente leitura, paginada no servidor; Administrador e Gestor.
 */
function Auditoria() {
  const [entidade, setEntidade] = useState(null);
  const [periodo, setPeriodo] = useState(null);
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(25);
  const [expandidas, setExpandidas] = useState(null);

  // Busca só depois de uma pausa na digitação.
  useEffect(() => {
    const t = setTimeout(() => {
      setBuscaAplicada(busca.trim());
      setPagina(1);
    }, 400);
    return () => clearTimeout(t);
  }, [busca]);

  // Só filtra com o intervalo completo (a primeira data sozinha não refaz a consulta).
  const periodoCompleto = Boolean(periodo?.[0] && periodo?.[1]);
  const inicio = periodoCompleto ? dataLocalISO(periodo[0]) : "";
  const fim = periodoCompleto ? dataLocalISO(periodo[1]) : "";
  const params = useMemo(
    () => ({
      pagina,
      por_pagina: porPagina,
      ...(entidade ? { entidade } : {}),
      ...(buscaAplicada ? { busca: buscaAplicada } : {}),
      ...(inicio ? { inicio, fim } : {}),
    }),
    [pagina, porPagina, entidade, buscaAplicada, inicio, fim],
  );
  const { data, loading, error, reload } = useApi("/auditoria", params);
  const filtrando = Boolean(entidade || buscaAplicada || periodoCompleto);

  function limpar() {
    setEntidade(null);
    setPeriodo(null);
    setBusca("");
    setPagina(1);
  }

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Auditoria</h1>
          <p>
            Quem alterou o quê e quando: cadastros, compras, ajustes e
            reconciliações de estoque.
          </p>
        </div>
      </div>

      <div className="page-card">
        <div className="lista-toolbar">
          <IconField iconPosition="left" className="lista-busca">
            <InputIcon className="pi pi-search" />
            <InputText
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar na descrição..."
              aria-label="Buscar na descrição"
            />
          </IconField>
          <Button
            icon="pi pi-refresh"
            outlined
            aria-label="Atualizar lista"
            tooltip="Atualizar"
            tooltipOptions={{ position: "top" }}
            onClick={reload}
            loading={loading}
            className="lista-recarregar"
          />
          <Dropdown
            value={entidade}
            options={ENTIDADES}
            onChange={(e) => {
              setEntidade(e.value ?? null);
              setPagina(1);
            }}
            placeholder="Área"
            aria-label="Área"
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
            placeholder="Período"
            aria-label="Período"
            showIcon
            className="lista-filtro auditoria-periodo"
          />
          {filtrando && (
            <Button
              label="Limpar filtros"
              icon="pi pi-filter-slash"
              text
              onClick={limpar}
            />
          )}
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
          expandedRows={expandidas}
          onRowToggle={(e) => setExpandidas(e.data)}
          rowExpansionTemplate={(r) => <Detalhes registro={r} />}
          emptyMessage={
            <div className="lista-estado">
              <i className="pi pi-shield" aria-hidden="true" />
              <p>
                {filtrando
                  ? "Nenhum registro com esses filtros."
                  : "Nenhuma alteração registrada ainda."}
              </p>
            </div>
          }
        >
          <Column expander style={{ width: "3rem" }} />
          <Column
            header="Data / Hora"
            body={(r) => dataHora(r.data_hora)}
            style={{ whiteSpace: "nowrap" }}
          />
          <Column
            header="Ação"
            className="lista-col-principal"
            body={(r) => {
              const a = acao(r.acao);
              return <Tag value={a.rotulo} severity={a.severity} rounded />;
            }}
          />
          <Column header="Descrição" field="descricao" />
          <Column
            header="Usuário"
            body={(r) =>
              r.usuario?.nome || <span className="lista-vazio">Sistema</span>
            }
          />
        </DataTable>
      </div>
    </div>
  );
}

export default Auditoria;
