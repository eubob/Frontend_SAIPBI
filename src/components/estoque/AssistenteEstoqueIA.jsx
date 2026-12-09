import { useEffect, useRef, useState } from "react";
import { Bot, Send, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import api from "../../services/AxiosInstance";
import { dataHora, numero } from "../../utils/formatters";
import { STATUS_ESTOQUE } from "../../pages/estoque/rotulos";
import "./AssistenteEstoqueIA.css";
import TextoIA, { porPrioridade } from "../common/TextoIA";

const MAX_PERGUNTA = 500;
const PRIORIDADE = { ALTA: "Prioridade alta", MEDIA: "Prioridade média", BAIXA: "Prioridade baixa" };
const SUGESTOES = [
  "Quais produtos precisam de atenção agora e por quê?",
  "Há produtos sem regra de mínimo ou máximo definida?",
  "Resuma a situação do estoque para a reunião de hoje.",
  "Quais categorias concentram mais valor em estoque?",
];

const mensagemErro = (e) =>
  e.response?.data?.mensagem || "Não foi possível obter a resposta da IA. Tente novamente.";

const ORIGEM = { PRODUTO: "produto", CATEGORIA: "categoria", EMPRESA: "empresa" };
const regraTexto = (r) =>
  r?.valor === null || r?.valor === undefined ? "—" : `${numero(r.valor)} (${ORIGEM[r.origem] || "?"})`;

/** Uma troca pergunta → resposta da conversa. */
function Turno({ turno, produtos }) {
  const { pergunta, analise, mensagem, modelo, geradoEm, erro } = turno;
  const nomes = new Map(produtos.map((p) => [p.id, p.nome]));
  return (
    <li className="assistente-turno">
      <div className="assistente-pergunta">{pergunta}</div>
      {erro && (
        <div className="assistente-resposta erro" role="alert">
          {erro}
        </div>
      )}
      {!erro && !analise && <div className="assistente-resposta">{mensagem}</div>}
      {analise && (
        <div className="assistente-resposta">
          <TextoIA as="p" className="assistente-texto" texto={analise.resposta} />
          {analise.pontosDeAtencao.length > 0 && (
            <>
              <h4>Pontos de atenção</h4>
              <ul>
                {analise.pontosDeAtencao.map((p, i) => (
                  <li key={i}>
                    <TextoIA texto={p} />
                  </li>
                ))}
              </ul>
            </>
          )}
          {analise.acoesSugeridas.length > 0 && (
            <>
              <h4>Ações para avaliação do gestor</h4>
              <ol className="ia-recomendacoes">
                {porPrioridade(analise.acoesSugeridas).map((a, i) => (
                  <li key={i} className={`ia-recomendacao ${a.prioridade.toLowerCase()}`}>
                    <header>
                      {i === 0 && <span className="ia-selo principal">Principal</span>}
                      <span className={`ia-selo ${a.prioridade.toLowerCase()}`}>{PRIORIDADE[a.prioridade]}</span>
                      <strong>
                        <TextoIA texto={a.titulo} />
                      </strong>
                    </header>
                    <TextoIA as="p" texto={a.justificativa} />
                  </li>
                ))}
              </ol>
            </>
          )}
          {analise.produtosCitados.length > 0 && (
            <p className="assistente-citados">
              Produtos citados:{" "}
              {analise.produtosCitados.map((id) => nomes.get(id) || `#${id}`).join(", ")}
            </p>
          )}
          {analise.limitacoes.length > 0 && (
            <details className="assistente-limitacoes">
              <summary>Limitações apontadas pela IA</summary>
              <ul>
                {analise.limitacoes.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </details>
          )}
          <small className="assistente-meta">
            Resposta gerada por IA em {dataHora(geradoEm)} · modelo {modelo}. Confira os dados antes
            de decidir.
          </small>
        </div>
      )}
    </li>
  );
}

/**
 * Assistente de estoque com IA (OpenRouter via backend).
 * Cada pergunta é respondida sobre um retrato atual do estoque montado pelo
 * servidor; o mesmo retrato fica visível em "Dados enviados à IA".
 */
export default function AssistenteEstoqueIA() {
  const [pergunta, setPergunta] = useState("");
  const [turnos, setTurnos] = useState([]);
  const [contexto, setContexto] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [mostrarContexto, setMostrarContexto] = useState(false);
  const fimRef = useRef(null);

  useEffect(() => {
    fimRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [turnos, carregando]);

  async function enviar(texto) {
    const conteudo = (texto ?? pergunta).trim();
    if (carregando) return;
    setCarregando(true);
    // Só turnos respondidos pela IA entram no histórico enviado.
    const historico = turnos
      .filter((t) => t.analise)
      .slice(-4)
      .map((t) => ({ pergunta: t.pergunta, resposta: t.analise.resposta }));
    try {
      const { data } = await api.post("/ia/estoque/perguntar", {
        pergunta: conteudo || undefined,
        historico,
      });
      setContexto(data.contexto);
      setTurnos((atual) => [...atual, data]);
      setPergunta("");
    } catch (e) {
      setTurnos((atual) => [
        ...atual,
        { pergunta: conteudo || "Análise geral do estoque", erro: mensagemErro(e) },
      ]);
    } finally {
      setCarregando(false);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    enviar();
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  }

  const produtos = contexto?.produtos_em_atencao ?? [];

  return (
    <section className="page-card assistente-ia" aria-labelledby="titulo-assistente-ia">
      <div className="module-card-heading">
        <div>
          <h2 id="titulo-assistente-ia">
            <Bot size={18} aria-hidden="true" /> Assistente de Estoque com IA
          </h2>
          <p>
            Pergunte sobre a situação atual do estoque. A IA interpreta os dados do sistema; ela não
            altera cadastros nem calcula quantidades de compra. A decisão é sua.
          </p>
        </div>
        {turnos.length > 0 && (
          <button
            type="button"
            className="assistente-limpar"
            onClick={() => setTurnos([])}
            disabled={carregando}
          >
            <RotateCcw size={14} aria-hidden="true" /> Nova conversa
          </button>
        )}
      </div>

      {turnos.length === 0 && (
        <div className="assistente-sugestoes" aria-label="Sugestões de perguntas">
          <button type="button" onClick={() => enviar("")} disabled={carregando}>
            Gerar análise geral
          </button>
          {SUGESTOES.map((s) => (
            <button key={s} type="button" onClick={() => enviar(s)} disabled={carregando}>
              {s}
            </button>
          ))}
        </div>
      )}

      {(turnos.length > 0 || carregando) && (
        <ol className="assistente-conversa" aria-live="polite">
          {turnos.map((t, i) => (
            <Turno key={i} turno={t} produtos={produtos} />
          ))}
          {carregando && (
            <li className="assistente-turno">
              <div className="assistente-resposta carregando" role="status">
                Analisando os dados do estoque...
              </div>
            </li>
          )}
          <li ref={fimRef} aria-hidden="true" />
        </ol>
      )}

      <form className="assistente-form" onSubmit={onSubmit}>
        <label htmlFor="assistente-pergunta" className="sr-only">
          Pergunta para o assistente de estoque
        </label>
        <textarea
          id="assistente-pergunta"
          rows={2}
          maxLength={MAX_PERGUNTA}
          value={pergunta}
          onChange={(e) => setPergunta(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ex.: Quais produtos estão abaixo do mínimo e qual a origem da regra?"
          disabled={carregando}
        />
        <button type="submit" disabled={carregando || !pergunta.trim()}>
          <Send size={15} aria-hidden="true" /> {carregando ? "Enviando..." : "Perguntar"}
        </button>
      </form>
      <small className="assistente-contador">
        {pergunta.length}/{MAX_PERGUNTA} · Enter envia, Shift+Enter quebra linha · cada pergunta
        consome créditos do OpenRouter.
      </small>

      {contexto && (
        <div className="assistente-contexto">
          <button
            type="button"
            onClick={() => setMostrarContexto((v) => !v)}
            aria-expanded={mostrarContexto}
          >
            {mostrarContexto ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Dados enviados à
            IA (retrato de {dataHora(contexto.gerado_em)})
          </button>
          {mostrarContexto && (
            <div className="assistente-contexto-corpo">
              <p>
                {numero(contexto.indicadores.produtos_ativos)} produtos ativos ·{" "}
                {numero(contexto.indicadores.sem_estoque)} sem estoque ·{" "}
                {numero(contexto.indicadores.abaixo_minimo)} abaixo do mínimo ·{" "}
                {numero(contexto.indicadores.abaixo_seguranca)} abaixo da segurança ·{" "}
                {numero(contexto.indicadores.acima_maximo)} acima do máximo
              </p>
              {produtos.length > 0 ? (
                <div className="page-table-wrapper">
                  <table className="page-table">
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th>Status</th>
                        <th className="num">Saldo</th>
                        <th className="num">Em trânsito</th>
                        <th>Mínimo</th>
                        <th>Segurança</th>
                        <th>Máximo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {produtos.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <strong>{p.nome}</strong> <small>{p.sku}</small>
                          </td>
                          <td>
                            <span className={`status-badge ${STATUS_ESTOQUE[p.status]?.classe || ""}`}>
                              {STATUS_ESTOQUE[p.status]?.rotulo || p.status}
                            </span>
                          </td>
                          <td className="num">
                            {numero(p.saldo)} {p.unidade}
                          </td>
                          <td className="num">{numero(p.em_transito)}</td>
                          <td>{regraTexto(p.minimo)}</td>
                          <td>{regraTexto(p.seguranca)}</td>
                          <td>{regraTexto(p.maximo)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="page-muted">Nenhum produto em situação de atenção.</p>
              )}
              {contexto.produtos_em_atencao_omitidos > 0 && (
                <p className="page-muted">
                  + {contexto.produtos_em_atencao_omitidos} produto(s) em atenção não enviados
                  (limite do contexto).
                </p>
              )}
              <ul className="assistente-limitacoes-lista">
                {contexto.limitacoes.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
