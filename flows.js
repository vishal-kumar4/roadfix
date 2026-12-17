import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: "5192",
    DATABASE_URL: "",
    DEMO_DIR: "memory://",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const browser = await chromium.launch({ channel: "chrome", headless: true });
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const login = async (role) => {
  const p = await browser.newPage({
    colorScheme: role === "Admin" ? "dark" : "light",
    viewport: { width: role === "Admin" ? 1300 : 390, height: 844 },
  });
  p.on("pageerror", (e) => console.error(e.stack));
  p.setDefaultTimeout(5000);
  await p.goto("http://127.0.0.1:5192", { waitUntil: "domcontentloaded" });
  if (role === "Driver") {
    await click(p, "Switch to dark theme");
    await p.reload();
    assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
    await click(p, "Switch to light theme");
    await click(p, "Switch to dark theme");
    await p.waitForTimeout(800);
    await p.screenshot({ path: "/tmp/roadfix-mobile.png" });
  }
  if (role === "Admin") {
    assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
    await p.waitForTimeout(700);
    await p.screenshot({ path: "/tmp/roadfix-dark.png" });
    await click(p, "Switch to light theme");
    await p.screenshot({ path: "/tmp/roadfix-light.png" });
    await click(p, "Switch to dark theme");
  }
  await click(p, "Sign in");
  await click(p.locator("dialog"), role);
  await p.locator(".login").getByText("Demo").waitFor();
  return p;
};
try {
  if (!server.stdout.readableLength)
    await Promise.race([
      once(server.stdout, "data"),
      once(server, "exit").then(() => {
        throw Error("Server startup failed");
      }),
    ]);
  const a = await login("Admin");
  const ad = a.locator("dialog");
  await a.screenshot({ path: "/tmp/roadfix-management.png" });
  await click(ad, "Add shop");
  await ad.getByLabel("Managed by").selectOption({ index: 1 });
  for (const [k, v] of Object.entries({
    "Shop name": "Flow Garage",
    Address: "Test Road",
    "Phone with country code": "+910000000000",
    "Opening hours": "24 hours",
  }))
    await ad.getByLabel(k, { exact: true }).fill(v);
  await click(ad, "Car");
  await click(ad, "Battery");
  await ad.getByLabel("Latitude", { exact: true }).fill("17.385");
  await ad.getByLabel("Longitude", { exact: true }).fill("78.4867");
  await click(ad, "Publish shop");
  await a.locator('.pin[title="Flow Garage"]').waitFor();
  await a.reload();
  await a.locator('.pin[title="Flow Garage"]').click();
  await click(ad, "Close");
  await click(a, "Admin");
  await click(
    ad.locator(".panel").filter({ hasText: "Flow Garage" }),
    "View on map",
  );
  await a.locator('.pin[title="Flow Garage"]').waitFor();
  await a.screenshot({ path: "/tmp/admin.jpg" });
  const d = await login("Driver");
  await d.getByPlaceholder("Search mechanics or services").fill("Flow Garage");
  await d.locator(".empty button").filter({ hasText: "Flow Garage" }).click();
  await click(d, "List");
  const card = d.locator(".card").filter({ hasText: "Flow Garage" });
  assert.equal(
    await card.locator("a").getAttribute("href"),
    "tel:+910000000000",
  );
  await click(card, "Save shop");
  await click(card, "Chat");
  await d.getByPlaceholder("Type a message").fill("Need help");
  await click(d, "Send");
  await d.locator(".mine").filter({ hasText: "Need help" }).waitFor();
  const o = await login("Owner");
  await click(o, "Close");
  await click(o, "Messages");
  await o.locator(".threadRow").filter({ hasText: "Flow Garage" }).click();
  await o.getByPlaceholder("Type a message").fill("On my way");
  await click(o, "Send");
  await d
    .locator(".conversation")
    .filter({ hasText: "On my way" })
    .waitFor({ timeout: 8000 });
  await d.reload();
  await click(d, "Saved");
  await card.waitFor();
  console.log(
    "Admin publishing, call link, driver chat, owner reply, persistent saved shops passed",
  );
} finally {
  await browser.close();
  server.kill();
}
