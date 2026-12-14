import localFont from "next/font/local";

/**
 * The one font. To change it: install another variable font package (or drop a .woff2 file in
 * the repo), point `src` at it, and nothing else changes. It is served from this site, so no
 * request goes to a third party. Inter is under the SIL Open Font License 1.1.
 */
export const brandFont = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-brand",
  display: "swap",
  weight: "100 900",
});
