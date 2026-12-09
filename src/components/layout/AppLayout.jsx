import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import AvisoDemonstracao from '../common/AvisoDemonstracao';
import FaixaSimulacao from './FaixaSimulacao';
import { itemDoCaminho } from '../../config/navigation';
import './layout.css';

// Financeiro e RH ainda não fazem parte do catálogo de módulos: são demonstração.
const PREFIXOS_DEMO = ['/app/financeiro', '/app/rh'];

function paginaDemonstrativa(pathname) {
  return Boolean(itemDoCaminho(pathname)?.demo) || PREFIXOS_DEMO.some((p) => pathname.startsWith(p));
}

function AppLayout() {
  const { pathname } = useLocation();
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="app-wrapper">
        <FaixaSimulacao />
        <Topbar />

        <main className="app-content">
          {paginaDemonstrativa(pathname) && <AvisoDemonstracao />}
          {/* As páginas são carregadas sob demanda (React.lazy nas rotas). */}
          <Suspense fallback={<div className="app-carregando" role="status">Carregando…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
