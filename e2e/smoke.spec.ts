import { expect, test } from "@playwright/test";

test("owner can open the fleet command dashboard", async ({ page }) => {
  test.setTimeout(30_000);
  await page.goto("/login");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/dashboard/, { timeout: 15_000 });
  await expect(page.getByText("Selamat datang.")).toBeVisible();
});

test("driver can search Jakarta destinations and build a route", async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript((directionsResponse) => {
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
        return Promise.resolve(new Response(JSON.stringify(directionsResponse), {
          status: 200,
          headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
        }));
      }
      return originalFetch(input, init);
    };
  }, {
        code: "Ok",
        routes: [{
          distance: 7_400,
          duration: 1_080,
          duration_typical: 960,
          geometry: { type: "LineString", coordinates: [[106.805, -6.205], [106.81, -6.197], [106.816, -6.168]] },
          legs: [{
            steps: [{ distance: 7_400, duration: 1_080, name: "Jl. Kyai Tapa", maneuver: { instruction: "Lanjutkan ke Jl. Kyai Tapa", type: "continue", modifier: "straight", location: [106.805, -6.205] }, intersections: [] }],
            annotation: { congestion: ["moderate", "low"], closure: [] },
            incidents: [],
          }],
        }],
  });
  await page.goto("/command-center");
  await page.getByLabel("Cari tujuan navigasi").fill("Central Park");
  await page.getByRole("option", { name: /^Central Park Mall / }).first().click();
  await page.getByLabel("Lokasi awal navigasi").fill("Grand Indonesia");
  await page.getByRole("option", { name: /^Grand Indonesia / }).first().click();
  await page.getByRole("button", { name: "Mulai rute" }).click();
  await expect(page.locator(".route-choice-panel").getByText(/7[,.]4 km/).first()).toBeVisible();
  const navigationButton = page.getByRole("button", { name: "Pratinjau" });
  await page.waitForTimeout(1_200);
  await navigationButton.click();
  await expect(page).toHaveURL(/\/navigation(?:\?.*)?$/, { timeout: 20_000 });
  await expect(page.getByRole("button", { name: /Akhiri navigasi/ })).toBeVisible();
  await expect(page.locator(".nav-trip-summary")).toBeVisible();
  await expect(page.getByText("NAVIGASI", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Akhiri navigasi/ }).click();
  await expect(page).toHaveURL(/\/command-center$/, { timeout: 15_000 });
  await expect(page.locator(".navigation-empty-state")).toHaveCount(0);
});

test("driver can route Grand Indonesia to Central Park and start GPS guidance", async ({ page, context }) => {
  test.setTimeout(90_000);
  const applicationOrigin = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000").origin;
  await context.grantPermissions(["geolocation"], { origin: applicationOrigin });
  await context.setGeolocation({ longitude: 106.8205, latitude: -6.1951, accuracy: 12 });
  await page.addInitScript((directionsResponse) => {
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
        return Promise.resolve(new Response(JSON.stringify(directionsResponse), {
          status: 200,
          headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
        }));
      }
      return originalFetch(input, init);
    };
  }, {
    code: "Ok",
    routes: [{
      distance: 5_800,
      duration: 1_020,
      duration_typical: 900,
      geometry: { type: "LineString", coordinates: [[106.8205, -6.1951], [106.807, -6.188], [106.7904, -6.1774]] },
      legs: [{
        steps: [
          { distance: 2_600, duration: 420, name: "Jl. M.H. Thamrin", maneuver: { instruction: "Belok kiri ke Jl. Kebon Kacang", type: "turn", modifier: "left", location: [106.8205, -6.1951] }, intersections: [{ lanes: [{ valid: true, indications: ["left"] }, { valid: false, indications: ["straight"] }] }] },
          { distance: 3_200, duration: 600, name: "Jl. Letjen S. Parman", maneuver: { instruction: "Lanjutkan menuju Central Park", type: "continue", modifier: "straight", location: [106.807, -6.188] }, intersections: [] },
        ],
        annotation: { congestion: ["moderate", "heavy"], closure: [] },
        incidents: [],
      }],
    }],
  });

  await page.goto("/command-center");
  await page.getByLabel("Cari tujuan navigasi").fill("Central Park");
  const centralPark = page.getByRole("option", { name: /^Central Park Mall / }).first();
  await expect(centralPark).toBeVisible({ timeout: 20_000 });
  await centralPark.click();
  await page.getByLabel("Lokasi awal navigasi").fill("Grand Indonesia");
  const grandIndonesia = page.getByRole("option", { name: /^Grand Indonesia / }).first();
  await expect(grandIndonesia).toBeVisible({ timeout: 20_000 });
  await grandIndonesia.click();
  await page.getByRole("button", { name: "Mulai rute" }).click();
  await expect(page.locator(".route-choice-panel").getByText(/5[,.]8 km/)).toBeVisible();

  await page.getByRole("button", { name: "Aktifkan GPS" }).click();
  await expect(page.getByText(/GPS LIVE/).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Belok kiri ke Jl. Kebon Kacang/)).toBeVisible();
  await expect(page.getByLabel("Kamera mengikuti arah kendaraan")).toBeVisible();
  await expect(page.getByRole("button", { name: /Akhiri navigasi/ })).toBeVisible();
  await page.waitForTimeout(3_000);
  await page.screenshot({ path: "/private/tmp/autorev-navigation-gps.png" });
});
