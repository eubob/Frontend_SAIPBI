import { useEffect, useId, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import "./PainelIA.css";

/**
 * Botão flutuante que abre a IA num painel lateral (tela cheia no celular).
 * O conteúdo continua montado quando o painel fecha, para não perder a
 * conversa ou o relatório já gerado.
 */
export default function PainelIA({ titulo, rotuloBotao = "Abrir assistente de IA", children }) {
  const [aberto, setAberto] = useState(false);
  const painelRef = useRef(null);
  const botaoRef = useRef(null);
  const tituloId = useId();

  useEffect(() => {
    if (!aberto) return undefined;
    painelRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      setAberto(false);
      botaoRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [aberto]);

  function fechar() {
    setAberto(false);
    botaoRef.current?.focus();
  }

  return (
    <>
      <button
        ref={botaoRef}
        type="button"
        className={`painel-ia-fab${aberto ? " oculto" : ""}`}
        onClick={() => setAberto(true)}
        aria-label={rotuloBotao}
        aria-expanded={aberto}
        title={rotuloBotao}
      >
        <Sparkles size={22} aria-hidden="true" />
        <span className="painel-ia-fab-texto">Saipb.IA</span>
      </button>

      {aberto && <div className="painel-ia-fundo" onClick={fechar} aria-hidden="true" />}

      <aside
        ref={painelRef}
        className={`painel-ia${aberto ? " aberto" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        inert={!aberto}
      >
        <header className="painel-ia-topo">
          <h2 id={tituloId}>
            <Sparkles size={18} aria-hidden="true" /> <span className="painel-ia-marca">Saipb.IA</span> {titulo}
          </h2>
          <button type="button" className="painel-ia-fechar" onClick={fechar} aria-label="Fechar">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="painel-ia-corpo">{children}</div>
      </aside>
    </>
  );
}
