import TextoIA from "../common/TextoIA";
import { Tag } from "primereact/tag";
import { dataHora, numero } from "../../utils/formatters";
import AvaliacaoExplicacao from "./AvaliacaoExplicacao";
import "./ResumoRecomendacao.css";

const ORIGEM = { PRODUTO: "produto", CATEGORIA: "categoria", EMPRESA: "empresa" };
const regra = (r) =>
  r?.valor === null || r?.valor === undefined ? "—" : `${numero(r.valor)} (${ORIGEM[r.origem] || "—"})`;

const DECISAO = {
  ACEITAR: { rotulo: "Aceita", severity: "success", icon: "pi pi-check" },
  AJUSTAR: { rotulo: "Ajustada", severity: "info", icon: "pi pi-pencil" },
  REJEITAR: { rotulo: "Rejeitada", severity: "danger", icon: "pi pi-times" },
};

/** Etiqueta da decisão (ou "Pendente"/"Vencida" quando não houver). */
export function TagDecisao({ recomendacao }) {
  const d = recomendacao.decisao;
  if (!d)
    return recomendacao.vencida ? (
      <Tag value="Vencida" severity="secondary" rounded />
    ) : (
      <Tag value="Pendente" severity="warning" rounded />
    );
  const info = DECISAO[d.decisao];
  return (
    <Tag
      value={d.decisao === "AJUSTAR" ? `${info.rotulo}: ${numero(d.quantidade_decidida)}` : info.rotulo}
      severity={info.severity}
      icon={info.icon}
      rounded
    />
  );
}

/** Explicação registrada: da IA ou, se o provedor falhou, pelas regras. */
export function Explicacao({ explicacao }) {
  if (!explicacao) return null;
  const ia = explicacao.fonte === "IA";
  return (
    <section className={`recomendacao-explicacao ${ia ? "ia" : "regras"}`} aria-label="Explicação">
      <header>
        <Tag
          value={ia ? "Explicação da Saipb.IA" : "Explicação pelas regras"}
          severity={ia ? "info" : "secondary"}
          icon={ia ? "pi pi-sparkles" : "pi pi-list"}
        />
        <small>
          {dataHora(explicacao.gerada_em)}
          {ia && explicacao.modelo ? ` · ${explicacao.modelo}` : ""}
        </small>
      </header>
      {!ia && explicacao.erro && (
        <p className="recomendacao-fallback">
          IA indisponível: {explicacao.erro.replace(/\.$/, "")}. Valem os motivos do próprio cálculo, listados na recomendação.
        </p>
      )}
      <TextoIA as="p" className="recomendacao-resumo" texto={explicacao.resumo} />
      {/* No fallback a justificativa é a lista de motivos, já exibida no resumo. */}
      {ia && (
        <ul>
          {explicacao.justificativa.map((j) => (
            <li key={j}>
              <TextoIA texto={j} />
            </li>
          ))}
        </ul>
      )}
      {explicacao.pontos_de_revisao?.length > 0 && (
        <>
          <strong>Conferir antes de decidir</strong>
          <ul>
            {explicacao.pontos_de_revisao.map((p) => (
              <li key={p}>
                <TextoIA texto={p} />
              </li>
            ))}
          </ul>
        </>
      )}
      {ia && <small className="recomendacao-nota">Texto gerado por IA a partir só desta recomendação. A quantidade foi conferida com a calculada.</small>}
      {ia && <AvaliacaoExplicacao key={explicacao.id} explicacao={explicacao} />}
    </section>
  );
}

/** Retrato da recomendação: números que entraram no cálculo, motivos e avisos. */
export default function ResumoRecomendacao({ recomendacao }) {
  const d = recomendacao.dados;
  const un = d.produto.unidade;
  const f = d.fornecedor;
  const linhas = [
    ["Saldo", `${numero(d.saldo)} ${un}`],
    ["Em trânsito", `${numero(d.em_transito)} ${un}`],
    ["Consumo médio", `${numero(d.consumo_diario)} ${un}/dia (${d.janela_consumo_dias} dias)`],
    ["Ponto de pedido", `${numero(d.ponto_pedido)} ${un}`],
    ["Estoque alvo", `${numero(d.estoque_alvo)} ${un}`],
    ["Necessidade", `${numero(d.necessidade)} ${un}`],
    ["Mínimo", regra(d.regras.minimo)],
    ["Segurança", regra(d.regras.seguranca)],
    ["Máximo", d.regras.maximo?.valor === null ? "sem limite" : regra(d.regras.maximo)],
    ["Cobertura", `${regra(d.regras.cobertura)} dias`],
    ["Fornecedor", f ? `${f.razao_social} · prazo ${f.prazo_dias} d · lote ${f.lote_minimo} · múltiplo ${f.multiplo_compra}` : "sem fornecedor"],
  ];
  return (
    <div className="recomendacao-resumo-bloco">
      <p className="recomendacao-meta">
        Recomendação #{recomendacao.id} · fórmula {recomendacao.versao_formula} · calculada em{" "}
        {dataHora(recomendacao.gerada_em)} · válida até {dataHora(recomendacao.valida_ate)}
      </p>
      <dl className="recomendacao-numeros">
        {linhas.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="recomendacao-motivos">
        {d.motivos.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
      {d.avisos.map((a) => (
        <p key={a} className="recomendacao-aviso">
          <i className="pi pi-exclamation-triangle" aria-hidden="true" /> {a}
        </p>
      ))}
    </div>
  );
}
