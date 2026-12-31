import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1230 },
  locale: "fr-FR",
});
page.on("pageerror", console.error);
await page.goto("http://localhost:5173/");
await page.locator("h1").waitFor();
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1900);
await page.screenshot({ path: "docs/accueil.png" });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "docs/mobile.png" });
await page.setViewportSize({ width: 1440, height: 990 });
await page.getByText("Tableau de bord").click();
await page.getByText("Tunis Centre", { exact: true }).waitFor();
await page.waitForTimeout(1300);
await page.screenshot({ path: "docs/dashboard.png" });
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
