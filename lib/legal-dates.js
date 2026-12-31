/**
 * When each legal page's text last changed: the "last updated" date it prints.
 *
 * **Set by hand, to the day the new text goes live**, and never computed. A
 * build date or the settings row's own `updated_at` would claim that the terms
 * changed whenever somebody deployed or corrected a phone number. A change to a
 * page's wording changes its date here in the same commit; if the merge slips to
 * another day, the date moves with it.
 *
 * One module rather than a constant per page, so that a release touching all
 * four has one place to set.
 */
export const LEGAL_UPDATED = {
  terms: '2026-12-31',
  shipping: '2026-12-31',
  privacy: '2026-12-31',
  accessibility: '2026-12-31',
};
