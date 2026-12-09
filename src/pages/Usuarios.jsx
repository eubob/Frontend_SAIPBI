import { useEffect, useRef, useState } from "react";
import { Avatar } from "primereact/avatar";
import { Button } from "primereact/button";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Tag } from "primereact/tag";
import { Toast } from "primereact/toast";
import api from "../services/AxiosInstance";
import useAuth from "../hooks/useAuth";
import { iniciarSimulacao } from "../services/simulacao";
import ListaCadastro from "../components/common/ListaCadastro";
import "./Pages.css";
import "./Usuarios.css";
import "../components/common/masterData.css";

const vazio = { nome: "", email: "", senha: "", perfil_id: null, ativo: true };

const mensagemErro = (error, padrao) => error.response?.data?.mensagem || padrao;

const iniciais = (nome = "") =>
  nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "?";

const COR_PERFIL = { Administrador: "warning", Gestor: "info", Operador: "secondary" };

export default function Usuarios() {
  const { usuario: usuarioAtual, simulacao } = useAuth();
  const toast = useRef(null);
  const [usuarios, setUsuarios] = useState([]);
  const [perfis, setPerfis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);

  useEffect(() => {
    let ativo = true;
    Promise.all([api.get("/usuarios"), api.get("/perfis")])
      .then(([usuariosResponse, perfisResponse]) => {
        if (!ativo) return;
        setUsuarios(usuariosResponse.data);
        setPerfis(perfisResponse.data);
        setErro("");
      })
      .catch((error) => ativo && setErro(mensagemErro(error, "Não foi possível carregar os usuários.")))
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, [recarga]);

  function carregar() {
    setLoading(true);
    setRecarga((n) => n + 1);
  }

  function novo() {
    setEditando(null);
    setForm(vazio);
    setDialog(true);
  }

  // Relê o usuário no servidor para não editar dados desatualizados da lista.
  async function editar(linha) {
    try {
      const { data: usuario } = await api.get(`/usuarios/${linha.id}`);
      setEditando(usuario);
      setForm({
        nome: usuario.nome || "",
        email: usuario.email || "",
        senha: "",
        perfil_id: usuario.perfil_id || usuario.perfil?.id || null,
        ativo: usuario.ativo,
      });
      setDialog(true);
    } catch (error) {
      toast.current?.show({
        severity: "error",
        summary: "Erro",
        detail: mensagemErro(error, "Não foi possível carregar o usuário."),
      });
    }
  }

  async function salvar(event) {
    event.preventDefault();
    setSalvando(true);
    try {
      // O status só muda pela ação de ativar/inativar (com confirmação).
      const payload = {
        nome: form.nome.trim(),
        email: form.email.trim(),
        perfil_id: Number(form.perfil_id),
      };
      if (form.senha) payload.senha = form.senha;
      if (editando) await api.put(`/usuarios/${editando.id}`, payload);
      else {
        payload.senha = form.senha;
        await api.post("/usuarios", payload);
      }
      toast.current?.show({
        severity: "success",
        summary: "Sucesso",
        detail: editando ? "Usuário atualizado." : "Usuário cadastrado.",
      });
      setDialog(false);
      carregar();
    } catch (error) {
      toast.current?.show({
        severity: "error",
        summary: "Erro",
        detail: mensagemErro(error, "Não foi possível salvar o usuário."),
      });
    } finally {
      setSalvando(false);
    }
  }

  function confirmarStatus(usuario) {
    const novoStatus = !usuario.ativo;
    confirmDialog({
      message: novoStatus
        ? `Reativar ${usuario.nome}? O acesso ao sistema volta a ser permitido.`
        : `Inativar ${usuario.nome}? O usuário perde o acesso, mas o histórico é mantido.`,
      header: novoStatus ? "Confirmar reativação" : "Confirmar inativação",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: novoStatus ? "Reativar" : "Inativar",
      rejectLabel: "Cancelar",
      accept: async () => {
        try {
          await api.put(`/usuarios/${usuario.id}/status`, { ativo: novoStatus });
          carregar();
          toast.current?.show({
            severity: "success",
            summary: novoStatus ? "Usuário reativado" : "Usuário inativado",
          });
        } catch (error) {
          toast.current?.show({
            severity: "error",
            summary: "Erro",
            detail: mensagemErro(error, "Não foi possível alterar o status."),
          });
        }
      },
    });
  }

  // Simular acesso: outro usuário ativo, que não seja Administrador.
  const podeSimular = (row) =>
    !simulacao && row.ativo && row.id !== usuarioAtual?.id && row.perfil?.nome !== "Administrador";

  function confirmarSimulacao(row) {
    confirmDialog({
      header: `Ver o sistema como ${row.nome}?`,
      message: `Você verá as telas e os dados exatamente como ${row.nome} (${row.perfil?.nome}) vê, por até 1 hora, nesta aba. É somente leitura: nenhuma alteração é permitida. O início fica registrado na auditoria.`,
      icon: "pi pi-eye",
      acceptLabel: "Ver como este usuário",
      rejectLabel: "Cancelar",
      accept: async () => {
        try {
          await iniciarSimulacao(row.id);
        } catch (e) {
          toast.current?.show({
            severity: "error",
            summary: "Não foi possível simular o acesso",
            detail: e.response?.data?.mensagem || "Tente novamente.",
          });
        }
      },
    });
  }

  const colunas = [
    {
      field: "nome",
      header: "Usuário",
      primary: true,
      body: (row) => (
        <span className="usuario-identidade">
          <Avatar
            label={iniciais(row.nome)}
            shape="circle"
            className={row.ativo ? "usuario-avatar" : "usuario-avatar inativo"}
            aria-hidden="true"
          />
          <span className="lista-duas-linhas">
            <span>{row.nome}</span>
            <small>{row.email}</small>
          </span>
        </span>
      ),
    },
    {
      field: "perfil.nome",
      header: "Perfil",
      body: (row) => (
        <Tag value={row.perfil?.nome || "—"} severity={COR_PERFIL[row.perfil?.nome]} rounded />
      ),
    },
    { field: "ativo", header: "Status" },
  ];

  return (
    <div className="system-page">
      <Toast ref={toast} />
      <ConfirmDialog />
      <div className="page-header">
        <div>
          <h1>Usuários</h1>
          <p>Contas de acesso da empresa e o perfil de cada uma (Administrador, Gestor ou Operador).</p>
        </div>
        <Button label="Cadastrar usuário" icon="pi pi-plus" onClick={novo} />
      </div>
      <div className="page-card">
        {erro && (
          <div role="alert" className="master-error">
            {erro} <Button label="Tentar novamente" text onClick={carregar} />
          </div>
        )}
        <ListaCadastro
          value={usuarios}
          loading={loading}
          columns={colunas}
          searchFields={["nome", "email", "perfil.nome"]}
          searchPlaceholder="Buscar por nome, e-mail ou perfil..."
          filters={[
            {
              key: "perfil",
              placeholder: "Perfil",
              options: perfis.map((p) => ({ label: p.nome, value: p.id })),
              value: (row) => row.perfil_id ?? row.perfil?.id,
            },
          ]}
          entityLabel="usuário"
          onReload={carregar}
          onNew={novo}
          newLabel="Cadastrar usuário"
          onRowClick={editar}
          actions={(row) => [
            { label: "Editar", icon: "pi pi-pencil", primary: true, onClick: editar },
            ...(podeSimular(row)
              ? [{ label: "Ver como este usuário (somente leitura)", icon: "pi pi-eye", onClick: confirmarSimulacao }]
              : []),
            row.ativo
              ? { label: "Inativar", icon: "pi pi-user-minus", severity: "danger", onClick: confirmarStatus }
              : { label: "Reativar", icon: "pi pi-user-plus", severity: "success", onClick: confirmarStatus },
          ]}
        />
      </div>
      <Dialog
        header={editando ? "Editar usuário" : "Cadastrar usuário"}
        visible={dialog}
        style={{ width: "min(520px, 92vw)" }}
        modal
        onHide={() => !salvando && setDialog(false)}
      >
        <form className="users-form" onSubmit={salvar}>
          <label>
            Nome
            <InputText
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              required
            />
          </label>
          <label>
            E-mail
            <InputText
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            Perfil
            <Dropdown
              value={form.perfil_id}
              options={perfis}
              optionLabel="nome"
              optionValue="id"
              placeholder="Selecione"
              onChange={(e) => setForm({ ...form, perfil_id: e.value })}
              required
            />
          </label>
          <label>
            {editando ? "Nova senha (opcional)" : "Senha"}
            <Password
              value={form.senha}
              onChange={(e) => setForm({ ...form, senha: e.target.value })}
              feedback={false}
              toggleMask
              required={!editando}
            />
          </label>
          <div className="users-form-actions">
            <Button
              type="button"
              label="Cancelar"
              severity="secondary"
              text
              onClick={() => setDialog(false)}
            />
            <Button
              type="submit"
              label={salvando ? "Salvando..." : "Salvar"}
              icon="pi pi-check"
              loading={salvando}
            />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
