import AxeBuilder from "@axe-core/playwright";
import { expect, isPhone, test } from "../fixtures.js";

test("the home page loads and reports the API as healthy", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("API: ok")).toBeVisible();
});

test("no page logs a console error or fails a request", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`exception: ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  for (const path of ["/", "/settings", "/design"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test("the theme can be switched and is remembered", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("phone shows the bottom bar, desktop shows the sidebar, nothing scrolls sideways", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  const phone = isPhone(testInfo);
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible({ visible: phone });
  await expect(page.getByRole("complementary")).toBeVisible({ visible: !phone });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

for (const theme of ["light", "dark"] as const) {
  for (const path of ["/", "/settings", "/design"]) {
    test(`${path} has no WCAG A/AA violations (${theme})`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
}
