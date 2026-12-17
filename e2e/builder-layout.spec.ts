import { expect, test, type Page } from "@playwright/test";
import { createSite, signUp } from "./helpers";

async function expectContainedTable(page: Page) {
  await expect(page.getByRole("table")).toBeVisible();
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  const scrollArea = page.getByRole("table").locator("..");
  expect(await scrollArea.evaluate((element) => element.scrollWidth)).toBeGreaterThan(
    await scrollArea.evaluate((element) => element.clientWidth),
  );
  await scrollArea.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
  await expect(page.getByRole("link", { name: "Edit", exact: true }).first()).toBeInViewport();
}

test("populated builder lists stay within the mobile viewport and keep actions reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signUp(page);
  const { siteId } = await createSite(page);
  await expect(page.getByRole("link", { name: "View live", exact: true })).toBeVisible();
  await expectContainedTable(page);

  for (const module of [
    { path: "blog", button: "New post", field: "Post title", title: "Layout post", create: "Create post", editor: "Edit post" },
    { path: "forms", button: "New form", field: "Form name", title: "Layout form", create: "Create form", editor: "Edit form" },
    { path: "products", button: "New product", field: "Product name", title: "Layout product", create: "Create product", editor: "Edit product" },
  ]) {
    await page.goto(`/sites/${siteId}/${module.path}`);
    await page.getByRole("button", { name: module.button, exact: true }).first().click();
    await page.getByLabel(module.field, { exact: true }).fill(module.title);
    await page.getByRole("button", { name: module.create, exact: true }).click();
    await expect(page.getByRole("heading", { name: module.editor, exact: true })).toBeVisible();
    await page.goto(`/sites/${siteId}/${module.path}`);
    const cellName = module.path === "products" ? "Layout product /layout-product" : module.title;
    await expect(page.getByRole("cell", { name: cellName, exact: true })).toBeVisible();
    await expectContainedTable(page);
  }

  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await page.getByRole("navigation", { name: "Builder navigation", exact: true })
    .filter({ visible: true }).getByRole("link", { name: "Workflows", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Workflows", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Close navigation", exact: true })).toBeHidden();
});
