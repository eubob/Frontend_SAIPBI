import { Fragment, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import {
  CalendarClock,
  ChevronDown,
  ChevronRight,
  PackageSearch,
  ShoppingCart,
  TriangleAlert,
  Truck,
} from "lucide-react";
import api from "../../services/AxiosInstance";
import useApi from "../../hooks/useApi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import EstadoConsulta from "../../components/common/EstadoConsulta";
import DecisaoReposicaoDialog from "../../components/estoque/DecisaoReposicaoDialog";
import { TagDecisao } from "../../components/estoque/ResumoRecomendacao";
import { data as formatarData, moeda, numero } from "../../utils/formatters";
import "../Pages.css";
import "./SugestaoCompra.css";

const PRIORIDADE = {
  ALTA: { rotulo: "Alta", classe: "danger" },
  MEDIA: { rotulo: "Média", classe: "warning" },
  BAIXA: { rotulo: "Baixa", classe: "info" },
};

const PARAMS_RECOMENDACOES = { por_pagina: 100 };

const ORIGEM = { PRODUTO: "produto", CATEGORIA: "categoria", EMPRESA: "empresa" };
const regraTexto = (r) =>
  r?.valor === null || r?.valor === undefined ? "—" : `${numero(r.valor)} (${ORIGEM[r.origem] || "—"})`;

function Metrica({ icon: Icon, cor, titulo, valor, detalhe }) {
  return (
    <div className="module-metric-card">
      <div className={`module-metric-icon ${cor}`}>
        <Icon size={21} />
      </div>
      <div>
        <span>{titulo}</span>
        <strong>{valor}</strong>
        <small>{detalhe}</small>
      </div>
    </div>
  );
}

/** Quantidade válida para o fornecedor: ≥ lote mínimo e múltipla do múltiplo de compra. */
function quantidadeValida(item, quantidade) {
  const f = item.fornecedor;
  return (
    Number.isInteger(quantidade) &&
    quantidade >= f.lote_minimo &&
    quantidade % f.multiplo_compra === 0
  );
}

export default function SugestaoCompra() {
  const { can } = usePermissions();
  const podeGerar = can(PERMISSIONS.MANAGE_REPLENISHMENT);
  const { data, loading, error, reload } = useApi("/estoque/sugestoes-compra");
  // Decisões já registradas (FEAT 13) que ainda podem virar compra.
  const recomendacoes = useApi(podeGerar ? "/estoque/recomendacoes" : null, PARAMS_RECOMENDACOES);
  const [decididas, setDecididas] = useState({});
  const [decidindo, setDecidindo] = useState(null);
  const [avisoDecisao, setAvisoDecisao] = useState("");
  const vigentes = useMemo(() => {
    const mapa = new Map();
    for (const r of recomendacoes.data?.itens || []) {
      if (mapa.has(r.produto.id) || r.vencida || r.decisao?.compra_id) continue;
      mapa.set(r.produto.id, r);
    }
    return mapa;
  }, [recomendacoes.data]);
  const recDe = (i) => decididas[i.produto.id] ?? vigentes.get(i.produto.id) ?? null;
  const decisaoDe = (i) => recDe(i)?.decisao ?? null;
  // Só o que o usuário muda é guardado; o padrão vem da sugestão do servidor.
  const [desmarcados, setDesmarcados] = useState({});
  const [ajustes, setAjustes] = useState({});
  const [abertos, setAbertos] = useState({});
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [criadas, setCriadas] = useState(null);

  const itens = data?.itens || [];
  const rejeitado = (i) => decisaoDe(i)?.decisao === "REJEITAR";
  const marcado = (i) => Boolean(i.fornecedor) && !rejeitado(i) && !desmarcados[i.produto.id];
  // Quantidade decidida pelo gestor prevalece e não é editada aqui.
  const qtd = (i) => {
    const d = decisaoDe(i);
    if (d && d.decisao !== "REJEITAR") return d.quantidade_decidida;
    return i.produto.id in ajustes ? ajustes[i.produto.id] : i.quantidade_sugerida;
  };

  const escolhidos = itens.filter(marcado);
  const invalidos = escolhidos.filter((i) => !quantidadeValida(i, qtd(i)));

  const grupos = new Map();
  for (const i of escolhidos) {
    const g = grupos.get(i.fornecedor.id) || { fornecedor: i.fornecedor, itens: [], valor: 0 };
    g.itens.push({ ...i, quantidade: qtd(i) || 0 });
    g.valor += i.fornecedor.custo * (qtd(i) || 0);
    grupos.set(i.fornecedor.id, g);
  }
  const porFornecedor = [...grupos.values()];

  const valorSelecionado = porFornecedor.reduce((t, g) => t + g.valor, 0);

  async function gerar() {
    setEnviando(true);
    setErroEnvio("");
    try {
      const { data: resposta } = await api.post("/compras/da-sugestao", {
        itens: escolhidos.map((i) => ({
          produto_id: i.produto.id,
          fornecedor_id: i.fornecedor.id,
          quantidade: qtd(i),
          ...(decisaoDe(i) ? { recomendacao_id: recDe(i).id } : {}),
        })),
      });
      setCriadas(resposta.compras);
      setDesmarcados({});
      setAjustes({});
      setDecididas({});
      setConfirmando(false);
      reload();
      recomendacoes.reload();
    } catch (e) {
      setErroEnvio(e.response?.data?.mensagem || "Não foi possível gerar as compras.");
    } finally {
      setEnviando(false);
    }
  }

  const comFornecedor = itens.filter((i) => i.fornecedor && !rejeitado(i));
  const todosMarcados = comFornecedor.length > 0 && comFornecedor.every(marcado);

  return (
    <div className="system-page sugestao-compra">
      <div className="page-header">
        <div>
          <h1>Sugestão de Compra</h1>
          <p>
            Recomendação de reposição calculada pelo consumo, prazo do fornecedor e regras de estoque.
            Nada é comprado sem a sua confirmação.
          </p>
        </div>
        {podeGerar && itens.length > 0 && (
          <button
            className="primary-button"
            type="button"
            disabled={!escolhidos.length || invalidos.length > 0}
            onClick={() => {
              setErroEnvio("");
              setConfirmando(true);
            }}
          >
            <ShoppingCart size={17} />
            Gerar compras ({escolhidos.length})
          </button>
        )}
      </div>

      {criadas && (
        <div className="sugestao-sucesso" role="status">
          <strong>{criadas.length} compra(s) gerada(s) com status Pedida.</strong>{" "}
          {criadas.map((c) => `#${c.id} ${c.fornecedor.razao_social} (previsão ${formatarData(c.data_prevista)})`).join(" · ")}
          . Os itens agora contam como em trânsito.{" "}
          <Link to="/app/estoque/compras">Ver compras</Link> ·{" "}
          <button type="button" className="link-button" onClick={() => setCriadas(null)}>
            Fechar
          </button>
        </div>
      )}

      {avisoDecisao && (
        <div className="sugestao-sucesso" role="status">
          {avisoDecisao}{" "}
          <button type="button" className="link-button" onClick={() => setAvisoDecisao("")}>
            Fechar
          </button>
        </div>
      )}

      <EstadoConsulta loading={loading} error={error} onRetry={reload} />

      {decidindo && (
        <DecisaoReposicaoDialog
          produto={decidindo}
          onHide={() => setDecidindo(null)}
          onDecidido={(rec, avisos) => {
            setDecididas((m) => ({ ...m, [rec.produto.id]: rec }));
            setDecidindo(null);
            const d = rec.decisao;
            setAvisoDecisao(
              `Decisão registrada para ${rec.produto.nome}: ${
                d.decisao === "REJEITAR"
                  ? "rejeitada; o item saiu da seleção de compra."
                  : `${numero(d.quantidade_decidida)} ${rec.produto.unidade}. Para comprar, use “Gerar compras”.`
              } ${(avisos || []).join(" ")}`,
            );
          }}
        />
      )}

      {data && (
        <>
          <div className="module-metrics-grid">
            <Metrica
              icon={PackageSearch}
              cor="blue"
              titulo="Produtos a repor"
              valor={numero(data.resumo.itens)}
              detalhe={`${data.resumo.alta} com prioridade alta`}
            />
            <Metrica
              icon={ShoppingCart}
              cor="green"
              titulo="Valor estimado"
              valor={moeda(data.resumo.valor_estimado)}
              detalhe={`${data.resumo.por_fornecedor.length} fornecedor(es)`}
            />
            <Metrica
              icon={CalendarClock}
              cor="orange"
              titulo="Próximas reposições"
              valor={numero(data.proximas_reposicoes.length)}
              detalhe="atingem o ponto de pedido em breve"
            />
            <Metrica
              icon={TriangleAlert}
              cor="red"
              titulo="Sem fornecedor"
              valor={numero(data.resumo.sem_fornecedor)}
              detalhe="precisam de vínculo para comprar"
            />
          </div>

          {data.bloqueados?.length > 0 && (
            <div className="page-card sugestao-bloqueados" role="status">
              <div className="module-card-heading">
                <div>
                  <h2>Fora da sugestão por divergência de saldo</h2>
                  <p>
                    O saldo do cadastro destes produtos não confere com o histórico de movimentações. Sem um saldo
                    confiável não dá para recomendar quantidade: reconcilie em{" "}
                    <Link to="/app/estoque/controle?divergencia=1">Controle de Estoque</Link>.
                  </p>
                </div>
              </div>
              <ul>
                {data.bloqueados.map((b) => (
                  <li key={b.produto.id}>
                    <strong>{b.produto.nome}</strong> <small>({b.produto.sku})</small>: cadastro{" "}
                    {numero(b.saldo)} {b.produto.unidade}, histórico {numero(b.saldo_razao)} {b.produto.unidade}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Comprar agora</h2>
                <p>
                  Produtos no ponto de pedido ou abaixo dele. Ajuste a quantidade se precisar; ela
                  deve respeitar o lote mínimo e o múltiplo do fornecedor.
                </p>
              </div>
            </div>

            {itens.length === 0 ? (
              <p className="sugestao-vazio">
                Nenhum produto precisa de compra agora: saldo e compras em trânsito cobrem o ponto de
                pedido de todos os itens.
              </p>
            ) : (
              <div className="page-table-wrapper">
                <table className="page-table">
                  <thead>
                    <tr>
                      {podeGerar && (
                        <th>
                          <input
                            type="checkbox"
                            aria-label="Selecionar todos"
                            checked={todosMarcados}
                            onChange={(e) =>
                              setDesmarcados(
                                e.target.checked
                                  ? {}
                                  : Object.fromEntries(comFornecedor.map((i) => [i.produto.id, true])),
                              )
                            }
                          />
                        </th>
                      )}
                      <th>Produto</th>
                      <th>Prioridade</th>
                      <th className="num">Saldo + trânsito</th>
                      <th className="num">Consumo/dia</th>
                      <th className="num">Dura</th>
                      <th>Fornecedor</th>
                      {podeGerar && <th>Decisão</th>}
                      <th className="num">Quantidade</th>
                      <th className="num">Custo estimado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((i) => {
                      const id = i.produto.id;
                      const q = qtd(i);
                      const invalida = i.fornecedor && !quantidadeValida(i, q);
                      return (
                        <Fragment key={id}>
                          <tr>
                            {podeGerar && (
                              <td>
                                <input
                                  type="checkbox"
                                  aria-label={`Selecionar ${i.produto.nome}`}
                                  disabled={!i.fornecedor || rejeitado(i)}
                                  checked={marcado(i)}
                                  onChange={(e) => setDesmarcados((s) => ({ ...s, [id]: !e.target.checked }))}
                                />
                              </td>
                            )}
                            <td>
                              <button
                                type="button"
                                className="sugestao-expandir"
                                aria-expanded={Boolean(abertos[id])}
                                onClick={() => setAbertos((a) => ({ ...a, [id]: !a[id] }))}
                              >
                                {abertos[id] ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                <span>
                                  <strong>{i.produto.nome}</strong>
                                  <small>
                                    {i.produto.sku} · Por quê?
                                  </small>
                                </span>
                              </button>
                            </td>
                            <td>
                              <span className={`status-badge ${PRIORIDADE[i.prioridade].classe}`}>
                                {PRIORIDADE[i.prioridade].rotulo}
                              </span>
                            </td>
                            <td className="num">
                              {numero(i.saldo)} + {numero(i.em_transito)} {i.produto.unidade}
                            </td>
                            <td className="num">{numero(i.consumo_diario)}</td>
                            <td className="num">{i.dias_restantes === null ? "—" : `${i.dias_restantes} d`}</td>
                            <td>
                              {i.fornecedor ? (
                                <>
                                  {i.fornecedor.razao_social}
                                  <br />
                                  <small>prazo {i.fornecedor.prazo_dias} d</small>
                                </>
                              ) : (
                                <Link to="/app/estoque/produtos">Vincular fornecedor</Link>
                              )}
                            </td>
                            {podeGerar && (
                              <td>
                                {decisaoDe(i) ? (
                                  <span title={decisaoDe(i).motivo || undefined}>
                                    <TagDecisao recomendacao={recDe(i)} />
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    className="link-button sugestao-decidir"
                                    onClick={() => setDecidindo(i.produto)}
                                  >
                                    Decidir
                                  </button>
                                )}
                              </td>
                            )}
                            <td className="num">
                              {rejeitado(i) ? (
                                <span className="lista-vazio">—</span>
                              ) : podeGerar && i.fornecedor && decisaoDe(i) ? (
                                <strong title="Quantidade definida na decisão">{numero(q)}</strong>
                              ) : podeGerar && i.fornecedor ? (
                                <input
                                  className={`sugestao-qtd${invalida ? " invalida" : ""}`}
                                  type="number"
                                  min={i.fornecedor.lote_minimo}
                                  step={i.fornecedor.multiplo_compra}
                                  value={q ?? ""}
                                  aria-label={`Quantidade de ${i.produto.nome}`}
                                  aria-invalid={invalida}
                                  title={`Mínimo ${i.fornecedor.lote_minimo}, múltiplo de ${i.fornecedor.multiplo_compra}`}
                                  onChange={(e) =>
                                    setAjustes((s) => ({ ...s, [id]: e.target.value === "" ? null : Number(e.target.value) }))
                                  }
                                />
                              ) : (
                                numero(i.quantidade_sugerida)
                              )}
                            </td>
                            <td className="num">
                              {i.fornecedor && !rejeitado(i) ? moeda(i.fornecedor.custo * (q || 0)) : "—"}
                            </td>
                          </tr>
                          {abertos[id] && (
                            <tr className="sugestao-detalhe">
                              <td colSpan={podeGerar ? 10 : 8}>
                                <ul>
                                  {i.motivos.map((m) => (
                                    <li key={m}>{m}</li>
                                  ))}
                                </ul>
                                {i.avisos.map((a) => (
                                  <p key={a} className="sugestao-aviso">
                                    <TriangleAlert size={14} /> {a}
                                  </p>
                                ))}
                                <p className="sugestao-regras">
                                  Mínimo {regraTexto(i.regras.minimo)} · Segurança {regraTexto(i.regras.seguranca)} ·
                                  Máximo {i.regras.maximo.valor === null ? "sem limite" : regraTexto(i.regras.maximo)} ·
                                  Cobertura {regraTexto(i.regras.cobertura)} dias
                                </p>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {invalidos.length > 0 && (
              <p className="sugestao-aviso" role="alert">
                <TriangleAlert size={14} /> Corrija a quantidade de {invalidos.map((i) => i.produto.nome).join(", ")}:
                respeite o lote mínimo e o múltiplo do fornecedor.
              </p>
            )}
          </div>

          <div className="page-card">
            <div className="module-card-heading">
              <div>
                <h2>Próximas reposições</h2>
                <p>
                  Mantido o consumo médio, estes produtos atingem o ponto de pedido dentro dos dias de
                  cobertura. Ainda não é preciso comprar.
                </p>
              </div>
            </div>
            {data.proximas_reposicoes.length === 0 ? (
              <p className="sugestao-vazio">Nenhum produto atinge o ponto de pedido no período de cobertura.</p>
            ) : (
              <div className="page-table-wrapper">
                <table className="page-table">
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th className="num">Posição</th>
                      <th className="num">Ponto de pedido</th>
                      <th className="num">Consumo/dia</th>
                      <th>Pedir em</th>
                      <th>Fornecedor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.proximas_reposicoes.map((p) => (
                      <tr key={p.produto.id}>
                        <td>
                          <strong>{p.produto.nome}</strong>
                          <br />
                          <small>{p.produto.sku}</small>
                        </td>
                        <td className="num">
                          {numero(p.posicao)} {p.produto.unidade}
                        </td>
                        <td className="num">{numero(p.ponto_pedido)}</td>
                        <td className="num">{numero(p.consumo_diario)}</td>
                        <td>
                          <span className={`status-badge ${p.dias_ate_pedido <= 3 ? "warning" : "info"}`}>
                            {p.dias_ate_pedido === 0 ? "hoje" : `${p.dias_ate_pedido} dia(s)`}
                          </span>{" "}
                          <small>{formatarData(p.data_estimada)}</small>
                        </td>
                        <td>{p.fornecedor?.razao_social || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <details className="page-card sugestao-premissas">
            <summary>Como a sugestão é calculada</summary>
            <ul>
              {data.premissas.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </details>
        </>
      )}

      <Dialog
        header="Confirmar geração de compras"
        visible={confirmando}
        onHide={() => !enviando && setConfirmando(false)}
        style={{ width: "min(560px, 95vw)" }}
        footer={
          <>
            <Button label="Cancelar" text onClick={() => setConfirmando(false)} disabled={enviando} />
            <Button label={enviando ? "Gerando..." : "Confirmar compras"} icon="pi pi-check" onClick={gerar} loading={enviando} />
          </>
        }
      >
        <p>
          Será criada uma compra com status <strong>Pedida</strong> por fornecedor. O saldo só muda no
          recebimento.
        </p>
        {porFornecedor.map((g) => (
          <div key={g.fornecedor.id} className="sugestao-grupo">
            <strong>
              <Truck size={15} /> {g.fornecedor.razao_social}
            </strong>
            <ul>
              {g.itens.map((i) => (
                <li key={i.produto.id}>
                  {numero(i.quantidade)} {i.produto.unidade} × {i.produto.nome} ({moeda(i.fornecedor.custo)})
                </li>
              ))}
            </ul>
            <small>Total estimado: {moeda(g.valor)}</small>
          </div>
        ))}
        <p>
          <strong>Total geral: {moeda(valorSelecionado)}</strong>
        </p>
        {erroEnvio && (
          <p className="sugestao-aviso" role="alert">
            {erroEnvio}
          </p>
        )}
      </Dialog>
    </div>
  );
}
