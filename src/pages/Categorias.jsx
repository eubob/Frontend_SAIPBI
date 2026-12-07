import MasterDataCrud from "../components/common/MasterDataCrud";

const HERDA_EMPRESA = "Vazio herda o padrão da empresa (Configurações); 0 é explícito.";
const padrao = (v) => (v === null || v === undefined ? "Empresa" : v);

export default function Categorias() {
  return (
    <MasterDataCrud
      title="Categorias"
      endpoint="/categorias"
      description="Agrupe produtos e defina as regras de estoque que eles herdam."
      singular="categoria"
      defaults={{
        nome: "",
        estoque_minimo_padrao: null,
        estoque_maximo_padrao: null,
        estoque_seguranca_padrao: null,
        dias_cobertura_padrao: null,
        ativo: true,
      }}
      fields={[
        { name: "nome", label: "Nome", required: true },
        { name: "estoque_minimo_padrao", label: "Mínimo padrão dos produtos", type: "number", integer: true, min: 0, placeholder: "Herdar", hint: HERDA_EMPRESA },
        { name: "estoque_maximo_padrao", label: "Máximo padrão dos produtos", type: "number", integer: true, min: 0, placeholder: "Sem limite", hint: "Vazio = sem máximo para produtos que não definem o próprio." },
        { name: "estoque_seguranca_padrao", label: "Segurança padrão dos produtos", type: "number", integer: true, min: 0, placeholder: "Herdar", hint: HERDA_EMPRESA },
        { name: "dias_cobertura_padrao", label: "Dias de cobertura padrão", type: "number", integer: true, min: 1, max: 365, placeholder: "Herdar", hint: "Dias de venda que a compra deve cobrir. Vazio herda o padrão da empresa." },
      ]}
      columns={[
        { field: "nome", header: "Categoria", primary: true },
        { field: "estoque_minimo_padrao", header: "Mínimo", align: "right", body: (r) => padrao(r.estoque_minimo_padrao) },
        { field: "estoque_maximo_padrao", header: "Máximo", align: "right", body: (r) => r.estoque_maximo_padrao ?? "Sem limite" },
        { field: "estoque_seguranca_padrao", header: "Segurança", align: "right", body: (r) => padrao(r.estoque_seguranca_padrao) },
        { field: "dias_cobertura_padrao", header: "Cobertura (dias)", align: "right", body: (r) => padrao(r.dias_cobertura_padrao) },
        { field: "ativo", header: "Status" },
      ]}
    />
  );
}
