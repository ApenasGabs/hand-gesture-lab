# Diretrizes de Engenharia e Padrões de Código (Antigravity / Codex)

> Gerado automaticamente por `@apenasgabs/agent-standards` a partir de `agent.config.json`.
> Preset Ativo: **frontend-react** | Linguagem: **TYPESCRIPT/JAVASCRIPT**

## 1. Padrões de Funções e Sintaxe
- ❌ **NUNCA** usar `function` tradicional em arquivos de lógica/componentes.
- ✅ **SEMPRE** utilizar arrow functions (`const fn = () => {}`).

## 2. Tipagem TypeScript
- ❌ **PROIBIDO** o uso de `any` em qualquer circunstância.
- ✅ Tipar explicitamente parâmetros e retornos; usar `unknown` para valores indeterminados.
- ✅ Preferir `interface` para objetos e contratos de dados complexos.

## 3. Componentes e Estilo de UI
- ✅ Biblioteca padrão de componentes: **daisyui**.
- ✅ **OBRIGATÓRIO**: Todos os botões, campos de entrada e seletores interativos devem conter `data-testid`.

## 4. Segurança e Higiene de Código
- ❌ **XSS Proibido**: Nunca utilizar `innerHTML` sem sanitização.
- ❌ **Credenciais Proibidas**: Nunca commitar API keys, senhas ou tokens hardcoded.
- ❌ Remover `console.log` e chamadas de depuração residuais antes de finalizar.

## 5. Fluxo de Trabalho e Code Review
- Toda entrega deve atender estritamente aos requisitos da tarefa/issue e aos padrões deste documento.
- Para auditar a conformidade deste repositório, execute: `npx @apenasgabs/agent-standards review`.
