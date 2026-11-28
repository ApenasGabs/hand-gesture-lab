import { expect, test } from "@playwright/test";

test.describe("Gesture Navigation Playground", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display all 4 static pose cards and resolution presets", async ({
    page,
  }) => {
    await expect(page.getByTestId("pose-card-up")).toBeVisible();
    await expect(page.getByTestId("pose-card-down")).toBeVisible();
    await expect(page.getByTestId("pose-card-enter")).toBeVisible();
    await expect(page.getByTestId("pose-card-back")).toBeVisible();
    await expect(page.getByTestId("resolution-preset-select")).toHaveValue(
      "vga",
    );
  });

  test("should navigate menu with Down/Enter and return with Back", async ({
    page,
  }) => {
    await page.getByTestId("sim-btn-down").click();
    await page.getByTestId("sim-btn-enter").click();
    await expect(page.getByTestId("playground-screen-player")).toBeVisible();

    await page.getByTestId("sim-btn-back").click();
    await expect(page.getByTestId("playground-screen-menu")).toBeVisible();
  });
});
