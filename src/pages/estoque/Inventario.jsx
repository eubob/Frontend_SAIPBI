import RecursoIndisponivel from "../../components/common/RecursoIndisponivel";

function Inventario() {
  return (
    <RecursoIndisponivel
      titulo="Inventário"
      descricao="Conferências, contagens e divergências do estoque."
      motivo="O banco ainda não possui contagens de inventário. Os ajustes já registrados aparecem em Movimentações (tipo Ajuste)."
      previsao="Contagem com divergência e ajuste autorizado está prevista na F03 (operações e inventário)."
    />
  );
}

export default Inventario;
