import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Dropdown } from "primereact/dropdown";
import { InputNumber } from "primereact/inputnumber";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import { Message } from "primereact/message";
import api from "../services/AxiosInstance";
import useApi from "../hooks/useApi";
import EstadoConsulta from "../components/common/EstadoConsulta";
import { moeda, numero } from "../utils/formatters";
import "./Pages.css";
import "./Vendas.css";

const novaChave = () =>
  globalThis.crypto?.randomUUID?.() ?? `vd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const centavos = (v) => Math.round(Number(v || 0) * 100);

/**
 * Registro de venda com baixa de estoque (FEAT 04). O servidor confere saldo,
 * produto ativo e saldo igual ao razão, e lança tudo numa transação. A chave
 * de idempotência se mantém entre tentativas: reenviar não duplica a venda.
 */
export default function NovaVenda() {
  const posicao = useApi("/estoque/posicao");
  const clientes = useApi("/clientes");
  const [clienteId, setClienteId] = useState(null);
  const [linhas, setLinhas] = useState([]); // { produtoId, quantidade, preco }
  const [observacao, setObservacao] = useState("");
  const [chave, setChave] = useState(novaChave);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [registrada, setRegistrada] = useState(null);

  const porId = useMemo(() => new Map((posicao.data || []).map((p) => [p.id, p])), [posicao.data]);
  const opcoesProduto = useMemo(
    () =>
      (posicao.data || [])
        .filter((p) => p.ativo && !linhas.some((l) => l.produtoId === p.id))
        .map((p) => ({
          value: p.id,
          label: `${p.nome} · ${p.sku}`,
          saldo: p.saldo,
          unidade: p.unidade,
          divergente: p.divergencia !== 0,
        })),
    [posicao.data, linhas],
  );
  const opcoesCliente = useMemo(
    () => (clientes.data || []).filter((c) => c.ativo).map((c) => ({ value: c.id, label: c.nome })),
    [clientes.data],
  );

  const total = linhas.reduce((t, l) => t + centavos(l.preco) * (l.quantidade || 0), 0) / 100;
  const problemas = linhas
    .map((l) => {
      const p = porId.get(l.produtoId);
      if (!p) return null;
      if (p.divergencia !== 0) return `${p.nome}: saldo diferente do histórico; peça a um administrador para reconciliar.`;
      if (!l.quantidade) return `${p.nome}: informe a quantidade.`;
      if (l.quantidade > p.saldo) return `${p.nome}: há só ${numero(p.saldo)} ${p.unidade} em estoque.`;
      if (!(l.preco > 0)) return `${p.nome}: informe o preço.`;
      return null;
    })
    .filter(Boolean);

  function mudar(produtoId, campo, valor) {
    setLinhas((ls) => ls.map((l) => (l.produtoId === produtoId ? { ...l, [campo]: valor } : l)));
    setErro("");
  }

  function adicionar(produtoId) {
    const p = porId.get(produtoId);
    if (!p) return;
    setLinhas((ls) => [...ls, { produtoId, quantidade: 1, preco: p.preco_venda > 0 ? p.preco_venda : null }]);
    setRegistrada(null);
    setErro("");
  }

  async function registrar() {
    setEnviando(true);
    setErro("");
    try {
      const { data } = await api.post("/vendas", {
        cliente_id: clienteId ?? undefined,
        itens: linhas.map((l) => ({ produto_id: l.produtoId, quantidade: l.quantidade, preco_unitario: l.preco })),
        observacao: observacao.trim() || undefined,
        chave_idempotencia: chave,
      });
      setRegistrada(data.venda);
      setLinhas([]);
      setClienteId(null);
      setObservacao("");
      setChave(novaChave());
      posicao.reload();
    } catch (e) {
      // Sem resposta (rede): a mesma chave é reenviada e o servidor não duplica.
      setErro(e.response?.data?.mensagem || "Não foi possível registrar a venda. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="system-page vendas-page">
      <div className="page-header">
        <div>
          <h1>Nova venda</h1>
          <p>Registre a venda: o estoque baixa na hora e o lançamento fica no histórico de movimentações.</p>
        </div>
        <Link to="/app/comercial/vendas" className="secondary-button">
          <i className="pi pi-list" aria-hidden="true" /> Vendas registradas
        </Link>
      </div>

      {registrada && (
        <Message
          severity="success"
          className="vendas-mensagem"
          content={
            <span>
              Venda #{registrada.id} registrada: {moeda(registrada.valor)} em {registrada.itens.length} item(ns).{" "}
              <Link to="/app/comercial/vendas">Ver vendas</Link>
            </span>
          }
        />
      )}

      <EstadoConsulta loading={posicao.loading && !posicao.data} error={posicao.error} onRetry={posicao.reload} />

      <div className="page-card venda-form">
        <label className="venda-campo">
          <span>Cliente (opcional)</span>
          <Dropdown
            value={clienteId}
            options={opcoesCliente}
            onChange={(e) => setClienteId(e.value ?? null)}
            placeholder={clientes.loading ? "Carregando clientes..." : "Venda sem cliente identificado"}
            filter
            showClear
            emptyFilterMessage="Nenhum cliente encontrado"
            className="w-full"
          />
        </label>

        <label className="venda-campo">
          <span>Adicionar produto</span>
          <Dropdown
            value={null}
            options={opcoesProduto}
            onChange={(e) => adicionar(e.value)}
            placeholder={posicao.loading ? "Carregando produtos..." : "Buscar por nome ou SKU"}
            filter
            filterBy="label"
            emptyFilterMessage="Nenhum produto encontrado"
            emptyMessage="Todos os produtos já estão na venda"
            itemTemplate={(o) => (
              <span className="venda-opcao">
                <span>{o.label}</span>
                <small className={o.saldo <= 0 || o.divergente ? "venda-alerta" : undefined}>
                  {o.divergente ? "saldo divergente" : `${numero(o.saldo)} ${o.unidade}`}
                </small>
              </span>
            )}
            className="w-full"
          />
        </label>

        {linhas.length === 0 ? (
          <p className="venda-vazio">Nenhum produto na venda ainda.</p>
        ) : (
          <ul className="venda-itens" aria-label="Itens da venda">
            {linhas.map((l) => {
              const p = porId.get(l.produtoId);
              if (!p) return null;
              const falta = l.quantidade > p.saldo;
              return (
                <li key={l.produtoId} className="venda-item">
                  <span className="venda-produto">
                    <strong>{p.nome}</strong>
                    <small className={falta || p.divergencia !== 0 ? "venda-alerta" : undefined}>
                      SKU {p.sku} · em estoque {numero(p.saldo)} {p.unidade}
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
                      invalid={falta}
                    />
                  </label>
                  <label className="venda-numero">
                    <span>Preço unitário</span>
                    <InputNumber
                      value={l.preco}
                      onValueChange={(e) => mudar(l.produtoId, "preco", e.value ?? null)}
                      mode="currency"
                      currency="BRL"
                      locale="pt-BR"
                      min={0.01}
                      inputClassName="w-full"
                    />
                  </label>
                  <span className="venda-subtotal">
                    <span>Subtotal</span>
                    <strong>{moeda((centavos(l.preco) * (l.quantidade || 0)) / 100)}</strong>
                  </span>
                  <Button
                    icon="pi pi-trash"
                    text
                    severity="danger"
                    aria-label={`Remover ${p.nome}`}
                    onClick={() => setLinhas((ls) => ls.filter((x) => x.produtoId !== l.produtoId))}
                  />
                </li>
              );
            })}
          </ul>
        )}

        <label className="venda-campo">
          <span>Observação (opcional)</span>
          <InputTextarea
            rows={2}
            autoResize
            maxLength={500}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: retirada no balcão, pedido 123"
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

        <div className="venda-rodape">
          <span>
            Total <strong>{moeda(total)}</strong>
            <small>valor bruto, sem impostos, descontos ou pagamento</small>
          </span>
          <Button
            label="Registrar venda"
            icon="pi pi-check"
            loading={enviando}
            disabled={linhas.length === 0 || problemas.length > 0}
            onClick={registrar}
          />
        </div>
      </div>
    </div>
  );
}
