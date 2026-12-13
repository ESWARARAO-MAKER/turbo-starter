import { expect, isPhone, openNav, row, seed, test, todayUtc } from "../fixtures.js";

test.describe("tasks", () => {
  test("add a task with Enter and see it on Today", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("New task").fill("Buy milk");
    await page.getByLabel("New task").press("Enter");
    await expect(row(page, "Buy milk")).toBeVisible();
    await expect(row(page, "Buy milk").getByText("Today")).toBeVisible();
    await expect(page.getByLabel("New task")).toHaveValue("");
  });

  test("a blank title adds nothing", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("New task").fill("   ");
    await page.getByLabel("New task").press("Enter");
    await expect(page.getByRole("listitem")).toHaveCount(0);
    await expect(page.getByText("Nothing due today")).toBeVisible();
  });

  test("tasks survive a reload", async ({ page }) => {
    await seed.task({ title: "Persisted", dueDate: todayUtc() });
    await page.goto("/");
    await expect(row(page, "Persisted")).toBeVisible();
    await page.reload();
    await expect(row(page, "Persisted")).toBeVisible();
  });

  test("complete a task, find it in Done, and reopen it", async ({ page }) => {
    await seed.task({ title: "Write report", dueDate: todayUtc() });
    await page.goto("/");
    await page.getByRole("checkbox", { name: 'Mark "Write report" as done' }).click();
    await expect(row(page, "Write report")).toHaveCount(0);

    await page.goto("/done");
    await expect(row(page, "Write report")).toBeVisible();
    await page.getByRole("checkbox", { name: 'Mark "Write report" as not done' }).click();
    await expect(row(page, "Write report")).toHaveCount(0);

    await page.goto("/");
    await expect(row(page, "Write report")).toBeVisible();
  });

  test("Today, Upcoming and All separate tasks by date", async ({ page }) => {
    await seed.task({ title: "Overdue one", dueDate: todayUtc(-2) });
    await seed.task({ title: "Due today", dueDate: todayUtc() });
    await seed.task({ title: "Due soon", dueDate: todayUtc(3) });
    await seed.task({ title: "No date" });

    await page.goto("/");
    await expect(row(page, "Overdue one")).toBeVisible();
    await expect(row(page, "Overdue one").getByText("Overdue 2 days")).toBeVisible();
    await expect(row(page, "Due today")).toBeVisible();
    await expect(row(page, "Due soon")).toHaveCount(0);

    await page.goto("/upcoming");
    await expect(row(page, "Due soon")).toBeVisible();
    await expect(row(page, "Due today")).toHaveCount(0);

    await page.goto("/all");
    await expect(page.getByRole("listitem")).toHaveCount(4);
  });

  test("search by title and by notes, with a clear empty message", async ({ page }) => {
    await seed.task({ title: "Buy groceries", notes: "milk and rice" });
    await seed.task({ title: "Call the bank" });
    await page.goto("/all");
    await page.getByLabel("Search tasks").fill("rice");
    await expect(row(page, "Buy groceries")).toBeVisible();
    await expect(row(page, "Call the bank")).toHaveCount(0);
    await page.getByLabel("Search tasks").fill("zebra");
    await expect(page.getByText('No tasks match "zebra".')).toBeVisible();
  });

  test("edit every field in the dialog", async ({ page }) => {
    await seed.tag("urgent");
    await seed.project("Home");
    await seed.task({ title: "Old title" });
    await page.goto("/all");
    await page.locator("[data-task-title]", { hasText: "Old title" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit task" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Title").fill("New title");
    await dialog.getByLabel("Notes").fill("some notes");
    await dialog.getByLabel("Due date").fill(todayUtc());
    await dialog.getByLabel("Priority").selectOption("high");
    await dialog.getByLabel("Project").selectOption({ label: "Home" });
    await dialog.getByRole("checkbox", { name: "urgent" }).check();
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();

    const updated = row(page, "New title");
    await expect(updated).toBeVisible();
    await expect(updated.getByText("High priority")).toBeVisible();
    await expect(updated.getByText("# urgent")).toBeVisible();
    await expect(updated.getByText("Today")).toBeVisible();
  });

  test("Escape closes the dialog without saving", async ({ page }) => {
    await seed.task({ title: "Unchanged" });
    await page.goto("/all");
    await page.locator("[data-task-title]", { hasText: "Unchanged" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit task" });
    await dialog.getByLabel("Title").fill("Changed but not saved");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(row(page, "Unchanged")).toBeVisible();
  });
});

test.describe("delete with undo", () => {
  test("Undo brings the task back and nothing is deleted", async ({ page }) => {
    await seed.task({ title: "Keep me" });
    await page.goto("/all");
    await page.getByRole("button", { name: 'Delete "Keep me"' }).click();
    await expect(row(page, "Keep me")).toHaveCount(0);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(row(page, "Keep me")).toBeVisible();
    await page.waitForTimeout(5500); // longer than the undo window
    await page.reload();
    await expect(row(page, "Keep me")).toBeVisible();
  });

  test("without Undo the task is really deleted after the window", async ({ page }) => {
    await seed.task({ title: "Throw away" });
    await page.goto("/all");
    await page.getByRole("button", { name: 'Delete "Throw away"' }).click();
    await expect(page.getByText('Deleted "Throw away"')).toBeVisible();
    await page.waitForTimeout(5500);
    await page.reload();
    await expect(row(page, "Throw away")).toHaveCount(0);
  });
});

test.describe("projects and tags", () => {
  test("create a project in the navigation and add tasks into it", async ({ page }, testInfo) => {
    await page.goto("/");
    const nav = await openNav(page, isPhone(testInfo));
    await nav.getByLabel("New project", { exact: true }).fill("Work");
    await nav.getByRole("button", { name: "Add new project" }).click();
    await nav.getByRole("link", { name: "Work" }).click();

    await expect(page.getByRole("heading", { name: "Work" })).toBeVisible();
    await page.getByLabel("New task").fill("Quarterly plan");
    await page.getByLabel("New task").press("Enter");
    await expect(row(page, "Quarterly plan")).toBeVisible();

    await page.goto("/all");
    await expect(row(page, "Quarterly plan")).toBeVisible();
  });

  test("a tag page lists only its tasks", async ({ page }, testInfo) => {
    const tag = await seed.tag("later");
    await seed.task({ title: "Tagged", tagIds: [tag.id] });
    await seed.task({ title: "Untagged" });
    await page.goto("/");
    const nav = await openNav(page, isPhone(testInfo));
    await nav.getByRole("link", { name: "# later" }).click();
    await expect(page.getByRole("heading", { name: "# later" })).toBeVisible();
    await expect(row(page, "Tagged")).toBeVisible();
    await expect(row(page, "Untagged")).toHaveCount(0);
  });

  test("a duplicate project name shows an error instead of failing silently", async ({
    page,
  }, testInfo) => {
    await seed.project("Home");
    await page.goto("/");
    const nav = await openNav(page, isPhone(testInfo));
    await nav.getByLabel("New project", { exact: true }).fill("home");
    await nav.getByRole("button", { name: "Add new project" }).click();
    await expect(page.getByRole("status")).toContainText("already exists");
  });
});

test.describe("keyboard (desktop)", () => {
  test("n, j, x and number keys", async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), "no keyboard on a phone");
    await seed.task({ title: "First", dueDate: todayUtc() });
    await seed.task({ title: "Second", dueDate: todayUtc() });
    await page.goto("/");
    await expect(row(page, "First")).toBeVisible();

    await page.keyboard.press("n");
    await expect(page.getByLabel("New task")).toBeFocused();
    await page.getByLabel("New task").blur();

    await page.keyboard.press("j");
    await expect(page.locator("[data-task-title]").first()).toBeFocused();
    await page.keyboard.press("x");
    await expect(page.getByRole("listitem")).toHaveCount(1);

    await page.keyboard.press("3");
    await expect(page).toHaveURL(/\/all$/);
  });
});

test.describe("responsive layout", () => {
  test("phone shows the bottom bar, desktop shows the sidebar, and nothing scrolls sideways", async ({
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

  test("every tap target is at least 40 px", async ({ page }) => {
    await seed.task({ title: "Sized", dueDate: todayUtc() });
    await page.goto("/");
    await expect(row(page, "Sized")).toBeVisible();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("button, a, input, select")]
        .filter(
          (e) =>
            (e as HTMLElement).offsetParent &&
            !e.closest(".sr-only") &&
            !e.className.toString().includes("sr-only"),
        )
        .map((e) => ({
          name: e.getAttribute("aria-label") ?? e.textContent?.slice(0, 20),
          ...e.getBoundingClientRect().toJSON(),
        }))
        .filter((r) => r.width < 40 || r.height < 40)
        .map((r) => `${r.name} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small).toEqual([]);
  });
});

test.describe("clean loads", () => {
  test("no page logs a console error or fails a request", async ({ page }) => {
    await seed.task({ title: "Check", dueDate: todayUtc() });
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
    page.on("pageerror", (e) => problems.push(`exception: ${e.message}`));
    page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
    for (const path of ["/", "/upcoming", "/all", "/done", "/settings"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    expect(problems).toEqual([]);
  });
});
