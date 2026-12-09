import { Eye, LogOut } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import { encerrarSimulacao } from "../../services/simulacao";
import "./FaixaSimulacao.css";

const hora = (v) => new Date(v).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Faixa fixa enquanto o Administrador vê o sistema como outro usuário. */
export default function FaixaSimulacao() {
  const { simulacao, usuario, perfil } = useAuth();
  if (!simulacao) return null;
  return (
    <div className="faixa-simulacao" role="status">
      <Eye size={18} aria-hidden="true" />
      <p>
        Você está vendo o sistema como <strong>{usuario?.nome}</strong> ({perfil?.nome}).{" "}
        <span>Somente leitura: nada pode ser alterado. Expira às {hora(simulacao.expira_em)}.</span>
      </p>
      <button type="button" onClick={() => encerrarSimulacao()}>
        <LogOut size={15} aria-hidden="true" /> Voltar para {simulacao.por.nome}
      </button>
    </div>
  );
}
