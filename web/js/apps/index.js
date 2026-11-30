// All mock-app screens in one table, plus the static registry the recipes are checked against
// (web/test/registry.test.js). Importable in Node: nothing here touches the DOM at load time.
import { screens as home } from "./home.js";
import { screens as dialer } from "./dialer.js";
import { screens as whatsapp } from "./whatsapp.js";
import { screens as quickSettings } from "./quick-settings.js";
import { screens as cab } from "./cab.js";
import { screens as upi } from "./upi.js";
import { screens as clock } from "./clock.js";

export const SCREENS = { ...home, ...dialer, ...whatsapp, ...quickSettings, ...cab, ...upi, ...clock };

/** Always-present system ids (the Android navigation bar), on every screen. */
export const SYSTEM_IDS = ["nav.back", "nav.home", "nav.recents"];

/** { screenName: { app, sensitive, ids[] } } for a given family (contacts and places make ids). */
export function registry(family) {
  const out = {};
  for (const [name, s] of Object.entries(SCREENS)) {
    out[name] = { app: s.app, sensitive: !!s.sensitive, ids: [...s.ids(family), ...SYSTEM_IDS] };
  }
  return out;
}
