import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import useApi from "../../hooks/useApi";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import { dataHora, numero } from "../../utils/formatters";
import { TIPO_MOVIMENTO } from "./rotulos";
import "../Pages.css";

const POR_PAGINA = 25;
const DIRECOES = {
  ENTRADA: { rotulo: "Entrada", classe: "success" },
  SAIDA: { rotulo: "Saída", classe: "danger" },
};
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
  return { titulo: tipo, detalhe: m.motivo || "" };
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

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Movimentações de Estoque</h1>
          <p>Histórico de entradas e saídas: cada linha mostra a variação e o saldo resultante.</p>
        </div>
      </div>

      <div className="page-card">
        <div className="table-toolbar">
          <div className="page-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar produto ou SKU..."
              value={busca}
              maxLength={100}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar produto ou SKU"
            />
          </div>
          <div className="toolbar-filters">
            <select
              value={filtros.direcao}
              aria-label="Direção"
              onChange={(e) => {
                const direcao = e.target.value;
                const compativel = ORIGENS_POR_DIRECAO[direcao].includes(filtros.tipo);
                atualizar({ direcao, ...(compativel ? {} : { tipo: "" }) });
              }}
            >
              <option value="">Todas</option>
              <option value="ENTRADA">Entradas</option>
              <option value="SAIDA">Saídas</option>
            </select>
            <select value={filtros.tipo} aria-label="Origem" onChange={(e) => atualizar({ tipo: e.target.value })}>
              <option value="">Todas as origens</option>
              {origens.map((t) => (
                <option key={t} value={t}>
                  {TIPO_MOVIMENTO[t].rotulo}
                </option>
              ))}
            </select>
            <select
              value={filtros.produto_id}
              aria-label="Produto"
              onChange={(e) => atualizar({ produto_id: e.target.value })}
            >
              <option value="">Todos os produtos</option>
              {(produtos.data || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            <input
              className="date-filter"
              type="date"
              value={filtros.inicio}
              max={filtros.fim || undefined}
              aria-label="Data inicial"
              onChange={(e) => atualizar({ inicio: e.target.value })}
            />
            <input
              className="date-filter"
              type="date"
              value={filtros.fim}
              min={filtros.inicio || undefined}
              aria-label="Data final"
              onChange={(e) => atualizar({ fim: e.target.value })}
            />
            {temFiltro && (
              <Button
                label="Limpar filtros"
                text
                onClick={() => setSearchParams({}, { replace: true })}
              />
            )}
          </div>
        </div>

        {periodoIncompleto && (
          <p className="page-muted">Informe data inicial e final para filtrar por período (até 366 dias).</p>
        )}
        <EstadoConsulta loading={false} error={error} onRetry={reload} />

        <DataTable
          value={data?.itens || []}
          lazy
          paginator
          first={(pagina - 1) * POR_PAGINA}
          rows={POR_PAGINA}
          totalRecords={data?.total || 0}
          onPage={(e) => atualizar({ pagina: e.page + 1 })}
          loading={loading}
          dataKey="id"
          emptyMessage={error ? "Não foi possível carregar." : "Nenhuma movimentação encontrada."}
          responsiveLayout="scroll"
        >
          <Column header="Data / Hora" body={(m) => dataHora(m.data_hora)} />
          <Column
            header="Produto"
            body={(m) => (
              <>
                <strong>{m.produto.nome}</strong>
                <br />
                <small>{m.produto.sku}</small>
              </>
            )}
          />
          <Column
            header="Direção"
            body={(m) => (
              <span className={`status-badge ${DIRECOES[m.direcao].classe}`}>{DIRECOES[m.direcao].rotulo}</span>
            )}
          />
          <Column
            header="Origem"
            body={(m) => {
              const o = descreverOrigem(m);
              return (
                <>
                  {o.titulo}
                  {o.detalhe && (
                    <>
                      <br />
                      <small>{o.detalhe}</small>
                    </>
                  )}
                </>
              );
            }}
          />
          <Column
            header="Quantidade"
            bodyClassName="num"
            body={(m) => `${m.quantidade > 0 ? "+" : ""}${numero(m.quantidade)} ${m.produto.unidade}`}
          />
          <Column header="Saldo anterior" bodyClassName="num" body={(m) => numero(m.saldo_anterior)} />
          <Column header="Saldo após" bodyClassName="num" body={(m) => numero(m.saldo_apos)} />
        </DataTable>
        {data && <p className="page-muted">{numero(data.total)} movimentação(ões) encontrada(s).</p>}
      </div>
    </div>
  );
}

export default Movimentacoes;
