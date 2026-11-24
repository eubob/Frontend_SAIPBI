import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "primereact/button";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputNumber } from "primereact/inputnumber";
import { Dropdown } from "primereact/dropdown";
import { InputSwitch } from "primereact/inputswitch";
import { Tag } from "primereact/tag";
import { Toast } from "primereact/toast";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import api from "../../services/AxiosInstance";
import useAuth from "../../hooks/useAuth";
import "./masterData.css";

const mensagemErro = (e, padrao) => e.response?.data?.mensagem || padrao;

/**
 * CRUD genérico de cadastros por empresa.
 * Campos `number` aceitam `integer`, `min` e `hint`; valor vazio é enviado como
 * null (usado nas regras de estoque, em que null significa "herdar").
 */
export default function MasterDataCrud({
  title,
  endpoint,
  fields,
  columns,
  defaults = {},
  extraAction,
}) {
  const { isAdministrador, isGestor } = useAuth();
  const canEdit = isAdministrador || isGestor;
  const toast = useRef(null);
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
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

  const filtered = useMemo(() => {
    const termo = search.trim().toLowerCase();
    if (!termo) return rows;
    return rows.filter((r) => JSON.stringify(r).toLowerCase().includes(termo));
  }, [rows, search]);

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
          <p>Cadastros reais, isolados por empresa.</p>
        </div>
        {canEdit && (
          <Button label="Novo cadastro" icon="pi pi-plus" onClick={() => open(null)} />
        )}
      </div>
      <div className="page-card">
        <div className="master-toolbar">
          <InputText
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar..."
            aria-label="Pesquisar registros"
          />
          <Button
            label="Atualizar"
            icon="pi pi-refresh"
            outlined
            onClick={reload}
            loading={busy}
          />
        </div>
        {error && (
          <div role="alert" className="master-error">
            {error} <Button label="Tentar novamente" text onClick={reload} />
          </div>
        )}
        <DataTable
          value={filtered}
          loading={busy}
          paginator
          rows={10}
          rowsPerPageOptions={[10, 20, 50]}
          emptyMessage="Nenhum registro encontrado."
          dataKey="id"
          responsiveLayout="scroll"
        >
          {columns.map((c) => (
            <Column
              key={c.field}
              field={c.field}
              header={c.header}
              body={
                c.field === "ativo"
                  ? (r) => (
                      <Tag
                        severity={r.ativo ? "success" : "secondary"}
                        value={r.ativo ? "Ativo" : "Inativo"}
                      />
                    )
                  : c.body
              }
            />
          ))}
          {canEdit && (
            <Column
              header="Ações"
              body={(r) => (
                <div className="master-actions">
                  <Button icon="pi pi-pencil" aria-label="Editar" text onClick={() => open(r)} />
                  {r.ativo ? (
                    <Button
                      icon="pi pi-ban"
                      aria-label="Inativar"
                      tooltip="Inativar"
                      severity="danger"
                      text
                      onClick={() => alterarStatus(r, false)}
                    />
                  ) : (
                    <Button
                      icon="pi pi-replay"
                      aria-label="Reativar"
                      tooltip="Reativar"
                      severity="success"
                      text
                      onClick={() => alterarStatus(r, true)}
                    />
                  )}
                  {extraAction?.(r)}
                </div>
              )}
            />
          )}
        </DataTable>
      </div>
      <Dialog
        header={editing ? `Editar ${title}` : `Novo ${title}`}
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
