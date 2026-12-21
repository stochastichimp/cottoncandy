"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: the app's locale, from high in the tree ══
   Installed once, at components/mu/system/core/locale.tsx, with
   format.ts. <LocaleProvider locale="de"> names the locale for every
   figure below it: a part that reads useLocale() writes in it, per
   render, so one server can answer two requests in two locales. It
   sets nothing global: a format.ts helper called with no locale of its
   own writes in the page's locale (setLocale, once, where the app
   starts), so pass it useLocale()'s under a provider. */

import { createContext, type ReactNode, useContext } from "react";
import { getLocale } from "./format";

const Locale = createContext<string | undefined>(undefined);

/** The app's locale for every figure below it ("de-DE"); left out, the one above it passes through. */
export function LocaleProvider({ locale, children }: { locale?: string; children: ReactNode }) {
  // context only: nothing is written while it renders, so two providers, or two requests on one server, never race
  const above = useContext(Locale);
  return <Locale.Provider value={locale ?? above}>{children}</Locale.Provider>;
}

/** The locale a part writes in: its own, else the nearest LocaleProvider's, else the page's (format.ts). */
export function useLocale(own?: string) {
  const app = useContext(Locale);
  return own ?? app ?? getLocale();
}
