import { chromium } from "playwright-core";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const distUrl = pathToFileURL(path.join(root, "index.html")).href;
const shotsDir = path.join(root, "screenshots");

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist"
  ]
});

const errors = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("console", (msg) => { if (msg.type() === "error") errors.push("CONSOLE: " + msg.text()); });
page.on("pageerror", (err) => errors.push("PAGEERROR: " + err.message));

await page.goto(distUrl, { waitUntil: "load" });
await page.waitForTimeout(600);
await page.click("#btn-start");
await page.waitForTimeout(900);

// 1. Act I Shot 1: Wide panoramic crane sweep over 1917 Toronto & Bloor Viaduct
await page.screenshot({ path: path.join(shotsDir, "01-panoramic-opening.png") });
console.log("Captured 01-panoramic-opening.png");

// 2. Act I Shot 2: Lost nuns walking onto unfinished viaduct deck
await page.evaluate(() => window.__GAME__.setAct1Time(5.8));
await page.waitForTimeout(1000);
await page.screenshot({ path: path.join(shotsDir, "02-lost-nuns-bridge.png") });
console.log("Captured 02-lost-nuns-bridge.png");

// Verify Act I Shot 4 -> Act II transition & catch
await page.evaluate(() => window.__GAME__.setAct1Time(13.5));
await page.waitForTimeout(500);
await page.evaluate(() => window.__GAME__.startAct2());
await page.waitForTimeout(350);
await page.evaluate(() => window.__GAME__.triggerCatchSuccess());
await page.waitForTimeout(350);

// 3. Act III: Dramatic Parliament Street walk with sculpted Nicholas/nun, bystanders reacting & floating remarks!
await page.evaluate(() => window.__GAME__.startAct3());
await page.waitForTimeout(900);
await page.evaluate(() => {
  window.__GAME__.state.camYaw = Math.PI - 0.25;
  window.__GAME__.state.camPitch = 0.14;
  window.__GAME__.state.camDist = 5.4;
  window.__GAME__.teleport(-22.5, 74);
});
await page.keyboard.down("KeyW");
await page.waitForTimeout(900);
await page.keyboard.up("KeyW");
const bubbleCount = await page.evaluate(() => document.querySelectorAll(".bystander-bubble").length);
console.log("Active bystander bubbles on Parliament St:", bubbleCount);
await page.screenshot({ path: path.join(shotsDir, "03-parliament-bystanders.png") });
console.log("Captured 03-parliament-bystanders.png");

// 4. Act IV: Ohrida Lake dark Macedonian patio restaurant with sculpted faces & patrons
await page.evaluate(() => window.__GAME__.startAct4());
await page.waitForTimeout(950);
await page.evaluate(() => window.__GAME__.advanceAct4());
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(shotsDir, "04-macedonian-restaurant.png") });
console.log("Captured 04-macedonian-restaurant.png");

// Finish Act IV -> Mission Passed -> Free Roam
await page.evaluate(() => {
  window.__GAME__.advanceAct4();
  window.__GAME__.advanceAct4();
  window.__GAME__.advanceAct4();
  window.__GAME__.advanceAct4();
});
await page.waitForTimeout(350);
const passed = await page.evaluate(() => document.getElementById("mission-passed").classList.contains("show"));
console.log("Mission Passed visible:", passed);
await page.close();

// 5. Mobile Portrait 390x844 verification
const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const mPage = await mobileCtx.newPage();
mPage.on("console", (msg) => { if (msg.type() === "error") errors.push("MOBILE CONSOLE: " + msg.text()); });
mPage.on("pageerror", (err) => errors.push("MOBILE PAGEERROR: " + err.message));
await mPage.goto(distUrl, { waitUntil: "load" });
await mPage.waitForTimeout(500);
await mPage.click("#btn-start");
await mPage.waitForTimeout(350);
await mPage.evaluate(() => window.__GAME__.startAct3());
await mPage.waitForTimeout(950);
await mPage.evaluate(() => window.__GAME__.teleport(-21.5, 75));
await mPage.waitForTimeout(500);
await mPage.screenshot({ path: path.join(shotsDir, "05-mobile-portrait.png") });
console.log("Captured 05-mobile-portrait.png");

await browser.close();

if (errors.length > 0) {
  console.error("ERRORS:", errors);
  process.exit(1);
} else {
  console.log("ZERO CONSOLE / PAGE ERRORS ACROSS DESKTOP & MOBILE!");
}
