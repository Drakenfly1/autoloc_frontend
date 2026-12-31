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
await browser.close();
