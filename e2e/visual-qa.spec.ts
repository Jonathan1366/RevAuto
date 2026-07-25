import { expect, test } from "@playwright/test";

function isLightSurface(color: string) {
  const channels = color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number) ?? [];
  return channels.length === 3 && channels.every((channel) => channel >= 235);
}

test("capture desktop and mobile cockpit states", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Selamat datang.", exact: true }).first()).toBeVisible();
  await page.screenshot({ path: "/private/tmp/autorev-dashboard.png", fullPage: true });

  await page.evaluate(() => {
    localStorage.setItem("autorev-demo", JSON.stringify({
      state: { role: "driver", authenticated: true, sidebarCollapsed: false },
      version: 0,
    }));
  });
  await page.goto("/dashboard");
  await expect(page.getByText("Siap bertugas, Raka.")).toBeVisible();
  const driverModel = page.getByTitle("BYD Sealion 7 · model 3D interaktif");
  await expect(driverModel).toHaveAttribute("loading", "eager");
  await expect(driverModel).toHaveAttribute("src", /4eb4a93ae47b47f4b213dd89a0ad89f0/);
  await page.waitForTimeout(8_000);
  const assignmentDestination = await page.locator(".assignment-route > div").nth(1).boundingBox();
  expect(assignmentDestination?.width ?? 0).toBeGreaterThan(140);
  await page.screenshot({ path: "/private/tmp/autorev-driver-dashboard.png", fullPage: true });

  await page.goto("/fleet");
  await expect(page.getByRole("heading", { name: "Manajemen armada", exact: true })).toBeVisible();
  await expect(page.getByAltText("BYD Sealion 7 armada RevAuto").first()).toBeVisible();
  await expect(page.getByRole("option", { name: /Tesla Model Y/ })).toBeVisible();
  await page.waitForTimeout(8_000);
  await page.waitForFunction(() => (
    Array.from(document.querySelectorAll<HTMLImageElement>(".fleet-card img"))
      .filter((image) => image.complete && image.naturalWidth > 0)
      .length >= 3
  ));
  await page.screenshot({ path: "/private/tmp/autorev-fleet.png" });
  await page.getByRole("link", { name: "Lihat model 3D BYD Sealion 7" }).first().click();
  await expect(page).toHaveURL(/\/fleet\/veh-1$/);
  await expect(page.getByTitle("BYD Sealion 7 · model 3D interaktif")).toHaveAttribute("src", /4eb4a93ae47b47f4b213dd89a0ad89f0/);

  await page.goto("/command-center");
  await expect(page.getByLabel("Cari tujuan navigasi")).toBeVisible();
  await expect(page.getByLabel("Lokasi awal navigasi")).toHaveCount(0);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: "/private/tmp/autorev-command-center.png" });

  await page.evaluate(() => {
    localStorage.setItem("autorev-demo", JSON.stringify({
      state: { role: "owner", authenticated: true, sidebarCollapsed: false },
      version: 0,
    }));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Selamat datang.", exact: true }).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  const mobileBadgeOverflow = await page.locator(".health-row").evaluateAll((rows) => rows.some((row) => {
    const rowBox = row.getBoundingClientRect();
    const badgeBox = row.querySelector(".status-badge")?.getBoundingClientRect();
    return Boolean(badgeBox && badgeBox.right > rowBox.right + 1);
  }));
  expect(mobileBadgeOverflow).toBe(false);
  await page.screenshot({ path: "/private/tmp/autorev-mobile.png", fullPage: true });
});

test("global themes persist and dashboard controls stay responsive", async ({ page }) => {
  test.setTimeout(90_000);
  const inspectOverflow = () => page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const offenders = Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .filter((element) => {
        const style = getComputedStyle(element);
        if (style.position === "fixed" || style.position === "absolute") return false;
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -1 || rect.right > viewportWidth + 1);
      })
      .slice(0, 8)
      .map((element) => ({ className: element.className, text: element.textContent?.trim().slice(0, 50) }));
    return { horizontal: document.documentElement.scrollWidth > viewportWidth + 1, offenders };
  });

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/settings");
  await page.getByRole("button", { name: /Light Putih bersih/ }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).color)).not.toBe("rgb(255, 255, 255)");
  await expect(inspectOverflow()).resolves.toEqual({ horizontal: false, offenders: [] });
  await page.screenshot({ path: "/private/tmp/revauto-settings-light.png", fullPage: true });

  await page.getByRole("button", { name: /Warm Putih hangat/ }).click();
  await expect(page.locator("html")).toHaveClass(/warm/);
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveClass(/warm/);
  await expect(page.getByRole("heading", { name: "Selamat datang.", exact: true }).first()).toBeVisible();
  await expect(inspectOverflow()).resolves.toEqual({ horizontal: false, offenders: [] });
  await page.screenshot({ path: "/private/tmp/revauto-dashboard-warm.png", fullPage: true });

  await page.goto("/settings");
  await page.getByRole("button", { name: /Dark Neon biru/ }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/command-center");
  await expect(page.locator(".command-location")).toHaveCount(0);
  await expect(page.getByLabel("Cari tujuan navigasi")).toBeVisible();
  await expect(page.getByLabel("Lokasi awal navigasi")).toHaveCount(0);
  await expect(inspectOverflow()).resolves.toEqual({ horizontal: false, offenders: [] });
  await page.screenshot({ path: "/private/tmp/revauto-command-responsive.png" });
});

