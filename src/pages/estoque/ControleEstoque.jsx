import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { Message } from "primereact/message";
import { Tag } from "primereact/tag";
import api from "../../services/AxiosInstance";
import useApi from "../../hooks/useApi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import ListaCadastro from "../../components/common/ListaCadastro";
import AjusteEstoqueDialog from "../../components/estoque/AjusteEstoqueDialog";
import { numero } from "../../utils/formatters";
import { STATUS_ESTOQUE } from "./rotulos";
import "../Pages.css";
import "../../components/common/masterData.css";
import "./ControleEstoque.css";

const regra = (r) =>
  r?.valor === null || r?.valor === undefined ? <span className="lista-vazio">—</span> : numero(r.valor);

function ControleEstoque() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const podeAjustar = can(PERMISSIONS.ADJUST_STOCK);
  const podeReconciliar = can(PERMISSIONS.RECONCILE_STOCK);
  const { data, loading, error, reload } = useApi("/estoque/posicao");
  const [searchParams] = useSearchParams();
  // ?status= e ?divergencia=1 permitem que atalhos e alertas abram a lista já filtrada.
  const statusInicial = searchParams.get("status");
  const soDivergentes = searchParams.get("divergencia") === "1";
  const filtrosIniciais = {
    ...(STATUS_ESTOQUE[statusInicial] ? { status: statusInicial } : {}),
    ...(soDivergentes ? { divergencia: "SIM" } : {}),
  };
  // Cada abertura do ajuste ganha uma chave nova (remonta o diálogo).
  const [ajuste, setAjuste] = useState(null);
  const [reconciliar, setReconciliar] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroReconciliar, setErroReconciliar] = useState("");
  const [aviso, setAviso] = useState("");
  const divergentes = (data || []).filter((p) => p.divergencia).length;

  const abrirAjuste = (produtoId) => {
    setAviso("");
    setAjuste({ produtoId, chave: Date.now() });
  };

  function ajusteSalvo(r) {
    setAjuste(null);
    const v = r.movimentacao.quantidade;
    setAviso(
      `${r.repetido ? "Este ajuste já tinha sido registrado" : "Ajuste registrado"}: ${v > 0 ? "+" : ""}${numero(v)} ${r.produto.unidade} em ${r.produto.nome} (saldo ${numero(r.saldo_anterior)} → ${numero(r.saldo_apos)}).`,
    );
    reload();
  }

  async function confirmarReconciliacao() {
    setEnviando(true);
    setErroReconciliar("");
    try {
      const { data: r } = await api.post(`/estoque/produtos/${reconciliar.id}/reconciliar`, {});
      setReconciliar(null);
      setAviso(`Saldo de ${r.produto.nome} reconciliado com o histórico: ${numero(r.saldo_anterior)} → ${numero(r.saldo_apos)}.`);
      reload();
    } catch (e) {
      setErroReconciliar(e.response?.data?.mensagem || "Não foi possível reconciliar o saldo.");
    } finally {
      setEnviando(false);
    }
  }

  const categorias = useMemo(
    () => [...new Set((data || []).map((p) => p.categoria?.nome).filter(Boolean))].sort(),
    [data],
  );

  const colunas = [
    {
      field: "nome",
      header: "Produto",
      primary: true,
      body: (p) => (
        <span className="lista-duas-linhas">
          <span>{p.nome}</span>
          <small>SKU {p.sku}</small>
        </span>
      ),
    },
    { field: "categoria.nome", header: "Categoria" },
    {
      field: "saldo",
      header: "Saldo",
      align: "right",
      body: (p) => (
        <span className="controle-saldo">
          <strong>
            {numero(p.saldo)} {p.unidade}
          </strong>
          {p.divergencia !== 0 && (
            <Tag
              value="Divergente"
              severity="danger"
              icon="pi pi-exclamation-triangle"
              title={`Histórico de movimentações soma ${numero(p.saldo_razao)} ${p.unidade}`}
            />
          )}
        </span>
      ),
    },
    {
      field: "em_transito",
      header: "Em trânsito",
      align: "right",
      body: (p) => (p.em_transito ? numero(p.em_transito) : <span className="lista-vazio">—</span>),
    },
    { field: "regras_estoque.minimo.valor", header: "Mínimo", align: "right", body: (p) => regra(p.regras_estoque.minimo) },
    { field: "regras_estoque.maximo.valor", header: "Máximo", align: "right", body: (p) => regra(p.regras_estoque.maximo) },
    {
      field: "status",
      header: "Status",
      body: (p) => (
        <Tag value={STATUS_ESTOQUE[p.status].rotulo} severity={STATUS_ESTOQUE[p.status].classe} rounded />
      ),
    },
  ];

  return (
    <div className="system-page">
      <div className="page-header">
        <div>
          <h1>Controle de Estoque</h1>
          <p>Saldos, regras efetivas (mínimo/máximo) e mercadoria em trânsito.</p>
        </div>
        {podeAjustar && (
          <Button label="Ajustar estoque" icon="pi pi-sliders-h" onClick={() => abrirAjuste()} />
        )}
      </div>

      {aviso && <Message severity="success" text={aviso} className="controle-aviso" />}
      {divergentes > 0 && !loading && (
        <Message
          severity="warn"
          className="controle-aviso"
          text={`${divergentes} produto(s) com saldo diferente do histórico de movimentações. ${
            podeReconciliar
              ? "Use \u201cReconciliar saldo\u201d na linha do produto."
              : "Avise um administrador para reconciliar."
          } Enquanto isso, ajustes e sugestão de compra ficam bloqueados para eles.`}
        />
      )}

      <div className="page-card">
        {error && (
          <div role="alert" className="master-error">
            {error} <Button label="Tentar novamente" text onClick={reload} />
          </div>
        )}
        <ListaCadastro
          // Remonta ao trocar o ?status= da URL para aplicar o novo filtro inicial.
          key={`${statusInicial || "todos"}-${soDivergentes}`}
          value={data}
          loading={loading}
          columns={colunas}
          statusField={null}
          searchFields={["nome", "sku", "categoria.nome"]}
          searchPlaceholder="Buscar produto ou SKU..."
          initialFilters={filtrosIniciais}
          filters={[
            {
              key: "status",
              placeholder: "Status do estoque",
              options: Object.entries(STATUS_ESTOQUE).map(([value, s]) => ({ label: s.rotulo, value })),
              value: (p) => p.status,
            },
            {
              key: "categoria",
              placeholder: "Categoria",
              options: categorias.map((c) => ({ label: c, value: c })),
              value: (p) => p.categoria?.nome,
            },
            ...(divergentes > 0 || soDivergentes
              ? [
                  {
                    key: "divergencia",
                    placeholder: "Divergência",
                    options: [
                      { label: "Com divergência", value: "SIM" },
                      { label: "Sem divergência", value: "NAO" },
                    ],
                    value: (p) => (p.divergencia ? "SIM" : "NAO"),
                  },
                ]
              : []),
          ]}
          entityLabel="produto"
          onReload={reload}
          actions={(p) => [
            ...(podeAjustar
              ? [{ label: "Ajustar estoque", icon: "pi pi-sliders-h", onClick: () => abrirAjuste(p.id) }]
              : []),
            {
              label: "Ver movimentações",
              icon: "pi pi-history",
              onClick: () => navigate(`/app/estoque/movimentacoes?produto_id=${p.id}`),
            },
            ...(podeReconciliar && p.divergencia
              ? [
                  {
                    label: "Reconciliar saldo",
                    icon: "pi pi-sync",
                    severity: "danger",
                    onClick: () => {
                      setErroReconciliar("");
                      setReconciliar(p);
                    },
                  },
                ]
              : []),
          ]}
        />
      </div>

      {ajuste && (
        <AjusteEstoqueDialog
          key={ajuste.chave}
          produtoId={ajuste.produtoId}
          travarProduto={Boolean(ajuste.produtoId)}
          onHide={() => setAjuste(null)}
          onSaved={ajusteSalvo}
        />
      )}

      <Dialog
        header="Reconciliar saldo com o histórico"
        visible={Boolean(reconciliar)}
        onHide={() => !enviando && setReconciliar(null)}
        style={{ width: "min(500px, 95vw)" }}
        footer={
          <>
            <Button label="Voltar" text onClick={() => setReconciliar(null)} disabled={enviando} />
            <Button label="Reconciliar" icon="pi pi-sync" severity="danger" loading={enviando} onClick={confirmarReconciliacao} />
          </>
        }
      >
        {reconciliar && (
          <>
            <p>
              O saldo de <strong>{reconciliar.nome}</strong> no cadastro é{" "}
              <strong>
                {numero(reconciliar.saldo)} {reconciliar.unidade}
              </strong>
              , mas a soma das movimentações é{" "}
              <strong>
                {numero(reconciliar.saldo_razao)} {reconciliar.unidade}
              </strong>
              .
            </p>
            <p>
              O histórico de movimentações é a fonte da verdade: o saldo passará a ser{" "}
              <strong>{numero(reconciliar.saldo_razao)}</strong>. Se o estoque físico for outro, faça uma contagem
              depois. A operação fica registrada na auditoria.
            </p>
            {erroReconciliar && <Message severity="error" text={erroReconciliar} />}
          </>
        )}
      </Dialog>
    </div>
  );
}

export default ControleEstoque;
