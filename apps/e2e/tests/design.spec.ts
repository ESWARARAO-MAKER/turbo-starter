import AxeBuilder from "@axe-core/playwright";
import { expect, isPhone, test } from "../fixtures.js";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test.describe("the /design page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/design");
    await expect(page.getByRole("heading", { level: 1, name: "Components" })).toBeVisible();
  });

  test("shows every component group", async ({ page }) => {
    for (const name of [
      "Colours",
      "Type",
      "Buttons",
      "Form fields",
      "Display",
      "Dialog and toast",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
  });

  test("a field's error and hint are tied to its control", async ({ page }) => {
    const bad = page.getByRole("textbox", { name: "Field with an error" });
    await expect(bad).toHaveAttribute("aria-invalid", "true");
    await expect(bad).toHaveAccessibleDescription("This value is not allowed");
    const hinted = page.getByRole("textbox", { name: "Text input" });
    await expect(hinted).toHaveAccessibleDescription("A hint under the field");
    await expect(hinted).not.toHaveAttribute("aria-invalid");
  });

  test("the theme switch changes the page and the colour tokens", async ({ page }) => {
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.getByRole("radio", { name: "Light" }).click();
    const light = await bg();
    await page.getByRole("radio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    expect(await bg()).not.toBe(light);
  });

  test("the font is served from this site and applied", async ({ page }) => {
    const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(family).toMatch(/^"?[^,]*(font|Inter)/i);
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family);
    });
    expect(fonts.length).toBeGreaterThan(0);
  });

  test("the toast appears with its action", async ({ page }) => {
    await page.getByRole("button", { name: "Show toast" }).click();
    await expect(page.getByRole("status").getByText("Saved")).toBeVisible();
    await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  });

  test("the dialog opens, traps focus, and gives focus back", async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), "keyboard test");
    const opener = page.getByRole("button", { name: "Open dialog" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Example dialog" });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      const where = await page.evaluate(() => {
        const el = document.activeElement;
        return !el || el === document.body
          ? "browser"
          : el.closest("dialog")
            ? "dialog"
            : "page behind";
      });
      expect(["dialog", "browser"]).toContain(where);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`the open dialog has no violations (${theme})`, async ({ page }) => {
      await page.getByRole("radio", { name: theme === "light" ? "Light" : "Dark" }).click();
      await page.getByRole("button", { name: "Open dialog" }).click();
      await expect(page.getByRole("dialog", { name: "Example dialog" })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
