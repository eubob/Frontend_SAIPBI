import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import MasterDataCrud from "../components/common/MasterDataCrud";
import ProductSuppliers from "../components/common/ProductSuppliers";
import api from "../services/AxiosInstance";

const ORIGEM = { PRODUTO: "do produto", CATEGORIA: "da categoria", EMPRESA: "padrão da empresa" };
const HERDA = "Vazio herda da categoria/empresa; 0 é um valor explícito.";

/** Mostra a regra efetiva calculada pelo servidor e de onde ela vem. */
function RegraEfetiva({ regra }) {
  if (!regra || regra.valor === null) return <span>Sem limite</span>;
  return (
    <span className="regra-efetiva">
      {regra.valor}
      <small>{ORIGEM[regra.origem]}</small>
    </span>
  );
}

const moeda = (v) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Produtos() {
  const [cats, setCats] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/categorias")
      .then((r) =>
        // Inativas ficam visíveis (desabilitadas) para exibir a categoria atual
        // de produtos antigos; só categorias ativas podem ser escolhidas.
        setCats(
          r.data.map((c) => ({
            label: c.ativo ? c.nome : `${c.nome} (inativa)`,
            value: c.id,
            disabled: !c.ativo,
          })),
        ),
      )
      .catch(() => setError("Não foi possível carregar categorias."));
  }, []);

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <MasterDataCrud
        title="Produtos"
        endpoint="/produtos"
        defaults={{
          nome: "",
          sku: "",
          categoria_id: null,
          unidade: "un",
          preco_venda: 1,
          custo: 1,
          estoque_minimo: null,
          estoque_maximo: null,
          estoque_seguranca: null,
          ativo: true,
        }}
        fields={[
          { name: "nome", label: "Nome", required: true },
          { name: "sku", label: "SKU", required: true },
          { name: "categoria_id", label: "Categoria", type: "select", options: cats, required: true },
          { name: "unidade", label: "Unidade", required: true },
          { name: "preco_venda", label: "Preço de venda", type: "number", min: 0.01, required: true },
          { name: "custo", label: "Custo", type: "number", min: 0.01, required: true },
          { name: "estoque_minimo", label: "Estoque mínimo", type: "number", integer: true, min: 0, placeholder: "Herdar", hint: HERDA },
          { name: "estoque_maximo", label: "Estoque máximo", type: "number", integer: true, min: 0, placeholder: "Herdar", hint: "Vazio herda da categoria; sem máximo na categoria = sem limite." },
          { name: "estoque_seguranca", label: "Estoque de segurança", type: "number", integer: true, min: 0, placeholder: "Herdar", hint: HERDA },
        ]}
        columns={[
          { field: "nome", header: "Produto" },
          { field: "sku", header: "SKU" },
          { field: "categoria.nome", header: "Categoria" },
          { field: "preco_venda", header: "Preço", body: (r) => moeda(r.preco_venda) },
          { field: "estoque_atual", header: "Saldo" },
          { field: "regras_estoque.minimo", header: "Mínimo", body: (r) => <RegraEfetiva regra={r.regras_estoque?.minimo} /> },
          { field: "regras_estoque.maximo", header: "Máximo", body: (r) => <RegraEfetiva regra={r.regras_estoque?.maximo} /> },
          { field: "regras_estoque.seguranca", header: "Segurança", body: (r) => <RegraEfetiva regra={r.regras_estoque?.seguranca} /> },
          { field: "ativo", header: "Status" },
        ]}
        extraAction={(r) => (
          <Button
            icon="pi pi-truck"
            text
            tooltip="Fornecedores do produto"
            aria-label="Fornecedores do produto"
            onClick={() => setSelected(r)}
          />
        )}
      />
      <ProductSuppliers product={selected} onClose={() => setSelected(null)} />
    </>
  );
}
