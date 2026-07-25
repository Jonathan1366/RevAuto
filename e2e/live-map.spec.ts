import { expect, test } from "@playwright/test";

test("production cockpit renders the configured live Mapbox map without demo overlays", async ({ page }) => {
  test.skip(process.env.LIVE_MAP_QA !== "true", "Run explicitly against a server using the real Mapbox environment.");
  test.setTimeout(90_000);

  await page.goto("/command-center");
  await expect(page.locator(".mapboxgl-canvas")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".map-provider-badge")).toHaveCount(0);
  await expect(page.locator(".command-stats")).toHaveCount(0);
  await expect(page.locator(".live-driver-dock")).toHaveCount(0);
  await expect(page.getByText("3D DEMO MAP", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Bengkel di sekitar", { exact: true })).toHaveCount(0);
  await expect(page.locator(".mapbox-vehicle, .mapbox-workshop, .mapbox-incident")).toHaveCount(0);

  await page.waitForTimeout(8_000);
  await expect(page.locator(".map-runtime-error")).toHaveCount(0);

  await page.getByLabel("Cari tujuan navigasi").fill("Bundaran HI");
  await expect(page.locator(".route-destination-results [role=option]").first()).toBeVisible({ timeout: 25_000 });
  await page.screenshot({ path: "/private/tmp/autorev-mapbox-live.png" });

  await page.goto("/navigation");
  const emptyNavigation = page.locator(".navigation-empty-state");
  await expect(page.getByRole("heading", { name: "Belum ada rute" })).toBeVisible();
  await expect(emptyNavigation).toBeInViewport();
  const emptyBox = await emptyNavigation.boundingBox();
  expect(emptyBox?.width).toBeGreaterThan(300);
  expect(emptyBox?.height).toBeGreaterThan(180);
  await expect(page.getByRole("link", { name: "Rencanakan rute" })).toHaveAttribute("href", "/command-center");
  await expect(page.locator(".mapboxgl-canvas")).toBeVisible();
  await emptyNavigation.screenshot({ path: "/private/tmp/autorev-navigation-empty-card.png" });
  await page.screenshot({ path: "/private/tmp/autorev-navigation-empty.png" });
});

test("live route guidance has a clean blue route and collision-free cockpit HUD", async ({ page }) => {
  test.skip(process.env.LIVE_MAP_QA !== "true", "Run explicitly against a server using the real Mapbox environment.");
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.addInitScript((directionsResponse) => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/search/searchbox/v1/forward")) {
        return Promise.resolve(new Response(JSON.stringify({ features: [] }), { status: 200, headers: { "content-type": "application/json" } }));
      }
      if (url.includes("/directions/v5/mapbox/driving-traffic/")) {
        return Promise.resolve(new Response(JSON.stringify(directionsResponse), { status: 200, headers: { "content-type": "application/json" } }));
      }
      return originalFetch(input, init);
    };
  }, {
    code: "Ok",
    routes: [{
      distance: 7_500,
      duration: 900,
      duration_typical: 1_080,
      geometry: { type: "LineString", coordinates: [[106.8216, -6.1952], [106.814, -6.188], [106.804, -6.182], [106.793, -6.177], [106.7904, -6.1774]] },
      legs: [{
        steps: [
          { distance: 2_300, duration: 260, name: "Jalan Teluk Betung", maneuver: { instruction: "Belok kanan ke Jalan Teluk Betung", type: "turn", modifier: "right", location: [106.8216, -6.1952] }, intersections: [] },
          { distance: 5_200, duration: 640, name: "Jalan Letjen S. Parman", maneuver: { instruction: "Lanjutkan menuju Central Park Mall", type: "continue", modifier: "straight", location: [106.804, -6.182] }, intersections: [] },
        ],
        annotation: { congestion: ["moderate", "moderate", "low", "low"], closure: [] },
        incidents: [],
      }],
    }, {
      distance: 8_100,
      duration: 990,
      duration_typical: 1_120,
      geometry: { type: "LineString", coordinates: [[106.8216, -6.1952], [106.812, -6.193], [106.801, -6.187], [106.7904, -6.1774]] },
      legs: [{
        steps: [
          { distance: 3_000, duration: 360, name: "Jalan Kebon Kacang", maneuver: { instruction: "Lanjutkan ke Jalan Kebon Kacang", type: "continue", modifier: "straight", location: [106.8216, -6.1952] }, intersections: [] },
          { distance: 5_100, duration: 630, name: "Jalan Letjen S. Parman", maneuver: { instruction: "Belok kiri menuju Central Park Mall", type: "turn", modifier: "left", location: [106.801, -6.187] }, intersections: [] },
        ],
        annotation: { congestion: ["low", "moderate", "moderate"], closure: [] },
        incidents: [],
      }],
    }, {
      distance: 8_650,
      duration: 1_080,
      duration_typical: 1_180,
      geometry: { type: "LineString", coordinates: [[106.8216, -6.1952], [106.817, -6.181], [106.801, -6.174], [106.7904, -6.1774]] },
      legs: [{
        steps: [
          { distance: 4_200, duration: 500, name: "Jalan KH Mas Mansyur", maneuver: { instruction: "Belok kiri ke Jalan KH Mas Mansyur", type: "turn", modifier: "left", location: [106.8216, -6.1952] }, intersections: [] },
          { distance: 4_450, duration: 580, name: "Jalan Tomang Raya", maneuver: { instruction: "Lanjutkan menuju Central Park Mall", type: "continue", modifier: "straight", location: [106.801, -6.174] }, intersections: [] },
        ],
        annotation: { congestion: ["moderate", "heavy", "moderate"], closure: [] },
        incidents: [],
      }],
    }],
  });
  await page.goto("/command-center");
  await expect(page.locator(".mapboxgl-canvas")).toBeVisible({ timeout: 20_000 });

  await page.getByLabel("Cari tujuan navigasi").fill("Central Park");
  await page.getByRole("option", { name: /Central Park Mall/ }).click();
  await page.getByLabel("Lokasi awal navigasi").fill("Grand Indonesia");
  await page.getByRole("option", { name: /Grand Indonesia/ }).click();
  await page.getByRole("button", { name: "Mulai rute" }).click();
  await expect(page.locator(".route-choice-panel")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("radio")).toHaveCount(3);
  await page.getByRole("radio").nth(1).click();
  await expect(page.getByRole("radio").nth(1)).toHaveAttribute("aria-checked", "true");
  await page.screenshot({ path: "/private/tmp/autorev-route-choices.png" });
  await page.getByRole("link", { name: "Pratinjau" }).click();
  await expect(page).toHaveURL(/\/navigation$/);
  await expect(page.getByRole("button", { name: /Akhiri navigasi/ })).toBeVisible();
  await expect(page.locator(".command-top-panel")).toHaveCount(0);

  const instruction = await page.locator(".nav-instruction").boundingBox();
  const summary = await page.locator(".nav-trip-summary").boundingBox();
  const speed = await page.locator(".nav-speed-readout").boundingBox();
  const controls = await page.locator(".nav-controls").boundingBox();
  expect(instruction).not.toBeNull();
  expect(summary).not.toBeNull();
  expect(speed).not.toBeNull();
  expect(controls).not.toBeNull();
  expect(summary?.width ?? 0).toBeLessThanOrEqual((instruction?.width ?? 0) + 1);
  expect((speed?.y ?? 0) + (speed?.height ?? 0)).toBeLessThanOrEqual((controls?.y ?? 0) + 2);

  await page.waitForTimeout(6_000);
  await expect(page.locator(".map-runtime-error")).toHaveCount(0);
  await page.screenshot({ path: "/private/tmp/autorev-navigation-polished.png" });
});
