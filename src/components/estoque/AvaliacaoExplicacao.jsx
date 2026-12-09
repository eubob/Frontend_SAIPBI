import { useState } from "react";
import { Button } from "primereact/button";
import { InputTextarea } from "primereact/inputtextarea";
import { Rating } from "primereact/rating";
import api from "../../services/AxiosInstance";
import useAuth from "../../hooks/useAuth";

const CRITERIOS = [
  ["aderencia", "Aderência aos parâmetros", "Usa as regras e números da recomendação?"],
  ["correcao", "Correção factual", "Os fatos citados conferem com os dados?"],
  ["clareza", "Clareza", "Dá para entender sem conhecer a fórmula?"],
  ["sem_invencao", "Sem invenções", "Não cita causas, preços ou previsões que não estão nos dados?"],
  ["utilidade", "Utilidade para decidir", "Ajuda a aceitar, ajustar ou rejeitar?"],
];

/**
 * Avaliação humana de uma explicação da IA (FEAT 16): nota de 1 a 5 em cada
 * critério definido no protocolo de validação. Uma avaliação por usuário.
 */
export default function AvaliacaoExplicacao({ explicacao }) {
  const { usuario } = useAuth();
  const jaAvaliou = (explicacao.avaliadores || []).includes(usuario?.id);
  const [aberto, setAberto] = useState(false);
  const [notas, setNotas] = useState({});
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviada, setEnviada] = useState(false);

  const resumo =
    explicacao.avaliacoes > 0
      ? `Nota média ${explicacao.nota_media.toLocaleString("pt-BR")} / 5 em ${explicacao.avaliacoes} avaliação(ões).`
      : "Ainda não avaliada.";

  if (jaAvaliou || enviada)
    return (
      <p className="avaliacao-resumo">
        <i className="pi pi-check-circle" aria-hidden="true" /> {enviada ? "Avaliação registrada. Obrigado!" : "Você já avaliou esta explicação."}{" "}
        {!enviada && resumo}
      </p>
    );

  if (!aberto)
    return (
      <div className="avaliacao-resumo">
        <span>{resumo}</span>
        <Button label="Avaliar explicação" icon="pi pi-star" text size="small" onClick={() => setAberto(true)} />
      </div>
    );

  const completas = CRITERIOS.every(([c]) => notas[c] >= 1);

  async function enviar() {
    setEnviando(true);
    setErro("");
    try {
      await api.post(`/estoque/recomendacoes/explicacoes/${explicacao.id}/avaliacao`, {
        ...notas,
        comentario: comentario.trim() || undefined,
      });
      setEnviada(true);
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível registrar a avaliação.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="avaliacao-form">
      <strong>Avalie de 1 (ruim) a 5 (ótimo)</strong>
      {CRITERIOS.map(([c, rotulo, ajuda]) => (
        <div key={c} className="avaliacao-criterio">
          <span>
            {rotulo}
            <small>{ajuda}</small>
          </span>
          <Rating value={notas[c] ?? null} cancel={false} onChange={(e) => setNotas((n) => ({ ...n, [c]: e.value }))} aria-label={rotulo} />
        </div>
      ))}
      <InputTextarea
        rows={2}
        autoResize
        maxLength={500}
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        placeholder="Comentário (opcional): o que estava certo ou errado?"
      />
      {erro && <p className="avaliacao-erro" role="alert">{erro}</p>}
      <div className="avaliacao-acoes">
        <Button label="Cancelar" text size="small" onClick={() => setAberto(false)} disabled={enviando} />
        <Button label="Enviar avaliação" icon="pi pi-check" size="small" disabled={!completas} loading={enviando} onClick={enviar} />
      </div>
    </div>
  );
}
