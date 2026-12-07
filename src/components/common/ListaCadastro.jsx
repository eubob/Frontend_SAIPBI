import { useMemo, useRef, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { IconField } from "primereact/iconfield";
import { InputIcon } from "primereact/inputicon";
import { InputText } from "primereact/inputtext";
import { SelectButton } from "primereact/selectbutton";
import { Dropdown } from "primereact/dropdown";
import { Skeleton } from "primereact/skeleton";
import { Tag } from "primereact/tag";
import { Menu } from "primereact/menu";
import { TABELA_PADRAO } from "./tabelaPadrao";
import "./ListaCadastro.css";

const semAcento = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const lerCampo = (obj, caminho) => caminho.split(".").reduce((v, k) => (v == null ? v : v[k]), obj);

const ESQUELETO = Array.from({ length: 6 }, (_, i) => ({ id: `esqueleto-${i}` }));

/**
 * Listagem de cadastros responsiva (DataTable do PrimeReact).
 *
 * - Desktop: tabela compacta e ordenável. Até 768px: cada linha vira um cartão
 *   (responsiveLayout="stack"); a coluna `primary` vira o título do cartão.
 * - Busca sem acento nos campos de `searchFields` (caminho "a.b" ou função
 *   que devolve texto), filtro de status
 *   (Ativos/Inativos/Todos) e filtros em lista (`filters`).
 * - `actions(row)` devolve [{ label, icon, onClick, severity, primary }]: as
 *   `primary` (ou todas, se forem até 2) viram botões; o resto vai para um menu.
 *
 * - Status controlado por fora (ex.: filtro feito no servidor): passe
 *   `statusOptions` [{ label, value }], `statusValue` e `onStatusChange`.
 * - `initialFilters` pré-seleciona filtros (ex.: vindos da URL).
 * - `rowExpansion(row)` mostra um detalhe expansível por linha.
 * - Ação com `showLabel` vira botão com texto (ex.: "Receber").
 *
 * Colunas: { field, header, body, sortable (padrão true), sortField, align,
 * primary, hideOnMobile, style }.
 */
export default function ListaCadastro({
  value,
  loading,
  columns,
  searchFields,
  searchPlaceholder = "Buscar...",
  statusField = "ativo",
  filters = [],
  initialFilters = {},
  statusOptions,
  statusValue,
  onStatusChange,
  rowExpansion,
  actions,
  onRowClick,
  onReload,
  onNew,
  newLabel = "Novo cadastro",
  entityLabel = "registro",
}) {
  const menu = useRef(null);
  const [menuItens, setMenuItens] = useState([]);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState(statusField ? "ativos" : "todos");
  const [filtrosAtivos, setFiltrosAtivos] = useState(initialFilters);
  const [expandidas, setExpandidas] = useState(null);

  const linhas = useMemo(() => value || [], [value]);
  const contagem = useMemo(() => {
    if (!statusField) return null;
    const ativos = linhas.filter((r) => r[statusField]).length;
    return { ativos, inativos: linhas.length - ativos, todos: linhas.length };
  }, [linhas, statusField]);

  const filtradas = useMemo(() => {
    const termo = semAcento(busca.trim());
    return linhas.filter((r) => {
      if (statusField && status === "ativos" && !r[statusField]) return false;
      if (statusField && status === "inativos" && r[statusField]) return false;
      for (const f of filters) {
        const escolhido = filtrosAtivos[f.key];
        if (escolhido !== undefined && escolhido !== null && f.value(r) !== escolhido) return false;
      }
      if (!termo) return true;
      return searchFields.some((campo) =>
        semAcento(typeof campo === "function" ? campo(r) : lerCampo(r, campo)).includes(termo),
      );
    });
  }, [linhas, busca, status, statusField, filters, filtrosAtivos, searchFields]);

  const statusExterno = Boolean(statusOptions && onStatusChange);
  const temFiltro =
    Boolean(busca.trim()) ||
    (statusField && status !== "todos") ||
    Object.values(filtrosAtivos).some((v) => v !== undefined && v !== null);

  function limparFiltros() {
    setBusca("");
    setStatus("todos");
    setFiltrosAtivos({});
  }

  const esqueleto = loading && linhas.length === 0;

  function corpo(c) {
    if (esqueleto) return () => <Skeleton width={c.primary ? "70%" : "55%"} height="1rem" />;
    if (c.body) return c.body;
    if (c.field === statusField)
      return (r) => (
        <Tag
          severity={r[statusField] ? "success" : "secondary"}
          value={r[statusField] ? "Ativo" : "Inativo"}
          rounded
        />
      );
    return (r) => {
      const v = lerCampo(r, c.field);
      return v === null || v === undefined || v === "" ? <span className="lista-vazio">—</span> : v;
    };
  }

  function corpoAcoes(r) {
    if (esqueleto) return <Skeleton shape="circle" size="2rem" />;
    const lista = actions(r).filter(Boolean);
    const visiveis = lista.length <= 2 ? lista : lista.filter((a) => a.primary);
    const noMenu = lista.filter((a) => !visiveis.includes(a));
    return (
      <div className="lista-acoes">
        {visiveis.map((a) =>
          a.showLabel ? (
            <Button
              key={a.label}
              label={a.label}
              icon={a.icon}
              size="small"
              severity={a.severity}
              onClick={() => a.onClick(r)}
            />
          ) : (
            <Button
              key={a.label}
              icon={a.icon}
              rounded
              text
              severity={a.severity}
              aria-label={a.label}
              tooltip={a.label}
              tooltipOptions={{ position: "top" }}
              onClick={() => a.onClick(r)}
            />
          ),
        )}
        {noMenu.length > 0 && (
          <Button
            icon="pi pi-ellipsis-v"
            rounded
            text
            severity="secondary"
            aria-label="Mais ações"
            aria-haspopup
            onClick={(e) => {
              setMenuItens(
                noMenu.map((a) => ({
                  label: a.label,
                  icon: a.icon,
                  className: a.severity === "danger" ? "lista-menu-perigo" : undefined,
                  command: () => a.onClick(r),
                })),
              );
              menu.current?.toggle(e);
            }}
          />
        )}
      </div>
    );
  }

  const vazio = temFiltro ? (
    <div className="lista-estado">
      <i className="pi pi-filter-slash" aria-hidden="true" />
      <strong>Nenhum resultado</strong>
      <span>Nenhum {entityLabel} corresponde à busca ou aos filtros.</span>
      <Button label="Limpar filtros" icon="pi pi-times" text onClick={limparFiltros} />
    </div>
  ) : (
    <div className="lista-estado">
      <i className="pi pi-inbox" aria-hidden="true" />
      <strong>Nenhum {entityLabel} cadastrado</strong>
      {onNew && <Button label={newLabel} icon="pi pi-plus" text onClick={onNew} />}
    </div>
  );

  const opcoesStatus = statusExterno
    ? statusOptions
    : contagem && [
        { label: `Ativos (${contagem.ativos})`, value: "ativos" },
        { label: `Inativos (${contagem.inativos})`, value: "inativos" },
        { label: `Todos (${contagem.todos})`, value: "todos" },
      ];

  return (
    <div className="lista-cadastro">
      <div className="lista-toolbar">
        <IconField iconPosition="left" className="lista-busca">
          <InputIcon className="pi pi-search" />
          <InputText
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            type="search"
          />
        </IconField>
        {filters.map((f) => (
          <Dropdown
            key={f.key}
            value={filtrosAtivos[f.key] ?? null}
            options={f.options}
            optionLabel="label"
            optionValue="value"
            onChange={(e) => setFiltrosAtivos((v) => ({ ...v, [f.key]: e.value }))}
            placeholder={f.placeholder}
            aria-label={f.placeholder}
            showClear
            filter={f.options.length > 8}
            className="lista-filtro"
          />
        ))}
        {opcoesStatus && (
          <SelectButton
            value={statusExterno ? statusValue : status}
            options={opcoesStatus}
            onChange={(e) => {
              if (e.value === null || e.value === undefined) return;
              if (statusExterno) onStatusChange(e.value);
              else setStatus(e.value);
            }}
            allowEmpty={false}
            className="lista-status"
            aria-label="Filtrar por status"
          />
        )}
        {onReload && (
          <Button
            icon="pi pi-refresh"
            outlined
            aria-label="Atualizar lista"
            tooltip="Atualizar"
            tooltipOptions={{ position: "top" }}
            onClick={onReload}
            loading={loading && !esqueleto}
            className="lista-recarregar"
          />
        )}
      </div>

      <DataTable
        {...TABELA_PADRAO}
        value={esqueleto ? ESQUELETO : filtradas}
        removableSort
        paginator={!esqueleto && filtradas.length > 10}
        rows={10}
        rowsPerPageOptions={[10, 25, 50]}
        emptyMessage={vazio}
        onRowClick={onRowClick && !esqueleto ? (e) => onRowClick(e.data) : undefined}
        rowClassName={() => (onRowClick ? "lista-linha-clicavel" : "")}
        expandedRows={rowExpansion ? expandidas : undefined}
        onRowToggle={rowExpansion ? (e) => setExpandidas(e.data) : undefined}
        rowExpansionTemplate={rowExpansion}
      >
        {rowExpansion && !esqueleto && (
          <Column expander className="lista-col-expansor" style={{ width: "2.5rem" }} />
        )}
        {columns.map((c) => (
          <Column
            key={c.field}
            field={c.field}
            header={c.header}
            body={corpo(c)}
            sortable={!esqueleto && c.sortable !== false}
            sortField={c.sortField}
            align={c.align}
            style={c.style}
            className={[c.primary && "lista-col-principal", c.hideOnMobile && "lista-col-desktop"]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
        {actions && (
          <Column header="Ações" body={corpoAcoes} className="lista-col-acoes" style={{ width: "1%" }} />
        )}
      </DataTable>
      <Menu model={menuItens} popup ref={menu} />
    </div>
  );
}
