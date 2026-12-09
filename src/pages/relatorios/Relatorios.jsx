import {
  CalendarDays,
  Users,
  BarChart3,
  ArrowRight,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import '../Pages.css';

const relatorios = [
  {
    id: 'vendas-periodo',
    titulo: 'Vendas por Período',
    descricao: 'Faturamento diário, ticket médio, produtos e clientes do período, com comparação ao período anterior.',
    icon: CalendarDays,
    rota: '/app/comercial/relatorios/vendas-periodo',
  },
  {
    id: 'desempenho-vendedor',
    titulo: 'Desempenho por Vendedor',
    descricao: 'Vendas, faturamento, ticket e estornos de cada usuário que vende.',
    icon: Users,
    rota: '/app/comercial/vendedores',
  },
  {
    id: 'curva-abc',
    titulo: 'Curva ABC Comercial',
    descricao: 'Produtos, clientes e vendedores classificados em A, B e C pelo faturamento.',
    icon: BarChart3,
    rota: '/app/comercial/relatorios/curva-abc',
  },
];

function Relatorios() {
  const navigate = useNavigate();

  function abrirRelatorio(relatorio) {
    if (relatorio.rota) {
      navigate(relatorio.rota);
    }
  }

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Relatórios</h1>
          <p>
            Relatórios calculados a partir das vendas registradas no sistema.
          </p>
        </div>
      </div>

      <div className="reports-grid">
        {relatorios.map((relatorio) => {
          const Icon = relatorio.icon;

          return (
            <article
              className="report-card"
              key={relatorio.id}
            >
              <div className="report-icon">
                <Icon size={22} />
              </div>

              <div className="report-info">
                <h2>{relatorio.titulo}</h2>

                <p>{relatorio.descricao}</p>

                <button
                  type="button"
                  className="report-link"
                  onClick={() => abrirRelatorio(relatorio)}
                  disabled={!relatorio.rota}
                >
                  Acessar
                  <ArrowRight size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Relatorios; 