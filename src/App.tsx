import { Hand, Layers } from "lucide-react";
import { useCallback, useReducer, useState } from "react";
import type { ReactElement } from "react";
import { Badge } from "./components/Badge/Badge";
import { Button } from "./components/Button/Button";
import { CameraGesturePanel } from "./components/CameraGesturePanel/CameraGesturePanel";
import { ComponentsDemo } from "./components/ComponentsDemo";
import { Footer } from "./components/Footer/Footer";
import { GesturePlayground } from "./components/GesturePlayground/GesturePlayground";
import { Navbar } from "./components/Navbar/Navbar";
import ThemeSelector from "./components/ThemeSelector/ThemeSelector";
import { DEFAULT_GESTURE_CONFIG } from "./features/gestures/gestureEngine";
import {
  createInitialPlaygroundState,
  playgroundReducer,
} from "./features/gestures/playgroundState";
import type {
  CommandLogEntry,
  CommandSource,
  GestureEngineConfig,
  NavigationCommand,
} from "./features/gestures/types";
import { useHandGestureController } from "./features/gestures/useHandGestureController";
import type { TriggeredGesturePayload } from "./features/gestures/useHandGestureController";

const MAX_LOG_ENTRIES = 10;

const formatCurrentTime = (): string => {
  const now = new Date();
  return now.toLocaleTimeString("pt-BR", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

/**
 * Aplicacao principal do Hand Gesture Lab baseada no ApenasTemplate
 *
 * @returns Layout completo com sensor MediaPipe, playground interativo e galeria de componentes
 */
const App = (): ReactElement => {
  const [showDesignSystem, setShowDesignSystem] = useState<boolean>(false);
  const [gestureConfig, setGestureConfig] = useState<GestureEngineConfig>(
    DEFAULT_GESTURE_CONFIG,
  );
  const [playgroundState, dispatchPlayground] = useReducer(
    playgroundReducer,
    undefined,
    createInitialPlaygroundState,
  );
  const [commandLogs, setCommandLogs] = useState<readonly CommandLogEntry[]>(
    [],
  );

  const registerCommand = useCallback(
    (
      command: NavigationCommand,
      source: CommandSource,
      gestureName: string | null,
      confidence: number | null,
    ): void => {
      dispatchPlayground({ type: "COMMAND", command });

      const nextEntry: CommandLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        command,
        source,
        gestureName,
        confidence,
        timestampLabel: formatCurrentTime(),
      };

      setCommandLogs((prev) => [nextEntry, ...prev].slice(0, MAX_LOG_ENTRIES));
    },
    [],
  );

  const handleCameraCommand = useCallback(
    (payload: TriggeredGesturePayload): void => {
      registerCommand(
        payload.command,
        "camera",
        payload.gestureName,
        payload.confidence,
      );
    },
    [registerCommand],
  );

  const handleSimulatedCommand = useCallback(
    (command: NavigationCommand, source: CommandSource): void => {
      registerCommand(command, source, null, null);
    },
    [registerCommand],
  );

  const controller = useHandGestureController({
    config: gestureConfig,
    onCommand: handleCameraCommand,
  });

  const renderLab = (): ReactElement => (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section className="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary" size="sm">
                <Hand className="w-3.5 h-3.5 mr-1" />
                Low-Res Vision Ready (1.3 MP / 480p / 240p)
              </Badge>
              <Badge variant="secondary" size="sm">
                100% Local WebAssembly
              </Badge>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight"
              data-testid="main-title"
            >
              Controle Hands-Free por Gestos da Mao
            </h1>
            <p
              className="text-sm text-base-content/75 max-w-3xl"
              data-testid="main-description"
            >
              Laboratorio pratico para comandar <strong>Cima</strong>,{" "}
              <strong>Baixo</strong>, <strong>Enter</strong> e{" "}
              <strong>Voltar</strong> usando poses estaticas resistentes a
              motion blur em webcams simples de 1.3 megapixels.
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6">
          <CameraGesturePanel
            videoRef={controller.videoRef}
            canvasRef={controller.canvasRef}
            isCameraActive={controller.isCameraActive}
            isLoadingModel={controller.isLoadingModel}
            errorMessage={controller.errorMessage}
            devices={controller.devices}
            selectedDeviceId={controller.selectedDeviceId}
            presetId={controller.presetId}
            mirrored={controller.mirrored}
            showLandmarks={controller.showLandmarks}
            activeCommand={controller.activeCommand}
            rawGestureName={controller.rawGestureName}
            rawConfidence={controller.rawConfidence}
            dwellProgress={controller.dwellProgress}
            telemetry={controller.telemetry}
            config={gestureConfig}
            onStartCamera={() => {
              void controller.startCamera();
            }}
            onStopCamera={controller.stopCamera}
            onPresetChange={controller.setPresetId}
            onDeviceChange={controller.setSelectedDeviceId}
            onMirroredChange={controller.setMirrored}
            onShowLandmarksChange={controller.setShowLandmarks}
            onConfigChange={setGestureConfig}
          />
        </div>

        <div className="lg:col-span-6">
          <GesturePlayground
            state={playgroundState}
            dispatch={dispatchPlayground}
            commandLogs={commandLogs}
            onTriggerCommand={handleSimulatedCommand}
            onClearLogs={() => setCommandLogs([])}
          />
        </div>
      </section>
    </main>
  );

  const renderDesignSystem = (): ReactElement => (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-6">
      <div className="rounded-xl border border-base-300 bg-base-100 p-6 shadow-md flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">
            Galeria de Componentes (ApenasTemplate)
          </h2>
          <p className="text-sm text-base-content/70">
            Componentes base reutilizados neste laboratorio com daisyUI v5.
          </p>
        </div>
        <Button
          variant="ghost"
          data-testid="back-to-lab-btn"
          onClick={() => setShowDesignSystem(false)}
        >
          Voltar ao Laboratorio
        </Button>
      </div>
      <ComponentsDemo />
    </main>
  );

  return (
    <div className="min-h-screen bg-base-200 flex flex-col">
      <Navbar title="Hand Gesture Lab">
        <Button
          variant="ghost"
          size="sm"
          data-testid="toggle-design-system-btn"
          onClick={() => setShowDesignSystem((prev) => !prev)}
        >
          <Layers className="w-4 h-4" />
          <span className="hidden sm:inline">
            {showDesignSystem ? "Laboratorio" : "UI Kit"}
          </span>
        </Button>
        <ThemeSelector />
      </Navbar>

      {showDesignSystem ? renderDesignSystem() : renderLab()}

      <Footer />
    </div>
  );
};

export default App;
