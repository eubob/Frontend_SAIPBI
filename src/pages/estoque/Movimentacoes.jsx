import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { IconField } from "primereact/iconfield";
import { InputIcon } from "primereact/inputicon";
import { InputText } from "primereact/inputtext";
import { SelectButton } from "primereact/selectbutton";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { Tag } from "primereact/tag";
import useApi from "../../hooks/useApi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import AjusteEstoqueDialog from "../../components/estoque/AjusteEstoqueDialog";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { TABELA_PADRAO, dataLocalISO, isoParaData } from "../../components/common/tabelaPadrao";
import { dataHora, numero } from "../../utils/formatters";
import { TIPO_MOVIMENTO } from "./rotulos";
import "../Pages.css";
import "../../components/common/ListaCadastro.css";
import "./Movimentacoes.css";

const POR_PAGINA = 25;
const DIRECOES = {
  ENTRADA: { rotulo: "Entrada", severity: "success" },
  SAIDA: { rotulo: "Saída", severity: "danger" },
};
const OPCOES_DIRECAO = [
  { label: "Todas", value: "" },
  { label: "Entradas", value: "ENTRADA" },
  { label: "Saídas", value: "SAIDA" },
];
// Origens possíveis em cada direção (ajuste pode somar ou subtrair).
const ORIGENS_POR_DIRECAO = {
  "": Object.keys(TIPO_MOVIMENTO),
  ENTRADA: ["INVENTARIO_INICIAL", "ENTRADA_COMPRA", "ESTORNO_VENDA", "AJUSTE"],
  SAIDA: ["SAIDA_VENDA", "AJUSTE"],
};
const FILTROS = ["direcao", "tipo", "produto_id", "inicio", "fim", "busca"];

function descreverOrigem(m) {
  const tipo = TIPO_MOVIMENTO[m.tipo].rotulo;
  if (m.origem) {
    const documento = `${m.origem.documento === "COMPRA" ? "Compra" : "Venda"} #${m.origem.id}`;
    return { titulo: `${tipo} · ${documento}`, detalhe: m.origem.contraparte || "" };
  }
  // Lançamento manual (ajuste, saldo inicial): motivo e quem lançou.
  const autor = m.usuario ? `por ${m.usuario.nome}` : "";
  return { titulo: tipo, detalhe: [m.motivo, autor].filter(Boolean).join(" · ") };
}

/**
 * Histórico único de entradas e saídas (razão de estoque). Os filtros vivem na
 * URL para sobreviver a recarga e voltar/avançar; /estoque/entradas e
 * /estoque/saidas redirecionam para cá com ?direcao=.
 */
