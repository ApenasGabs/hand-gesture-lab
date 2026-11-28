import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  CornerDownLeft,
  FileText,
  Keyboard,
  ListChecks,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import type { Dispatch, ReactElement } from "react";
import { getCommandLabel } from "../../features/gestures/gestureEngine";
import {
  ALL_COMMANDS,
  READER_SECTIONS,
  TRACK_LIST,
} from "../../features/gestures/playgroundState";
import type {
  PlaygroundAction,
  PlaygroundScreenId,
  PlaygroundState,
} from "../../features/gestures/playgroundState";
import type {
  CommandLogEntry,
  CommandSource,
  NavigationCommand,
} from "../../features/gestures/types";
import { Badge } from "../Badge/Badge";
import { Button } from "../Button/Button";
import { Card, CardBody, CardTitle } from "../Card/Card";
import { Divider } from "../Divider/Divider";
import { Progress } from "../Progress/Progress";

interface MenuOption {
  id: Exclude<PlaygroundScreenId, "menu">;
  title: string;
  subtitle: string;
  renderIcon: () => ReactElement;
}

interface GesturePlaygroundProps {
  state: PlaygroundState;
  dispatch: Dispatch<PlaygroundAction>;
  commandLogs: readonly CommandLogEntry[];
  onTriggerCommand: (command: NavigationCommand, source: CommandSource) => void;
  onClearLogs: () => void;
}

const MENU_OPTIONS: readonly MenuOption[] = [
  {
    id: "reader",
    title: "Leitor Hands-Free (Tablatura / Receita)",
    subtitle:
      "Role estrofes com Cima/Baixo, marque trecho com Enter e saia com Voltar",
    renderIcon: (): ReactElement => (
      <FileText className="w-5 h-5 text-primary" />
    ),
  },
  {
    id: "player",
    title: "Player de Midia Touchless",
    subtitle: "Escolha faixas com Cima/Baixo e alterne Play/Pause com Enter",
    renderIcon: (): ReactElement => (
      <Music className="w-5 h-5 text-secondary" />
    ),
  },
  {
    id: "checklist",
    title: "Checklist de Bancada / Cozinha",
    subtitle: "Navegue etapas sem sujar o teclado e conclua itens com Enter",
    renderIcon: (): ReactElement => (
      <ListChecks className="w-5 h-5 text-accent" />
    ),
  },
  {
    id: "calibration",
    title: "Desafio Guiado dos 4 Comandos",
    subtitle: "Valide Cima, Baixo, Enter e Voltar em sequencia na sua camera",
    renderIcon: (): ReactElement => <Sparkles className="w-5 h-5 text-info" />,
  },
];

/**
 * Playground interativo multinivel com historico/log em tempo real dos comandos disparados
 * para testar Cima, Baixo, Enter e Voltar via webcam, simulador ou teclado
 *
 * @param props - Estado do playground, despachante de acoes e historico em tempo real
 * @returns Painel interativo navegavel
 */
