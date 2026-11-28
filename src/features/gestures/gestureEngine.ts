import type {
  GestureEngineConfig,
  GestureEngineResult,
  GestureEngineState,
  NavigationCommand,
  RawGestureSample,
  ResolutionPreset,
} from "./types";

export const RESOLUTION_PRESETS: readonly ResolutionPreset[] = [
  {
    id: "qvga",
    label: "320x240 (Ultra Leve)",
    description: "Menor uso de CPU, ideal para luz fraca e hardware antigo",
    width: 320,
    height: 240,
    megapixels: "0.08 MP",
  },
  {
    id: "vga",
    label: "640x480 (Recomendado)",
    description: "Equilibrio ideal de precisao e 30 FPS para webcams 1.3 MP",
    width: 640,
    height: 480,
    megapixels: "0.30 MP",
  },
  {
    id: "sxga",
    label: "1280x960 (1.3 MP Nativo)",
    description: "Resolucao cheia do sensor 1.3 MP para comparativo de latencia",
    width: 1280,
    height: 960,
    megapixels: "1.30 MP",
  },
];

export const DEFAULT_GESTURE_CONFIG: GestureEngineConfig = {
  minConfidence: 0.72,
  dwellMs: 320,
  cooldownMs: 600,
  repeatIntervalMs: 380,
  graceMs: 140,
};

/**
 * Cria o estado inicial limpo do motor de estabilizacao de gestos
 *
 * @returns Estado inicial zerado
 */
export const createInitialGestureState = (): GestureEngineState => ({
  candidateCommand: null,
  candidateStartedAtMs: null,
  lastValidSeenAtMs: null,
  latchedCommand: null,
  lastTriggeredCommand: null,
  lastTriggeredAtMs: null,
  dwellProgress: 0,
});

/**
 * Converte o identificador bruto do MediaPipe GestureRecognizer em um comando de navegacao
 *
 * @param gestureName - Nome da categoria retornada pelo MediaPipe
 * @returns Comando mapeado ou null quando nao corresponde a acao
 */
export const mapRawGestureToCommand = (
  gestureName: string | null,
): NavigationCommand | null => {
  switch (gestureName) {
    case "Thumb_Up":
      return "UP";
    case "Thumb_Down":
      return "DOWN";
    case "Victory":
    case "Closed_Fist":
      return "ENTER";
    case "Open_Palm":
      return "BACK";
    default:
      return null;
  }
};

/**
 * Retorna o rotulo amigavel em portugues para um comando de navegacao
 *
 * @param command - Comando de navegacao
 * @returns Texto descritivo curto
 */
export const getCommandLabel = (command: NavigationCommand): string => {
  const labels: Record<NavigationCommand, string> = {
    UP: "Cima",
    DOWN: "Baixo",
    ENTER: "Enter",
    BACK: "Voltar",
  };
  return labels[command];
};

/**
 * Retorna a descricao da pose da mao associada a cada comando
 *
 * @param command - Comando de navegacao
 * @returns Descricao da pose estatica esperada
 */
export const getCommandPoseHint = (command: NavigationCommand): string => {
  const hints: Record<NavigationCommand, string> = {
    UP: "Polegar para cima (Thumb_Up)",
    DOWN: "Polegar para baixo (Thumb_Down)",
    ENTER: "Sinal de V ou Punho fechado (Victory / Closed_Fist)",
    BACK: "Mao aberta frontal (Open_Palm)",
  };
  return hints[command];
};

const isRepeatableCommand = (command: NavigationCommand): boolean =>
  command === "UP" || command === "DOWN";

/**
 * Processa uma amostra de frame da webcam aplicando Dwell Time, tolerancia de ruido,
 * trava anti-duplo-disparo para Enter/Voltar e repeticao continua para Cima/Baixo
 *
 * @param prevState - Estado anterior do motor
 * @param sample - Amostra detectada no frame atual
 * @param config - Configuracao de tempos e sensibilidade
 * @returns Novo estado e comando eventualmente disparado neste frame
 */
