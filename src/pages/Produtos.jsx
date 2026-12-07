import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import { Tag } from "primereact/tag";
import { useNavigate } from "react-router-dom";
import MasterDataCrud from "../components/common/MasterDataCrud";
import ProductSuppliers from "../components/common/ProductSuppliers";
import api from "../services/AxiosInstance";
import "./Produtos.css";

const ORIGEM = { PRODUTO: "do produto", CATEGORIA: "da categoria", EMPRESA: "padrão da empresa" };
const HERDA = "Vazio herda da categoria/empresa; 0 é um valor explícito.";

const moeda = (v) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const valorRegra = (regra) => (regra && regra.valor !== null ? regra.valor : "—");
const origemRegra = (nome, regra) =>
  regra && regra.valor !== null ? `${nome}: ${regra.valor} (${ORIGEM[regra.origem]})` : `${nome}: sem limite`;

/** Situação do saldo frente ao mínimo efetivo (calculado no servidor). */
function situacao(r) {
  const saldo = Number(r.estoque_atual);
  const minimo = r.regras_estoque?.minimo?.valor;
  const maximo = r.regras_estoque?.maximo?.valor;
  if (saldo <= 0) return "SEM";
  if (minimo != null && saldo < minimo) return "ABAIXO";
  if (maximo != null && saldo > maximo) return "ACIMA";
  return "OK";
}
const SITUACAO = {
  SEM: { label: "Sem estoque", severity: "danger" },
  ABAIXO: { label: "Abaixo do mínimo", severity: "warning" },
  ACIMA: { label: "Acima do máximo", severity: "info" },
  OK: { label: "Normal", severity: null },
};

function Saldo({ produto }) {
  const s = SITUACAO[situacao(produto)];
  return (
    <span className="produto-saldo">
      <strong>{produto.estoque_atual}</strong>
      {s.severity && <Tag value={s.label} severity={s.severity} rounded />}
    </span>
  );
}

/** Regras efetivas em duas linhas; a origem de cada uma aparece ao passar o mouse. */
function Regras({ regras = {} }) {
  const titulo = [
    origemRegra("Mínimo", regras.minimo),
    origemRegra("Máximo", regras.maximo),
    origemRegra("Segurança", regras.seguranca),
    origemRegra("Cobertura (dias)", regras.cobertura),
  ].join(" | ");
  return (
    <span className="lista-duas-linhas produto-regras" title={titulo}>
      <span>
        Mín. {valorRegra(regras.minimo)} · Máx. {valorRegra(regras.maximo)}
      </span>
      <small>
        Seg. {valorRegra(regras.seguranca)} · Cobertura {valorRegra(regras.cobertura)} d
      </small>
    </span>
  );
}

export default function Produtos() {
  const navigate = useNavigate();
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
          dias_cobertura: null,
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
          { name: "dias_cobertura", label: "Dias de cobertura", type: "number", integer: true, min: 1, max: 365, placeholder: "Herdar", hint: "Quantos dias de venda a compra deve cobrir. Vazio herda da categoria/empresa." },
        ]}
        description="Catálogo da empresa com saldo atual e regras de estoque efetivas."
        singular="produto"
        searchFields={["nome", "sku", "categoria.nome"]}
        filters={[
          {
            key: "categoria",
            placeholder: "Categoria",
            options: cats.map(({ label, value }) => ({ label, value })),
            value: (r) => r.categoria_id,
          },
          {
            key: "situacao",
            placeholder: "Situação do estoque",
            options: Object.entries(SITUACAO).map(([value, s]) => ({ label: s.label, value })),
            value: situacao,
          },
        ]}
        columns={[
          {
            field: "nome",
            header: "Produto",
            primary: true,
            body: (r) => (
              <span className="lista-duas-linhas">
                <span>{r.nome}</span>
                <small>SKU {r.sku}</small>
              </span>
            ),
          },
          { field: "categoria.nome", header: "Categoria" },
          { field: "preco_venda", header: "Preço", align: "right", body: (r) => moeda(r.preco_venda) },
          { field: "estoque_atual", header: "Saldo", body: (r) => <Saldo produto={r} /> },
          { field: "regras_estoque", header: "Regras", sortable: false, body: (r) => <Regras regras={r.regras_estoque} /> },
          { field: "ativo", header: "Status" },
        ]}
        headerActions={
          <Button
            label="Importar planilha"
            icon="pi pi-file-import"
            outlined
            onClick={() => navigate("/app/estoque/produtos/importar")}
          />
        }
        extraActions={() => [
          { label: "Fornecedores do produto", icon: "pi pi-truck", onClick: setSelected },
        ]}
      />
      <ProductSuppliers product={selected} onClose={() => setSelected(null)} />
    </>
  );
}
