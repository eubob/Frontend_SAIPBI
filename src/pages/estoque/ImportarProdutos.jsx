import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { ArrowLeft, CircleCheck, Download, FileSpreadsheet, TriangleAlert, Upload } from "lucide-react";
import api from "../../services/AxiosInstance";
import { COLUNAS, baixarModelo, lerPlanilha } from "../../utils/planilha";
import { numero } from "../../utils/formatters";
import "../Pages.css";
import "./ImportarProdutos.css";

const ACAO = {
  CRIAR: { rotulo: "Criar", classe: "success" },
  ATUALIZAR: { rotulo: "Atualizar", classe: "info" },
  SEM_ALTERACAO: { rotulo: "Sem alteração", classe: "neutral" },
  ERRO: { rotulo: "Erro", classe: "danger" },
};
const FILTROS = [
  ["", "Todas"],
  ["ERRO", "Com erro"],
  ["CRIAR", "Criar"],
  ["ATUALIZAR", "Atualizar"],
];

export default function ImportarProdutos() {
  const entrada = useRef(null);
  const [arquivo, setArquivo] = useState(null);
  const [linhas, setLinhas] = useState(null);
  const [ignoradas, setIgnoradas] = useState([]);
  const [relatorio, setRelatorio] = useState(null);
  const [filtro, setFiltro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [concluido, setConcluido] = useState(null);

  async function escolher(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setArquivo(f);
    setErro("");
    setRelatorio(null);
    setConcluido(null);
    setFiltro("");
    setCarregando(true);
    try {
      const lido = await lerPlanilha(f);
      if (lido.faltando.length)
        throw new Error(`A planilha precisa da coluna ${lido.faltando.join(", ")}. Use o modelo como base.`);
      if (!lido.linhas.length) throw new Error("A planilha não tem produtos abaixo do cabeçalho.");
      setLinhas(lido.linhas);
      setIgnoradas(lido.ignoradas);
      const { data } = await api.post("/produtos/importar", { linhas: lido.linhas, confirmar: false });
      setRelatorio(data);
      if (data.resumo.erros) setFiltro("ERRO");
    } catch (e2) {
      setLinhas(null);
      setErro(e2.response?.data?.mensagem || e2.message || "Não foi possível ler a planilha.");
    } finally {
      setCarregando(false);
    }
  }

  async function importar() {
    setCarregando(true);
    setErro("");
    try {
      const { data } = await api.post("/produtos/importar", { linhas, confirmar: true });
      setConcluido(data);
      setRelatorio(data);
      setConfirmando(false);
    } catch (e) {
      setErro(e.response?.data?.mensagem || "Não foi possível importar.");
      setConfirmando(false);
    } finally {
      setCarregando(false);
    }
  }

  const r = relatorio?.resumo;
  const validas = r ? r.criar + r.atualizar : 0;
  const visiveis = (relatorio?.linhas || []).filter((l) => !filtro || l.acao === filtro);

  return (
    <div className="system-page importar-produtos">
      <div className="page-header">
        <div>
          <h1>Importar produtos</h1>
          <p>Cadastre ou atualize vários produtos de uma vez a partir de uma planilha (.xlsx ou .csv).</p>
        </div>
        <Link to="/app/estoque/produtos" className="importar-voltar">
          <ArrowLeft size={16} /> Voltar para Produtos
        </Link>
      </div>

      <div className="importar-passos">
        <section className="page-card importar-passo">
          <h2>
            <span>1</span> Baixe o modelo
          </h2>
          <p>
            O modelo abre no Excel. Preencha uma linha por produto; o <strong>SKU</strong> identifica o
            produto: se já existir, ele é atualizado.
          </p>
          <button type="button" className="importar-botao secundario" onClick={baixarModelo}>
            <Download size={16} /> Baixar modelo (.csv)
          </button>
          <details>
            <summary>Ver colunas</summary>
            <ul>
              {COLUNAS.map((c) => (
                <li key={c.campo}>
                  <strong>{c.titulo}</strong>
                  {c.obrigatorio ? " (obrigatória para produto novo)" : ""}
                </li>
              ))}
            </ul>
            <p>
              Vazio em produto existente mantém o valor atual. Regras de estoque vazias em produto novo
              herdam da categoria/empresa. Categoria que não existir é criada. <strong>Saldo inicial</strong>{" "}
              só vale para produto novo e entra nas movimentações como saldo inicial.
            </p>
          </details>
        </section>

        <section className="page-card importar-passo">
          <h2>
            <span>2</span> Envie a planilha
          </h2>
          <p>Nada é gravado agora: primeiro você confere o relatório de cada linha.</p>
          <input
            ref={entrada}
            type="file"
            accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            hidden
            onChange={escolher}
          />
          <button
            type="button"
            className="importar-botao"
            disabled={carregando}
            onClick={() => entrada.current?.click()}
          >
            <Upload size={16} /> {arquivo ? "Escolher outro arquivo" : "Escolher arquivo"}
          </button>
          {arquivo && (
            <p className="importar-arquivo">
              <FileSpreadsheet size={16} /> {arquivo.name}
              {linhas && ` · ${numero(linhas.length)} linha(s)`}
            </p>
          )}
        </section>
      </div>

      {carregando && <p className="page-muted">Processando...</p>}
      {erro && (
        <p className="importar-erro" role="alert">
          <TriangleAlert size={16} /> {erro}
        </p>
      )}

      {concluido && (
        <div className="importar-sucesso" role="status">
          <CircleCheck size={18} />
          <span>
            Importação concluída: {concluido.resumo.criar} produto(s) criado(s) e {concluido.resumo.atualizar}{" "}
            atualizado(s)
            {concluido.resumo.categorias_novas.length > 0 &&
              `; categoria(s) criada(s): ${concluido.resumo.categorias_novas.join(", ")}`}
            {concluido.resumo.erros > 0 && `. ${concluido.resumo.erros} linha(s) com erro não foram importadas`}
            . <Link to="/app/estoque/produtos">Ver produtos</Link>
          </span>
        </div>
      )}

      {relatorio && (
        <section className="page-card">
          <div className="importar-resumo">
            <div>
              <h2>{concluido ? "Resultado da importação" : "3. Confira e importe"}</h2>
              <p>
                {r.criar} para criar · {r.atualizar} para atualizar · {r.sem_alteracao} sem alteração ·{" "}
                <strong className={r.erros ? "importar-txt-erro" : ""}>{r.erros} com erro</strong>
                {r.categorias_novas.length > 0 && ` · categorias novas: ${r.categorias_novas.join(", ")}`}
              </p>
              {ignoradas.length > 0 && (
                <p className="importar-nota">Colunas ignoradas (não reconhecidas): {ignoradas.join(", ")}.</p>
              )}
            </div>
            {!concluido && (
              <button
                type="button"
                className="importar-botao"
                disabled={!validas || carregando}
                onClick={() => setConfirmando(true)}
              >
                <Upload size={16} /> Importar {validas} linha(s) válida(s)
              </button>
            )}
          </div>

          <div className="importar-filtros" role="group" aria-label="Filtrar linhas">
            {FILTROS.map(([valor, rotulo]) => (
              <button
                key={rotulo}
                type="button"
                className={filtro === valor ? "ativo" : ""}
                aria-pressed={filtro === valor}
                onClick={() => setFiltro(valor)}
              >
                {rotulo}
              </button>
            ))}
          </div>

          <div className="page-table-wrapper">
            <table className="page-table">
              <thead>
                <tr>
                  <th className="num">Linha</th>
                  <th>SKU</th>
                  <th>Produto</th>
                  <th>Ação</th>
                  <th>Mensagens</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((l) => (
                  <tr key={l.linha} className={l.acao === "ERRO" ? "importar-linha-erro" : ""}>
                    <td className="num">{l.linha}</td>
                    <td>{l.sku || "—"}</td>
                    <td>{l.nome || "—"}</td>
                    <td>
                      <span className={`status-badge ${ACAO[l.acao].classe}`}>{ACAO[l.acao].rotulo}</span>
                    </td>
                    <td className="importar-mensagens">
                      {l.erros.map((m) => (
                        <span key={m} className="erro">
                          {m}
                        </span>
                      ))}
                      {l.avisos.map((m) => (
                        <span key={m} className="aviso">
                          {m}
                        </span>
                      ))}
                      {!l.erros.length && !l.avisos.length && "—"}
                    </td>
                  </tr>
                ))}
                {!visiveis.length && (
                  <tr>
                    <td colSpan={5}>Nenhuma linha neste filtro.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Dialog
        header="Confirmar importação"
        visible={confirmando}
        onHide={() => !carregando && setConfirmando(false)}
        style={{ width: "min(480px, 95vw)" }}
        footer={
          <>
            <Button label="Voltar" text onClick={() => setConfirmando(false)} disabled={carregando} />
            <Button label="Importar" icon="pi pi-check" loading={carregando} onClick={importar} />
          </>
        }
      >
        {r && (
          <>
            <p>
              Serão criados <strong>{r.criar}</strong> e atualizados <strong>{r.atualizar}</strong> produto(s).
              {r.categorias_novas.length > 0 && ` Categorias novas: ${r.categorias_novas.join(", ")}.`}
            </p>
            {r.erros > 0 && (
              <p className="importar-txt-erro">
                {r.erros} linha(s) com erro serão ignoradas. Corrija e importe de novo depois, se quiser.
              </p>
            )}
            <p className="importar-nota">
              Os dados são conferidos de novo no momento da gravação; tudo é gravado de uma vez ou nada é
              gravado.
            </p>
          </>
        )}
      </Dialog>
    </div>
  );
}
