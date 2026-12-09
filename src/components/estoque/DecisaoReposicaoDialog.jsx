import { useEffect, useState } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { InputNumber } from "primereact/inputnumber";
import { InputTextarea } from "primereact/inputtextarea";
import { SelectButton } from "primereact/selectbutton";
import { Message } from "primereact/message";
import { Skeleton } from "primereact/skeleton";
import api from "../../services/AxiosInstance";
import { numero } from "../../utils/formatters";
import ResumoRecomendacao, { Explicacao } from "./ResumoRecomendacao";
import "./AjusteEstoqueDialog.css";

const PRIORIDADE = { ALTA: "Alta", MEDIA: "Média", BAIXA: "Baixa" };

const OPCOES = [
  { label: "Aceitar", value: "ACEITAR", icon: "pi pi-check" },
  { label: "Ajustar", value: "AJUSTAR", icon: "pi pi-pencil" },
  { label: "Rejeitar", value: "REJEITAR", icon: "pi pi-times" },
];

/**
 * Decisão do gestor sobre a recomendação de um produto (FEATs 12 e 13).
 * Ao abrir, o servidor recalcula e registra o retrato da sugestão; a
 * explicação e a decisão ficam presas a esse retrato. Decidir não compra.
 */
export default function DecisaoReposicaoDialog({ produto, onHide, onDecidido }) {
  const [rec, setRec] = useState(null);
  const [erroCarga, setErroCarga] = useState("");
  const [explicando, setExplicando] = useState(false);
  const [decisao, setDecisao] = useState("ACEITAR");
  const [quantidade, setQuantidade] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    api
      .post("/estoque/recomendacoes", { produto_id: produto.id })
      .then(({ data }) => ativo && setRec(data.recomendacao))
      .catch((e) => ativo && setErroCarga(e.response?.data?.mensagem || "Não foi possível calcular a recomendação."));
    return () => {
      ativo = false;
    };
  }, [produto.id]);

  async function explicar() {
    setExplicando(true);
    try {
      const { data } = await api.post(`/estoque/recomendacoes/${rec.id}/explicacao`, {});
      setRec((r) => ({ ...r, explicacao: data.explicacao }));
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível obter a explicação.");
    } finally {
      setExplicando(false);
    }
  }

  const f = rec?.dados.fornecedor;
  const precisaMotivo = decisao !== "ACEITAR";
  const foraDoFornecedor =
    decisao === "AJUSTAR" && f && quantidade && (quantidade < f.lote_minimo || quantidade % f.multiplo_compra !== 0);
  const pendencias = [];
  if (decisao === "AJUSTAR" && (!quantidade || quantidade === rec?.quantidade_sugerida)) pendencias.push("nova quantidade");
  if (precisaMotivo && motivo.trim().length < 3) pendencias.push("motivo");

  async function confirmar() {
    setEnviando(true);
    setErro("");
    try {
      const { data } = await api.post(`/estoque/recomendacoes/${rec.id}/decisao`, {
        decisao,
        quantidade: decisao === "AJUSTAR" ? quantidade : undefined,
        motivo: motivo.trim() || undefined,
      });
      onDecidido(data.recomendacao, data.avisos);
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível registrar a decisão.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog
      header={`Decidir reposição · ${produto.nome}`}
      visible
      onHide={() => !enviando && onHide()}
      style={{ width: "min(720px, 96vw)" }}
      footer={
        rec && (
          <>
            <Button label="Voltar" text onClick={onHide} disabled={enviando} />
            <Button
              label="Registrar decisão"
              icon="pi pi-check"
              loading={enviando}
              disabled={pendencias.length > 0}
              tooltip={pendencias.length ? `Falta: ${pendencias.join(", ")}` : undefined}
              tooltipOptions={{ showOnDisabled: true, position: "top" }}
              onClick={confirmar}
            />
          </>
        )
      }
    >
      {erroCarga && <Message severity="warn" text={erroCarga} className="w-full" />}
      {!rec && !erroCarga && (
        <div className="ajuste-campos">
          <Skeleton height="1rem" width="60%" />
          <Skeleton height="6rem" />
          <Skeleton height="4rem" />
        </div>
      )}
      {rec && (
        <div className="ajuste-campos">
          <div className="ajuste-saldo">
            <span>
              Sugerido <strong>{numero(rec.quantidade_sugerida)} {rec.produto.unidade}</strong>
            </span>
            <span>
              Prioridade <strong>{PRIORIDADE[rec.prioridade] || rec.prioridade}</strong>
            </span>
          </div>

          <ResumoRecomendacao recomendacao={rec} />

          {rec.explicacao ? (
            <Explicacao explicacao={rec.explicacao} />
          ) : (
            <Button
              label="Explicar esta recomendação com IA"
              icon="pi pi-sparkles"
              outlined
              loading={explicando}
              onClick={explicar}
            />
          )}

          <div className="ajuste-campo">
            <span>Sua decisão</span>
            <SelectButton
              value={decisao}
              options={OPCOES}
              onChange={(e) => {
                if (!e.value) return;
                setErro("");
                setDecisao(e.value);
                if (e.value === "AJUSTAR" && quantidade === null) setQuantidade(rec.quantidade_sugerida);
              }}
              itemTemplate={(o) => (
                <span className="ajuste-operacao">
                  <i className={o.icon} aria-hidden="true" />
                  {o.label}
                </span>
              )}
              className="ajuste-operacoes"
            />
            <small>
              {decisao === "ACEITAR" && "Mantém a quantidade calculada. A compra continua sendo uma ação à parte."}
              {decisao === "AJUSTAR" && "Defina outra quantidade e explique por quê."}
              {decisao === "REJEITAR" && "Nada será comprado para esta recomendação. Explique por quê."}
            </small>
          </div>

          {decisao === "AJUSTAR" && (
            <label className="ajuste-campo">
              <span>Quantidade decidida</span>
              <InputNumber
                value={quantidade}
                onValueChange={(e) => setQuantidade(e.value ?? null)}
                min={1}
                max={1000000}
                locale="pt-BR"
                suffix={` ${rec.produto.unidade}`}
                inputClassName="w-full"
              />
              {f && (
                <small className={foraDoFornecedor ? "ajuste-negativo" : undefined}>
                  Fornecedor: lote mínimo {f.lote_minimo}, múltiplo de {f.multiplo_compra}.
                  {foraDoFornecedor && " Com esse valor a compra será recusada."}
                </small>
              )}
            </label>
          )}

          <label className="ajuste-campo">
            <span>Motivo {precisaMotivo ? "(obrigatório)" : "(opcional)"}</span>
            <InputTextarea
              rows={2}
              autoResize
              maxLength={255}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder={decisao === "REJEITAR" ? "Ex.: produto será descontinuado" : "Ex.: promoção prevista para o mês"}
            />
          </label>

          <p className="ajuste-nota">A decisão fica registrada com seu nome, presa a esta recomendação, e aparece na auditoria.</p>
          {erro && <Message severity="error" text={erro} className="w-full" />}
        </div>
      )}
    </Dialog>
  );
}
