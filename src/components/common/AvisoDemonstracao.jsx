import { FlaskConical } from "lucide-react";

/** Aviso exibido antes do conteúdo de páginas com dados fixos de demonstração. */
export default function AvisoDemonstracao() {
  return (
    <div className="aviso-demonstracao" role="note">
      <FlaskConical size={18} aria-hidden="true" />
      <span>
        <strong>Página demonstrativa.</strong> Os números e listas desta tela são fixos e não
        representam operações reais da empresa.
      </span>
    </div>
  );
}