function Movimentacoes() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filtros = Object.fromEntries(FILTROS.map((f) => [f, searchParams.get(f) || ""]));
  const pagina = Math.max(1, Number(searchParams.get("pagina")) || 1);
  const [busca, setBusca] = useState(filtros.busca);
  // Mantém o campo de busca igual à URL (voltar/avançar, limpar filtros).
  const [buscaNaUrl, setBuscaNaUrl] = useState(filtros.busca);
  if (buscaNaUrl !== filtros.busca) {
    setBuscaNaUrl(filtros.busca);
    setBusca(filtros.busca);
  }

  const chave = searchParams.toString();
  const params = useMemo(() => {
    const p = new URLSearchParams(chave);
    const resultado = { pagina: Number(p.get("pagina")) || 1, por_pagina: POR_PAGINA };
    for (const f of FILTROS) if (p.get(f)) resultado[f] = p.get(f);
    // Período só vai ao servidor completo (início e fim).
    if (!resultado.inicio || !resultado.fim) {
      delete resultado.inicio;
      delete resultado.fim;
    }
    return resultado;
  }, [chave]);
  const { data, loading, error, reload } = useApi("/estoque/movimentacoes", params);
  const produtos = useApi("/produtos");
  const podeAjustar = usePermissions().can(PERMISSIONS.ADJUST_STOCK);
  const [ajuste, setAjuste] = useState(null);

  // Qualquer mudança de filtro volta para a página 1.
  const atualizar = useCallback(
    (mudancas) =>
      setSearchParams(
        (atual) => {
          const proximo = new URLSearchParams(atual);
          for (const [k, v] of Object.entries(mudancas)) {
            if (v === "" || v === null || v === undefined) proximo.delete(k);
            else proximo.set(k, v);
          }
          if (!("pagina" in mudancas)) proximo.delete("pagina");
          return proximo;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  // Busca textual com espera curta para não consultar a cada tecla.
  useEffect(() => {
    if (busca.trim() === filtros.busca) return undefined;
    const timer = setTimeout(() => atualizar({ busca: busca.trim() }), 400);
    return () => clearTimeout(timer);
  }, [busca, filtros.busca, atualizar]);

  const origens = ORIGENS_POR_DIRECAO[filtros.direcao] || ORIGENS_POR_DIRECAO[""];
  const temFiltro = FILTROS.some((f) => filtros[f]);
  const periodoIncompleto = Boolean(filtros.inicio) !== Boolean(filtros.fim);

  const periodo = filtros.inicio ? [isoParaData(filtros.inicio), isoParaData(filtros.fim)] : null;
  const opcoesProduto = useMemo(
    () => (produtos.data || []).map((p) => ({ label: `${p.nome} (${p.sku})`, value: String(p.id) })),
    [produtos.data],
  );

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Movimentações de Estoque</h1>
          <p>Histórico de entradas e saídas: cada linha mostra a variação e o saldo resultante.</p>
        </div>
        {podeAjustar && (
          <Button
            label="Ajustar estoque"
            icon="pi pi-sliders-h"
            onClick={() => setAjuste({ chave: Date.now(), produtoId: filtros.produto_id ? Number(filtros.produto_id) : undefined })}
          />
        )}
      </div>
      {ajuste && (
        <AjusteEstoqueDialog
          key={ajuste.chave}
          produtoId={ajuste.produtoId}
          onHide={() => setAjuste(null)}
          onSaved={() => {
            setAjuste(null);
            reload();
          }}
        />
      )}

      <div className="page-card">
        <div className="lista-toolbar">
          <IconField iconPosition="left" className="lista-busca">
            <InputIcon className="pi pi-search" />
            <InputText
              type="search"
              placeholder="Buscar produto ou SKU..."
              value={busca}
              maxLength={100}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar produto ou SKU"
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
            value={filtros.tipo || null}
            options={origens.map((t) => ({ label: TIPO_MOVIMENTO[t].rotulo, value: t }))}
            onChange={(e) => atualizar({ tipo: e.value ?? "" })}
            placeholder="Origem"
            aria-label="Origem"
            showClear
            className="lista-filtro"
          />
          <Dropdown
            value={filtros.produto_id || null}
            options={opcoesProduto}
            onChange={(e) => atualizar({ produto_id: e.value ?? "" })}
            placeholder="Produto"
            aria-label="Produto"
            filter
            showClear
            className="lista-filtro"
          />
          <Calendar
            value={periodo}
            onChange={(e) => {
              const [inicio, fim] = e.value || [];
              // Só filtra com o intervalo completo; limpar remove os dois.
              if (!e.value) atualizar({ inicio: "", fim: "" });
              else if (inicio && fim) atualizar({ inicio: dataLocalISO(inicio), fim: dataLocalISO(fim) });
            }}
            selectionMode="range"
            readOnlyInput
            hideOnRangeSelection
            showButtonBar
            showIcon
            dateFormat="dd/mm/yy"
            maxDate={new Date()}
            placeholder="Período"
            aria-label="Período"
            className="lista-filtro movimentacoes-periodo"
          />
          <SelectButton
            value={filtros.direcao}
            options={OPCOES_DIRECAO}
            allowEmpty={false}
            onChange={(e) => {
              if (e.value === null || e.value === undefined) return;
              const compativel = ORIGENS_POR_DIRECAO[e.value].includes(filtros.tipo);
              atualizar({ direcao: e.value, ...(compativel ? {} : { tipo: "" }) });
            }}
            className="lista-status"
            aria-label="Direção"
          />
          {temFiltro && (
            <Button
              label="Limpar filtros"
              icon="pi pi-filter-slash"
              text
              onClick={() => setSearchParams({}, { replace: true })}
              className="movimentacoes-limpar"
            />
          )}
        </div>

        {periodoIncompleto && (
          <p className="page-muted">Informe data inicial e final para filtrar por período (até 366 dias).</p>
        )}
        <EstadoConsulta loading={false} error={error} onRetry={reload} />

        <DataTable
          {...TABELA_PADRAO}
          value={data?.itens || []}
          lazy
          paginator
          first={(pagina - 1) * POR_PAGINA}
          rows={POR_PAGINA}
          totalRecords={data?.total || 0}
          onPage={(e) => atualizar({ pagina: e.page + 1 })}
          loading={loading}
          emptyMessage={
            <div className="lista-estado">
              <i className="pi pi-inbox" aria-hidden="true" />
              <strong>{error ? "Não foi possível carregar." : "Nenhuma movimentação encontrada"}</strong>
              {temFiltro && !error && (
                <Button
                  label="Limpar filtros"
                  icon="pi pi-times"
                  text
                  onClick={() => setSearchParams({}, { replace: true })}
                />
              )}
            </div>
          }
        >
          <Column
            header="Produto"
            className="lista-col-principal"
            body={(m) => (
              <span className="lista-duas-linhas">
                <span>{m.produto.nome}</span>
                <small>SKU {m.produto.sku}</small>
              </span>
            )}
          />
          <Column header="Data / Hora" body={(m) => dataHora(m.data_hora)} />
          <Column
            header="Movimento"
            body={(m) => {
              const o = descreverOrigem(m);
              return (
                <span className="movimentacoes-movimento">
                  <Tag value={DIRECOES[m.direcao].rotulo} severity={DIRECOES[m.direcao].severity} rounded />
                  <span className="lista-duas-linhas">
                    <span>{o.titulo}</span>
                    {o.detalhe && <small>{o.detalhe}</small>}
                  </span>
                </span>
              );
            }}
          />
          <Column
            header="Quantidade"
            align="right"
            body={(m) => (
              <strong className={m.quantidade > 0 ? "movimentacoes-mais" : "movimentacoes-menos"}>
                {m.quantidade > 0 ? "+" : ""}
                {numero(m.quantidade)} {m.produto.unidade}
              </strong>
            )}
          />
          <Column
            header="Saldo"
            align="right"
            body={(m) => (
              <span className="movimentacoes-saldo">
                {numero(m.saldo_anterior)} <i className="pi pi-arrow-right" aria-label="para" />{" "}
                <strong>{numero(m.saldo_apos)}</strong>
              </span>
            )}
          />
        </DataTable>
      </div>
    </div>
  );
}

export default Movimentacoes;
