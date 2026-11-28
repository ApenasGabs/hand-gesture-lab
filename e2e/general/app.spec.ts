import { expect, test } from "@playwright/test";

test.describe("Hand Gesture Lab - Page Load", () => {
  test("should load the app successfully", async ({ page }) => {
    await page.goto("/");

    const title = page.getByTestId("main-title");
    await expect(title).toBeVisible();
    await expect(title).toContainText("Controle Hands-Free por Gestos da Mao");
  });

  test("should display navbar with correct title", async ({ page }) => {
    await page.goto("/");

    const navbarTitle = page.getByTestId("navbar-title");
    await expect(navbarTitle).toBeVisible();
    await expect(navbarTitle).toContainText("Hand Gesture Lab");
  });

  test("should display sensor panel and playground", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByTestId("camera-gesture-panel")).toBeVisible();
    await expect(page.getByTestId("gesture-playground-card")).toBeVisible();
    await expect(page.getByTestId("main-description")).toBeVisible();
  });

  test("should display footer", async ({ page }) => {
    await page.goto("/");

    const footer = page.locator(".footer");
    await expect(footer).toBeVisible();
    await expect(footer).toContainText(
      "Template React + TypeScript + Vite + Tailwind CSS + daisyUI",
    );
  });
});
