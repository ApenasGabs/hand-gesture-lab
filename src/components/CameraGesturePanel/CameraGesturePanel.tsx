import {
  Activity,
  Camera,
  CameraOff,
  Check,
  FlipHorizontal,
  Hand,
  Sliders,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { ReactElement } from "react";
import {
  getCommandLabel,
  RESOLUTION_PRESETS,
} from "../../features/gestures/gestureEngine";
import type {
  CameraTelemetry,
  GestureEngineConfig,
  NavigationCommand,
  ResolutionPresetId,
} from "../../features/gestures/types";
import type { CameraDeviceOption } from "../../features/gestures/useHandGestureController";
import { Alert } from "../Alert/Alert";
import { Badge } from "../Badge/Badge";
import { Button } from "../Button/Button";
import { Card, CardBody, CardTitle } from "../Card/Card";
import { Checkbox } from "../Checkbox/Checkbox";
import { Divider } from "../Divider/Divider";
import { Loading } from "../Loading/Loading";
import { Progress } from "../Progress/Progress";

interface CameraGesturePanelProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isCameraActive: boolean;
  isLoadingModel: boolean;
  errorMessage: string | null;
  devices: CameraDeviceOption[];
  selectedDeviceId: string;
  presetId: ResolutionPresetId;
  mirrored: boolean;
  showLandmarks: boolean;
  activeCommand: NavigationCommand | null;
  rawGestureName: string | null;
  rawConfidence: number;
  dwellProgress: number;
  telemetry: CameraTelemetry;
  config: GestureEngineConfig;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onPresetChange: (preset: ResolutionPresetId) => void;
  onDeviceChange: (deviceId: string) => void;
  onMirroredChange: (mirrored: boolean) => void;
  onShowLandmarksChange: (show: boolean) => void;
  onConfigChange: (nextConfig: GestureEngineConfig) => void;
}

interface PoseGuideItem {
  command: NavigationCommand;
  title: string;
  pose: string;
  renderIcon: () => ReactElement;
}

const POSE_GUIDE_ITEMS: readonly PoseGuideItem[] = [
  {
    command: "UP",
    title: "Cima",
    pose: "Polegar p/ cima",
    renderIcon: (): ReactElement => <ThumbsUp className="w-4 h-4" />,
  },
  {
    command: "DOWN",
    title: "Baixo",
    pose: "Polegar p/ baixo",
    renderIcon: (): ReactElement => <ThumbsDown className="w-4 h-4" />,
  },
  {
    command: "ENTER",
    title: "Enter",
    pose: "Sinal V ou Punho",
    renderIcon: (): ReactElement => <Check className="w-4 h-4" />,
  },
  {
    command: "BACK",
    title: "Voltar",
    pose: "Mao aberta",
    renderIcon: (): ReactElement => <Hand className="w-4 h-4" />,
  },
];

/**
 * Painel de captura WebRTC, telemetria de baixa resolucao (1.3 MP / 480p / 240p)
 * e calibracao de sensibilidade do MediaPipe GestureRecognizer
 *
 * @param props - Estado e callbacks do controlador de camera
 * @returns Card interativo de monitoramento e calibracao
 */
