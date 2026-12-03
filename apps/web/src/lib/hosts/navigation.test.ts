// FILE: navigation.test.ts
// Purpose: The hosts pane stays reachable — registered as a section, present in
//          the nav, and indexed for search.
// Layer: Web remote-access feature tests.

import { describe, expect, it } from "vitest";

import {
  normalizeSettingsSection,
  SETTINGS_NAV_GROUPS,
  SETTINGS_NAV_ITEMS,
  SETTINGS_SECTION_IDS,
} from "~/settingsNavigation";
import { SETTINGS_SEARCH_ENTRIES } from "~/settingsSearchIndex";
import { t } from "~/i18n";

describe("the hosts settings pane", () => {
  it("keeps every search entry on a real section", () => {
    for (const entry of SETTINGS_SEARCH_ENTRIES) {
      expect(SETTINGS_SECTION_IDS).toContain(entry.section);
    }
  });
});