export const processGestureFrame = (
  prevState: GestureEngineState,
  sample: RawGestureSample,
  config: GestureEngineConfig = DEFAULT_GESTURE_CONFIG,
): GestureEngineResult => {
  const now = sample.timestampMs;
  const detectedCommand =
    sample.confidence >= config.minConfidence
      ? mapRawGestureToCommand(sample.gestureName)
      : null;

  const isDiscreteCooldownActive =
    prevState.lastTriggeredAtMs !== null &&
    prevState.lastTriggeredCommand !== null &&
    !isRepeatableCommand(prevState.lastTriggeredCommand) &&
    now - prevState.lastTriggeredAtMs < config.cooldownMs;

  if (detectedCommand === null) {
    const withinGraceWindow =
      prevState.candidateCommand !== null &&
      prevState.lastValidSeenAtMs !== null &&
      now - prevState.lastValidSeenAtMs <= config.graceMs;

    if (withinGraceWindow) {
      return {
        nextState: prevState,
        triggeredCommand: null,
        activeCommand: prevState.candidateCommand,
        dwellProgress: prevState.dwellProgress,
        isCoolingDown: isDiscreteCooldownActive,
      };
    }

    const clearedState: GestureEngineState = {
      ...prevState,
      candidateCommand: null,
      candidateStartedAtMs: null,
      lastValidSeenAtMs: null,
      latchedCommand: null,
      dwellProgress: 0,
    };

    return {
      nextState: clearedState,
      triggeredCommand: null,
      activeCommand: null,
      dwellProgress: 0,
      isCoolingDown: isDiscreteCooldownActive,
    };
  }

  if (prevState.candidateCommand !== detectedCommand) {
    const startedState: GestureEngineState = {
      ...prevState,
      candidateCommand: detectedCommand,
      candidateStartedAtMs: now,
      lastValidSeenAtMs: now,
      latchedCommand:
        prevState.latchedCommand === detectedCommand
          ? prevState.latchedCommand
          : null,
      dwellProgress: 0,
    };

    return {
      nextState: startedState,
      triggeredCommand: null,
      activeCommand: detectedCommand,
      dwellProgress: 0,
      isCoolingDown: isDiscreteCooldownActive,
    };
  }

  const startedAt = prevState.candidateStartedAtMs ?? now;
  const elapsedMs = Math.max(0, now - startedAt);
  const dwellProgress =
    config.dwellMs <= 0
      ? 100
      : Math.min(100, Math.round((elapsedMs / config.dwellMs) * 100));

  if (elapsedMs < config.dwellMs) {
    const progressingState: GestureEngineState = {
      ...prevState,
      candidateStartedAtMs: startedAt,
      lastValidSeenAtMs: now,
      dwellProgress,
    };

    return {
      nextState: progressingState,
      triggeredCommand: null,
      activeCommand: detectedCommand,
      dwellProgress,
      isCoolingDown: isDiscreteCooldownActive,
    };
  }

  if (!isRepeatableCommand(detectedCommand)) {
    if (prevState.latchedCommand === detectedCommand || isDiscreteCooldownActive) {
      const latchedState: GestureEngineState = {
        ...prevState,
        lastValidSeenAtMs: now,
        dwellProgress: 100,
      };

      return {
        nextState: latchedState,
        triggeredCommand: null,
        activeCommand: detectedCommand,
        dwellProgress: 100,
        isCoolingDown: isDiscreteCooldownActive,
      };
    }

    const firedDiscreteState: GestureEngineState = {
      candidateCommand: detectedCommand,
      candidateStartedAtMs: startedAt,
      lastValidSeenAtMs: now,
      latchedCommand: detectedCommand,
      lastTriggeredCommand: detectedCommand,
      lastTriggeredAtMs: now,
      dwellProgress: 100,
    };

    return {
      nextState: firedDiscreteState,
      triggeredCommand: detectedCommand,
      activeCommand: detectedCommand,
      dwellProgress: 100,
      isCoolingDown: false,
    };
  }

  const canRepeatNow =
    prevState.lastTriggeredCommand !== detectedCommand ||
    prevState.lastTriggeredAtMs === null ||
    now - prevState.lastTriggeredAtMs >= config.repeatIntervalMs;

  if (!canRepeatNow) {
    const waitingRepeatState: GestureEngineState = {
      ...prevState,
      lastValidSeenAtMs: now,
      dwellProgress: 100,
    };

    return {
      nextState: waitingRepeatState,
      triggeredCommand: null,
      activeCommand: detectedCommand,
      dwellProgress: 100,
      isCoolingDown: false,
    };
  }

  const firedRepeatState: GestureEngineState = {
    candidateCommand: detectedCommand,
    candidateStartedAtMs: startedAt,
    lastValidSeenAtMs: now,
    latchedCommand: null,
    lastTriggeredCommand: detectedCommand,
    lastTriggeredAtMs: now,
    dwellProgress: 100,
  };

  return {
    nextState: firedRepeatState,
    triggeredCommand: detectedCommand,
    activeCommand: detectedCommand,
    dwellProgress: 100,
    isCoolingDown: false,
  };
};
