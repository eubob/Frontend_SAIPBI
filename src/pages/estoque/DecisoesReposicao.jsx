import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { SelectButton } from "primereact/selectbutton";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { TABELA_PADRAO } from "../../components/common/tabelaPadrao";
import ResumoRecomendacao, { Explicacao, TagDecisao } from "../../components/estoque/ResumoRecomendacao";
import { dataHora, numero } from "../../utils/formatters";
import "../Pages.css";
import "../../components/common/ListaCadastro.css";

const SITUACOES = [
  { label: "Todas", value: "" },
  { label: "Pendentes", value: "PENDENTE" },
  { label: "Aceitas", value: "ACEITAR" },
  { label: "Ajustadas", value: "AJUSTAR" },
  { label: "Rejeitadas", value: "REJEITAR" },
];

function Detalhe({ r }) {
  return (
    <div className="decisoes-detalhe">
      <ResumoRecomendacao recomendacao={r} />
      {r.decisao && (
        <p>
          <strong>Decisão:</strong> {r.decisao.motivo || "sem motivo informado"} — {r.decisao.usuario?.nome || "usuário removido"},{" "}
          {dataHora(r.decisao.data_hora)}
        </p>
      )}
      <Explicacao explicacao={r.explicacao} />
    </div>
  );
}

/**
 * Histórico das recomendações registradas e das decisões do gestor (FEAT 13):
 * o que o sistema sugeriu, o que foi decidido, por quem, com qual motivo e se
 * virou compra.
 */
export default function DecisoesReposicao() {
  // ?situacao= permite abrir a lista já filtrada (drill-down do painel executivo).
  const [searchParams, setSearchParams] = useSearchParams();
  const situacaoUrl = searchParams.get("situacao") || "";
  const situacao = SITUACOES.some((s) => s.value === situacaoUrl) ? situacaoUrl : "";
  const setSituacao = (valor) => setSearchParams(valor ? { situacao: valor } : {}, { replace: true });
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(25);
  const [expandidas, setExpandidas] = useState(null);
  const params = useMemo(
    () => ({ pagina, por_pagina: porPagina, ...(situacao ? { situacao } : {}) }),
    [pagina, porPagina, situacao],
  );
  const { data, loading, error, reload } = useApi("/estoque/recomendacoes", params);

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Decisões de reposição</h1>
          <p>Cada recomendação calculada, a decisão do gestor (aceitar, ajustar ou rejeitar) e a compra gerada.</p>
        </div>
        <Link to="/app/estoque/sugestao-compra" className="primary-button">
          <i className="pi pi-shopping-cart" aria-hidden="true" /> Sugestão de compra
        </Link>
      </div>

      <div className="page-card">
        <div className="lista-toolbar">
          <SelectButton
            value={situacao}
            options={SITUACOES}
            allowEmpty={false}
            onChange={(e) => {
              if (e.value === null || e.value === undefined) return;
              setSituacao(e.value);
              setPagina(1);
            }}
            className="lista-status"
            aria-label="Situação"
          />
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
          rowExpansionTemplate={(r) => <Detalhe r={r} />}
          emptyMessage={
            <div className="lista-estado">
              <i className="pi pi-inbox" aria-hidden="true" />
              <p>
                {situacao
                  ? "Nenhuma recomendação nesta situação."
                  : "Nenhuma recomendação registrada. Use “Decidir” na Sugestão de compra."}
              </p>
            </div>
          }
        >
          <Column expander style={{ width: "3rem" }} />
          <Column
            header="Produto"
            className="lista-col-principal"
            body={(r) => (
              <span className="lista-duas-linhas">
                <span>{r.produto.nome}</span>
                <small>SKU {r.produto.sku}</small>
              </span>
            )}
          />
          <Column header="Calculada em" body={(r) => dataHora(r.gerada_em)} style={{ whiteSpace: "nowrap" }} />
          <Column
            header="Sugerido"
            align="right"
            body={(r) => `${numero(r.quantidade_sugerida)} ${r.produto.unidade}`}
          />
          <Column header="Decisão" body={(r) => <TagDecisao recomendacao={r} />} />
          <Column
            header="Por"
            body={(r) => r.decisao?.usuario?.nome || <span className="lista-vazio">—</span>}
          />
          <Column
            header="Explicação"
            body={(r) =>
              r.explicacao ? (r.explicacao.fonte === "IA" ? "IA" : "Regras") : <span className="lista-vazio">—</span>
            }
          />
          <Column
            header="Compra"
            body={(r) =>
              r.decisao?.compra_id ? (
                <Link to="/app/estoque/compras">#{r.decisao.compra_id}</Link>
              ) : (
                <span className="lista-vazio">—</span>
              )
            }
          />
        </DataTable>
      </div>
    </div>
  );
}
