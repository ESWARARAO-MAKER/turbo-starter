# ADR 0006: Shared UI, one API client, and written rules for Claude Code

Date: 14 Dec 2026. Status: accepted.

**Choices.**

- _UI package owns the layout._ `AppShell`, `SideNav` and `BottomNav` live in `@starter/ui`. They take a `renderLink` function, so the package has no router. Each app passes Next.js's `Link` in one small file (`nav-link.tsx`).
- _Native `<dialog>` and `<select>`._ Browsers trap focus, close on Escape and show their own pickers on phones. A headless library (Radix) is added only when a component needs something native elements cannot do.
- _One API client._ `@starter/api-client` has one `request()` and one `ApiError`. Features add one line each in `apps/web/lib/api.ts`. Components never call `fetch`.
- _One self-hosted font through a token._ `--font-brand`, set by `next/font`, so a project changes it in one file and no request goes to a third party.
- _`/design` page instead of Storybook._ It shows every component and state and is covered by the same axe checks as the screens.
- _`CLAUDE.md` and four skills._ They tell Claude Code to search for an existing part before building one, follow the tokens, keep changes small, agree a design first, run the checks, and keep to the git rules (branch only, no commits to `main`, `staging` or `production`, no merging one environment branch into another, no force-push, no `.env`). New projects get them.

**Not done.** A hook that blocks edits to `.env` and pushes to `main` was proposed and left out until it is asked for. Hooks run commands on every action, and the rules above already say the same things in words.

**Things to know.**

- The rules are guidance, not enforcement. They shape what Claude Code does; they do not stop a person or another tool. Branch protection on GitHub is what stops a push to `main`.
- Treat `CLAUDE.md` as code: when a rule stops being true, change it.
