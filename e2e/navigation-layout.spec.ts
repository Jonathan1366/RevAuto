import { expect, test } from "@playwright/test";

test("navigation empty state stays inside the driver viewport", async ({ page }) => {
  await page.goto("/navigation");
  const layout = await page.evaluate(() => {
    const main = document.querySelector<HTMLElement>(".page-container");
    const center = document.querySelector<HTMLElement>(".command-center");
    const empty = document.querySelector<HTMLElement>(".navigation-empty-state");
    const metrics = (element: HTMLElement | null) => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        className: element.className,
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        position: style.position,
        overflow: style.overflow,
      };
    };
    return { main: metrics(main), center: metrics(center), empty: metrics(empty) };
  });

  expect(layout.main?.className).toContain("command-page");
  expect(layout.main?.height).toBeGreaterThan(400);
  expect(layout.center?.height).toBeGreaterThan(400);
  expect(layout.empty?.y).toBeGreaterThanOrEqual(0);
  expect((layout.empty?.y ?? 0) + (layout.empty?.height ?? 0)).toBeLessThanOrEqual(720);
  await expect(page.locator(".navigation-empty-state")).toBeInViewport();
});
