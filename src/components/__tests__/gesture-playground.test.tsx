import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../../App";

describe("Hand Gesture Lab App & Playground", () => {
  it("renderiza o painel do sensor e o menu principal do playground", () => {
    render(<App />);
    expect(screen.getByTestId("main-title")).toHaveTextContent(
      "Controle Hands-Free por Gestos da Mao",
    );
    expect(screen.getByTestId("camera-gesture-panel")).toBeInTheDocument();
    expect(screen.getByTestId("playground-screen-menu")).toBeInTheDocument();
  });

  it("navega com Cima/Baixo, entra em sub-tela com Enter e retorna com Voltar", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sim-btn-down"));
    fireEvent.click(screen.getByTestId("sim-btn-enter"));

    expect(screen.getByTestId("playground-screen-player")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("sim-btn-back"));
    expect(screen.getByTestId("playground-screen-menu")).toBeInTheDocument();
    expect(screen.getByTestId("command-log-list")).toBeInTheDocument();
  });

  it("suporta fallback de teclado (ArrowDown, Enter e Escape)", () => {
    render(<App />);

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByTestId("playground-screen-reader")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(screen.getByText(/Linha 2\/6/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByTestId("playground-screen-menu")).toBeInTheDocument();
  });

  it("atualiza calibracao de sensibilidade e exibe/limpa historico/log em tempo real dos comandos disparados", () => {
    render(<App />);

    const dwellSlider = screen.getByTestId(
      "dwell-range-input",
    ) as HTMLInputElement;
    const confidenceSlider = screen.getByTestId(
      "confidence-range-input",
    ) as HTMLInputElement;

    fireEvent.change(dwellSlider, { target: { value: "420" } });
    fireEvent.change(confidenceSlider, { target: { value: "80" } });
    expect(screen.getByText("420 ms")).toBeInTheDocument();
    expect(screen.getByText("80%")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("sim-btn-up"));
    expect(screen.getByTestId("command-log-list")).toHaveTextContent("Cima");

    fireEvent.click(screen.getByTestId("clear-command-logs-btn"));
    expect(screen.getByTestId("empty-logs-message")).toBeInTheDocument();
  });
});