test("production data surfaces stay readable in light mode and sidebar transitions cleanly", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/dashboard");
  await page.evaluate(() => {
    localStorage.setItem("autorev-demo", JSON.stringify({
      state: { role: "owner", authenticated: true, sidebarCollapsed: false },
      version: 0,
    }));
    localStorage.setItem("revauto-theme", "light");
  });

  await page.goto("/reports");
  await expect(page.locator("html")).toHaveClass(/light/);
  const firstReport = page.locator(".report-table .table-row").first();
  await expect(firstReport).toBeVisible();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain("Roboto");
  expect(await firstReport.locator("strong").first().evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(15);
  const reportTitle = await firstReport.locator("strong").first().boundingBox();
  const reportId = await firstReport.locator("small").first().boundingBox();
  expect(reportTitle).not.toBeNull();
  expect(reportId).not.toBeNull();
  expect((reportId?.y ?? 0) - ((reportTitle?.y ?? 0) + (reportTitle?.height ?? 0))).toBeGreaterThanOrEqual(0);
  await page.screenshot({ path: "/private/tmp/revauto-reports-light-final.png", fullPage: true });

  const sidebar = page.locator(".sidebar");
  const shellMain = page.locator(".shell-main");
  const expandedWidth = (await sidebar.boundingBox())?.width ?? 0;
  const toggleBox = await page.getByRole("button", { name: "Ciutkan sidebar" }).boundingBox();
  expect(toggleBox?.height ?? 0).toBeGreaterThanOrEqual(80);
  expect(Math.abs(((toggleBox?.y ?? 0) + (toggleBox?.height ?? 0) / 2) - 500)).toBeLessThan(12);
  await page.getByRole("button", { name: "Ciutkan sidebar" }).click();
  await expect.poll(async () => (await sidebar.boundingBox())?.width ?? 0).toBeLessThan(expandedWidth - 80);
  await expect.poll(async () => parseFloat(await shellMain.evaluate((element) => getComputedStyle(element).marginLeft))).toBeLessThan(100);
  await expect(page.locator(".profile-mini > div")).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Buka sidebar" }).click();
  await expect.poll(async () => (await sidebar.boundingBox())?.width ?? 0).toBeGreaterThan(200);

  const profileAvatar = page.locator(".profile-mini > span");
  expect(await profileAvatar.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgb(17, 24, 32)");
  await page.getByRole("button", { name: /Quick command/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(isLightSurface(await page.getByRole("dialog").evaluate((element) => getComputedStyle(element).backgroundColor))).toBe(true);
  expect(await page.getByRole("dialog").getByRole("button", { name: /Cari kendaraan/ }).evaluate((element) => getComputedStyle(element).color)).not.toBe("rgb(255, 255, 255)");
  await page.getByRole("button", { name: "Tutup" }).click();

  await page.goto("/messages");
  await expect(page.getByRole("heading", { name: "Pesan", exact: true, level: 2 })).toBeVisible();
  const messageSurface = await page.locator(".messaging-shell").evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(isLightSurface(messageSurface)).toBe(true);
  const writeMessageButton = page.getByRole("button", { name: "Tulis pesan" });
  const writeMessageButtonBox = await writeMessageButton.boundingBox();
  expect(writeMessageButtonBox?.width ?? 0).toBeGreaterThanOrEqual(64);
  expect(writeMessageButtonBox?.height ?? 0).toBeGreaterThanOrEqual(34);
  await writeMessageButton.click();
  await expect(page.getByPlaceholder("Tulis pembaruan operasional…")).toBeFocused();
  await page.screenshot({ path: "/private/tmp/revauto-messages-light-final.png", fullPage: true });

  await page.goto("/notifications");
  const firstNotification = page.locator(".notification-feed article").first();
  await expect(firstNotification.locator("h3")).toBeVisible();
  const notificationFont = await firstNotification.locator("p").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  expect(notificationFont).toBeGreaterThanOrEqual(13);
  const notificationSurface = await firstNotification.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(notificationSurface).not.toBe("rgb(13, 24, 36)");
  await page.screenshot({ path: "/private/tmp/revauto-notifications-light-final.png", fullPage: true });

  await page.goto("/workshops");
  await expect(page.getByRole("heading", { name: "Bengkel rekanan", exact: true })).toBeVisible();
  const firstWorkshop = page.locator(".workshop-card").first();
  await expect(firstWorkshop).toBeVisible();
  expect(await firstWorkshop.locator("h3").evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(18);
  await page.getByRole("button", { name: "Urutkan bengkel" }).click();
  const sortMenu = page.getByRole("menu");
  await expect(sortMenu).toBeVisible();
  await page.getByRole("menuitem", { name: "Rating tertinggi" }).hover();
  await page.waitForTimeout(250);
  expect(await page.getByRole("menuitem", { name: "Rating tertinggi" }).evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  await page.getByRole("menuitem", { name: "Rating tertinggi" }).click();
  await expect(page.locator(".workshop-card").first()).toBeVisible();
  await page.screenshot({ path: "/private/tmp/revauto-workshops-light-final.png", fullPage: true });

  await page.goto("/workshops/ws-3");
  await expect(page.getByRole("heading", { name: "RevPoint Grogol" })).toBeVisible();
  expect(await page.locator(".inventory-row strong").first().evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(15);
  await page.screenshot({ path: "/private/tmp/revauto-workshop-detail-light-final.png", fullPage: true });

  await page.goto("/reports/new");
  await expect(page.getByRole("heading", { name: "Buat laporan kendaraan" })).toBeVisible();
  expect(await page.locator(".wizard-steps > button strong").first().evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(14);
  expect(isLightSurface(await page.locator(".wizard-steps").evaluate((element) => getComputedStyle(element).backgroundColor))).toBe(true);
  await page.screenshot({ path: "/private/tmp/revauto-report-wizard-light-final.png", fullPage: true });

  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto("/settings");
  const activeRole = page.locator(".role-settings button.active");
  await expect(activeRole).toHaveCount(1);
  await expect(activeRole).toBeVisible();
  await expect(activeRole.locator(".status-badge.success")).toHaveText("Selected");
  expect(await activeRole.locator(".status-badge.success").evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )).toMatch(/rgb\(218,\s*245,\s*231\)/);
  const activeRoleBox = await activeRole.boundingBox();
  const activeBadgeBox = await activeRole.locator(".status-badge").boundingBox();
  expect(activeRoleBox).not.toBeNull();
  expect(activeBadgeBox).not.toBeNull();
  expect((activeBadgeBox?.x ?? 0) + (activeBadgeBox?.width ?? 0))
    .toBeLessThanOrEqual((activeRoleBox?.x ?? 0) + (activeRoleBox?.width ?? 0) + 1);
  await page.waitForTimeout(550);
  await page.screenshot({ path: "/private/tmp/revauto-settings-responsive-final.png", fullPage: true });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/command-center");
  const searchPanelBackground = await page.locator(".command-top-panel").evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(isLightSurface(searchPanelBackground)).toBe(true);
  await expect(page.locator(".command-stats")).toHaveCount(0);
  await expect(page.locator(".map-provider-badge")).toHaveCount(0);
  await expect(page.locator(".live-driver-dock")).toHaveCount(0);
  await expect(page.getByText("GPS perangkat", { exact: true })).toHaveCount(0);
  await expect(page.getByText("insiden rute", { exact: true })).toHaveCount(0);
  await expect(page.getByText("3D Mapbox", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Pakai GPS|Cari GPS|GPS ±|Izin GPS ditolak/ })).toHaveCount(0);
  await page.getByLabel("Cari tujuan navigasi").fill("Central Park");
  await page.getByRole("option", { name: /^Central Park Mall / }).first().click();
  await expect(page.getByRole("button", { name: /Pakai GPS|Cari GPS|GPS ±|Izin GPS ditolak/ })).toBeVisible();
  expect(await page.getByRole("button", { name: /Pakai GPS|Cari GPS|GPS ±|Izin GPS ditolak/ }).evaluate(
    (element) => element.parentElement?.classList.contains("route-search-shell"),
  )).toBe(true);

  const commandSidebar = page.locator(".sidebar");
  const commandMain = page.locator(".shell-main");
  const commandShell = page.locator(".app-shell");
  for (let index = 0; index < 4; index += 1) {
    const collapseLabel = index % 2 === 0 ? "Ciutkan sidebar" : "Buka sidebar";
    await page.getByRole("button", { name: collapseLabel }).click();
    const shouldBeCollapsed = index % 2 === 0;
    if (shouldBeCollapsed) {
      await expect(commandShell).toHaveClass(/shell-collapsed/);
      await expect.poll(async () => (await commandSidebar.boundingBox())?.width ?? 0).toBeLessThan(100);
    } else {
      await expect(commandShell).not.toHaveClass(/shell-collapsed/);
      await expect.poll(async () => (await commandSidebar.boundingBox())?.width ?? 0).toBeGreaterThan(240);
    }
    const [mainBox, mapBox, canvasBox] = await Promise.all([
      commandMain.boundingBox(),
      page.locator(".mapbox-live-shell, .sim-map").first().boundingBox(),
      page.locator(".mapboxgl-canvas, .sim-map").first().boundingBox(),
    ]);
    expect(mainBox).not.toBeNull();
    expect(mapBox).not.toBeNull();
    expect(canvasBox).not.toBeNull();
    expect(Math.abs((mainBox?.width ?? 0) - (mapBox?.width ?? 0))).toBeLessThanOrEqual(2);
    expect(Math.abs((mapBox?.width ?? 0) - (canvasBox?.width ?? 0))).toBeLessThanOrEqual(2);
  }
  await page.screenshot({ path: "/private/tmp/revauto-command-light-final.png" });
});
