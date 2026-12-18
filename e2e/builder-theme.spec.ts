import { test, expect } from "@playwright/test";
import { signUp, createSite } from "./helpers";

test("builder theme persists and the section library is categorized", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Switch to dark theme", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Switch to light theme", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Switch to light theme", exact: true }),
  ).toBeVisible();
  await createSite(page);
  await page.getByRole("link", { name: "Edit", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Publish page", exact: true })).toBeVisible();
  for (const name of [
    "Page essentials",
    "Business & services",
    "Trust & answers",
    "Features",
    "Statistics",
    "Testimonials",
    "Frequently asked questions",
    "Image & text",
    "Team",
  ]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Switch to light theme", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Switch to dark theme", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Your sites", exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Switch to dark theme", exact: true }),
  ).toBeVisible();
});
