import MasterDataCrud from "../components/common/MasterDataCrud";
export default function Clientes() {
  return (
    <MasterDataCrud
      title="Clientes"
      endpoint="/clientes"
      description="Clientes usados nas vendas e relatórios."
      singular="cliente"
      defaults={{ nome: "", documento: "", contato: "", ativo: true }}
      fields={[
        { name: "nome", label: "Nome", required: true },
        { name: "documento", label: "CPF/CNPJ" },
        { name: "contato", label: "Contato" },
      ]}
      columns={[
        { field: "nome", header: "Cliente", primary: true },
        { field: "documento", header: "Documento" },
        { field: "contato", header: "Contato" },
        { field: "ativo", header: "Status" },
      ]}
    />
  );
}
