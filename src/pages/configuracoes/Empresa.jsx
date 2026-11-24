import { useEffect, useRef, useState } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import api from "../../services/AxiosInstance";
import useAuth from "../../hooks/useAuth";
import "../../components/common/masterData.css";

const CAMPOS = [
  { name: "razao_social", label: "Razão social", required: true, max: 150 },
  { name: "nome_fantasia", label: "Nome fantasia", required: true, max: 150 },
  { name: "documento", label: "CNPJ/CPF", max: 20 },
  { name: "email", label: "E-mail", type: "email", max: 120 },
  { name: "telefone", label: "Telefone", max: 20 },
];

// Campos opcionais vazios são enviados como null (o servidor aceita limpar).
const montarPayload = (form) =>
  Object.fromEntries(
    CAMPOS.map(({ name, required }) => {
      const valor = (form[name] ?? "").trim();
      return [name, valor || (required ? valor : null)];
    }),
  );

/** Dados cadastrais da própria empresa. Rota e API restritas ao Administrador. */
export default function Empresa() {
  const { atualizarEmpresaSessao } = useAuth();
  const toast = useRef(null);
  const [form, setForm] = useState(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;
    api
      .get("/empresa")
      .then(({ data }) => ativo && setForm(data))
      .catch(
        (e) =>
          ativo &&
          setErro(e.response?.data?.mensagem || "Não foi possível carregar a empresa."),
      );
    return () => {
      ativo = false;
    };
  }, []);

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    try {
      const { data } = await api.put("/empresa", montarPayload(form));
      setForm(data.empresa);
      atualizarEmpresaSessao(data.empresa);
      toast.current?.show({ severity: "success", summary: "Empresa atualizada" });
    } catch (err) {
      toast.current?.show({
        severity: "error",
        summary: "Erro",
        detail: err.response?.data?.mensagem || "Não foi possível salvar.",
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="system-page master-data">
      <Toast ref={toast} />
      <div className="page-header">
        <div>
          <h1>Empresa</h1>
          <p>Dados cadastrais da empresa vinculada à sua sessão.</p>
        </div>
      </div>
      <div className="page-card" style={{ padding: "1.25rem", maxWidth: 640 }}>
        {erro && (
          <div role="alert" className="master-error">
            {erro}
          </div>
        )}
        {!form && !erro && <p>Carregando...</p>}
        {form && (
          <form className="master-form" onSubmit={salvar}>
            {CAMPOS.map((c) => (
              <label key={c.name}>
                <span>
                  {c.label}
                  {c.required ? " *" : ""}
                </span>
                <InputText
                  type={c.type || "text"}
                  value={form[c.name] ?? ""}
                  maxLength={c.max}
                  required={c.required}
                  onChange={(e) => setForm((v) => ({ ...v, [c.name]: e.target.value }))}
                  className="w-full"
                />
              </label>
            ))}
            <div className="master-actions">
              <Button label="Salvar" icon="pi pi-check" type="submit" loading={salvando} />
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
