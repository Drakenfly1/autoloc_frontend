import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1230 },
  locale: "fr-FR",
});
page.on("pageerror", console.error);
const origin = process.env.SITE_URL || "http://localhost:5173";
async function capture(name) {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(950);
  await page.screenshot({ path: "docs/" + name + ".png" });
}
await page.goto(origin);
await page.locator(".listing").first().waitFor();
await page.locator("h1").waitFor();
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1900);
await page.screenshot({ path: "docs/accueil.png" });
await page.setViewportSize({ width: 390, height: 844 });
await capture("mobile");
await page.setViewportSize({ width: 1440, height: 1030 });
await page.goto(origin + "/vehicules");
const car = page.locator(".listing a").first();
await car.waitFor();
await capture("fleet");
await car.click();
await page.locator(".carDetail .primary:enabled").waitFor();
await capture("car");
await page.goto(origin + "/agences");
await page.locator(".branch").first().waitFor();
await capture("agences");
await page.getByText("Tableau de bord").click();
await page.locator(".p1 button").first().waitFor();
await capture("dashboard");
await page.locator(".side").getByText("Réservations", { exact: true }).click();
const first = page.locator("tbody tr").first();
await first.waitFor();
await capture("bookings");
await first.click();
await page.getByRole("dialog").waitFor();
await capture("booking");
await page.keyboard.press("Escape");
await page.setViewportSize({ width: 1440, height: 1050 });
await page.getByText("Supervision", { exact: true }).click();
await page.getByText("Tester maintenant").click();
await page.getByText(/Started AutolocApiApplication in/).waitFor();
await page.mouse.move(0, 0);
await page.waitForTimeout(500);
await page.screenshot({ path: "docs/supervision.png" });
await page.locator(".side").getByText("Swagger UI").click();
await page.mouse.move(0, 0);
const frame = page.frameLocator("iframe");
await frame.locator(".opblock-get").first().waitFor();
await page.waitForTimeout(650);
await page.screenshot({ path: "docs/swagger.png" });
await browser.close();
