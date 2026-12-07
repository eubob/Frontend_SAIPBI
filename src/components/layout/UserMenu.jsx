import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Menu } from "primereact/menu";
import { Button } from "primereact/button";
import useAuth from "../../hooks/useAuth";
import useModuloAtivo from "../../hooks/useModuloAtivo";
import { comModulo } from "../../config/navigation";
import { PERMISSIONS } from "../../config/permissions";
import usePermissions from "../../hooks/usePermissions";

export default function UserMenu() {
  const menu = useRef(null);
  const navigate = useNavigate();
  const { usuario, perfil, logout } = useAuth();
  const { can } = usePermissions();
  const { id: moduloId } = useModuloAtivo();
  const items = [
    { label: usuario?.nome || "Usuário", disabled: true },
    { label: perfil?.nome || "Perfil", disabled: true },
    { separator: true },
    ...(can(PERMISSIONS.MANAGE_COMPANY)
      ? [
          { label: "Empresa", icon: "pi pi-building", command: () => navigate(comModulo("/app/empresa", moduloId)) },
          { separator: true },
        ]
      : []),
    {
      label: "Sair",
      icon: "pi pi-sign-out",
      command: () => {
        logout();
        navigate("/login", { replace: true });
      },
    },
  ];
  return (
    <>
      <Menu model={items} popup ref={menu} />
      <Button
        type="button"
        icon="pi pi-user"
        rounded
        text
        aria-label="Abrir menu do usuário"
        onClick={(event) => menu.current.toggle(event)}
      />
    </>
  );
}
