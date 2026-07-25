import { expect, test } from "@playwright/test";

test("live map uses a boot screen and reveals the final cockpit without entrance motion", async ({ page }) => {
  test.skip(process.env.LIVE_MAP_QA !== "true", "Run explicitly against the configured live Mapbox environment.");
  test.setTimeout(90_000);

  let delayedStyle = false;
  await page.route("**/styles/v1/**", async (route) => {
    if (!delayedStyle) {
      delayedStyle = true;
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    await route.continue();
  });

  await page.goto("/command-center", { waitUntil: "domcontentloaded" });
  const loader = page.locator(".revauto-map-loader");
  await expect(loader).toBeVisible({ timeout: 5_000 });
  await expect(loader.getByText("RevAuto")).toBeVisible();
  await expect(loader.locator(".brand-mark")).toHaveCount(0);
  await expect(loader.locator(".revauto-map-loader-dots i")).toHaveCount(3);
  await expect(loader).toHaveCount(0, { timeout: 25_000 });
  await expect(page.locator(".mapboxgl-canvas")).toBeVisible();
  await expect(page.locator(".command-top-panel")).toBeVisible();

  const presentation = await page.locator(".map-surface").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      opacity: style.opacity,
      transform: style.transform,
      clipPath: style.clipPath,
      transitionDuration: style.transitionDuration,
      animationName: style.animationName,
    };
  });
  expect(presentation).toEqual({
    opacity: "1",
    transform: "none",
    clipPath: "none",
    transitionDuration: "0s",
    animationName: "none",
  });
});
