import { useRef } from "react";
import { useLocation } from "react-router-dom";
import { OverlayPanel } from "primereact/overlaypanel";
import { CircleHelp, Lightbulb } from "lucide-react";
import { ajudaDoCaminho } from "../../config/ajuda";
import "./AjudaTela.css";

/**
 * Botão "?" do cabeçalho: abre um cartão explicando a tela atual.
 * Só aparece nas telas que têm ajuda cadastrada em config/ajuda.js.
 */
export default function AjudaTela() {
  const { pathname } = useLocation();
  const painel = useRef(null);
  const ajuda = ajudaDoCaminho(pathname);
  if (!ajuda) return null;

  return (
    <>
      <button
        type="button"
        className="ajuda-botao"
        onClick={(e) => painel.current?.toggle(e)}
        aria-label={`Como funciona: ${ajuda.titulo}`}
        aria-haspopup="dialog"
      >
        <CircleHelp size={20} aria-hidden="true" />
      </button>
      <OverlayPanel ref={painel} className="ajuda-painel" ariaCloseLabel="Fechar ajuda" showCloseIcon>
        <div role="dialog" aria-label={`Ajuda: ${ajuda.titulo}`}>
          <h2>{ajuda.titulo}</h2>
          <p className="ajuda-objetivo">{ajuda.objetivo}</p>
          {ajuda.itens?.length > 0 && (
            <ul>
              {ajuda.itens.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {ajuda.secoes?.map((secao) => (
            <section key={secao.titulo} className="ajuda-secao">
              <h3>{secao.titulo}</h3>
              <ul>
                {secao.itens.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          {ajuda.dica && (
            <p className="ajuda-dica">
              <Lightbulb size={15} aria-hidden="true" /> {ajuda.dica}
            </p>
          )}
        </div>
      </OverlayPanel>
    </>
  );
}
