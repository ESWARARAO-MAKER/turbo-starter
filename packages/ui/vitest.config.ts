import { defineConfig } from "vitest/config";

// The package's tsconfig keeps JSX untouched for Next.js, so tell the test transformer to compile it.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
});
