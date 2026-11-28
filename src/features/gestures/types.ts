export type NavigationCommand = "UP" | "DOWN" | "ENTER" | "BACK";

export type CommandSource = "camera" | "keyboard" | "simulator";

export type ResolutionPresetId = "qvga" | "vga" | "sxga";

export interface ResolutionPreset {
  id: ResolutionPresetId;
  label: string;
  description: string;
  width: number;
  height: number;
  megapixels: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface RawGestureSample {
  gestureName: string | null;
  confidence: number;
  timestampMs: number;
  handedness: string | null;
}

export interface GestureEngineConfig {
  minConfidence: number;
  dwellMs: number;
  cooldownMs: number;
  repeatIntervalMs: number;
  graceMs: number;
}

export interface GestureEngineState {
  candidateCommand: NavigationCommand | null;
  candidateStartedAtMs: number | null;
  lastValidSeenAtMs: number | null;
  latchedCommand: NavigationCommand | null;
  lastTriggeredCommand: NavigationCommand | null;
  lastTriggeredAtMs: number | null;
  dwellProgress: number;
}

export interface GestureEngineResult {
  nextState: GestureEngineState;
  triggeredCommand: NavigationCommand | null;
  activeCommand: NavigationCommand | null;
  dwellProgress: number;
  isCoolingDown: boolean;
}

export interface CommandLogEntry {
  id: string;
  command: NavigationCommand;
  source: CommandSource;
  gestureName: string | null;
  confidence: number | null;
  timestampLabel: string;
}

export interface CameraTelemetry {
  fps: number;
  inferenceMs: number;
  actualWidth: number;
  actualHeight: number;
  delegate: "GPU" | "CPU" | "IDLE";
}
