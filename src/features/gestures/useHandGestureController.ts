import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  createInitialGestureState,
  DEFAULT_GESTURE_CONFIG,
  processGestureFrame,
  RESOLUTION_PRESETS,
} from "./gestureEngine";
import { drawHandLandmarks } from "./landmarkRenderer";
import type {
  CameraTelemetry,
  GestureEngineConfig,
  GestureEngineState,
  NavigationCommand,
  ResolutionPresetId,
} from "./types";

const LOCAL_WASM_BASE = "/mediapipe/wasm";
const CDN_WASM_FALLBACK =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const GESTURE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const MIN_INFERENCE_INTERVAL_MS = 38;

export interface CameraDeviceOption {
  deviceId: string;
  label: string;
}

export interface TriggeredGesturePayload {
  command: NavigationCommand;
  gestureName: string | null;
  confidence: number;
}

export interface UseHandGestureControllerOptions {
  config: GestureEngineConfig;
  onCommand: (payload: TriggeredGesturePayload) => void;
}

export interface UseHandGestureControllerReturn {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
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
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  setPresetId: (nextPreset: ResolutionPresetId) => void;
  setSelectedDeviceId: (deviceId: string) => void;
  setMirrored: (value: boolean) => void;
  setShowLandmarks: (value: boolean) => void;
}

const INITIAL_TELEMETRY: CameraTelemetry = {
  fps: 0,
  inferenceMs: 0,
  actualWidth: 0,
  actualHeight: 0,
  delegate: "IDLE",
};