export const GesturePlayground = ({
  state,
  dispatch,
  commandLogs,
  onTriggerCommand,
  onClearLogs,
}: GesturePlaygroundProps): ReactElement => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA")
      ) {
        return;
      }

      let mapped: NavigationCommand | null = null;
      if (event.key === "ArrowUp") {
        mapped = "UP";
      } else if (event.key === "ArrowDown") {
        mapped = "DOWN";
      } else if (event.key === "Enter") {
        mapped = "ENTER";
      } else if (event.key === "Escape" || event.key === "Backspace") {
        mapped = "BACK";
      }

      if (mapped !== null) {
        event.preventDefault();
        onTriggerCommand(mapped, "keyboard");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onTriggerCommand]);

  const completedChecklistCount = state.checklist.filter(
    (item) => item.done,
  ).length;
  const checklistProgress = Math.round(
    (completedChecklistCount / state.checklist.length) * 100,
  );

  const renderActiveScreen = (): ReactElement => {
    if (state.screen === "menu") {
      return (
        <div className="space-y-2.5" data-testid="playground-screen-menu">
          <p className="text-xs font-medium text-base-content/70">
            Use <strong>Cima / Baixo</strong> para mover o seletor e{" "}
            <strong>Enter</strong> para abrir um cenario:
          </p>
          {MENU_OPTIONS.map((option, index) => {
            const isSelected = index === state.menuIndex;
            return (
              <button
                key={option.id}
                type="button"
                data-testid={`menu-option-${option.id}`}
                onClick={() =>
                  dispatch({
                    type: "OPEN_SCREEN",
                    screen: option.id,
                    menuIndex: index,
                  })
                }
                className={`w-full text-left rounded-lg border p-3.5 transition-all flex items-start gap-3 cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary/15 shadow-sm ring-2 ring-primary/40"
                    : "border-base-300 bg-base-100 hover:bg-base-200/60"
                }`}
              >
                <div className="mt-0.5 shrink-0">{option.renderIcon()}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{option.title}</span>
                    {isSelected && (
                      <Badge
                        variant="primary"
                        size="sm"
                        className="shrink-0 whitespace-nowrap"
                      >
                        Em foco
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-base-content/70 mt-0.5">
                    {option.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      );
    }

    if (state.screen === "reader") {
      return (
        <div className="space-y-3" data-testid="playground-screen-reader">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-base">
              Leitor Hands-Free (Linha {state.readerIndex + 1}/
              {READER_SECTIONS.length})
            </h3>
            <Badge variant="info" size="sm">
              {state.bookmarkedLine !== null
                ? `Marcador: Linha ${state.bookmarkedLine + 1}`
                : "Sem marcador"}
            </Badge>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {READER_SECTIONS.map((line, idx) => {
              const isCurrent = idx === state.readerIndex;
              const isBookmarked = idx === state.bookmarkedLine;
              return (
                <div
                  key={line}
                  data-testid={`reader-line-${idx}`}
                  className={`rounded-lg border p-3 text-sm transition-all ${
                    isCurrent
                      ? "border-primary bg-primary/15 font-medium shadow-xs"
                      : "border-base-300 bg-base-100 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span>{line}</span>
                    {isBookmarked && (
                      <Badge variant="accent" size="sm">
                        Destacado
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (state.screen === "player") {
      return (
        <div className="space-y-3" data-testid="playground-screen-player">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-base">Player de Midia Touchless</h3>
            <Badge
              variant={state.playingTrackId ? "success" : "default"}
              size="sm"
            >
              {state.playingTrackId ? "Tocando agora" : "Pausado"}
            </Badge>
          </div>
          <div className="space-y-2">
            {TRACK_LIST.map((track, idx) => {
              const isSelected = idx === state.trackIndex;
              const isPlaying = state.playingTrackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  data-testid={`track-item-${track.id}`}
                  onClick={() =>
                    dispatch({
                      type: "TOGGLE_TRACK",
                      index: idx,
                      trackId: track.id,
                    })
                  }
                  className={`w-full text-left rounded-lg border p-3 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? "border-secondary bg-secondary/15 ring-2 ring-secondary/40"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isPlaying ? (
                      <Pause className="w-4 h-4 text-success shrink-0" />
                    ) : (
                      <Play className="w-4 h-4 text-base-content/60 shrink-0" />
                    )}
                    <div className="truncate">
                      <p className="font-semibold text-sm truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-base-content/70">
                        {track.artist}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono shrink-0">
                    {track.duration}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (state.screen === "checklist") {
      return (
        <div className="space-y-3" data-testid="playground-screen-checklist">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-base">Checklist Hands-Free</h3>
            <span className="text-xs font-semibold">
              {completedChecklistCount}/{state.checklist.length} (
              {checklistProgress}%)
            </span>
          </div>
          <Progress value={checklistProgress} variant="accent" size="sm" />
          <div className="space-y-2">
            {state.checklist.map((entry, idx) => {
              const isSelected = idx === state.checklistIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  data-testid={`checklist-item-${entry.id}`}
                  onClick={() =>
                    dispatch({ type: "TOGGLE_CHECKLIST_ITEM", index: idx })
                  }
                  className={`w-full text-left rounded-lg border p-3 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? "border-accent bg-accent/15 ring-2 ring-accent/40"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <span
                    className={`text-sm ${
                      entry.done ? "line-through opacity-60" : "font-medium"
                    }`}
                  >
                    {entry.label}
                  </span>
                  <Badge variant={entry.done ? "success" : "default"} size="sm">
                    {entry.done ? "Concluido" : "Pendente"}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3" data-testid="playground-screen-calibration">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-base">
            Validador dos 4 Comandos ({state.validatedCommands.length}/4)
          </h3>
          <Button
            variant="ghost"
            size="sm"
            data-testid="reset-calibration-btn"
            onClick={() => dispatch({ type: "RESET_CALIBRATION" })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar
          </Button>
        </div>
        <p className="text-xs text-base-content/70">
          Execute cada um dos 4 comandos pela camera (ou simulador) para validar
          o ciclo completo. Nota: acionar Voltar retorna ao menu e tambem marca o
          comando como validado!
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {ALL_COMMANDS.map((cmd) => {
            const done = state.validatedCommands.includes(cmd);
            return (
              <div
                key={cmd}
                data-testid={`calibration-badge-${cmd.toLowerCase()}`}
                className={`rounded-lg border p-3 flex items-center justify-between ${
                  done
                    ? "border-success bg-success/15"
                    : "border-base-300 bg-base-100"
                }`}
              >
                <span className="font-semibold text-sm">
                  {getCommandLabel(cmd)}
                </span>
                <CheckCircle2
                  className={`w-5 h-5 ${
                    done ? "text-success" : "text-base-content/25"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Card testId="gesture-playground-card" className="h-full">
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="mb-0 text-xl">
              Playground de Navegacao
            </CardTitle>
            <p className="text-xs text-base-content/70 mt-0.5">
              Controle com Gestos na Webcam, Teclado ou Simulador abaixo
            </p>
          </div>
          {state.screen !== "menu" && (
            <Button
              variant="ghost"
              size="sm"
              data-testid="playground-header-back-btn"
              onClick={() => onTriggerCommand("BACK", "simulator")}
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Menu
            </Button>
          )}
        </div>

        <div className="rounded-xl border border-base-300 bg-base-200/50 p-4 min-h-64">
          {renderActiveScreen()}
        </div>

        <Divider className="my-2">Simulador & Fallback de Teclado</Divider>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Button
            variant="secondary"
            size="sm"
            data-testid="sim-btn-up"
            aria-label="Simular comando Cima"
            onClick={() => onTriggerCommand("UP", "simulator")}
          >
            <ArrowUp className="w-4 h-4" />
            Cima
          </Button>
          <Button
            variant="secondary"
            size="sm"
            data-testid="sim-btn-down"
            aria-label="Simular comando Baixo"
            onClick={() => onTriggerCommand("DOWN", "simulator")}
          >
            <ArrowDown className="w-4 h-4" />
            Baixo
          </Button>
          <Button
            variant="primary"
            size="sm"
            data-testid="sim-btn-enter"
            aria-label="Simular comando Enter"
            onClick={() => onTriggerCommand("ENTER", "simulator")}
          >
            <CornerDownLeft className="w-4 h-4" />
            Enter
          </Button>
          <Button
            variant="accent"
            size="sm"
            data-testid="sim-btn-back"
            aria-label="Simular comando Voltar"
            onClick={() => onTriggerCommand("BACK", "simulator")}
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/70">
          <Keyboard className="w-3.5 h-3.5 shrink-0" />
          <span>Atalhos de fallback sempre ativos:</span>
          <kbd className="kbd kbd-xs">↑</kbd>
          <kbd className="kbd kbd-xs">↓</kbd>
          <kbd className="kbd kbd-xs">Enter</kbd>
          <kbd className="kbd kbd-xs">Esc / Backspace</kbd>
        </div>

        <Divider className="my-2">Historico de Comandos</Divider>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-base-content/70">
              Ultimos disparos ({commandLogs.length})
            </span>
            {commandLogs.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                data-testid="clear-command-logs-btn"
                onClick={onClearLogs}
              >
                Limpar
              </Button>
            )}
          </div>

          {commandLogs.length === 0 ? (
            <p
              className="text-xs text-base-content/60 italic py-2"
              data-testid="empty-logs-message"
            >
              Nenhum comando disparado ainda. Ligue a webcam ou clique nos botoes
              acima para testar.
            </p>
          ) : (
            <ul
              className="space-y-1.5 max-h-36 overflow-y-auto"
              data-testid="command-log-list"
            >
              {commandLogs.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-base-300 bg-base-100 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      size="sm"
                      variant={
                        entry.source === "camera"
                          ? "success"
                          : entry.source === "keyboard"
                            ? "info"
                            : "secondary"
                      }
                    >
                      {entry.source}
                    </Badge>
                    <span className="font-semibold">
                      {getCommandLabel(entry.command)}
                    </span>
                    {entry.gestureName && (
                      <span className="text-base-content/60">
                        ({entry.gestureName}{" "}
                        {entry.confidence !== null
                          ? `${Math.round(entry.confidence * 100)}%`
                          : ""}
                        )
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-base-content/60">
                    {entry.timestampLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardBody>
    </Card>
  );
};
