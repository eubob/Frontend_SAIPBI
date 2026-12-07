import { useMemo, useState } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputNumber } from "primereact/inputnumber";
import { InputTextarea } from "primereact/inputtextarea";
import { SelectButton } from "primereact/selectbutton";
import { Message } from "primereact/message";
import api from "../../services/AxiosInstance";
import useApi from "../../hooks/useApi";
import { numero } from "../../utils/formatters";
import "./AjusteEstoqueDialog.css";

const OPERACOES = [
  { label: "Entrada", value: "ENTRADA", icon: "pi pi-plus" },
  { label: "Saída", value: "SAIDA", icon: "pi pi-minus" },
  { label: "Contagem", value: "CONTAGEM", icon: "pi pi-check-square" },
  { label: "Saldo inicial", value: "SALDO_INICIAL", icon: "pi pi-flag" },
];

const AJUDA = {
  ENTRADA: "Soma ao saldo (ex.: bonificação, devolução de cliente fora de venda).",
  SAIDA: "Retira do saldo (ex.: avaria, vencimento, consumo interno).",
  CONTAGEM: "Informe quanto foi contado; o sistema lança a diferença.",
  SALDO_INICIAL: "Somente para produto que ainda não tem nenhuma movimentação.",
};

const novaChave = () =>
  globalThis.crypto?.randomUUID?.() ?? `aj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const formularioVazio = (produtoId) => ({
  produtoId: produtoId ?? null,
  operacao: "ENTRADA",
  quantidade: null,
  motivo: null,
  observacao: "",
  // Mesma chave em todas as tentativas do mesmo ajuste: reenviar não duplica.
  chave: novaChave(),
});

/**
 * Ajuste manual de estoque (FEAT 03): entrada, saída, contagem ou saldo
 * inicial, sempre com motivo. Monte com `key` diferente a cada abertura para
 * começar com formulário e chave de idempotência novos.
 *
 * @param {{ produtoId?: number, travarProduto?: boolean, onHide: () => void,
 *   onSaved: (r: object) => void }} props `produtoId` pré-seleciona o produto;
 *   `travarProduto` impede trocá-lo (ajuste aberto pela linha do produto).
 */
export default function AjusteEstoqueDialog({ produtoId, travarProduto = false, onHide, onSaved }) {
  const [form, setForm] = useState(() => formularioVazio(produtoId));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const posicao = useApi("/estoque/posicao");
  const motivos = useApi("/estoque/motivos-ajuste");

  const produto = useMemo(
    () => (posicao.data || []).find((p) => p.id === form.produtoId) || null,
    [posicao.data, form.produtoId],
  );
  const opcoesProduto = useMemo(
    () =>
      (posicao.data || []).map((p) => ({
        label: `${p.nome} (${p.sku})`,
        value: p.id,
      })),
    [posicao.data],
  );

  const alterar = (campo, valor) => {
    setErro("");
    setForm((f) => ({ ...f, [campo]: valor }));
  };

  const saldoInicial = form.operacao === "SALDO_INICIAL";
  const q = form.quantidade;
  let saldoApos = null;
  if (produto && q !== null && q !== undefined) {
    if (form.operacao === "ENTRADA") saldoApos = produto.saldo + q;
    else if (form.operacao === "SAIDA") saldoApos = produto.saldo - q;
    else saldoApos = q;
  }
  const variacao = produto && saldoApos !== null ? saldoApos - produto.saldo : null;
  const divergente = Boolean(produto?.divergencia);

  const pendencias = [];
  if (!produto) pendencias.push("produto");
  if (q === null || q === undefined || (form.operacao !== "CONTAGEM" && q < 1)) pendencias.push("quantidade");
  if (!saldoInicial && !form.motivo) pendencias.push("motivo");
  if (form.motivo === "OUTRO" && !saldoInicial && !form.observacao.trim()) pendencias.push("observação");

  async function confirmar() {
    setEnviando(true);
    setErro("");
    try {
      const { data } = await api.post("/estoque/ajustes", {
        produto_id: form.produtoId,
        operacao: form.operacao,
        quantidade: q,
        motivo: saldoInicial ? undefined : form.motivo,
        observacao: form.observacao.trim() || undefined,
        chave_idempotencia: form.chave,
      });
      onSaved(data);
    } catch (e) {
      // Sem resposta (rede): a mesma chave é reenviada e o servidor não duplica.
      setErro(
        e.response?.data?.mensagem ||
          "Sem resposta do servidor. Tente de novo: o ajuste não será lançado duas vezes.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog
      header="Ajustar estoque"
      visible
      onHide={() => !enviando && onHide()}
      style={{ width: "min(560px, 96vw)" }}
      className="ajuste-dialogo"
      footer={
        <>
          <Button label="Voltar" text onClick={onHide} disabled={enviando} />
          <Button
            label="Registrar ajuste"
            icon="pi pi-check"
            loading={enviando}
            disabled={pendencias.length > 0}
            tooltip={pendencias.length ? `Falta: ${pendencias.join(", ")}` : undefined}
            tooltipOptions={{ showOnDisabled: true, position: "top" }}
            onClick={confirmar}
          />
        </>
      }
    >
      <div className="ajuste-campos">
        <label className="ajuste-campo">
          <span>Produto</span>
          <Dropdown
            value={form.produtoId}
            options={opcoesProduto}
            onChange={(e) => alterar("produtoId", e.value)}
            placeholder={posicao.loading ? "Carregando produtos..." : "Selecione o produto"}
            filter
            filterPlaceholder="Buscar por nome ou SKU"
            emptyFilterMessage="Nenhum produto encontrado"
            disabled={travarProduto || posicao.loading}
            className="w-full"
          />
        </label>

        {produto && (
          <div className="ajuste-saldo">
            <span>
              Saldo atual <strong>{numero(produto.saldo)} {produto.unidade}</strong>
            </span>
            {saldoApos !== null && (
              <span className={saldoApos < 0 ? "ajuste-negativo" : undefined}>
                Após o ajuste{" "}
                <strong>
                  {numero(saldoApos)} {produto.unidade}
                </strong>{" "}
                ({variacao > 0 ? "+" : ""}
                {numero(variacao)})
              </span>
            )}
          </div>
        )}

        {divergente && !saldoInicial && (
          <Message
            severity="warn"
            text={`O saldo do cadastro (${numero(produto.saldo)}) difere do histórico de movimentações (${numero(produto.saldo_razao)}). Um administrador precisa reconciliar antes do ajuste.`}
          />
        )}

        <div className="ajuste-campo">
          <span>Operação</span>
          <SelectButton
            value={form.operacao}
            options={OPERACOES}
            onChange={(e) => e.value && alterar("operacao", e.value)}
            itemTemplate={(o) => (
              <span className="ajuste-operacao">
                <i className={o.icon} aria-hidden="true" />
                {o.label}
              </span>
            )}
            className="ajuste-operacoes"
          />
          <small>{AJUDA[form.operacao]}</small>
        </div>

        <label className="ajuste-campo">
          <span>{form.operacao === "CONTAGEM" ? "Quantidade contada" : saldoInicial ? "Saldo inicial" : "Quantidade"}</span>
          <InputNumber
            value={q}
            onValueChange={(e) => alterar("quantidade", e.value ?? null)}
            min={form.operacao === "CONTAGEM" ? 0 : 1}
            max={1000000}
            useGrouping
            locale="pt-BR"
            suffix={produto ? ` ${produto.unidade}` : ""}
            placeholder="0"
            inputClassName="w-full"
          />
        </label>

        {!saldoInicial && (
          <label className="ajuste-campo">
            <span>Motivo</span>
            <Dropdown
              value={form.motivo}
              options={motivos.data || []}
              optionLabel="rotulo"
              optionValue="valor"
              onChange={(e) => alterar("motivo", e.value)}
              placeholder="Selecione o motivo"
              className="w-full"
            />
          </label>
        )}

        <label className="ajuste-campo">
          <span>Observação {form.motivo === "OUTRO" && !saldoInicial ? "(obrigatória)" : "(opcional)"}</span>
          <InputTextarea
            rows={2}
            maxLength={200}
            autoResize
            value={form.observacao}
            onChange={(e) => alterar("observacao", e.target.value)}
            placeholder="Ex.: lote 42 com embalagem danificada"
          />
        </label>

        <p className="ajuste-nota">
          O ajuste vira uma linha em Movimentações com seu nome e o motivo, e fica registrado na auditoria.
        </p>
        {erro && <Message severity="error" text={erro} className="w-full" />}
      </div>
    </Dialog>
  );
}
