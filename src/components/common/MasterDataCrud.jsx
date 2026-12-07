import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputNumber } from "primereact/inputnumber";
import { Dropdown } from "primereact/dropdown";
import { InputSwitch } from "primereact/inputswitch";
import { Toast } from "primereact/toast";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import api from "../../services/AxiosInstance";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import ListaCadastro from "./ListaCadastro";
import "./masterData.css";

const mensagemErro = (e, padrao) => e.response?.data?.mensagem || padrao;

/**
 * CRUD genérico de cadastros por empresa.
 * Campos `number` aceitam `integer`, `min`, `max` e `hint`; valor vazio é enviado como
 * null (usado nas regras de estoque, em que null significa "herdar").
 * `headerActions` aparece ao lado de "Novo cadastro" para quem pode editar.
 * A listagem (busca, filtros, cartões no celular) fica em ListaCadastro:
 * `searchFields`, `filters` e `extraActions(row) → [{ label, icon, onClick }]`
 * são repassados a ela.
 */
export default function MasterDataCrud({
  title,
  endpoint,
  fields,
  columns,
  defaults = {},
  extraActions,
  headerActions,
  description,
  singular = "registro",
  searchFields,
  filters,
}) {
  const { can } = usePermissions();
  const canEdit = can(PERMISSIONS.MANAGE_MASTER_DATA);
  const toast = useRef(null);
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaults);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ativo = true;
    api
      .get(endpoint)
      .then(({ data }) => {
        if (!ativo) return;
        setRows(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((e) => ativo && setError(mensagemErro(e, "Falha ao consultar os dados.")))
      .finally(() => ativo && setBusy(false));
    return () => {
      ativo = false;
    };
  }, [endpoint, reloadKey]);

  const reload = useCallback(() => {
    setBusy(true);
    setReloadKey((n) => n + 1);
  }, []);

  async function open(record) {
    if (!record) {
      setEditing(null);
      setForm({ ...defaults });
      setDialog(true);
      return;
    }
    // Relê o registro para não editar dados desatualizados da listagem.
    try {
      const { data } = await api.get(`${endpoint}/${record.id}`);
      setEditing(record.id);
      setForm({ ...data });
      setDialog(true);
    } catch (e) {
      toast.current?.show({
        severity: "error",
        summary: "Erro",
        detail: mensagemErro(e, "Não foi possível carregar o registro."),
      });
    }
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        fields.map((f) => [f.name, form[f.name] ?? null]),
      );
      if (editing) await api.put(`${endpoint}/${editing}`, payload);
      else await api.post(endpoint, payload);
      setDialog(false);
      toast.current?.show({
        severity: "success",
        summary: "Salvo",
        detail: "Registro salvo com sucesso.",
      });
      reload();
    } catch (err) {
      toast.current?.show({
        severity: "error",
        summary: "Erro",
        detail: mensagemErro(err, "Não foi possível salvar."),
      });
    } finally {
      setSaving(false);
    }
  }

  /**
   * Inativar usa DELETE (inativação lógica no servidor) e reativar usa PUT
   * { ativo: true }. Ambos exigem confirmação e recarregam a lista do servidor.
   */
  function alterarStatus(record, ativar) {
    const nome = record.nome || record.razao_social;
    confirmDialog({
      message: ativar
        ? `Reativar ${nome}?`
        : `Inativar ${nome}? O registro continua no histórico e pode ser reativado.`,
      header: ativar ? "Confirmar reativação" : "Confirmar inativação",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: ativar ? "Reativar" : "Inativar",
      rejectLabel: "Cancelar",
      accept: async () => {
        try {
          if (ativar) await api.put(`${endpoint}/${record.id}`, { ativo: true });
          else await api.delete(`${endpoint}/${record.id}`);
          toast.current?.show({ severity: "success", summary: ativar ? "Reativado" : "Inativado" });
          reload();
        } catch (e) {
          toast.current?.show({
            severity: "error",
            summary: "Erro",
            detail: mensagemErro(e, ativar ? "Falha na reativação." : "Falha na inativação."),
          });
        }
      },
    });
  }

  const setCampo = (name, value) => setForm((v) => ({ ...v, [name]: value }));

  function renderCampo(f) {
    if (f.type === "select")
      return (
        <Dropdown
          value={form[f.name] ?? null}
          options={f.options || []}
          optionLabel="label"
          optionValue="value"
          optionDisabled="disabled"
          onChange={(e) => setCampo(f.name, e.value)}
          placeholder="Selecione"
          className="w-full"
          required={f.required}
        />
      );
    if (f.type === "boolean")
      return (
        <InputSwitch
          checked={Boolean(form[f.name])}
          onChange={(e) => setCampo(f.name, e.value)}
        />
      );
    if (f.type === "number")
      return (
        <InputNumber
          value={form[f.name] == null ? null : Number(form[f.name])}
          onValueChange={(e) => setCampo(f.name, e.value ?? null)}
          min={f.min}
          max={f.max}
          minFractionDigits={0}
          maxFractionDigits={f.integer ? 0 : 2}
          useGrouping={false}
          placeholder={f.placeholder}
          className="w-full"
          required={f.required}
        />
      );
    return (
      <InputText
        value={form[f.name] ?? ""}
        onChange={(e) => setCampo(f.name, e.target.value)}
        required={f.required}
        className="w-full"
      />
    );
  }

  return (
    <div className="system-page master-data">
      <Toast ref={toast} />
      <ConfirmDialog />
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p>
            {description}
            {!canEdit && " Modo consulta: seu perfil não altera cadastros."}
          </p>
        </div>
        {canEdit && (
          <div className="master-header-actions">
            {headerActions}
            <Button label={`Cadastrar ${singular}`} icon="pi pi-plus" onClick={() => open(null)} />
          </div>
        )}
      </div>
      <div className="page-card">
        {error && (
          <div role="alert" className="master-error">
            {error} <Button label="Tentar novamente" text onClick={reload} />
          </div>
        )}
        <ListaCadastro
          value={rows}
          loading={busy}
          columns={columns}
          searchFields={searchFields || columns.map((c) => c.field).filter((f) => f !== "ativo")}
          searchPlaceholder={`Buscar ${title.toLowerCase()}...`}
          filters={filters}
          entityLabel={singular}
          onReload={reload}
          onNew={canEdit ? () => open(null) : undefined}
          newLabel={`Cadastrar ${singular}`}
          onRowClick={canEdit ? open : undefined}
          actions={
            canEdit
              ? (r) => [
                  { label: "Editar", icon: "pi pi-pencil", primary: true, onClick: open },
                  ...(extraActions?.(r) || []),
                  r.ativo
                    ? { label: "Inativar", icon: "pi pi-ban", severity: "danger", onClick: (x) => alterarStatus(x, false) }
                    : { label: "Reativar", icon: "pi pi-replay", severity: "success", onClick: (x) => alterarStatus(x, true) },
                ]
              : undefined
          }
        />
      </div>
      <Dialog
        header={editing ? `Editar ${singular}` : `Cadastrar ${singular}`}
        visible={dialog}
        onHide={() => setDialog(false)}
        modal
        style={{ width: "min(95vw, 580px)" }}
      >
        <form onSubmit={save} className="master-form">
          {fields.map((f) => (
            <label key={f.name}>
              <span>
                {f.label}
                {f.required ? " *" : ""}
              </span>
              {renderCampo(f)}
              {f.hint && <small className="master-hint">{f.hint}</small>}
            </label>
          ))}
          <div className="master-actions">
            <Button label="Cancelar" type="button" outlined onClick={() => setDialog(false)} />
            <Button label="Salvar" type="submit" loading={saving} />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
