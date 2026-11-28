import { expect, test } from "@playwright/test";

test.describe("Calibration & UI Kit Controls", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display calibration sliders and checkboxes", async ({ page }) => {
    await expect(page.getByTestId("dwell-range-input")).toBeVisible();
    await expect(page.getByTestId("confidence-range-input")).toBeVisible();
    await expect(page.getByTestId("repeat-range-input")).toBeVisible();
    await expect(page.getByTestId("mirror-video-checkbox")).toBeChecked();
  });

  test("should switch to UI Kit gallery and return to lab", async ({ page }) => {
    await page.getByTestId("toggle-design-system-btn").click();
    await expect(page.getByTestId("back-to-lab-btn")).toBeVisible();

    await page.getByTestId("back-to-lab-btn").click();
    await expect(page.getByTestId("camera-gesture-panel")).toBeVisible();
  });
});
