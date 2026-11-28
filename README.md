# Hand Gesture Lab

Laboratorio Web construido sobre o [`ApenasGabs/ApenasTemplate`](https://github.com/ApenasGabs/ApenasTemplate) (React 19, TypeScript, Vite 7, Tailwind CSS v4 e daisyUI v5) para testar na pratica o controle de navegacao basica (**Cima**, **Baixo**, **Enter** e **Voltar**) com as maos usando webcams simples de baixa resolucao (ex: **1.3 Megapixels** operando em `640x480` ou `320x240`).

## Por que funciona bem em cameras de 1.3 MP?

Redes neurais modernas como o **Google MediaPipe Tasks Vision (`GestureRecognizer`)** redimensionam cada quadro internamente para `192x192` / `224x224` pixels. Capturar a camera em **640x480 (0.3 MP)** ou **320x240 (0.08 MP)** reduz o uso de CPU, mantem taxa de quadros alta (~30 FPS) e minimiza latencia (~15–30 ms).

Para evitar erros causados por *motion blur* em sensores antigos ou iluminacao domestica, o projeto utiliza **poses estaticas sustentadas (Dwell Time)** em vez de *swipes* rapidos:

| Comando | Pose da Mao | Categoria MediaPipe | Comportamento |
| :--- | :--- | :--- | :--- |
| **Cima (`UP`)** | Polegar para cima | `Thumb_Up` | Dwell + Auto-repeat continuo |
| **Baixo (`DOWN`)** | Polegar para baixo | `Thumb_Down` | Dwell + Auto-repeat continuo |
| **Enter (`ENTER`)** | Sinal de V ou Punho fechado | `Victory` / `Closed_Fist` | Dwell + Trava unica (anti-duplo-clique) |
| **Voltar (`BACK`)** | Mao aberta frontal | `Open_Palm` | Dwell + Trava unica + Cooldown |

## Stack e Padroes

- **Frontend**: React 19 + TypeScript + Vite 7
- **Visao Computacional**: `@mediapipe/tasks-vision` (100% local via WebAssembly, com fallback automatico `GPU` -> `CPU`)
- **Design System**: Componentes base do `ApenasTemplate` + Tailwind CSS v4 + daisyUI v5 + `lucide-react`
- **Qualidade & Governanca**: ESLint 9, Vitest 4 + Testing Library, Playwright e `@apenasgabs/agent-standards`

## Como Executar

```bash
# Instalar dependencias
npm install

# Rodar servidor de desenvolvimento (sincroniza o runtime WASM automaticamente)
npm run dev

# Executar lint, typecheck, testes unitarios e build de producao
npm run lint
npm run test:run
npm run build

# Executar auditoria de padroes e aderencia a spec
npm run standards:review
```
