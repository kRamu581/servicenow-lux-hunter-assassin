/**
 * Updates the browser document title in an SSR-safe manner (WCAG 2.4.2).
 * @param {string} title - Localized page title to display.
 */
export function setDocumentTitle(title) {
  if (typeof document === 'undefined' || !title) return;
  document.title = `${title} | CampusDemo`;
}
