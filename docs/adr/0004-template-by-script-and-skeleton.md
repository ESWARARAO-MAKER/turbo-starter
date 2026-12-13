# ADR 0004: make projects with a script and a skeleton folder

Date: 14 Dec 2026. Status: accepted.

**Problem.** The template needs to ship a working example and also give a clean start without it. A copy of the example that is removed by hand drifts and breaks without anyone noticing.

**Options.**

1. _GitHub's "Use this template" button only._ Easy, but the example stays and removing it is manual work every time.
2. _Two branches, one with the example and one without._ Every fix has to be made twice and the branches drift apart.
3. _A generator package (Plop, Hygen, create-turbo style)._ Powerful, but one more dependency and a template language to learn, for one template.
4. _A plain Node script and a `template/skeleton` folder of replacement files._ The skeleton files are real, lintable TypeScript, kept next to the code they replace. The script has no dependencies.

**Decision.** Option 4. `scripts/new-project.mjs` copies git-tracked files, deletes the paths in `EXAMPLE_PATHS`, overlays `template/skeleton`, renames the packages and database, installs and regenerates the first migration.

**Why this is safe.** `.github/workflows/template.yml` makes a project from the template on every push and runs lint, type-check, tests, build and the browser tests inside it. Both modes (example removed, `--keep-example`) were also run by hand before this was accepted. A fresh project also installs with `--frozen-lockfile`, so the copied lockfile is valid.

**Cost.** Skeleton files are a second copy of a few files, so a change to, say, `app.ts` in the example may need the same change in the skeleton. The CI job catches it when it breaks the build, not when the two differ harmlessly.

**Limits.** Renaming is by text replacement of the word `starter`, so a name that appears in your own prose will be changed too. Windows was not tested; paths use Node's `path` module, but the script assumes `git` and `pnpm` are on the path.
