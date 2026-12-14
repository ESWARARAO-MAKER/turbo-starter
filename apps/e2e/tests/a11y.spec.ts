import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, isPhone, row, seed, test, todayUtc } from "../fixtures.js";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Fails on any WCAG 2.1 A/AA violation, and prints what it found so a failure is easy to act on. */
async function expectNoViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n   ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(" "))
        .join("\n   ")}`,
  );
  expect(summary, `${label}\n${summary.join("\n")}`).toEqual([]);
}

async function seedRichData() {
  const project = await seed.project("Home");
  const tag = await seed.tag("urgent");
  await seed.task({
    title: "Overdue and urgent",
    dueDate: todayUtc(-3),
    priority: "high",
    tagIds: [tag.id],
    projectId: project.id,
  });
  await seed.task({ title: "Due today", dueDate: todayUtc(), notes: "with some notes" });
  await seed.task({ title: "Later, low priority", dueDate: todayUtc(5), priority: "low" });
  await seed.task({ title: "No date" });
  const done = await seed.task({ title: "Already finished", dueDate: todayUtc() });
  await fetch(`http://127.0.0.1:4100/tasks/${done.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status: "done" }),
  });
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`accessibility, ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await seedRichData();
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    });

    for (const path of ["/", "/upcoming", "/all", "/done", "/settings", "/design"]) {
      test(`${path} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (path !== "/settings" && path !== "/design")
          await expect(page.getByRole("list")).toBeVisible();
        await expectNoViolations(page, path);
      });
    }

    test("the edit dialog has no violations", async ({ page }) => {
      await page.goto("/all");
      await page.locator("[data-task-title]", { hasText: "Overdue and urgent" }).click();
      await expect(page.getByRole("dialog", { name: "Edit task" })).toBeVisible();
      await expectNoViolations(page, "edit dialog");
    });

    test("the undo toast has no violations", async ({ page }) => {
      await page.goto("/all");
      await page.getByRole("button", { name: 'Delete "No date"' }).click();
      await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
      await expectNoViolations(page, "undo toast");
    });

    test("the phone menu has no violations", async ({ page }, testInfo) => {
      test.skip(!isPhone(testInfo), "the slide-over menu exists on phones only");
      await page.goto("/");
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
      await expectNoViolations(page, "phone menu");
    });
  });
}

test.describe("keyboard and focus", () => {
  test("every control can be reached with Tab and shows a focus indicator", async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), "keyboard test");
    await seed.task({ title: "Focusable", dueDate: todayUtc() });
    await page.goto("/");
    await expect(row(page, "Focusable")).toBeVisible();
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        const visible = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
        return {
          name: el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 30) ?? el.tagName,
          visible,
        };
      });
      if (!info) continue;
      seen.add(info.name);
      expect(info.visible, `no focus indicator on "${info.name}"`).toBe(true);
    }
    expect(seen.size).toBeGreaterThan(8);
  });

  test("the edit dialog traps focus and returns it on close", async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), "keyboard test");
    await seed.task({ title: "Trap test" });
    await page.goto("/all");
    const opener = page.locator("[data-task-title]", { hasText: "Trap test" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Edit task" });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press("Tab");
      // A native modal dialog lets focus pass through the browser's own toolbar (activeElement is then the body),
      // but it must never land on the page behind the dialog.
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
});

test("control: the checker really catches a planted violation", async ({ page }) => {
  await page.goto("/settings");
  await page.evaluate(() => {
    document
      .querySelector("main")!
      .insertAdjacentHTML(
        "beforeend",
        '<button style="color:#cccccc;background:#ffffff">faint</button><img src="x.png">',
      );
  });
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map((v) => v.id)).toEqual(
    expect.arrayContaining(["color-contrast", "image-alt"]),
  );
});
