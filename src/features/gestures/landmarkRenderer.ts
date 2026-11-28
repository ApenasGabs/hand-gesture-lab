import type { Point2D } from "./types";

const HAND_CONNECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
];

const FINGERTIP_INDICES = new Set<number>([4, 8, 12, 16, 20]);

/**
 * Desenha os 21 landmarks e conexoes anatomicas da mao sobre um elemento canvas
 *
 * @param ctx - Contexto 2D do canvas
 * @param width - Largura do canvas em pixels
 * @param height - Altura do canvas em pixels
 * @param hands - Lista de maos contendo os 21 pontos normalizados (0..1)
 */
export const drawHandLandmarks = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  hands: readonly (readonly Point2D[])[],
): void => {
  ctx.clearRect(0, 0, width, height);

  for (const landmarks of hands) {
    if (landmarks.length < 21) {
      continue;
    }

    ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
    ctx.lineWidth = 2.5;

    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const start = landmarks[startIdx];
      const end = landmarks[endIdx];
      if (!start || !end) {
        continue;
      }

      ctx.beginPath();
      ctx.moveTo(start.x * width, start.y * height);
      ctx.lineTo(end.x * width, end.y * height);
      ctx.stroke();
    }

    landmarks.forEach((point, index) => {
      const x = point.x * width;
      const y = point.y * height;
      const isTip = FINGERTIP_INDICES.has(index);

      ctx.beginPath();
      ctx.arc(x, y, isTip ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = isTip ? "rgba(244, 114, 182, 0.95)" : "rgba(255, 255, 255, 0.95)";
      ctx.fill();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }
};