export const CameraGesturePanel = ({
  videoRef,
  canvasRef,
  isCameraActive,
  isLoadingModel,
  errorMessage,
  devices,
  selectedDeviceId,
  presetId,
  mirrored,
  showLandmarks,
  activeCommand,
  rawGestureName,
  rawConfidence,
  dwellProgress,
  telemetry,
  config,
  onStartCamera,
  onStopCamera,
  onPresetChange,
  onDeviceChange,
  onMirroredChange,
  onShowLandmarksChange,
  onConfigChange,
}: CameraGesturePanelProps): ReactElement => {
  const confidencePercent = Math.round(rawConfidence * 100);
  const currentPreset =
    RESOLUTION_PRESETS.find((item) => item.id === presetId) ??
    RESOLUTION_PRESETS[1];

  return (
    <Card testId="camera-gesture-panel" className="h-full">
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-primary" aria-hidden="true" />
            <CardTitle className="mb-0 text-xl">
              Sensor de Gestos (MediaPipe)
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isCameraActive ? "success" : "default"} size="sm">
              {isCameraActive ? "Camera Ativa" : "Camera Parada"}
            </Badge>
            <Badge variant="info" size="sm">
              {telemetry.delegate === "IDLE"
                ? "WASM Pronto"
                : `Motor ${telemetry.delegate}`}
            </Badge>
          </div>
        </div>

        <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-base-300 bg-neutral text-neutral-content">
          <video
            ref={videoRef}
            playsInline
            muted
            data-testid="webcam-video"
            className={`h-full w-full object-cover ${
              mirrored ? "-scale-x-100" : ""
            } ${isCameraActive ? "opacity-100" : "opacity-0"}`}
          />
          <canvas
            ref={canvasRef}
            data-testid="landmarks-canvas"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
              mirrored ? "-scale-x-100" : ""
            }`}
          />

          {!isCameraActive && !isLoadingModel && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <CameraOff className="w-10 h-10 opacity-70" aria-hidden="true" />
              <p className="text-sm font-medium max-w-xs">
                Ative sua webcam (mesmo 1.3 MP / 480p) para controlar a
                interface com as maos sem tocar no teclado.
              </p>
              <Button
                variant="primary"
                onClick={onStartCamera}
                data-testid="start-camera-overlay-btn"
              >
                Iniciar Camera ({currentPreset.width}x{currentPreset.height})
              </Button>
            </div>
          )}

          {isLoadingModel && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral/90 p-6 text-center">
              <Loading
                size="lg"
                color="primary"
                label="Carregando modelo MediaPipe (~8 MB)..."
              />
            </div>
          )}

          {isCameraActive && (
            <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="flex items-center gap-1.5 rounded-md bg-base-100/85 px-2.5 py-1 text-xs font-semibold text-base-content backdrop-blur-xs">
                <Activity className="w-3.5 h-3.5 text-success" />
                <span data-testid="telemetry-fps">{telemetry.fps} FPS</span>
                <span>·</span>
                <span>{telemetry.inferenceMs} ms</span>
                <span>·</span>
                <span>
                  {telemetry.actualWidth}x{telemetry.actualHeight}
                </span>
              </div>

              <div className="rounded-md bg-base-100/85 px-2.5 py-1 text-xs font-semibold text-base-content backdrop-blur-xs">
                {activeCommand
                  ? `${getCommandLabel(activeCommand)} (${confidencePercent}%)`
                  : rawGestureName && rawGestureName !== "None"
                    ? `${rawGestureName} (${confidencePercent}%)`
                    : "Aguardando pose..."}
              </div>
            </div>
          )}

          {isCameraActive && (
            <div className="absolute inset-x-3 bottom-3 rounded-md bg-base-100/90 p-2 backdrop-blur-xs">
              <div className="flex items-center justify-between text-xs font-medium text-base-content mb-1">
                <span>
                  Sustentacao da pose (Dwell {config.dwellMs} ms):{" "}
                  <strong>
                    {activeCommand ? getCommandLabel(activeCommand) : "Nenhuma"}
                  </strong>
                </span>
                <span>{dwellProgress}%</span>
              </div>
              <Progress
                value={dwellProgress}
                max={100}
                size="sm"
                variant={dwellProgress >= 100 ? "success" : "primary"}
              />
            </div>
          )}
        </div>

        {errorMessage && (
          <Alert type="warning" testId="camera-error-alert">
            {errorMessage}
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!isCameraActive ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onStartCamera}
              disabled={isLoadingModel}
              data-testid="toggle-camera-btn"
            >
              <Camera className="w-4 h-4" />
              Ligar Webcam
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={onStopCamera}
              data-testid="toggle-camera-btn"
            >
              <CameraOff className="w-4 h-4" />
              Desligar Webcam
            </Button>
          )}

          <select
            aria-label="Preset de resolucao da camera"
            data-testid="resolution-preset-select"
            className="select select-bordered select-sm flex-1 min-w-44"
            value={presetId}
            onChange={(event) =>
              onPresetChange(event.target.value as ResolutionPresetId)
            }
          >
            {RESOLUTION_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label} — {preset.megapixels}
              </option>
            ))}
          </select>

          {devices.length > 1 && (
            <select
              aria-label="Selecionar dispositivo de video"
              data-testid="camera-device-select"
              className="select select-bordered select-sm flex-1 min-w-40"
              value={selectedDeviceId}
              onChange={(event) => onDeviceChange(event.target.value)}
            >
              <option value="">Camera padrao</option>
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <p className="text-xs text-base-content/70">
          {currentPreset.description}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <Checkbox
            size="sm"
            checked={mirrored}
            data-testid="mirror-video-checkbox"
            onChange={(event) => onMirroredChange(event.target.checked)}
            label={
              <span className="inline-flex items-center gap-1 text-xs">
                <FlipHorizontal className="w-3.5 h-3.5" />
                Espelhar video
              </span>
            }
          />
          <Checkbox
            size="sm"
            checked={showLandmarks}
            data-testid="landmarks-overlay-checkbox"
            onChange={(event) => onShowLandmarksChange(event.target.checked)}
            label={
              <span className="text-xs">Exibir 21 pontos da mao</span>
            }
          />
        </div>

        <Divider className="my-2">Mapa de Poses Estaticas</Divider>

        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          data-testid="pose-guide-grid"
        >
          {POSE_GUIDE_ITEMS.map((item) => {
            const isHighlighted = activeCommand === item.command;
            return (
              <div
                key={item.command}
                data-testid={`pose-card-${item.command.toLowerCase()}`}
                className={`rounded-lg border p-2.5 transition-all ${
                  isHighlighted
                    ? "border-primary bg-primary/15 shadow-xs"
                    : "border-base-300 bg-base-200/50"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-sm">
                  {item.renderIcon()}
                  <span>{item.title}</span>
                </div>
                <p className="text-xs text-base-content/70 mt-1">{item.pose}</p>
              </div>
            );
          })}
        </div>

        <Divider className="my-2">Calibracao p/ Luz Baixa & 1.3 MP</Divider>

        <div className="space-y-3 rounded-lg bg-base-200/60 p-3 border border-base-300">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-base-content/70">
            <Sliders className="w-3.5 h-3.5" />
            <span>Ajuste Fino de Estabilidade</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between font-medium">
                <span>Sustentacao</span>
                <span>{config.dwellMs} ms</span>
              </span>
              <input
                type="range"
                min={150}
                max={750}
                step={30}
                value={config.dwellMs}
                aria-label="Tempo de sustentacao em milissegundos"
                data-testid="dwell-range-input"
                className="range range-primary range-xs"
                onChange={(event) =>
                  onConfigChange({
                    ...config,
                    dwellMs: Number(event.target.value),
                  })
                }
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between font-medium">
                <span>Confianca min.</span>
                <span>{Math.round(config.minConfidence * 100)}%</span>
              </span>
              <input
                type="range"
                min={55}
                max={90}
                step={5}
                value={Math.round(config.minConfidence * 100)}
                aria-label="Confianca minima em porcentagem"
                data-testid="confidence-range-input"
                className="range range-secondary range-xs"
                onChange={(event) =>
                  onConfigChange({
                    ...config,
                    minConfidence: Number(event.target.value) / 100,
                  })
                }
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between font-medium">
                <span>Auto-repeat</span>
                <span>{config.repeatIntervalMs} ms</span>
              </span>
              <input
                type="range"
                min={200}
                max={800}
                step={40}
                value={config.repeatIntervalMs}
                aria-label="Intervalo de repeticao em milissegundos"
                data-testid="repeat-range-input"
                className="range range-accent range-xs"
                onChange={(event) =>
                  onConfigChange({
                    ...config,
                    repeatIntervalMs: Number(event.target.value),
                  })
                }
              />
            </label>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};
