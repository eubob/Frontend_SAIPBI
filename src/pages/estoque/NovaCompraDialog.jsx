import { useMemo, useState } from "react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputNumber } from "primereact/inputnumber";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import api from "../../services/AxiosInstance";
import useApi from "../../hooks/useApi";
import { moeda, numero, hojeISO } from "../../utils/formatters";
import "../Vendas.css";

const VAZIO = { fornecedorId: null, linhas: [], dataPrevista: "", observacao: "" };

/**
 * Pedido manual a um fornecedor (FEAT 05). Para produto vinculado ao
 * fornecedor valem o custo, o lote mínimo e o múltiplo cadastrados; sem
 * vínculo, o custo é obrigatório. A previsão padrão é hoje + o maior prazo.
 */
export default function NovaCompraDialog({ visible, onHide, onCriada }) {
  const fornecedores = useApi(visible ? "/fornecedores" : null);
  const posicao = useApi(visible ? "/estoque/posicao" : null);
  const [form, setForm] = useState(VAZIO);
  const [vinculos, setVinculos] = useState({}); // produto_id → vínculo com o fornecedor escolhido (ou null)
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const produtos = useMemo(() => new Map((posicao.data || []).map((p) => [p.id, p])), [posicao.data]);
  const opcoesFornecedor = (fornecedores.data || [])
    .filter((f) => f.ativo)
    .map((f) => ({ value: f.id, label: f.razao_social }));
  const opcoesProduto = (posicao.data || [])
    .filter((p) => p.ativo && !form.linhas.some((l) => l.produtoId === p.id))
    .map((p) => ({ value: p.id, label: `${p.nome} · ${p.sku}` }));

  function fechar() {
    if (enviando) return;
    setForm(VAZIO);
    setVinculos({});
    setErro("");
    onHide();
  }

  async function buscarVinculo(produtoId, fornecedorId) {
    try {
      const { data } = await api.get(`/produtos/${produtoId}/fornecedores`);
      const v = data.find((x) => x.fornecedor_id === fornecedorId) || null;
      setVinculos((m) => ({ ...m, [produtoId]: v }));
      return v;
    } catch {
      setVinculos((m) => ({ ...m, [produtoId]: null }));
      return null;
    }
  }

  async function adicionar(produtoId) {
    setForm((f) => ({ ...f, linhas: [...f.linhas, { produtoId, quantidade: 1, custo: null }] }));
    setErro("");
    const v = await buscarVinculo(produtoId, form.fornecedorId);
    if (v)
      setForm((f) => ({
        ...f,
        linhas: f.linhas.map((l) => (l.produtoId === produtoId ? { ...l, quantidade: Math.max(v.lote_minimo, v.multiplo_compra) } : l)),
      }));
  }

  function trocarFornecedor(id) {
    setForm((f) => ({ ...f, fornecedorId: id }));
    setVinculos({});
    form.linhas.forEach((l) => buscarVinculo(l.produtoId, id));
  }

  const mudar = (produtoId, campo, valor) =>
    setForm((f) => ({ ...f, linhas: f.linhas.map((l) => (l.produtoId === produtoId ? { ...l, [campo]: valor } : l)) }));

  const custoDe = (l) => l.custo ?? (vinculos[l.produtoId] ? Number(vinculos[l.produtoId].custo) : null);
  const total = form.linhas.reduce((t, l) => t + Math.round((custoDe(l) || 0) * 100) * (l.quantidade || 0), 0) / 100;
  const problemas = form.linhas
    .map((l) => {
      const p = produtos.get(l.produtoId);
      const v = vinculos[l.produtoId];
      if (!p) return null;
      if (!l.quantidade) return `${p.nome}: informe a quantidade.`;
      if (v && (l.quantidade < v.lote_minimo || l.quantidade % v.multiplo_compra !== 0))
        return `${p.nome}: mínimo ${numero(v.lote_minimo)} e múltiplo de ${numero(v.multiplo_compra)}.`;
      if (!(custoDe(l) > 0)) return `${p.nome}: sem vínculo com este fornecedor; informe o custo.`;
      return null;
    })
    .filter(Boolean);

  async function criar() {
    setEnviando(true);
    setErro("");
    try {
      const { data } = await api.post("/compras", {
        fornecedor_id: form.fornecedorId,
        itens: form.linhas.map((l) => ({
          produto_id: l.produtoId,
          quantidade: l.quantidade,
          ...(l.custo ? { custo_unitario: l.custo } : {}),
        })),
        data_prevista: form.dataPrevista || undefined,
        observacao: form.observacao.trim() || undefined,
      });
      setForm(VAZIO);
      setVinculos({});
      onCriada(data);
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível criar a compra.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog
      header="Nova compra"
      visible={visible}
      onHide={fechar}
      style={{ width: "min(760px, 96vw)" }}
      footer={
        <>
          <Button label="Voltar" text onClick={fechar} disabled={enviando} />
          <Button
            label="Criar compra"
            icon="pi pi-check"
            loading={enviando}
            disabled={!form.fornecedorId || form.linhas.length === 0 || problemas.length > 0}
            onClick={criar}
          />
        </>
      }
    >
      <div className="venda-form">
        <label className="venda-campo">
          <span>Fornecedor</span>
          <Dropdown
            value={form.fornecedorId}
            options={opcoesFornecedor}
            onChange={(e) => trocarFornecedor(e.value)}
            placeholder={fornecedores.loading ? "Carregando..." : "Selecione o fornecedor"}
            filter
            emptyFilterMessage="Nenhum fornecedor encontrado"
            className="w-full"
          />
        </label>

        {form.fornecedorId && (
          <label className="venda-campo">
            <span>Adicionar produto</span>
            <Dropdown
              value={null}
              options={opcoesProduto}
              onChange={(e) => adicionar(e.value)}
              placeholder="Buscar por nome ou SKU"
              filter
              emptyFilterMessage="Nenhum produto encontrado"
              className="w-full"
            />
          </label>
        )}

        {form.linhas.length > 0 && (
          <ul className="venda-itens" aria-label="Itens da compra">
            {form.linhas.map((l) => {
              const p = produtos.get(l.produtoId);
              const v = vinculos[l.produtoId];
              if (!p) return null;
              return (
                <li key={l.produtoId} className="venda-item">
                  <span className="venda-produto">
                    <strong>{p.nome}</strong>
                    <small>
                      {v === undefined
                        ? "Conferindo vínculo..."
                        : v
                          ? `Vinculado: custo ${moeda(v.custo)} · lote ${numero(v.lote_minimo)} · múltiplo ${numero(v.multiplo_compra)} · prazo ${numero(v.prazo_padrao_dias)} d`
                          : "Sem vínculo com este fornecedor"}
                    </small>
                  </span>
                  <label className="venda-numero">
                    <span>Quantidade</span>
                    <InputNumber
                      value={l.quantidade}
                      onValueChange={(e) => mudar(l.produtoId, "quantidade", e.value ?? null)}
                      min={1}
                      max={1000000}
                      locale="pt-BR"
                      suffix={` ${p.unidade}`}
                      inputClassName="w-full"
                    />
                  </label>
                  <label className="venda-numero">
                    <span>Custo unitário{v ? " (opcional)" : ""}</span>
                    <InputNumber
                      value={l.custo}
                      onValueChange={(e) => mudar(l.produtoId, "custo", e.value ?? null)}
                      mode="currency"
                      currency="BRL"
                      locale="pt-BR"
                      min={0.01}
                      placeholder={v ? moeda(v.custo) : "Obrigatório"}
                      inputClassName="w-full"
                    />
                  </label>
                  <span className="venda-subtotal">
                    <span>Subtotal</span>
                    <strong>{moeda(((custoDe(l) || 0) * 100 * (l.quantidade || 0)) / 100)}</strong>
                  </span>
                  <Button
                    icon="pi pi-trash"
                    text
                    severity="danger"
                    aria-label={`Remover ${p.nome}`}
                    onClick={() => setForm((f) => ({ ...f, linhas: f.linhas.filter((x) => x.produtoId !== l.produtoId) }))}
                  />
                </li>
              );
            })}
          </ul>
        )}

        <label className="venda-campo">
          <span>Entrega prevista (opcional)</span>
          <input
            type="date"
            className="p-inputtext"
            min={hojeISO()}
            value={form.dataPrevista}
            onChange={(e) => setForm((f) => ({ ...f, dataPrevista: e.target.value }))}
          />
          <small>Em branco: hoje + o maior prazo dos vínculos.</small>
        </label>

        <label className="venda-campo">
          <span>Observação (opcional)</span>
          <InputTextarea
            rows={2}
            autoResize
            maxLength={500}
            value={form.observacao}
            onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
          />
        </label>

        {problemas.length > 0 && (
          <ul className="venda-problemas" role="status">
            {problemas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {erro && (
          <p className="venda-erro" role="alert">
            {erro}
          </p>
        )}
        {form.linhas.length > 0 && (
          <div className="venda-rodape">
            <span>
              Total <strong>{moeda(total)}</strong>
              <small>a compra não altera o estoque até ser recebida</small>
            </span>
          </div>
        )}
      </div>
    </Dialog>
  );
}
