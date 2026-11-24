import { LayoutGrid, Settings, Users } from "lucide-react";
import { NavLink } from "react-router-dom";
import { comModulo } from "../../config/navigation";
import { PERMISSIONS } from "../../config/permissions";
import usePermissions from "../../hooks/usePermissions";
import useModuloAtivo from "../../hooks/useModuloAtivo";

const linkClasse = ({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`;

export default function Sidebar() {
  const { can } = usePermissions();
  const { id, modulo } = useModuloAtivo();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-bars">
          <span />
          <span />
          <span />
          <span />
        </div>
        <span className="sidebar-logo-text">SAIPBI</span>
      </div>
      <div className="sidebar-module-info">
        <span className="sidebar-module-label">{modulo ? "MÓDULO" : "ÁREA"}</span>
        <strong>{modulo ? modulo.nome : "ADMINISTRAÇÃO"}</strong>
        <small>{modulo ? modulo.descricao : "Nenhum módulo selecionado"}</small>
      </div>
      <nav
        className="sidebar-nav"
        aria-label={modulo ? `Navegação do módulo ${modulo.nome}` : "Navegação administrativa"}
      >
        {modulo ? (
          modulo.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.path} to={item.path} end={item.end} className={linkClasse}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </NavLink>
            );
          })
        ) : (
          <NavLink to="/app" end className={linkClasse}>
            <LayoutGrid size={18} strokeWidth={1.8} />
            <span>Selecionar módulo</span>
          </NavLink>
        )}
      </nav>
      <div className="sidebar-footer">
        {modulo && (
          <NavLink to="/app" end className="sidebar-link sidebar-module-switch">
            <LayoutGrid size={18} />
            <span>Trocar módulo</span>
          </NavLink>
        )}
        {/* Páginas compartilhadas levam o módulo de origem na URL. */}
        {can(PERMISSIONS.MANAGE_USERS) && (
          <NavLink to={comModulo("/app/usuarios", id)} className={linkClasse}>
            <Users size={18} />
            <span>Usuários</span>
          </NavLink>
        )}
        {can(PERMISSIONS.MANAGE_SETTINGS) && (
          <NavLink to={comModulo("/app/configuracoes", id)} className={linkClasse}>
            <Settings size={18} />
            <span>Configurações</span>
          </NavLink>
        )}
      </div>
    </aside>
  );
}
