import { describe, expect, it } from "vitest";
import {
  createInitialGestureState,
  DEFAULT_GESTURE_CONFIG,
  getCommandLabel,
  mapRawGestureToCommand,
  processGestureFrame,
} from "../gestureEngine";
import type { GestureEngineConfig } from "../types";

const TEST_CONFIG: GestureEngineConfig = {
  minConfidence: 0.7,
  dwellMs: 300,
  cooldownMs: 500,
  repeatIntervalMs: 350,
  graceMs: 120,
};

describe("mapRawGestureToCommand", () => {
  it("mapeia corretamente as poses nativas do MediaPipe para os 4 comandos", () => {
    expect(mapRawGestureToCommand("Thumb_Up")).toBe("UP");
    expect(mapRawGestureToCommand("Thumb_Down")).toBe("DOWN");
    expect(mapRawGestureToCommand("Victory")).toBe("ENTER");
    expect(mapRawGestureToCommand("Closed_Fist")).toBe("ENTER");
    expect(mapRawGestureToCommand("Open_Palm")).toBe("BACK");
    expect(mapRawGestureToCommand("None")).toBeNull();
    expect(mapRawGestureToCommand(null)).toBeNull();
  });

  it("retorna rotulos em portugues para cada comando", () => {
    expect(getCommandLabel("UP")).toBe("Cima");
    expect(getCommandLabel("DOWN")).toBe("Baixo");
    expect(getCommandLabel("ENTER")).toBe("Enter");
    expect(getCommandLabel("BACK")).toBe("Voltar");
  });
});

describe("processGestureFrame", () => {
  it("acumula Dwell Time antes de disparar e trava Enter contra duplo disparo", () => {
    let state = createInitialGestureState();

    const frame1 = processGestureFrame(
      state,
      {
        gestureName: "Victory",
        confidence: 0.88,
        timestampMs: 1000,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(frame1.triggeredCommand).toBeNull();
    expect(frame1.dwellProgress).toBe(0);
    state = frame1.nextState;

    const frame2 = processGestureFrame(
      state,
      {
        gestureName: "Victory",
        confidence: 0.9,
        timestampMs: 1150,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(frame2.triggeredCommand).toBeNull();
    expect(frame2.dwellProgress).toBe(50);
    state = frame2.nextState;

    const frame3 = processGestureFrame(
      state,
      {
        gestureName: "Victory",
        confidence: 0.92,
        timestampMs: 1310,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(frame3.triggeredCommand).toBe("ENTER");
    expect(frame3.dwellProgress).toBe(100);
    state = frame3.nextState;

    const frame4WhileHeld = processGestureFrame(
      state,
      {
        gestureName: "Victory",
        confidence: 0.95,
        timestampMs: 2000,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(frame4WhileHeld.triggeredCommand).toBeNull();
  });

  it("tolera oscilacao rapida de luz (graceMs) sem zerar a barra de Dwell", () => {
    let state = createInitialGestureState();

    state = processGestureFrame(
      state,
      {
        gestureName: "Open_Palm",
        confidence: 0.85,
        timestampMs: 100,
        handedness: "Left",
      },
      TEST_CONFIG,
    ).nextState;

    state = processGestureFrame(
      state,
      {
        gestureName: "Open_Palm",
        confidence: 0.85,
        timestampMs: 250,
        handedness: "Left",
      },
      TEST_CONFIG,
    ).nextState;

    const noisyDrop = processGestureFrame(
      state,
      {
        gestureName: "None",
        confidence: 0.2,
        timestampMs: 320,
        handedness: null,
      },
      TEST_CONFIG,
    );
    expect(noisyDrop.activeCommand).toBe("BACK");
    expect(noisyDrop.dwellProgress).toBe(50);
    state = noisyDrop.nextState;

    const recovered = processGestureFrame(
      state,
      {
        gestureName: "Open_Palm",
        confidence: 0.84,
        timestampMs: 410,
        handedness: "Left",
      },
      TEST_CONFIG,
    );
    expect(recovered.triggeredCommand).toBe("BACK");
  });

  it("realiza auto-repeat continuo ao segurar Cima ou Baixo", () => {
    let state = createInitialGestureState();

    state = processGestureFrame(
      state,
      {
        gestureName: "Thumb_Down",
        confidence: 0.85,
        timestampMs: 0,
        handedness: "Right",
      },
      TEST_CONFIG,
    ).nextState;

    const firstTrigger = processGestureFrame(
      state,
      {
        gestureName: "Thumb_Down",
        confidence: 0.85,
        timestampMs: 310,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(firstTrigger.triggeredCommand).toBe("DOWN");
    state = firstTrigger.nextState;

    const beforeRepeatWindow = processGestureFrame(
      state,
      {
        gestureName: "Thumb_Down",
        confidence: 0.85,
        timestampMs: 500,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(beforeRepeatWindow.triggeredCommand).toBeNull();
    state = beforeRepeatWindow.nextState;

    const secondRepeatTrigger = processGestureFrame(
      state,
      {
        gestureName: "Thumb_Down",
        confidence: 0.85,
        timestampMs: 670,
        handedness: "Right",
      },
      TEST_CONFIG,
    );
    expect(secondRepeatTrigger.triggeredCommand).toBe("DOWN");
  });

  it("ignora amostras abaixo de minConfidence na configuracao padrao", () => {
    const state = createInitialGestureState();
    const lowConf = processGestureFrame(
      state,
      {
        gestureName: "Thumb_Up",
        confidence: 0.4,
        timestampMs: 500,
        handedness: "Right",
      },
      DEFAULT_GESTURE_CONFIG,
    );
    expect(lowConf.activeCommand).toBeNull();
    expect(lowConf.triggeredCommand).toBeNull();
  });
});
