import { expect, test } from "@playwright/test";

const directionsResponse = {
  code: "Ok",
  routes: [
    {
      distance: 4_100,
      duration: 660,
      duration_typical: 720,
      geometry: {
        type: "LineString",
        coordinates: [[106.8216, -6.1952], [106.807, -6.188], [106.7904, -6.1774]],
      },
      legs: [{
        steps: [{
          distance: 4_100,
          duration: 660,
          name: "Jalan Tomang Raya",
          maneuver: {
            instruction: "Lanjutkan menuju Central Park Mall",
            type: "continue",
            modifier: "straight",
            location: [106.8216, -6.1952],
          },
          intersections: [],
        }],
        annotation: { congestion: ["moderate", "low"], closure: [] },
        incidents: [],
      }],
    },
    {
      distance: 4_500,
      duration: 720,
      duration_typical: 800,
      geometry: {
        type: "LineString",
        coordinates: [[106.8216, -6.1952], [106.814, -6.184], [106.7904, -6.1774]],
      },
      legs: [{
        steps: [{
          distance: 4_500,
          duration: 720,
          name: "Jalan S. Parman",
          maneuver: {
            instruction: "Ambil alternatif menuju Central Park Mall",
            type: "continue",
            modifier: "straight",
            location: [106.8216, -6.1952],
          },
          intersections: [],
        }],
        annotation: { congestion: ["heavy", "moderate"], closure: [] },
        incidents: [],
      }],
    },
  ],
};

test("command overlays stay centered through sidebar and viewport changes", async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript((response) => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/search/searchbox/v1/forward")) {
        return Promise.resolve(new Response(JSON.stringify({ features: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }));
      }
      if (url.includes("/directions/v5/mapbox/driving-traffic/")) {
        return new Promise((resolve) => {
          window.setTimeout(() => {
            resolve(new Response(JSON.stringify(response), {
              status: 200,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            }));
          }, 650);
        });
      }
      return originalFetch(input, init);
    };
  }, directionsResponse);

  await page.setViewportSize({ width: 2048, height: 1228 });
  await page.goto("/command-center", { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByLabel("Cari tujuan navigasi").fill("Central Park");
  await page.getByRole("option", { name: /^Central Park Mall / }).first().click();
  await expect(page.getByLabel("Lokasi awal navigasi")).toBeVisible();
  await page.getByLabel("Lokasi awal navigasi").fill("Grand Indonesia");
  await page.getByRole("option", { name: /^Grand Indonesia / }).first().click();
  await expect(page.locator(".place-preview-card")).toBeVisible();
  await page.screenshot({
    path: "/private/tmp/revauto-place-preview.png",
    animations: "disabled",
    timeout: 30_000,
  });
  await page.getByRole("button", { name: "Mulai rute" }).click();
  await expect(page.locator(".route-calculation-card")).toBeVisible();
  await page.screenshot({
    path: "/private/tmp/revauto-route-calculating.png",
    animations: "disabled",
    timeout: 30_000,
  });
  await expect(page.locator(".route-choice-panel")).toBeVisible();

  const assertCentered = async () => {
    const result = await page.evaluate(() => {
      const workArea = document.querySelector<HTMLElement>(".command-center")?.getBoundingClientRect();
      const anchor = document.querySelector<HTMLElement>(".route-choice-anchor")?.getBoundingClientRect();
      const safeLeft = workArea?.left ?? 0;
      const safeCenter = workArea ? workArea.left + workArea.width / 2 : 0;
      const panels = [".command-top-panel", ".route-choice-panel"].map((selector) => {
        const rect = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        if (!rect || !workArea) return null;
        return {
          selector,
          centerDelta: Math.abs((rect.left + rect.width / 2) - safeCenter),
          leftOverflow: Math.max(0, safeLeft - rect.left),
          rightOverflow: Math.max(0, rect.right - workArea.right),
        };
      });
      return {
        width: workArea?.width ?? 0,
        anchorDelta: anchor && workArea
          ? Math.abs((anchor.left + anchor.width / 2) - safeCenter)
          : 99,
        panels,
      };
    });
    expect(result.width).toBeGreaterThan(600);
    expect(result.anchorDelta).toBeLessThanOrEqual(1);
    for (const panel of result.panels) {
      expect(panel).not.toBeNull();
      expect(panel?.centerDelta ?? 99).toBeLessThanOrEqual(2);
      expect(panel?.leftOverflow ?? 99).toBeLessThanOrEqual(1);
      expect(panel?.rightOverflow ?? 99).toBeLessThanOrEqual(1);
    }
  };

  await assertCentered();
  await page.screenshot({
    path: "/private/tmp/revauto-command-centered-wide.png",
    animations: "disabled",
    timeout: 30_000,
  });
  for (let cycle = 0; cycle < 4; cycle += 1) {
    const label = cycle % 2 === 0 ? "Ciutkan sidebar" : "Buka sidebar";
    await page.getByRole("button", { name: label }).click();
    await page.waitForTimeout(120);
    await assertCentered();
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(150);
  await assertCentered();
  await page.screenshot({
    path: "/private/tmp/revauto-command-centered-final.png",
    animations: "disabled",
    timeout: 30_000,
  });
});