const createRecognizerWithFallback = async (): Promise<{
  recognizer: GestureRecognizer;
  delegate: "GPU" | "CPU";
}> => {
  let visionFileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;
  try {
    visionFileset = await FilesetResolver.forVisionTasks(LOCAL_WASM_BASE);
  } catch (localError) {
    if (localError instanceof Error) {
      visionFileset = await FilesetResolver.forVisionTasks(CDN_WASM_FALLBACK);
    } else {
      visionFileset = await FilesetResolver.forVisionTasks(CDN_WASM_FALLBACK);
    }
  }

  try {
    const gpuRecognizer = await GestureRecognizer.createFromOptions(
      visionFileset,
      {
        baseOptions: {
          modelAssetPath: GESTURE_MODEL_URL,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
      },
    );
    return { recognizer: gpuRecognizer, delegate: "GPU" };
  } catch (gpuError) {
    const cpuRecognizer = await GestureRecognizer.createFromOptions(
      visionFileset,
      {
        baseOptions: {
          modelAssetPath: GESTURE_MODEL_URL,
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
      },
    );
    if (gpuError instanceof Error) {
      return { recognizer: cpuRecognizer, delegate: "CPU" };
    }
    return { recognizer: cpuRecognizer, delegate: "CPU" };
  }
};

/**
 * Hook responsavel por gerenciar captura WebRTC em baixa resolucao, inferencia MediaPipe
 * e estabilizacao temporal dos gestos de navegacao
 *
 * @param options - Configuracoes de sensibilidade e callback de disparo
 * @returns Referencias de video/canvas, telemetria e acoes de controle da camera
 */
export const useHandGestureController = ({
  config = DEFAULT_GESTURE_CONFIG,
  onCommand,
}: UseHandGestureControllerOptions): UseHandGestureControllerReturn => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognizerRef = useRef<GestureRecognizer | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const engineStateRef = useRef<GestureEngineState>(
    createInitialGestureState(),
  );
  const configRef = useRef<GestureEngineConfig>(config);
  const onCommandRef = useRef<(payload: TriggeredGesturePayload) => void>(
    onCommand,
  );
  const showLandmarksRef = useRef<boolean>(true);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastInferenceAtRef = useRef<number>(0);
  const fpsCounterRef = useRef<{ frames: number; windowStartMs: number }>({
    frames: 0,
    windowStartMs: 0,
  });

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [isLoadingModel, setIsLoadingModel] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [presetId, setPresetId] = useState<ResolutionPresetId>("vga");
  const [mirrored, setMirrored] = useState<boolean>(true);
  const [showLandmarks, setShowLandmarks] = useState<boolean>(true);
  const [activeCommand, setActiveCommand] = useState<NavigationCommand | null>(
    null,
  );
  const [rawGestureName, setRawGestureName] = useState<string | null>(null);
  const [rawConfidence, setRawConfidence] = useState<number>(0);
  const [dwellProgress, setDwellProgress] = useState<number>(0);
  const [telemetry, setTelemetry] = useState<CameraTelemetry>(INITIAL_TELEMETRY);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    showLandmarksRef.current = showLandmarks;
    if (!showLandmarks && canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        ctx.clearRect(
          0,
          0,
          canvasRef.current.width,
          canvasRef.current.height,
        );
      }
    }
  }, [showLandmarks]);

  const refreshDevices = useCallback(async (): Promise<void> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      return;
    }
    try {
      const mediaDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = mediaDevices
        .filter((item) => item.kind === "videoinput")
        .map((item, idx) => ({
          deviceId: item.deviceId,
          label: item.label || `Camera ${idx + 1}`,
        }));
      setDevices(videoInputs);
    } catch (err) {
      if (err instanceof Error) {
        setDevices([]);
      }
    }
  }, []);

  const stopStreamOnly = useCallback((): void => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        ctx.clearRect(
          0,
          0,
          canvasRef.current.width,
          canvasRef.current.height,
        );
      }
    }
  }, []);

  const stopCamera = useCallback((): void => {
    stopStreamOnly();
    engineStateRef.current = createInitialGestureState();
    setIsCameraActive(false);
    setActiveCommand(null);
    setRawGestureName(null);
    setRawConfidence(0);
    setDwellProgress(0);
    setTelemetry((prev) => ({
      ...prev,
      fps: 0,
      inferenceMs: 0,
    }));
  }, [stopStreamOnly]);

  const runDetectionLoop = useCallback((): void => {
    const step = (): void => {
      const video = videoRef.current;
      const recognizer = recognizerRef.current;

      if (!video || !recognizer || video.readyState < 2) {
        rafIdRef.current = requestAnimationFrame(step);
        return;
      }

      const now = performance.now();
      const elapsedSinceLastInference = now - lastInferenceAtRef.current;

      if (
        video.currentTime !== lastVideoTimeRef.current &&
        elapsedSinceLastInference >= MIN_INFERENCE_INTERVAL_MS
      ) {
        lastVideoTimeRef.current = video.currentTime;
        lastInferenceAtRef.current = now;

        const t0 = performance.now();
        const recognition = recognizer.recognizeForVideo(video, t0);
        const inferenceDurationMs = Math.round(performance.now() - t0);

        const topGesture = recognition.gestures[0]?.[0];
        const topHandedness = recognition.handedness[0]?.[0];
        const gestureCategory = topGesture ? topGesture.categoryName : null;
        const gestureScore = topGesture ? topGesture.score : 0;

        const engineOutput = processGestureFrame(
          engineStateRef.current,
          {
            gestureName: gestureCategory,
            confidence: gestureScore,
            timestampMs: now,
            handedness: topHandedness ? topHandedness.categoryName : null,
          },
          configRef.current,
        );

        engineStateRef.current = engineOutput.nextState;
        setActiveCommand(engineOutput.activeCommand);
        setDwellProgress(engineOutput.dwellProgress);
        setRawGestureName(gestureCategory);
        setRawConfidence(gestureScore);

        if (engineOutput.triggeredCommand !== null) {
          onCommandRef.current({
            command: engineOutput.triggeredCommand,
            gestureName: gestureCategory,
            confidence: gestureScore,
          });
        }

        const canvas = canvasRef.current;
        if (canvas) {
          if (
            canvas.width !== video.videoWidth ||
            canvas.height !== video.videoHeight
          ) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            if (showLandmarksRef.current && recognition.landmarks.length > 0) {
              drawHandLandmarks(
                ctx,
                canvas.width,
                canvas.height,
                recognition.landmarks,
              );
            } else {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
          }
        }

        if (fpsCounterRef.current.windowStartMs === 0) {
          fpsCounterRef.current.windowStartMs = now;
        }
        fpsCounterRef.current.frames += 1;
        const windowElapsed = now - fpsCounterRef.current.windowStartMs;
        if (windowElapsed >= 500) {
          const calculatedFps = Math.round(
            (fpsCounterRef.current.frames * 1000) / windowElapsed,
          );
          fpsCounterRef.current = { frames: 0, windowStartMs: now };
          setTelemetry((prev) => ({
            ...prev,
            fps: calculatedFps,
            inferenceMs: inferenceDurationMs,
            actualWidth: video.videoWidth,
            actualHeight: video.videoHeight,
          }));
        }
      }

      rafIdRef.current = requestAnimationFrame(step);
    };

    rafIdRef.current = requestAnimationFrame(step);
  }, []);

  const startCameraWithOptions = useCallback(
    async (
      targetPresetId: ResolutionPresetId,
      targetDeviceId: string,
    ): Promise<void> => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMessage(
          "Seu navegador nao disponibiliza captura WebRTC (getUserMedia). Utilize HTTPS ou localhost.",
        );
        return;
      }

      setErrorMessage(null);
      setIsLoadingModel(true);
      stopStreamOnly();

      try {
        let activeDelegate: "GPU" | "CPU" =
          telemetry.delegate === "CPU" ? "CPU" : "GPU";

        if (!recognizerRef.current) {
          const created = await createRecognizerWithFallback();
          recognizerRef.current = created.recognizer;
          activeDelegate = created.delegate;
        }

        const preset =
          RESOLUTION_PRESETS.find((item) => item.id === targetPresetId) ??
          RESOLUTION_PRESETS[1];

        const videoConstraints: MediaTrackConstraints = {
          width: { ideal: preset.width },
          height: { ideal: preset.height },
          frameRate: { ideal: 30, max: 30 },
          ...(targetDeviceId
            ? { deviceId: { exact: targetDeviceId } }
            : { facingMode: "user" }),
        };

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        streamRef.current = mediaStream;
        await refreshDevices();

        const videoElement = videoRef.current;
        if (videoElement) {
          videoElement.srcObject = mediaStream;
          await videoElement.play();
          setTelemetry({
            fps: 0,
            inferenceMs: 0,
            actualWidth: videoElement.videoWidth || preset.width,
            actualHeight: videoElement.videoHeight || preset.height,
            delegate: activeDelegate,
          });
        }

        engineStateRef.current = createInitialGestureState();
        lastVideoTimeRef.current = -1;
        fpsCounterRef.current = { frames: 0, windowStartMs: 0 };
        setIsCameraActive(true);
        setIsLoadingModel(false);
        runDetectionLoop();
      } catch (err) {
        stopStreamOnly();
        setIsCameraActive(false);
        setIsLoadingModel(false);
        const detail =
          err instanceof Error
            ? err.message
            : "Falha desconhecida ao acessar a camera ou carregar o MediaPipe.";
        setErrorMessage(
          `Nao foi possivel iniciar a camera (${detail}). Voce ainda pode testar todo o fluxo pelo Simulador ou Teclado ao lado.`,
        );
      }
    },
    [refreshDevices, runDetectionLoop, stopStreamOnly, telemetry.delegate],
  );

  const startCamera = useCallback(async (): Promise<void> => {
    await startCameraWithOptions(presetId, selectedDeviceId);
  }, [presetId, selectedDeviceId, startCameraWithOptions]);

  const handlePresetChange = useCallback(
    (nextPreset: ResolutionPresetId): void => {
      setPresetId(nextPreset);
      if (isCameraActive) {
        void startCameraWithOptions(nextPreset, selectedDeviceId);
      }
    },
    [isCameraActive, selectedDeviceId, startCameraWithOptions],
  );

  const handleDeviceChange = useCallback(
    (nextDeviceId: string): void => {
      setSelectedDeviceId(nextDeviceId);
      if (isCameraActive) {
        void startCameraWithOptions(presetId, nextDeviceId);
      }
    },
    [isCameraActive, presetId, startCameraWithOptions],
  );

  useEffect(() => {
    let isMounted = true;
    const syncVideoInputs = (): void => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return;
      }
      navigator.mediaDevices
        .enumerateDevices()
        .then((mediaDevices) => {
          if (!isMounted) {
            return;
          }
          const videoInputs = mediaDevices
            .filter((item) => item.kind === "videoinput")
            .map((item, idx) => ({
              deviceId: item.deviceId,
              label: item.label || `Camera ${idx + 1}`,
            }));
          setDevices(videoInputs);
        })
        .catch((err: unknown) => {
          if (isMounted && err instanceof Error) {
            setDevices([]);
          }
        });
    };

    syncVideoInputs();
    if (
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.addEventListener === "function"
    ) {
      navigator.mediaDevices.addEventListener("devicechange", syncVideoInputs);
    }

    return () => {
      isMounted = false;
      if (
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.removeEventListener === "function"
      ) {
        navigator.mediaDevices.removeEventListener(
          "devicechange",
          syncVideoInputs,
        );
      }
      stopStreamOnly();
      if (recognizerRef.current) {
        recognizerRef.current.close();
        recognizerRef.current = null;
      }
    };
  }, [stopStreamOnly]);

  return {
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
    startCamera,
    stopCamera,
    setPresetId: handlePresetChange,
    setSelectedDeviceId: handleDeviceChange,
    setMirrored,
    setShowLandmarks,
  };
};
