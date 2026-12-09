import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OverlayPanel } from "primereact/overlaypanel";
import { Bell, CheckCheck, CircleCheck, ChevronRight } from "lucide-react";
import api from "../../services/AxiosInstance";
import useAuth from "../../hooks/useAuth";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import "./AlertasMenu.css";

const INTERVALO_MS = 5 * 60 * 1000;
const MAX_LIDOS = 200;
const SEVERIDADE = { ALTA: "Alta", MEDIA: "Média", BAIXA: "Baixa" };

const chaveLidos = (usuarioId) => `saipbi:alertas-lidos:${usuarioId ?? "anon"}`;

function lerLidos(usuarioId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(chaveLidos(usuarioId)) || "[]"));
  } catch {
    return new Set();
  }
}

const hora = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";

/**
 * Sininho da barra superior: alertas de estoque e compras calculados pela API.
 * Atualiza a cada 5 minutos, ao voltar para a aba e ao abrir o painel.
 * "Lido" é guardado no navegador, por usuário; o id do alerta muda quando o
 * problema muda, então um caso novo volta a aparecer como não lido.
 */
export default function AlertasMenu() {
  const { usuario } = useAuth();
  const { can } = usePermissions();
  const navigate = useNavigate();
  const painel = useRef(null);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [lidos, setLidos] = useState(() => lerLidos(usuario?.id));

  const carregar = useCallback(() => {
    api
      .get("/alertas")
      .then(({ data }) => {
        setDados(data);
        setErro("");
      })
      .catch(() => setErro("Não foi possível carregar os alertas."));
  }, []);

  useEffect(() => {
    carregar();
    const timer = setInterval(carregar, INTERVALO_MS);
    const aoVoltar = () => document.visibilityState === "visible" && carregar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [carregar]);

  const alertas = dados?.alertas || [];
  const naoLidos = alertas.filter((a) => !lidos.has(a.id));

  function salvarLidos(ids) {
    const novo = new Set([...lidos, ...ids]);
    // Mantém só os mais recentes para o armazenamento não crescer sem limite.
    const lista = [...novo].slice(-MAX_LIDOS);
    localStorage.setItem(chaveLidos(usuario?.id), JSON.stringify(lista));
    setLidos(new Set(lista));
  }

  function abrir(alerta) {
    salvarLidos([alerta.id]);
    painel.current?.hide();
    if (alerta.link) navigate(alerta.link);
  }

  const rotulo = naoLidos.length
    ? `Alertas: ${naoLidos.length} não lido${naoLidos.length > 1 ? "s" : ""}`
    : "Alertas";

  return (
    <>
      <button
        type="button"
        className="notification-button"
        aria-label={rotulo}
        title={rotulo}
        aria-haspopup="dialog"
        onClick={(e) => {
          carregar();
          painel.current?.toggle(e);
        }}
      >
        <Bell size={20} />
        {naoLidos.length > 0 && (
          <span
            className={`alertas-contador${naoLidos.some((a) => a.severidade === "ALTA") ? " alta" : ""}`}
            aria-hidden="true"
          >
            {naoLidos.length > 9 ? "9+" : naoLidos.length}
          </span>
        )}
      </button>

      <OverlayPanel ref={painel} className="alertas-painel" ariaCloseLabel="Fechar alertas">
        <div className="alertas-topo">
          <strong>Alertas</strong>
          {naoLidos.length > 0 && (
            <button type="button" onClick={() => salvarLidos(alertas.map((a) => a.id))}>
              <CheckCheck size={14} /> Marcar todos como lidos
            </button>
          )}
        </div>

        {erro && <p className="alertas-erro" role="alert">{erro}</p>}

        {!erro && dados && alertas.length === 0 && (
          <p className="alertas-vazio">
            <CircleCheck size={18} /> Tudo certo: nenhum alerta de estoque no momento.
          </p>
        )}

        {alertas.length > 0 && (
          <ul className="alertas-lista">
            {alertas.map((a) => {
              const lido = lidos.has(a.id);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    className={`alerta-item ${a.severidade.toLowerCase()}${lido ? " lido" : ""}`}
                    onClick={() => abrir(a)}
                  >
                    <span className="alerta-marca" aria-hidden="true" />
                    <span className="alerta-texto">
                      <strong>{a.titulo}</strong>
                      <small>{a.descricao}</small>
                      <span className="alerta-meta">
                        Prioridade {SEVERIDADE[a.severidade]}
                        {!lido && " · novo"}
                      </span>
                    </span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {dados && (
          <p className="alertas-rodape">
            Atualizado às {hora(dados.gerado_em)}
            {can(PERMISSIONS.MANAGE_ALERTS) && (
              <button
                type="button"
                onClick={() => {
                  painel.current?.hide();
                  navigate("/app/estoque/alertas");
                }}
              >
                Ver central de alertas
              </button>
            )}
          </p>
        )}
      </OverlayPanel>
    </>
  );
}
