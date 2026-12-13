import type { Database } from "./client.js";
import { DEFAULT_USER_ID } from "./constants.js";
import { projects, tags, taskTags, tasks, users } from "./schema/index.js";

/** Insert the default user and a few example rows. Safe to run more than once. */
export async function seed(db: Database): Promise<void> {
  await db.insert(users).values({ id: DEFAULT_USER_ID }).onConflictDoNothing();

  const [home] = await db
    .insert(projects)
    .values({ userId: DEFAULT_USER_ID, name: "Home", color: "#16a34a" })
    .onConflictDoNothing()
    .returning({ id: projects.id });
  if (!home) return; // already seeded

  const [urgent] = await db
    .insert(tags)
    .values({ userId: DEFAULT_USER_ID, name: "urgent" })
    .onConflictDoNothing()
    .returning({ id: tags.id });

  // "Today" in the app's own time zone, so the example task shows up in the Today view.
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env["APP_TIMEZONE"] ?? "UTC",
  }).format(new Date());
  const rows = await db
    .insert(tasks)
    .values([
      {
        userId: DEFAULT_USER_ID,
        projectId: home.id,
        title: "Pay the electricity bill",
        priority: "high",
        dueDate: today,
      },
      {
        userId: DEFAULT_USER_ID,
        projectId: home.id,
        title: "Buy groceries",
        notes: "Milk, rice, vegetables",
      },
      { userId: DEFAULT_USER_ID, title: "Read one chapter of a book" },
    ])
    .returning({ id: tasks.id, title: tasks.title });

  const first = rows[0];
  if (first && urgent) await db.insert(taskTags).values({ taskId: first.id, tagId: urgent.id });
}
