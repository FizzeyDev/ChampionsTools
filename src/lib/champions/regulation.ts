// The Pokémon Champions ranked regulation the site's data matches.
// Verified: Serebii's Regulation M-D page ("December 2nd 2026 - March 3rd
// 2027"); exact UTC times from the official announcement as relayed in the
// project notes (02:00 UTC start, 01:59 UTC end).
export const CURRENT_REGULATION = {
  id: "M-D",
  start: "2026-12-02T02:00:00Z",
  end: "2027-03-03T01:59:00Z",
} as const;

/** "2 Dec 2026" / "2 déc. 2026" style date for the footer. */
export function formatRegulationDate(iso: string, locale: "en" | "fr"): string {
  return new Date(iso).toLocaleDateString(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
