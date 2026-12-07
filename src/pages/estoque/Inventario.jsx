import RecursoIndisponivel from "../../components/common/RecursoIndisponivel";

function Inventario() {
  return (
    <RecursoIndisponivel
      titulo="Inventário"
      descricao="Conferências, contagens e divergências do estoque."
      motivo="Ainda não há sessões de inventário com várias contagens. Para corrigir um produto, use Controle de Estoque → Ajustar estoque → Contagem: o sistema lança a diferença com motivo e autor."
      previsao="Inventário por lote de produtos (abrir, contar, aprovar divergências) fica para uma próxima etapa do roadmap."
    />
  );
}

export default Inventario;
