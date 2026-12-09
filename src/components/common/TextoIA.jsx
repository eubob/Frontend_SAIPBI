/* eslint-disable react-refresh/only-export-components -- componente e utilitário da IA ficam juntos. */
import "./TextoIA.css";

const PESO = { ALTA: 0, MEDIA: 1, BAIXA: 2 };

/** Ordena recomendações/ações da maior para a menor prioridade (estável). */
export const porPrioridade = (lista = []) =>
  lista
    .map((item, i) => ({ item, i }))
    .sort((a, b) => (PESO[a.item.prioridade] ?? 1) - (PESO[b.item.prioridade] ?? 1) || a.i - b.i)
    .map(({ item }) => item);

/**
 * Texto da IA com os trechos marcados com **negrito** exibidos grifados.
 * Só esse marcador é interpretado; o resto aparece como texto (sem HTML).
 */
export default function TextoIA({ texto, as: Tag = "span", className }) {
  if (!texto) return null;
  const partes = String(texto).split(/\*\*(.+?)\*\*/g);
  return (
    <Tag className={className}>
      {partes.map((parte, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="ia-grifo">
            {parte}
          </mark>
        ) : (
          parte.replace(/\*\*/g, "")
        ),
      )}
    </Tag>
  );
}
