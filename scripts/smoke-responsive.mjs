import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.SMOKE_BASE_URL || "http://localhost:3000");
const viewports = [
  { width: 390, height: 844 },
  { width: 767, height: 900 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1023, height: 900 },
  { width: 1024, height: 900 },
  { width: 1280, height: 800 },
];

const browser = await chromium.launch(
  process.env.SMOKE_CHROME_CHANNEL ? { channel: process.env.SMOKE_CHROME_CHANNEL } : {},
);

try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 500) errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
  });

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const response = await page.goto(base.href);
    assert.equal(response?.status(), 200);
    await page.getByRole("heading", { level: 1 }).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `${viewport.width}px 首页出现横向溢出`);

    const desktopNav = page.getByRole("navigation", { name: "主导航" });
    assert.equal(await desktopNav.isVisible(), viewport.width >= 768);

    const activePanel = page.getByRole("tabpanel");
    const grid = activePanel.locator("ul");
    if (await grid.count()) {
      const columns = await grid.evaluate((list) => getComputedStyle(list).gridTemplateColumns.split(" ").length);
      const expectedColumns = viewport.width >= 768 && viewport.width < 1024 ? 2 : 1;
      assert.equal(columns, expectedColumns, `${viewport.width}px 文章流列数`);
    }

    await page.getByRole("tab", { name: "技术" }).click();
    assert.equal(await page.getByRole("tab", { name: "技术" }).getAttribute("aria-selected"), "true");

    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "全局搜索" });
    await dialog.getByLabel("搜索公开文章").waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });

    if (viewport.width < 768) {
      await page.getByRole("button", { name: "打开菜单" }).click();
      await page.getByRole("navigation", { name: "移动端导航" }).getByRole("link", { name: "归档" }).click();
      await page.waitForURL(new URL("/archive", base).href);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${viewport.width}px 归档页出现横向溢出`);
    }

    console.log(`通过 ${viewport.width}×${viewport.height} Chromium 视口`);
  }

  const about = await page.goto(new URL("/about", base).href);
  assert.equal(about?.status(), 200);
  await page.getByRole("link", { name: "RSS 订阅" }).waitFor();

  const missing = await page.goto(new URL("/__daytrace_smoke_missing__", base).href);
  assert.equal(missing?.status(), 404);
  await page.getByRole("heading", { name: "没有找到这个页面" }).waitFor();
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog", { name: "全局搜索" }).waitFor();

  for (const [path, mime] of [
    ["/rss.xml", "application/rss+xml"], ["/sitemap.xml", "application/xml"],
    ["/robots.txt", "text/plain"], ["/share/og", "image/png"],
  ]) {
    const response = await page.request.get(new URL(path, base).href);
    assert.equal(response.status(), 200, path);
    assert(response.headers()["content-type"]?.startsWith(mime), `${path} Content-Type`);
  }

  const privateSearch = await page.request.get(new URL("/api/owner/search?q=daytrace", base).href);
  assert.equal(privateSearch.status(), 401);
  assert.equal(privateSearch.headers()["cache-control"], "private, no-store");
  assert.equal(await privateSearch.text(), "");
  assert.deepEqual(errors, []);

  console.log("通过关于页、404、公开分享端点和匿名私密检索检查。");
} finally {
  await browser.close();
}
