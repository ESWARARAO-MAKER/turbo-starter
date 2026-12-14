#!/usr/bin/env node
// Make a new project from this template.
//
//   node scripts/new-project.mjs <name> [--dir <folder>] [--title "My App"] [--keep-example] [--no-install]
//
// It copies the tracked files into a new folder, renames the packages and database, removes the
// todo example (unless --keep-example), installs, and regenerates the first migration.
// Needs only Node 22+, git and pnpm. See docs/using-the-template.md.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Everything that belongs to the todo example. Keep in step with docs/removing-the-example.md. */
export const EXAMPLE_PATHS = [
  "packages/db/src/schema/enums.ts",
  "packages/db/src/schema/projects.ts",
  "packages/db/src/schema/tags.ts",
  "packages/db/src/schema/tasks.ts",
  "packages/db/migrations",
  "packages/shared/src/tasks.ts",
  "packages/shared/src/projects.ts",
  "packages/shared/src/tags.ts",
  "apps/api/src/routes/tasks.ts",
  "apps/api/src/routes/projects.ts",
  "apps/api/src/routes/tags.ts",
  "apps/api/src/tasks.test.ts",
  "apps/api/src/projects-tags.test.ts",
  "apps/web/app/(app)/all",
  "apps/web/app/(app)/done",
  "apps/web/app/(app)/upcoming",
  "apps/web/app/(app)/projects",
  "apps/web/app/(app)/tags",
  "apps/web/components/task-dialog.tsx",
  "apps/web/components/sidebar-extra.tsx",
  "apps/web/components/task-row.tsx",
  "apps/web/components/task-screen.tsx",
  "apps/web/components/quick-add.tsx",
  "apps/web/lib/queries.ts",
  "apps/web/lib/dates.ts",
  "apps/web/lib/dates.test.ts",
  "apps/web/lib/use-delete-with-undo.ts",
  "apps/web/lib/use-shortcuts.ts",
  "apps/worker/src/jobs/due-today-digest.ts",
  "apps/worker/src/jobs/due-today-digest.test.ts",
  "apps/e2e/tests/flows.spec.ts",
  "apps/e2e/tests/a11y.spec.ts",
  "docs/adr/0002-offset-cursor-and-view-rules.md",
  "docs/adr/0003-web-ui-decisions.md",
];

/** Only meaningful in the template itself. */
const TEMPLATE_ONLY = [
  "scripts",
  "template",
  ".github/workflows/template.yml",
  "docs/01-design.md",
  "LICENSE",
  "docs/removing-the-example.md",
  "docs/using-the-template.md",
];

function fail(message) {
  console.error(`\nError: ${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { keepExample: false, install: true };
  const rest = [...argv];
  while (rest.length) {
    const a = rest.shift();
    if (a === "--keep-example") args.keepExample = true;
    else if (a === "--no-install") args.install = false;
    else if (a === "--dir") args.dir = rest.shift();
    else if (a === "--title") args.title = rest.shift();
    else if (a.startsWith("--")) fail(`Unknown option ${a}`);
    else if (!args.name) args.name = a;
    else fail(`Unexpected argument ${a}`);
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.name) fail("Give the project a name, for example: node scripts/new-project.mjs my-app");
if (!/^[a-z][a-z0-9-]{1,30}$/.test(args.name))
  fail(
    "The name must be 2 to 31 characters: lower-case letters, digits and hyphens, starting with a letter.",
  );

const name = args.name;
const dbName = name.replaceAll("-", "_");
const title =
  args.title ??
  name
    .split("-")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
const target = path.resolve(args.dir ?? path.join(ROOT, "..", name));
if (fs.existsSync(target)) fail(`${target} already exists. Choose another name or --dir.`);

const run = (cmd, cmdArgs, cwd) => execFileSync(cmd, cmdArgs, { cwd, stdio: "inherit" });
const rm = (rel) => fs.rmSync(path.join(target, rel), { recursive: true, force: true });

// 1. Copy the files git tracks (so node_modules, .env and build output never come along).
console.log(`Creating ${target}`);
const files = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
for (const file of files) {
  const from = path.join(ROOT, file);
  if (!fs.existsSync(from)) continue;
  const to = path.join(target, file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

// 2. Remove the example and lay the stripped-down files over the top.
if (!args.keepExample) {
  for (const rel of EXAMPLE_PATHS) rm(rel);
  const skeleton = path.join(ROOT, "template", "skeleton");
  const walk = (dir) =>
    fs
      .readdirSync(dir, { withFileTypes: true })
      .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  for (const file of walk(skeleton)) {
    const rel = path.relative(skeleton, file);
    const to = path.join(target, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, fs.readFileSync(file, "utf8").replaceAll("APP_NAME_PLACEHOLDER", title));
  }
} else {
  fs.copyFileSync(
    path.join(ROOT, "template", "skeleton", "README.md"),
    path.join(target, "README.md"),
  );
}
for (const rel of TEMPLATE_ONLY) rm(rel);
for (const rel of ["README.md"]) {
  const p = path.join(target, rel);
  fs.writeFileSync(
    p,
    fs
      .readFileSync(p, "utf8")
      .replaceAll("APP_NAME_PLACEHOLDER", title)
      .replaceAll("PROJECT_NAME_PLACEHOLDER", name),
  );
}

// A placeholder that was not replaced would ship as visible text, so stop here instead.
try {
  const left = execFileSync("grep", ["-rlE", "(APP|PROJECT)_NAME_PLACEHOLDER", target], {
    encoding: "utf8",
  });
  fail(`Unreplaced placeholder in: ${left}`);
} catch (error) {
  if (error.status !== 1) throw error; // grep status 1 means no match, which is what we want
}

// 3. Rename the packages (@starter/...) and the database, user and volume called "starter".
const TEXT = /\.(json|ts|tsx|mjs|js|md|yml|yaml|css|sql|example)$|(^|\/)\.[a-z]+$/;
const BARE = /(?<![\w-])starter(?![a-z-])/g;
const all = [];
(function collect(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    const p = path.join(dir, e.name);
    e.isDirectory() ? collect(p) : all.push(p);
  }
})(target);
for (const file of all) {
  const rel = path.relative(target, file);
  if (!TEXT.test(rel) && !rel.endsWith(".env.example")) continue;
  let text = fs.readFileSync(file, "utf8");
  const before = text;
  text = text.replaceAll("@starter/", `@${name}/`);
  if (rel !== "pnpm-lock.yaml" && !rel.endsWith(".sql")) text = text.replace(BARE, dbName);
  if (rel === "package.json") text = text.replace('"name": "turbo-starter"', `"name": "${name}"`);
  if (text !== before) fs.writeFileSync(file, text);
}

// 4. Install and make the first migration (only needed when the example's tables are gone).
if (args.install) {
  run("pnpm", ["install", "--frozen-lockfile"], target);
  if (!args.keepExample) run("pnpm", ["db:generate"], target);
  run("pnpm", ["format"], target);
}

console.log(`
Done. Your new project is in ${target}

Next steps:
  cd ${target}
  cp .env.example .env
  pnpm services:up        # Postgres and Redis in Docker
  pnpm db:migrate && pnpm db:seed
  pnpm dev                # web on :3000, API on :4000
${args.install ? "" : "\n(You skipped the install. Run: pnpm install && pnpm db:generate)\n"}`);
