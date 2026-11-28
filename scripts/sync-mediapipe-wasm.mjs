import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(currentDir, "..");
const sourceWasmDir = resolve(
  rootDir,
  "node_modules",
  "@mediapipe",
  "tasks-vision",
  "wasm",
);
const targetWasmDir = resolve(rootDir, "public", "mediapipe", "wasm");

const syncMediaPipeWasm = () => {
  if (!existsSync(sourceWasmDir)) {
    process.stdout.write(
      "[mediapipe-wasm] Diretorio de origem ausente em node_modules; fallback CDN sera utilizado.\n",
    );
    return;
  }

  mkdirSync(targetWasmDir, { recursive: true });
  cpSync(sourceWasmDir, targetWasmDir, { recursive: true });
  process.stdout.write(
    "[mediapipe-wasm] Runtime WebAssembly sincronizado em public/mediapipe/wasm.\n",
  );
};

syncMediaPipeWasm();
