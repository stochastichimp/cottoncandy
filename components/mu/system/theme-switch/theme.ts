// @mu-release 1.0.0

/* ══ Theme switch: the server-safe part ═════════════════════
   What a server layout may import: no "use client" here, so Next's App
   Router lets a server component call `themeScript` (a function exported
   from a client file is a client reference, which the server cannot
   call). ThemeSwitch.tsx reads the same key and choices from here. */

export type ThemeChoice = "light" | "dark" | "system";

/** Where `useTheme` and `themeScript` keep the choice by default (localStorage). */
export const THEME_STORAGE_KEY = "mu-theme";

/** The media query that says the device prefers night. */
export const THEME_DARK_QUERY = "(prefers-color-scheme: dark)";

/** The blocking snippet: put it in a `<script>` at the top of `<head>` so the stored choice (or the device's) is on
 *  the page before its first paint, and a night reader never sees a flash of day. It does what `applyTheme` does,
 *  on the root, with nothing to import; call it from a server layout too:
 *  `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />` */
export function themeScript({
  storageKey = THEME_STORAGE_KEY,
  defaultValue = "system",
}: {
  storageKey?: string;
  defaultValue?: ThemeChoice;
} = {}) {
  return `(function(){var t=${JSON.stringify(defaultValue)};try{var s=localStorage.getItem(${JSON.stringify(storageKey)});if(s==="light"||s==="dark"||s==="system")t=s}catch(e){}if(t==="system")t=matchMedia("${THEME_DARK_QUERY}").matches?"dark":"light";var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.style.colorScheme=t})()`;
}
