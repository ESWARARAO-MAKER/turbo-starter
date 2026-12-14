---
name: add-ui-component
description: Use when adding or changing a UI component, form control or screen part. Makes sure an existing component is reused first and a new one follows the theme.
---

# Add a UI component

1. **Search first.** Read `packages/ui/src/index.ts` and `apps/web/components`. Open `/design` if the app is running. If a component already does the job, use it. A different look is a prop or a `className`, not a new component.
2. **Decide where it lives.** Useful in any project: `packages/ui/src`. Specific to this app: `apps/web/components`. The UI package has no router and no data fetching; links come in through `renderLink`.
3. **Follow the theme.** Only tokens from `packages/ui/src/theme.css` (`bg-surface`, `text-muted`, `border-border`, `bg-accent`, ...). No raw colours. Controls `min-h-11`. Visible `focus-visible` outline. Do not add a colour fade (`transition-colors`) to something that changes when the page loads; accessibility checkers can read it mid-fade.
4. **Names and labels.** Every control has an accessible name. Form fields go through `Field`. Icon-only buttons use `IconButton` with a `label`. Colour is never the only signal.
5. **Add it to `apps/web/components/design-screen.tsx`** with its states (default, disabled, error, loading where they apply). Export it from `packages/ui/src/index.ts`.
6. **Test.** A render test in `packages/ui/src/components.test.tsx` for the accessibility wiring. `/design` is already checked by axe in both themes (`apps/e2e/tests/a11y.spec.ts`).
7. Run the `before-you-finish` skill.
