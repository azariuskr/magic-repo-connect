import { expect, test } from "@playwright/test";
import { createSite, publishHomePage, signUp } from "./helpers";

test.describe("navigation menus", () => {
  test("a saved published primary menu renders in the preview and public site", async ({ page }) => {
    await signUp(page);
    const { slug, siteId } = await createSite(page);
    await publishHomePage(page);

    await page.goto(`/sites/${siteId}/menus`);
    await page.getByRole("button", { name: "New menu" }).first().click();
    await page.getByLabel("Menu key").fill("primary");
    await page.getByLabel("Menu name").fill("Main navigation");
    await page.getByRole("button", { name: "Create menu" }).click();

    await expect(page.getByRole("heading", { name: "Main navigation" })).toBeVisible();
    await page.getByRole("button", { name: "Page link" }).click();
    await page.getByLabel("Label", { exact: true }).fill("Start here");
    await page.getByRole("button", { name: "Save links" }).click();
    await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

    const published = page.getByRole("checkbox", { name: "Publish Main navigation" });
    const previewLink = page
      .getByRole("navigation", { name: "Primary menu preview" })
      .getByText("Start here");
    await expect(published).toBeChecked();

    await published.click();
    await expect(previewLink).toBeHidden();
    await published.click();
    await expect(previewLink).toBeVisible();

    await page.goto(`/s/${slug}`);
    await expect(page.getByRole("link", { name: "Start here", exact: true })).toBeVisible();
  });
});
