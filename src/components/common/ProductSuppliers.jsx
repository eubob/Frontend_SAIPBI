import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputNumber } from "primereact/inputnumber";
import { Checkbox } from "primereact/checkbox";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Tag } from "primereact/tag";
import { Toast } from "primereact/toast";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import api from "../../services/AxiosInstance";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";

const initial = {
  fornecedor_id: null,
  prazo_padrao_dias: 1,
  lote_minimo: 1,
  multiplo_compra: 1,
  custo: 1,
  principal: false,
};
const CAMPOS_NUMERICOS = [
  ["prazo_padrao_dias", "Prazo (dias)", 1, 0],
  ["lote_minimo", "Lote mínimo", 1, 0],
  ["multiplo_compra", "Múltiplo de compra", 1, 0],
  ["custo", "Custo (R$)", 0.01, 2],
];
const moeda = (v) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const mensagemErro = (e, padrao) => e.response?.data?.mensagem || padrao;

export default function ProductSuppliers({ product, onClose }) {
  const { can } = usePermissions();
  const canEdit = can(PERMISSIONS.MANAGE_MASTER_DATA);
  const [rows, setRows] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState(initial);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const toast = useRef(null);
  const productId = product?.id;

  const showError = useCallback((e, padrao) => {
    toast.current?.show({ severity: "error", summary: "Erro", detail: mensagemErro(e, padrao) });
  }, []);

  useEffect(() => {
    if (!productId) return undefined;
    let ativo = true;
    Promise.all([api.get(`/produtos/${productId}/fornecedores`), api.get("/fornecedores")])
      .then(([vinculos, fornecedores]) => {
        if (!ativo) return;
        setRows(vinculos.data);
        setSuppliers(
          fornecedores.data
            .filter((x) => x.ativo)
            .map((x) => ({ label: x.razao_social, value: x.id })),
        );
      })
      .catch((e) => ativo && showError(e, "Erro ao carregar vínculos."));
    return () => {
      ativo = false;
    };
  }, [productId, reloadKey, showError]);

  const reload = () => setReloadKey((n) => n + 1);

  function limpar() {
    setEditing(null);
    setForm(initial);
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const url = `/produtos/${productId}/fornecedores`;
      // Envia só os campos do vínculo (nunca o objeto fornecedor ou ids técnicos).
      const payload = Object.fromEntries(
        [...CAMPOS_NUMERICOS.map(([k]) => k), "principal"].map((k) => [k, form[k]]),
      );
      if (editing) await api.put(`${url}/${editing}`, payload);
      else await api.post(url, { ...payload, fornecedor_id: form.fornecedor_id });
      limpar();
      reload();
      toast.current?.show({ severity: "success", summary: "Vínculo salvo" });
    } catch (err) {
      showError(err, "Falha ao salvar.");
    } finally {
      setBusy(false);
    }
  }

  function remove(row) {
    confirmDialog({
      message: `Desvincular ${row.fornecedor?.razao_social || "fornecedor"}?`,
      header: "Confirmar",
      acceptLabel: "Desvincular",
      rejectLabel: "Cancelar",
      accept: async () => {
        try {
          await api.delete(`/produtos/${productId}/fornecedores/${row.id}`);
          if (editing === row.id) limpar();
          reload();
        } catch (e) {
          showError(e, "Falha ao desvincular.");
        }
      },
    });
  }

  function fechar() {
    limpar();
    setRows([]);
    onClose();
  }

  return (
    <>
      <Toast ref={toast} />
      <ConfirmDialog />
      <Dialog
        visible={Boolean(product)}
        onHide={fechar}
        header={`Fornecedores — ${product?.nome || ""}`}
        modal
        style={{ width: "min(95vw,900px)" }}
      >
        <DataTable value={rows} dataKey="id" emptyMessage="Nenhum fornecedor vinculado.">
          <Column
            header="Fornecedor"
            body={(r) => (
              <>
                {r.fornecedor?.razao_social}{" "}
                {r.fornecedor && !r.fornecedor.ativo && <Tag severity="warning" value="Inativo" />}
              </>
            )}
          />
          <Column field="prazo_padrao_dias" header="Prazo (dias)" />
          <Column field="lote_minimo" header="Lote mínimo" />
          <Column field="multiplo_compra" header="Múltiplo" />
          <Column header="Custo" body={(r) => moeda(r.custo)} />
          <Column
            header="Principal"
            body={(r) => (r.principal ? <Tag severity="success" value="Principal" /> : "—")}
          />
          {canEdit && (
            <Column
              header="Ações"
              body={(r) => (
                <>
                  <Button
                    icon="pi pi-pencil"
                    text
                    aria-label="Editar vínculo"
                    onClick={() => {
                      setEditing(r.id);
                      setForm({ ...initial, ...r });
                    }}
                  />
                  <Button
                    icon="pi pi-trash"
                    text
                    severity="danger"
                    aria-label="Desvincular"
                    onClick={() => remove(r)}
                  />
                </>
              )}
            />
          )}
        </DataTable>
        {canEdit && (
          <form className="master-form" onSubmit={save}>
            <h3>{editing ? "Editar vínculo" : "Adicionar fornecedor"}</h3>
            <label>
              Fornecedor
              <Dropdown
                value={form.fornecedor_id}
                options={suppliers}
                onChange={(e) => setForm((v) => ({ ...v, fornecedor_id: e.value }))}
                disabled={Boolean(editing)}
                placeholder="Selecione"
                required
              />
            </label>
            {CAMPOS_NUMERICOS.map(([key, label, min, casas]) => (
              <label key={key}>
                {label}
                <InputNumber
                  value={form[key] == null ? null : Number(form[key])}
                  min={min}
                  minFractionDigits={casas}
                  maxFractionDigits={casas}
                  useGrouping={false}
                  required
                  onValueChange={(e) => setForm((v) => ({ ...v, [key]: e.value }))}
                />
                {key === "multiplo_compra" && (
                  <small className="master-hint">
                    Embalagem de compra: propostas futuras serão arredondadas para múltiplos deste valor.
                  </small>
                )}
              </label>
            ))}
            <label>
              <span>
                <Checkbox
                  inputId="pf-principal"
                  checked={Boolean(form.principal)}
                  onChange={(e) => setForm((v) => ({ ...v, principal: e.checked }))}
                />{" "}
                Fornecedor principal
              </span>
            </label>
            <div className="master-actions">
              <Button type="button" outlined label="Limpar" onClick={limpar} />
              <Button label="Salvar vínculo" loading={busy} type="submit" />
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
